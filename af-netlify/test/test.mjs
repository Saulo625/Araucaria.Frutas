// Teste de ponta a ponta do backend com um Postgres temporário. Rode: npm test
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bancoTemporario, lojaEmMemoria, servidorLocal } from './helpers.mjs';
import seed from '../netlify/lib/seed-data.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { db, parar } = await bancoTemporario();
const store = lojaEmMemoria();
const env = { ADMIN_EMAIL: 'dono@teste.com', ADMIN_PASSWORD: 'senha-bem-forte-123' };
const srv = await servidorLocal({ db, store, env });
const base = `http://127.0.0.1:${srv.address().port}`;
const ok = m => console.log('  ✓', m);
const pegaSite = async () => { const t = await (await fetch(base + '/api/products.js')).text(); const w = {}; new Function('window', t)(w); return w.__AF__; };
const loginReq = (email, senha) => fetch(base + '/admin/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, senha }) });

try {
  // importação dos produtos existentes
  let site = await pegaSite();
  assert.strictEqual(site.products.length, 52); assert.strictEqual(site.best.length, 10);
  // mudanças de negócio feitas de propósito por migração depois da importação (20261118000100): meia Melancia/Melão no lugar de "Fatiada/Fatiado"
  const apos = { melancia: { l: '1/2 unidade', p: 12.45 }, melao: { l: '1/2 unidade', p: 9 } };
  // + migração 20261204000100: cada produto ganha cat ("fruta") e o nome curto/ordem de "Mais Vendidos" (seed.best / p.best) mudou
  // + migração 20261204000200: Melancia Vermelha e Melão ganham as opções "fatiado/fatiada" (a Melancia Amarela está entre os 11 cadastrados depois)
  const fatiadas = { melancia: [{ l: '1 unidade (fatiado)', p: 26.99 }, { l: '1/2 unidade (fatiada)', p: 14.45 }], melao: [{ l: '1 unidade (fatiado)', p: 19.99 }, { l: '1/2 unidade (fatiada)', p: 11 }] };
  const esperados = seed.products.map(p => ({ ...p, cat: 'fruta', op: [...p.op.map((o, i) => (i === 1 && apos[p.id] ? apos[p.id] : o)), ...(fatiadas[p.id] || [])] }));
  assert.deepStrictEqual(site.products.slice(0, 32), esperados, 'os 32 primeiros devem ser os do PRODUCTS original (com as mudanças das migrações)');
  assert.deepStrictEqual(site.best.slice(0, 8), seed.best);
  ok('banco entrega os 32 produtos originais (nome, desc, imagem, rótulos, preços, jabuticaba com 2 fotos) + 11 cadastrados depois + 9 kits');

  // ---- categorias: frutas avulsas x kits ----
  assert.strictEqual(site.products.filter(p => p.cat === 'fruta').length, 43);
  assert.strictEqual(site.products.filter(p => p.cat === 'kit').length, 9);
  assert(site.products.every(p => p.cat === 'fruta' || p.cat === 'kit'));
  assert(site.products.slice(0, 43).every(p => p.cat === 'fruta') && site.products.slice(43).every(p => p.cat === 'kit'));
  ok('43 frutas avulsas (nenhuma perdida) + 9 kits, cada produto com a sua categoria');

  // ---- os 9 kits: dados exatamente como enviados pelo cliente ----
  const KITS = [
    ['kit_essencial_do_dia', 'Essencial do Dia', 65.93, ['Banana nanica – 500 g', 'Maçã Fuji – 4 unidades', 'Laranja Bahia – 4 unidades', 'Mamão papaia – inteiro', 'Manga Palmer – inteira', 'Limão Tahiti – 500 g', 'Sweet grape – 180 g']],
    ['kit_familia_em_casa', 'Família em Casa', 72.96, ['Banana nanica – 500 g', 'Maçã Fuji – 4 unidades', 'Pera Packhams – 4 unidades', 'Abacaxi Pérola – inteiro', 'Melão amarelo – meia unidade']],
    ['kit_tropical_refrescante', 'Tropical Refrescante', 74.94, ['Melancia vermelha – meia', 'Melão amarelo – meia', 'Abacaxi Pérola – inteiro', 'Mamão papaia – inteiro', 'Manga Palmer – inteira', 'Acerola – 300 g', 'Limão Tahiti – 500 g']],
    ['kit_selecao_de_frutas_finas', 'Seleção de Frutas Finas', 72.95, ['Morango selecionado – 250 g', 'Uva Cotton Candy – 500 g', 'Nectarina do Chile – 500 g', 'Ameixa da Espanha – 500 g', 'Pêssego nacional – 4 unidades']],
    ['kit_selecao_exotica', 'Seleção Exótica', 86.96, ['Atemoia graúda – 2 unidades', 'Carambola – 500 g', 'Caju fresco – 300 g', 'Goiaba do Chico Bento – 4 unidades']],
    ['kit_selecao_importada', 'Seleção Importada', 84.96, ['Kiwi Gold Zespri – 4 unidades', 'Blueberry Super Jumbo – 125 g', 'Nectarina do Chile – 500 g', 'Ameixa da Espanha – 500 g']],
    ['kit_gourmet_berries', 'Gourmet Berries', 98.96, ['Framboesa Berry Good – 80 g', 'Amora Berry Good – 80 g', 'Cereja do Chile – 1 pacote', 'Blueberry Super Jumbo – 125 g']],
    ['kit_experiencia_exotica', 'Experiência Exótica', 125.96, ['Pitaya colombiana – 2 unidades', 'Kiwi Gold Zespri – 4 unidades', 'Lichia – 450 g', 'Romã da Espanha – 1 unidade']],
    ['kit_premium_exclusivo', 'Premium Exclusivo', 106.95, ['Tâmara Medjoul Jumbo – 200 g', 'Nozes – 350 g', 'Mel Rei – 275 g', 'Cereja do Chile – 1 pacote', 'Blueberry Super Jumbo – 125 g']],
  ];
  const kitsSite = site.products.filter(p => p.cat === 'kit');
  assert.deepStrictEqual(kitsSite.map(k => [k.id, k.nome, k.op.map(o => [o.l, o.p]), k.desc]),
    KITS.map(([id, nome, preco, itens]) => [id, nome, [['1 kit', preco]], itens]));
  for (const k of kitsSite) assert(fs.existsSync(path.join(RAIZ, 'public', k.img)), 'falta a imagem ' + k.img);
  ok('9 kits na ordem pedida, com nome, preço, composição (fruta + quantidade), opção "1 kit" e imagem existente');

  // ---- Melancia Vermelha, Melancia Amarela e Melão: 4 opções de compra (as 2 antigas intactas + 2 novas) ----
  const QUATRO = {
    melancia: [['1 unidade', 24.99], ['1/2 unidade', 12.45], ['1 unidade (fatiado)', 26.99], ['1/2 unidade (fatiada)', 14.45]],
    MelanciaAmarela: [['1 unidade', 39.99], ['1/2 unidade', 20], ['1 unidade (fatiado)', 41.99], ['1/2 unidade (fatiada)', 22]],
    melao: [['1 unidade', 17.99], ['1/2 unidade', 9], ['1 unidade (fatiado)', 19.99], ['1/2 unidade (fatiada)', 11]],
  };
  for (const [id, ops] of Object.entries(QUATRO))
    assert.deepStrictEqual(site.products.find(p => p.id === id).op.map(o => [o.l, o.p]), ops, id);
  // as demais frutas não ganharam opções novas
  assert.strictEqual(site.products.filter(p => p.op.length > 2).length, 3);
  ok('Melancia Vermelha, Melancia Amarela e Melão: 4 opções (1 un., 1/2 un., 1 un. fatiado, 1/2 un. fatiada) com os preços informados; as 2 antigas intactas');

  // ---- Mais Vendidos: exatamente as 8 frutas pedidas + 2 kits ----
  const MAIS_VENDIDOS = [['melao', 'Melão'], ['morango', 'Morango'], ['abacaxi', 'Abacaxi'], ['uva_vitoria', 'Uva Vitória'], ['uva_gota_mel', 'Uva Verde Gota de Mel'],
    ['manga', 'Manga'], ['Cereja', 'Cereja'], ['Ameixa da Espanha ', 'Ameixa'], ['kit_tropical_refrescante', 'Tropical Refrescante'], ['kit_gourmet_berries', 'Gourmet Berries']];
  assert.deepStrictEqual(site.best, MAIS_VENDIDOS.map(m => m[0]));
  assert.deepStrictEqual(site.best.map(id => { const p = site.products.find(x => x.id === id); return p.best || p.nome; }), MAIS_VENDIDOS.map(m => m[1]));
  assert.deepStrictEqual(site.best.map(id => site.products.find(x => x.id === id).cat), [...Array(8).fill('fruta'), 'kit', 'kit']);
  ok('Mais Vendidos = Melão, Morango, Abacaxi, Uva Vitória, Uva Verde Gota de Mel, Manga, Cereja, Ameixa + kits Tropical Refrescante e Gourmet Berries (só isso, nessa ordem)');

  // proteção
  for (const [m, u] of [['GET', '/admin/api/produtos'], ['GET', '/admin/api/sessao'], ['PUT', '/admin/api/produtos/caju'], ['DELETE', '/admin/api/produtos/caju'], ['POST', '/admin/api/logout']]) {
    assert.strictEqual((await fetch(base + u, { method: m })).status, 401, u);
  }
  assert((await (await fetch(base + '/admin')).text()).includes('id="f"'));
  ok('ações admin negadas sem login (401); /admin mostra só o login');

  // login
  assert.strictEqual((await loginReq('dono@teste.com', 'errada')).status, 401);
  assert.strictEqual((await loginReq('outro@teste.com', 'senha-bem-forte-123')).status, 401);
  let r = await loginReq('DONO@teste.com', 'senha-bem-forte-123'); assert.strictEqual(r.status, 200);
  const cookie = r.headers.get('set-cookie'); assert(/HttpOnly/.test(cookie) && /SameSite=Strict/.test(cookie));
  const { csrf } = await r.json(); const C = cookie.split(';')[0]; const H = { Cookie: C, 'X-CSRF-Token': csrf };
  assert((await (await fetch(base + '/admin', { headers: { Cookie: C } })).text()).includes('id="lista"'));
  ok('login: senha/e-mail errados falham; certo cria cookie HttpOnly+SameSite=Strict e /admin entrega o painel');
  const semConfig = await (await import('../netlify/lib/core.mjs')).apiAdmin(new Request(base + '/admin/api/login', { method: 'POST', body: '{"email":"a","senha":"b"}' }), { db, store, env: {}, ip: '1' });
  assert.strictEqual(semConfig.status, 503);
  ok('sem ADMIN_EMAIL/ADMIN_PASSWORD configurados ninguém entra (503)');

  // CSRF + origem
  const fd0 = () => { const f = new FormData(); f.append('nome', 'Caju Fresco'); f.append('descricao', 'a'); return f; };
  assert.strictEqual((await fetch(base + '/admin/api/produtos/caju', { method: 'PUT', headers: { Cookie: C }, body: fd0() })).status, 403);
  assert.strictEqual((await fetch(base + '/admin/api/produtos', { headers: { Cookie: C, Origin: 'https://malvado.com' } })).status, 403);
  ok('alteração sem CSRF (403) e requisição de outra origem (403) são recusadas');

  // alterar
  const lista = await (await fetch(base + '/admin/api/produtos', { headers: { Cookie: C } })).json();
  const get = id => lista.find(p => p.id === id);
  const put = (id, p, c = {}, arqs = []) => {
    const f = new FormData();
    f.append('nome', c.nome ?? p.nome); f.append('descricao', c.descricao ?? p.descricao);
    f.append('precos', JSON.stringify(c.precos ?? Object.fromEntries(p.opcoes.map(o => [o.id, String(o.preco_centavos / 100)]))));
    if (c.rotulos) f.append('rotulos', JSON.stringify(c.rotulos));
    for (const [n, buf] of arqs) f.append(n, new Blob([buf]), 'x.bin');
    return fetch(base + '/admin/api/produtos/' + encodeURIComponent(id), { method: 'PUT', headers: H, body: f });
  };
  const maca = get('maca'); assert.strictEqual(maca.opcoes[0].preco_centavos, 1699);
  r = await put('maca', maca, { precos: { [maca.opcoes[0].id]: '17,00' } }); assert.strictEqual(r.status, 200);
  site = await pegaSite(); const m2 = site.products.find(p => p.id === 'maca');
  assert.strictEqual(m2.op[0].p, 17); assert.strictEqual(m2.op[0].l, '1kg');
  ok('Maçã Gala R$ 16,99 → R$ 17,00 aparece no site; rótulo "1kg" preservado');
  for (const bad of ['0', '-3', 'abc', '10000', '1,234', '']) assert.strictEqual((await put('maca', maca, { precos: { [maca.opcoes[0].id]: bad } })).status, 400, bad);
  assert.strictEqual((await put('maca', maca, { precos: { [maca.opcoes[0].id]: '5', 999: '5' } })).status, 400);
  assert.strictEqual((await put('maca', maca, { nome: '' })).status, 400);
  assert.strictEqual((await put('maca', maca, { descricao: Array(9).fill('x').join('\n') })).status, 400);
  ok('preços/nomes/detalhes inválidos e opções inventadas são recusados');
  r = await put('maca', maca, { nome: 'Maçã <img src=x onerror=1> & Cia', precos: { [maca.opcoes[0].id]: '17' } }); assert.strictEqual(r.status, 200);
  assert(!(await (await fetch(base + '/api/products.js')).text()).includes('<img'));
  const ab = get('abacaxi');
  await put('abacaxi', ab, { precos: { [ab.opcoes[0].id]: '13', [ab.opcoes[1].id]: '15,50' } });
  assert.deepStrictEqual((await pegaSite()).products.find(p => p.id === 'abacaxi').op.map(o => [o.l, o.p]), [['1 unidade', 13], ['Fatiado', 15.5]]);
  ok('preço do Fatiado editado; texto com HTML não consegue fechar a tag <script>');

  // imagens
  const jpg = fs.readFileSync(path.join(RAIZ, 'public/imagens/caju.jpg'));
  const caju = get('caju');
  assert.strictEqual((await put('caju', caju, {}, [['imagem', Buffer.from('<?php echo 1; ?> texto')]])).status, 400);
  assert.strictEqual((await put('caju', caju, {}, [['imagem', Buffer.concat([Buffer.from('<svg onload=1>'), jpg])]])).status, 400);
  assert.strictEqual(store.m.size, 0);
  ok('arquivo que não é JPG/PNG/WEBP é recusado e nada é guardado');
  r = await put('caju', caju, {}, [['imagem', jpg]]); assert.strictEqual(r.status, 200);
  const novo = (await r.json()).produto.imagem; assert(/^uploads\/[0-9a-f]{24}\.jpg$/.test(novo));
  const fr = await fetch(base + '/' + novo); assert.strictEqual(fr.status, 200); assert.strictEqual(fr.headers.get('content-type'), 'image/jpeg');
  assert.strictEqual(Buffer.from(await fr.arrayBuffer()).length, jpg.length);
  assert.strictEqual((await fetch(base + '/uploads/..%2Fx.jpg')).status, 404);
  assert.strictEqual((await fetch(base + '/uploads/aaaaaaaaaaaaaaaaaaaaaaaa.jpg')).status, 404);
  assert(fs.existsSync(path.join(RAIZ, 'public/imagens/caju.jpg')));
  ok('nova foto guardada e servida em /uploads; foto original do site continua em imagens/');
  await put('caju', { ...caju, imagem: novo }, {}, [['imagem', jpg]]);
  assert.strictEqual(store.m.size, 1);
  ok('ao trocar de novo, a foto enviada anterior é removida (sem lixo)');
  const jab = get('jabuticaba');
  assert.strictEqual((await put('jabuticaba', jab, {}, [[`imagem_opcao_${jab.opcoes[1].id}`, jpg]])).status, 200);
  assert.strictEqual((await put('caju', caju, {}, [[`imagem_opcao_${caju.opcoes[0].id}`, jpg]])).status, 400);
  ok('foto da opção só pode ser trocada onde a opção já tem foto (Jabuticaba 1kg)');
  // falha no banco: foto nova não pode ficar órfã e a antiga não pode sumir
  const antes = store.m.size;
  const core = await import('../netlify/lib/core.mjs');
  const f = new FormData(); f.append('nome', 'X Y'); f.append('descricao', 'a'); f.append('precos', JSON.stringify(Object.fromEntries(caju.opcoes.map(o => [o.id, '9'])))); f.append('imagem', new Blob([jpg]), 'a.jpg');
  const rq = new Request(base + '/admin/api/produtos/caju', { method: 'PUT', headers: H, body: f });
  const dbf = { sql: (s, ...v) => (s.join('?').includes('WITH p AS') ? Promise.reject(new Error('boom')) : db.sql(s, ...v)) };
  const rr = await core.apiAdmin(rq, { db: dbf, store, env, ip: '1' });
  assert.strictEqual(rr.status, 500); assert.strictEqual(store.m.size, antes);
  ok('se o banco falhar ao salvar, a foto nova é descartada e nada muda');

  // não existe criação
  for (const m of ['POST', 'PUT']) assert.strictEqual((await fetch(base + '/admin/api/produtos', { method: m, headers: H })).status, 404);
  assert.strictEqual((await put('novo_produto', caju)).status, 404);
  ok('não há como criar produto novo (POST/PUT em /produtos → 404)');

  // produtos cadastrados depois pela migração: ids com maiúscula/espaço (alguns com espaço no fim).
  // Regressão: antes davam "Produto não encontrado" ao salvar no painel.
  const novosIds = (await pegaSite()).products.slice(32, 43).map(p => p.id);
  assert.strictEqual(novosIds.length, 11);
  assert(novosIds.some(id => /\s$/.test(id)) && novosIds.some(id => /[A-Z]/.test(id)) && novosIds.some(id => / /.test(id)), 'o teste precisa cobrir ids "difíceis"');
  const listaNova = await (await fetch(base + '/admin/api/produtos', { headers: { Cookie: C } })).json();
  for (const id of novosIds) {
    const p = listaNova.find(x => x.id === id);
    const precos = Object.fromEntries(p.opcoes.map((o, i) => [o.id, `${50 + i},99`]));
    const rotulos = Object.fromEntries(p.opcoes.map((o, i) => [o.id, `Rótulo ${i}`]));
    r = await put(id, p, { nome: 'Editado ' + p.nome.trim(), descricao: 'linha 1\nlinha 2', precos, rotulos });
    assert.strictEqual(r.status, 200, `alterar "${id}": ${r.status}`);
    const s = (await pegaSite()).products.find(x => x.id === id);
    assert.strictEqual(s.nome, 'Editado ' + p.nome.trim());
    assert.deepStrictEqual(s.desc, ['linha 1', 'linha 2']);
    assert.deepStrictEqual(s.op.map(o => [o.l, o.p]), p.opcoes.map((o, i) => [`Rótulo ${i}`, (5099 + 100 * i) / 100]));
  }
  ok('os 11 produtos novos (ids com maiúscula/espaço/espaço no fim) salvam nome, detalhes, preço e peso e aparecem no site');
  const mel = listaNova.find(x => x.id === 'Mel ');
  r = await put('Mel ', mel, {}, [['imagem', jpg]]); assert.strictEqual(r.status, 200);
  assert(/^uploads\/[0-9a-f]{24}\.jpg$/.test((await r.json()).produto.imagem));
  ok('troca de foto também funciona em produto novo ("Mel ")');
  for (const id of ['Produto Que Nao Existe', 'x'.repeat(101), 'a\u0001b', 'mel', 'amora berry good']) // exige o id exato
    assert.strictEqual((await put(id, caju)).status, 404, JSON.stringify(id));
  ok('ids inexistentes, com caractere de controle, longos demais ou com maiúscula/minúscula trocada → 404');

  // excluir
  const n0 = store.m.size;
  assert.strictEqual((await fetch(base + '/admin/api/produtos/caju', { method: 'DELETE', headers: { Cookie: C } })).status, 403);
  assert.strictEqual((await fetch(base + '/admin/api/produtos/caju', { method: 'DELETE', headers: H })).status, 200);
  assert.strictEqual((await pegaSite()).products.length, 51);
  assert.strictEqual((await db.sql`SELECT COUNT(*)::int c FROM opcoes WHERE produto_id='caju'`)[0].c, 0);
  assert.strictEqual(store.m.size, n0 - 1);
  assert.strictEqual((await fetch(base + '/admin/api/produtos/caju', { method: 'DELETE', headers: H })).status, 404);
  ok('excluir remove produto + opções + foto enviada; some do site; exige CSRF');
  const n1 = store.m.size;
  assert.strictEqual((await fetch(base + '/admin/api/produtos/' + encodeURIComponent('Mel '), { method: 'DELETE', headers: H })).status, 200);
  assert.strictEqual((await pegaSite()).products.length, 50);
  assert.strictEqual((await db.sql`SELECT COUNT(*)::int c FROM opcoes WHERE produto_id='Mel '`)[0].c, 0);
  assert.strictEqual(store.m.size, n1 - 1);
  assert.strictEqual((await fetch(base + '/admin/api/produtos/' + encodeURIComponent('Mel '), { method: 'DELETE', headers: H })).status, 404);
  ok('excluir também funciona em produto novo ("Mel ") e remove a foto enviada');
  await fetch(base + '/admin/api/produtos/uva_gota_mel', { method: 'DELETE', headers: H });
  assert.strictEqual((await pegaSite()).best.length, 9);
  ok('excluir produto de "Mais Vendidos" tira da lista sem erro');

  // painel também edita o preço de cada uma das 4 opções da Melancia Vermelha (sem mexer nos rótulos)
  const melAdm = (await (await fetch(base + '/admin/api/produtos', { headers: { Cookie: C } })).json()).find(x => x.id === 'melancia');
  assert.strictEqual(melAdm.opcoes.length, 4);
  r = await put('melancia', melAdm, { precos: Object.fromEntries(melAdm.opcoes.map((o, i) => [o.id, ['25,99', '13,00', '27,50', '14,99'][i]])) }); assert.strictEqual(r.status, 200);
  const melEd = (await pegaSite()).products.find(x => x.id === 'melancia');
  assert.deepStrictEqual(melEd.op.map(o => [o.l, o.p]), [['1 unidade', 25.99], ['1/2 unidade', 13], ['1 unidade (fatiado)', 27.5], ['1/2 unidade (fatiada)', 14.99]]);
  ok('painel altera o preço das 4 opções da Melancia Vermelha; rótulos preservados');

  // kits também são editados/excluídos pelo painel (mesma regra dos outros produtos)
  const kitAdm = (await (await fetch(base + '/admin/api/produtos', { headers: { Cookie: C } })).json()).find(x => x.id === 'kit_gourmet_berries');
  assert.strictEqual(kitAdm.categoria, 'kit');
  r = await put('kit_gourmet_berries', kitAdm, { precos: { [kitAdm.opcoes[0].id]: '99,90' }, descricao: kitAdm.descricao + '\nMenta fresca – 1 maço' }); assert.strictEqual(r.status, 200);
  const kitEd = (await pegaSite()).products.find(x => x.id === 'kit_gourmet_berries');
  assert.strictEqual(kitEd.op[0].p, 99.9); assert.strictEqual(kitEd.desc.length, 5); assert.strictEqual(kitEd.cat, 'kit');
  assert.strictEqual((await fetch(base + '/admin/api/produtos/kit_gourmet_berries', { method: 'DELETE', headers: H })).status, 200);
  const sKit = await pegaSite(); assert.strictEqual(sKit.products.length, 48); assert.strictEqual(sKit.best.length, 8); assert(!sKit.best.includes('kit_gourmet_berries'));
  ok('painel altera preço/composição de um kit (categoria preservada) e exclui o kit; ele sai da lista e de "Mais Vendidos"');

  // logout / sessão
  assert.strictEqual((await fetch(base + '/admin/api/logout', { method: 'POST', headers: H })).status, 200);
  assert.strictEqual((await fetch(base + '/admin/api/produtos', { headers: { Cookie: C } })).status, 401);
  ok('logout invalida a sessão no servidor');
  await db.sql`INSERT INTO sessoes VALUES (${'a'.repeat(64)}, 'x', 'c', now() - interval '1 minute')`;
  assert.strictEqual((await fetch(base + '/admin/api/produtos', { headers: { Cookie: 'af_admin=' + 'a'.repeat(64) } })).status, 401);
  ok('sessão expirada não vale');

  // limite de tentativas
  let ult; for (let i = 0; i < 6; i++) ult = await loginReq('x@y.com', 'a' + i);
  assert.strictEqual(ult.status, 429);
  ok('após 5 tentativas erradas o login é bloqueado (429)');

  console.log('\nTODOS OS TESTES PASSARAM');
} catch (e) { console.error('\nFALHOU:', e); process.exitCode = 1; }
finally { srv.close(); await parar(); }
