import type { Alimento } from '../dominio/tipos.ts';

/*
 * Valores por 100 g (ou 100 ml), conferidos na fonte em 23/12/2026.
 *
 * TACO: Tabela Brasileira de Composição de Alimentos, 4ª edição, UNICAMP, 2011. O número é o do alimento
 * na tabela. Onde a TACO não tem o item, USDA FoodData Central (SR Legacy); o número é o FDC ID,
 * que abre em https://fdc.nal.usda.gov/food-details/NÚMERO/nutrients
 *
 * Medida caseira: IBGE, "Tabela de medidas referidas para os alimentos consumidos no Brasil"
 * (POF 2008-2009). Exceções: ovo e clara usam o ovo grande do USDA (50 g e 33 g); azeite, óleo e pasta
 * de amendoim usam a porção de rótulo da Anvisa (13 ml e 15 g).
 *
 * `compra.fator` transforma o peso pronto no peso cru: matéria seca do cozido ÷ matéria seca do cru
 * para grãos e massas, proteína do pronto ÷ proteína do cru para carnes, sempre com os números da TACO
 * (macarrão, grão-de-bico e tilápia: USDA).
 *
 * Castanha-do-pará ficou fora de propósito: a porção que troca 20 g de castanhas passaria do limite
 * diário de selênio.
 */

const taco = (...n: number[]): string => `TACO 4ª ed., nº ${n.join(' e ')}`;
const usda = (n: number): string => `USDA FoodData Central, nº ${n}`;
const v = (kcal: number, proteina: number, carbo: number, gordura: number): Alimento['por100'] => ({ kcal, proteina, carbo, gordura });

/** As tabelas dão líquidos por 100 g. Aqui viram 100 ml, pela densidade, porque é assim que se mede e se compra. Óleos: meio da faixa do Codex (CXS 33 e CXS 210). */
const emMl = (por100g: Alimento['por100'], gramasPorMl: number): Alimento['por100'] => ({
  kcal: por100g.kcal * gramasPorMl,
  proteina: por100g.proteina * gramasPorMl,
  carbo: por100g.carbo * gramasPorMl,
  gordura: por100g.gordura * gramasPorMl,
});

const unidade = (gramas: number): Alimento['medida'] => ({ nome: 'unidade', plural: 'unidades', gramas });
const fatia = (gramas: number): Alimento['medida'] => ({ nome: 'fatia', plural: 'fatias', gramas });
const colher = (gramas: number): Alimento['medida'] => ({ nome: 'colher de sopa', plural: 'colheres de sopa', gramas });

type Base = Omit<Alimento, 'grupo' | 'unidadeBase' | 'equivalePor'> & Partial<Pick<Alimento, 'unidadeBase' | 'equivalePor'>>;

const grupo = (nome: Alimento['grupo'], equivalePor: Alimento['equivalePor'], itens: Base[]): Alimento[] =>
  itens.map((a) => ({ unidadeBase: 'g', equivalePor, ...a, grupo: nome }));

export const ALIMENTOS: Alimento[] = [
  ...grupo('cereais', 'kcal', [
    { id: 'arroz-branco', nome: 'Arroz branco cozido', por100: v(128, 2.5, 28.1, 0.2), fonte: taco(3), compra: { nome: 'Arroz branco cru', fator: 0.36 } },
    { id: 'arroz-integral', nome: 'Arroz integral cozido', por100: v(124, 2.6, 25.8, 1), fonte: taco(1), compra: { nome: 'Arroz integral cru', fator: 0.35 } },
    { id: 'macarrao', nome: 'Macarrão cozido, sem molho', por100: v(158, 5.8, 30.9, 0.93), fonte: usda(168928), compra: { nome: 'Macarrão seco', fator: 0.42 } },
    { id: 'batata', nome: 'Batata cozida', por100: v(52, 1.2, 11.9, 0), fonte: taco(91), compra: { nome: 'Batata', fator: 1 } },
    { id: 'batata-doce', nome: 'Batata-doce cozida', por100: v(77, 0.6, 18.4, 0.1), fonte: taco(88), compra: { nome: 'Batata-doce', fator: 1 } },
    { id: 'mandioca', nome: 'Mandioca cozida (aipim, macaxeira)', por100: v(125, 0.6, 30.1, 0.3), fonte: taco(129), compra: { nome: 'Mandioca', fator: 1.1 } },
    { id: 'cuscuz', nome: 'Cuscuz de milho pronto', por100: v(113, 2.2, 25.3, 0.7), fonte: taco(533), compra: { nome: 'Flocão de milho', fator: 0.33 } },
    { id: 'tapioca', nome: 'Tapioca pronta, com manteiga', por100: v(348, 0.1, 63.6, 10.9), fonte: taco(551), compra: { nome: 'Goma de tapioca hidratada', fator: 1 } },
    { id: 'aveia', nome: 'Aveia em flocos', por100: v(394, 13.9, 66.6, 8.5), fonte: taco(7) },
    { id: 'cereais-para-vitamina', nome: 'Cereais para vitamina (trigo, cevada e aveia)', por100: v(381, 8.9, 81.6, 2.1), fonte: taco(24) },
    { id: 'flocos-de-milho', nome: 'Cereal de milho sem açúcar', por100: v(365, 7.2, 83.8, 1), fonte: taco(25) },
    { id: 'farinha-lactea', nome: 'Farinha láctea', por100: v(415, 11.9, 77.8, 5.8), fonte: taco(36) },
  ]),
  ...grupo('paes', 'kcal', [
    { id: 'pao-frances', nome: 'Pão francês', por100: v(300, 8, 58.6, 3.1), medida: unidade(50), fonte: taco(53) },
    { id: 'pao-de-forma', nome: 'Pão de forma branco', por100: v(266, 8.85, 49.4, 3.33), medida: fatia(25), fonte: usda(174924) },
    { id: 'pao-integral', nome: 'Pão de forma integral', por100: v(253, 9.4, 49.9, 3.7), medida: fatia(25), fonte: taco(52) },
    { id: 'pao-de-queijo', nome: 'Pão de queijo assado', por100: v(363, 5.1, 34.2, 24.6), medida: unidade(20), fonte: taco(140) },
  ]),
  ...grupo('leguminosas', 'kcal', [
    { id: 'feijao-carioca', nome: 'Feijão-carioca cozido', por100: v(76, 4.8, 13.6, 0.5), fonte: taco(561), compra: { nome: 'Feijão-carioca cru', fator: 0.23 } },
    { id: 'feijao-preto', nome: 'Feijão-preto cozido', por100: v(77, 4.5, 14, 0.5), fonte: taco(567), compra: { nome: 'Feijão-preto cru', fator: 0.24 } },
    { id: 'feijao-fradinho', nome: 'Feijão-fradinho cozido (feijão-de-corda)', por100: v(78, 5.1, 13.5, 0.6), fonte: taco(563), compra: { nome: 'Feijão-fradinho cru', fator: 0.23 } },
    { id: 'lentilha', nome: 'Lentilha cozida', por100: v(93, 6.3, 16.3, 0.5), fonte: taco(577), compra: { nome: 'Lentilha crua', fator: 0.27 } },
    { id: 'grao-de-bico', nome: 'Grão-de-bico cozido', por100: v(164, 8.86, 27.4, 2.59), fonte: usda(173757), compra: { nome: 'Grão-de-bico cru', fator: 0.43 } },
  ]),
  ...grupo('carnes', 'proteina', [
    { id: 'frango-grelhado', nome: 'Peito de frango grelhado, já pronto', por100: v(159, 32, 0, 2.5), fonte: taco(410), compra: { nome: 'Peito de frango cru, sem pele', fator: 1.5 } },
    { id: 'frango-desfiado', nome: 'Peito de frango cozido e desfiado', por100: v(163, 31.5, 0, 3.2), fonte: taco(408), compra: { nome: 'Peito de frango cru, sem pele', fator: 1.5 } },
    { id: 'sobrecoxa', nome: 'Sobrecoxa de frango assada, sem pele', por100: v(233, 29.2, 0, 12), fonte: taco(413), compra: { nome: 'Sobrecoxa crua, sem osso e sem pele', fator: 1.65 } },
    { id: 'patinho', nome: 'Patinho grelhado, já pronto', por100: v(219, 35.9, 0, 7.3), fonte: taco(377), compra: { nome: 'Patinho cru, sem gordura', fator: 1.65 } },
    { id: 'coxao-mole', nome: 'Coxão mole cozido, já pronto', por100: v(219, 32.4, 0, 8.9), fonte: taco(351), compra: { nome: 'Coxão mole cru, sem gordura', fator: 1.55 } },
    { id: 'carne-moida', nome: 'Carne moída magra cozida (acém)', por100: v(212, 26.7, 0, 10.9), fonte: taco(326), compra: { nome: 'Acém moído cru', fator: 1.4 } },
    { id: 'lombo-suino', nome: 'Lombo de porco assado, já pronto', por100: v(210, 35.7, 0, 6.4), fonte: taco(432), compra: { nome: 'Lombo de porco cru', fator: 1.6 } },
    { id: 'tilapia', nome: 'Filé de tilápia grelhado, já pronto', por100: v(128, 26.2, 0, 2.65), fonte: usda(175177), compra: { nome: 'Filé de tilápia cru', fator: 1.3 } },
    { id: 'atum', nome: 'Atum em lata, escorrido', por100: v(166, 26.2, 0, 6), fonte: taco(277) },
    // A TACO só tem a sardinha em lata pesada com o óleo (nº 319).
    { id: 'sardinha', nome: 'Sardinha em lata, escorrida', por100: v(208, 24.6, 0, 11.4), fonte: usda(175139) },
  ]),
  ...grupo('ovos', 'proteina', [
    { id: 'ovo', nome: 'Ovo cozido', por100: v(146, 13.3, 0.6, 9.5), medida: unidade(50), fonte: taco(488), compra: { nome: 'Ovos', fator: 1 } },
    { id: 'clara', nome: 'Clara de ovo cozida', por100: v(59, 13.4, 0, 0.1), medida: { nome: 'clara', plural: 'claras', gramas: 33 }, fonte: taco(486), compra: { nome: 'Ovos', fator: 50 / 33 } },
  ]),
  ...grupo('laticinios', 'kcal', [
    // A TACO deixou o leite líquido em branco (nº 457 e 458, em reanálise).
    { id: 'leite-integral', nome: 'Leite integral', por100: emMl(v(61, 3.15, 4.8, 3.25), 1.03), unidadeBase: 'ml', fonte: `${usda(171265)}, a 1,03 g/ml` },
    { id: 'leite-desnatado', nome: 'Leite desnatado', por100: emMl(v(34, 3.37, 4.96, 0.08), 1.035), unidadeBase: 'ml', fonte: `${usda(171269)}, a 1,035 g/ml` },
    { id: 'leite-em-po', nome: 'Leite em pó integral', por100: v(497, 25.4, 39.2, 26.9), fonte: taco(459) },
    { id: 'iogurte-natural', nome: 'Iogurte natural integral', por100: v(51, 4.1, 1.9, 3), medida: { nome: 'pote', plural: 'potes', gramas: 170 }, fonte: taco(448) },
    { id: 'iogurte-desnatado', nome: 'Iogurte natural desnatado', por100: v(41, 3.8, 5.8, 0.3), medida: { nome: 'pote', plural: 'potes', gramas: 170 }, fonte: taco(449) },
    { id: 'queijo-minas', nome: 'Queijo minas frescal', por100: v(264, 17.4, 3.2, 20.2), fonte: taco(461) },
    { id: 'mucarela', nome: 'Muçarela', por100: v(330, 22.6, 3, 25.2), medida: fatia(20), fonte: taco(463) },
    { id: 'ricota', nome: 'Ricota', por100: v(140, 12.6, 3.8, 8.1), fonte: taco(469) },
    { id: 'requeijao', nome: 'Requeijão cremoso', por100: v(257, 9.6, 2.4, 23.4), medida: colher(30), fonte: taco(468) },
  ]),
  ...grupo('frutas', 'kcal', [
    { id: 'banana', nome: 'Banana-prata', por100: v(98, 1.3, 26, 0.1), medida: unidade(75), fonte: taco(182) },
    { id: 'banana-nanica', nome: 'Banana-nanica', por100: v(92, 1.4, 23.8, 0.1), medida: unidade(86), fonte: taco(179) },
    { id: 'maca', nome: 'Maçã com casca', por100: v(56, 0.3, 15.2, 0), medida: unidade(150), fonte: taco(222) },
    { id: 'mamao', nome: 'Mamão papaia', por100: v(40, 0.5, 10.4, 0.1), medida: { nome: 'metade', plural: 'metades', gramas: 155 }, fonte: taco(226) },
    { id: 'laranja', nome: 'Laranja-pera', por100: v(37, 1, 8.9, 0.1), medida: unidade(180), fonte: taco(214) },
    { id: 'mexerica', nome: 'Mexerica ponkan', por100: v(38, 0.8, 9.6, 0.1), medida: unidade(135), fonte: taco(251) },
    { id: 'manga', nome: 'Manga palmer', por100: v(72, 0.4, 19.4, 0.2), fonte: taco(229) },
    { id: 'abacaxi', nome: 'Abacaxi', por100: v(48, 0.9, 12.3, 0.1), medida: fatia(75), fonte: taco(164) },
    { id: 'morango', nome: 'Morango', por100: v(30, 0.9, 6.8, 0.3), fonte: taco(239) },
    { id: 'goiaba', nome: 'Goiaba vermelha com casca', por100: v(54, 1.1, 13, 0.4), medida: unidade(170), fonte: taco(200) },
    { id: 'abacate', nome: 'Abacate', por100: v(96, 1.2, 6, 8.4), medida: colher(45), fonte: taco(163) },
  ]),
  ...grupo('gorduras', 'kcal', [
    { id: 'azeite', nome: 'Azeite de oliva extravirgem', por100: emMl(v(884, 0, 0, 100), 0.913), unidadeBase: 'ml', medida: colher(13), fonte: `${taco(260)}, a 0,913 g/ml` },
    { id: 'oleo', nome: 'Óleo de soja', por100: emMl(v(884, 0, 0, 100), 0.922), unidadeBase: 'ml', medida: colher(13), fonte: `${taco(272)}, a 0,922 g/ml` },
    { id: 'manteiga', nome: 'Manteiga com sal', por100: v(726, 0.4, 0.1, 82.4), medida: { nome: 'colher de chá', plural: 'colheres de chá', gramas: 8 }, fonte: taco(261) },
  ]),
  ...grupo('oleaginosas', 'kcal', [
    { id: 'castanha-caju', nome: 'Castanha-de-caju torrada', por100: v(570, 18.5, 29.1, 46.3), fonte: taco(588) },
    { id: 'amendoim', nome: 'Amendoim torrado', por100: v(606, 22.5, 18.7, 54), fonte: taco(558) },
    { id: 'pasta-amendoim', nome: 'Pasta de amendoim sem açúcar', por100: v(598, 22.2, 22.3, 51.4), medida: colher(15), fonte: usda(172470) },
    { id: 'amendoa', nome: 'Amêndoa torrada', por100: v(581, 18.6, 29.5, 47.3), fonte: taco(587) },
    { id: 'nozes', nome: 'Nozes', por100: v(620, 14, 18.4, 59.4), fonte: taco(597) },
  ]),
  ...grupo('verduras', 'kcal', [
    // Média simples das duas linhas: metade alface crespa, metade tomate.
    { id: 'salada', nome: 'Salada de alface e tomate, sem tempero', por100: v(13, 1.2, 2.4, 0.2), medida: { nome: 'porção', plural: 'porções', gramas: 100 }, fonte: taco(78, 157), compra: { nome: 'Alface e tomate, metade de cada', fator: 1 } },
    { id: 'alface', nome: 'Alface crespa', por100: v(11, 1.3, 1.7, 0.2), fonte: taco(78) },
    { id: 'tomate', nome: 'Tomate', por100: v(15, 1.1, 3.1, 0.2), fonte: taco(157) },
    { id: 'cenoura', nome: 'Cenoura crua', por100: v(34, 1.3, 7.7, 0.2), fonte: taco(110) },
    { id: 'beterraba', nome: 'Beterraba cozida', por100: v(32, 1.3, 7.2, 0.1), fonte: taco(97), compra: { nome: 'Beterraba', fator: 1 } },
    { id: 'brocolis', nome: 'Brócolis cozido', por100: v(25, 2.1, 4.4, 0.5), fonte: taco(100), compra: { nome: 'Brócolis', fator: 1 } },
    { id: 'couve', nome: 'Couve-manteiga crua', por100: v(27, 2.9, 4.3, 0.5), fonte: taco(115) },
    { id: 'pepino', nome: 'Pepino', por100: v(10, 0.9, 2, 0), fonte: taco(142) },
  ]),
  ...grupo('suplementos', 'proteina', [
    { id: 'whey', nome: 'Whey protein em pó', por100: v(352, 78.1, 6.25, 1.56), medida: { nome: 'dose', plural: 'doses', gramas: 30 }, fonte: usda(173180) },
  ]),
];

const porId = new Map(ALIMENTOS.map((a) => [a.id, a]));

export const existeAlimento = (id: string): boolean => porId.has(id);

/** Id que saiu da lista numa versão futura vira um item zerado, para o dia antigo continuar abrindo. */
export function alimentoPorId(id: string): Alimento {
  return (
    porId.get(id) ?? {
      id,
      nome: 'Alimento fora da lista',
      grupo: 'cereais',
      por100: v(0, 0, 0, 0),
      unidadeBase: 'g',
      fonte: 'Sem dados',
      equivalePor: 'kcal',
    }
  );
}

/** Alimentos que ocupam o mesmo lugar na refeição. Um alimento pode estar em mais de uma família. */
export const FAMILIAS_DE_TROCA: readonly (readonly string[])[] = [
  // acompanhamento do almoço e do jantar
  ['arroz-branco', 'arroz-integral', 'macarrao', 'batata', 'batata-doce', 'mandioca', 'cuscuz'],
  // pão do café
  ['pao-frances', 'pao-de-forma', 'pao-integral', 'pao-de-queijo', 'tapioca', 'cuscuz', 'batata-doce', 'mandioca'],
  // flocos da vitamina e da ceia
  ['aveia', 'cereais-para-vitamina', 'flocos-de-milho', 'farinha-lactea'],
  ['feijao-carioca', 'feijao-preto', 'feijao-fradinho', 'lentilha', 'grao-de-bico'],
  // proteína do café
  ['ovo', 'clara', 'queijo-minas', 'mucarela', 'ricota', 'frango-desfiado', 'atum', 'sardinha'],
  // prato principal
  ['frango-grelhado', 'frango-desfiado', 'sobrecoxa', 'patinho', 'coxao-mole', 'carne-moida', 'lombo-suino', 'tilapia', 'atum', 'sardinha', 'ovo'],
  ['leite-integral', 'leite-desnatado', 'leite-em-po', 'iogurte-natural', 'iogurte-desnatado'],
  ['queijo-minas', 'mucarela', 'ricota', 'requeijao', 'iogurte-natural', 'iogurte-desnatado'],
  ['banana', 'banana-nanica', 'maca', 'mamao', 'laranja', 'mexerica', 'manga', 'abacaxi', 'morango', 'goiaba', 'abacate'],
  ['azeite', 'oleo', 'manteiga', 'abacate'],
  ['castanha-caju', 'amendoim', 'pasta-amendoim', 'amendoa', 'nozes'],
  ['salada', 'alface', 'tomate', 'cenoura', 'beterraba', 'brocolis', 'couve', 'pepino'],
  ['whey', 'leite-em-po'],
];
