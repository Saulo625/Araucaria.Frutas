-- =====================================================
-- 1) CATEGORIAS: frutas avulsas x kits de frutas
--    Todo produto que já existe continua sendo "fruta" (valor padrão).
-- =====================================================
ALTER TABLE produtos
  ADD COLUMN IF NOT EXISTS categoria TEXT NOT NULL DEFAULT 'fruta' CHECK (categoria IN ('fruta', 'kit'));


-- =====================================================
-- 2) OS 9 KITS DE FRUTAS (dados enviados pelo cliente)
--    descricao = composição do kit, uma fruta e sua quantidade por linha
--    Cada kit tem uma única opção de compra: "1 kit"
--    Tropical Refrescante e Gourmet Berries também entram em "Mais Vendidos" (destaque_ordem 8 e 9)
-- =====================================================
INSERT INTO produtos
(id, nome, descricao, imagem, nome_destaque, destaque_ordem, ordem, categoria)
VALUES
(
'kit_essencial_do_dia', 'Essencial do Dia',
'Banana nanica – 500 g
Maçã Fuji – 4 unidades
Laranja Bahia – 4 unidades
Mamão papaia – inteiro
Manga Palmer – inteira
Limão Tahiti – 500 g
Sweet grape – 180 g',
'imagens/kit_essencial_do_dia.jpg', NULL, NULL, 43, 'kit'
),
(
'kit_familia_em_casa', 'Família em Casa',
'Banana nanica – 500 g
Maçã Fuji – 4 unidades
Pera Packhams – 4 unidades
Abacaxi Pérola – inteiro
Melão amarelo – meia unidade',
'imagens/kit_familia_em_casa.jpg', NULL, NULL, 44, 'kit'
),
(
'kit_tropical_refrescante', 'Tropical Refrescante',
'Melancia vermelha – meia
Melão amarelo – meia
Abacaxi Pérola – inteiro
Mamão papaia – inteiro
Manga Palmer – inteira
Acerola – 300 g
Limão Tahiti – 500 g',
'imagens/kit_tropical_refrescante.jpg', NULL, 8, 45, 'kit'
),
(
'kit_selecao_de_frutas_finas', 'Seleção de Frutas Finas',
'Morango selecionado – 250 g
Uva Cotton Candy – 500 g
Nectarina do Chile – 500 g
Ameixa da Espanha – 500 g
Pêssego nacional – 4 unidades',
'imagens/kit_selecao_de_frutas_finas.jpg', NULL, NULL, 46, 'kit'
),
(
'kit_selecao_exotica', 'Seleção Exótica',
'Atemoia graúda – 2 unidades
Carambola – 500 g
Caju fresco – 300 g
Goiaba do Chico Bento – 4 unidades',
'imagens/kit_selecao_exotica.jpg', NULL, NULL, 47, 'kit'
),
(
'kit_selecao_importada', 'Seleção Importada',
'Kiwi Gold Zespri – 4 unidades
Blueberry Super Jumbo – 125 g
Nectarina do Chile – 500 g
Ameixa da Espanha – 500 g',
'imagens/kit_selecao_importada.jpg', NULL, NULL, 48, 'kit'
),
(
'kit_gourmet_berries', 'Gourmet Berries',
'Framboesa Berry Good – 80 g
Amora Berry Good – 80 g
Cereja do Chile – 1 pacote
Blueberry Super Jumbo – 125 g',
'imagens/kit_gourmet_berries.jpg', NULL, 9, 49, 'kit'
),
(
'kit_experiencia_exotica', 'Experiência Exótica',
'Pitaya colombiana – 2 unidades
Kiwi Gold Zespri – 4 unidades
Lichia – 450 g
Romã da Espanha – 1 unidade',
'imagens/kit_experiencia_exotica.jpg', NULL, NULL, 50, 'kit'
),
(
'kit_premium_exclusivo', 'Premium Exclusivo',
'Tâmara Medjoul Jumbo – 200 g
Nozes – 350 g
Mel Rei – 275 g
Cereja do Chile – 1 pacote
Blueberry Super Jumbo – 125 g',
'imagens/kit_premium_exclusivo.jpg', NULL, NULL, 51, 'kit'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO opcoes
(produto_id, rotulo, preco_centavos, imagem, ordem)
VALUES
('kit_essencial_do_dia',        '1 kit',  6593, NULL, 0),
('kit_familia_em_casa',         '1 kit',  7296, NULL, 0),
('kit_tropical_refrescante',    '1 kit',  7494, NULL, 0),
('kit_selecao_de_frutas_finas', '1 kit',  7295, NULL, 0),
('kit_selecao_exotica',         '1 kit',  8696, NULL, 0),
('kit_selecao_importada',       '1 kit',  8496, NULL, 0),
('kit_gourmet_berries',         '1 kit',  9896, NULL, 0),
('kit_experiencia_exotica',     '1 kit', 12596, NULL, 0),
('kit_premium_exclusivo',       '1 kit', 10695, NULL, 0)
ON CONFLICT (produto_id, ordem) DO NOTHING;


-- =====================================================
-- 3) "MAIS VENDIDOS" DA PÁGINA INICIAL
--    Somente estas 8 frutas (na ordem pedida) + os 2 kits acima (posições 8 e 9).
--    nome_destaque = nome curto mostrado no card da página inicial.
--    As frutas que estavam em destaque e não estão na lista saem da seção (continuam em Produtos).
-- =====================================================
UPDATE produtos SET destaque_ordem = NULL WHERE categoria = 'fruta';

UPDATE produtos SET nome_destaque = 'Melão',                 destaque_ordem = 0 WHERE id = 'melao';
UPDATE produtos SET nome_destaque = 'Morango',               destaque_ordem = 1 WHERE id = 'morango';
UPDATE produtos SET nome_destaque = 'Abacaxi',               destaque_ordem = 2 WHERE id = 'abacaxi';
UPDATE produtos SET nome_destaque = 'Uva Vitória',           destaque_ordem = 3 WHERE id = 'uva_vitoria';
UPDATE produtos SET nome_destaque = 'Uva Verde Gota de Mel', destaque_ordem = 4 WHERE id = 'uva_gota_mel';
UPDATE produtos SET nome_destaque = 'Manga',                 destaque_ordem = 5 WHERE id = 'manga';
UPDATE produtos SET nome_destaque = 'Cereja',                destaque_ordem = 6 WHERE id = 'Cereja';
UPDATE produtos SET nome_destaque = 'Ameixa',                destaque_ordem = 7 WHERE id = 'Ameixa da Espanha ';
