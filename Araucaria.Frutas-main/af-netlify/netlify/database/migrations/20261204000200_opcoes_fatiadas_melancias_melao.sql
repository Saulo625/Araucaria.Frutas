-- =====================================================
-- NOVAS OPÇÕES DE COMPRA: Melancia Vermelha, Melancia Amarela e Melão
-- As 2 opções que já existiam (ordem 0 = "1 unidade" e ordem 1 = "1/2 unidade") NÃO são alteradas.
-- Ficam 4 opções em cada um, nesta ordem:
--   0 = 1 unidade            (já existia)
--   1 = 1/2 unidade          (já existia)
--   2 = 1 unidade (fatiado)  (nova)
--   3 = 1/2 unidade (fatiada) (nova)
-- Preços informados pelo responsável.
-- =====================================================
INSERT INTO opcoes
(produto_id, rotulo, preco_centavos, imagem, ordem)
VALUES
('melancia',        '1 unidade (fatiado)',    2699, NULL, 2),
('melancia',        '1/2 unidade (fatiada)',  1445, NULL, 3),
('MelanciaAmarela', '1 unidade (fatiado)',    4199, NULL, 2),
('MelanciaAmarela', '1/2 unidade (fatiada)',  2200, NULL, 3),
('melao',           '1 unidade (fatiado)',    1999, NULL, 2),
('melao',           '1/2 unidade (fatiada)',  1100, NULL, 3)
ON CONFLICT (produto_id, ordem) DO NOTHING;
