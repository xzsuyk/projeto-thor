/**
 * Esqueleto do manequim em pose de repouso (metros, Y para cima, frente = +Z, esquerda = +X).
 * Os ossos são "planos": cada um tem posição e rotação no espaço do manequim, e em repouso toda
 * rotação é identidade. O gerador da malha e o app leem as mesmas medidas daqui.
 */

export type V3 = readonly [number, number, number];
export type Lado = 'E' | 'D';

/** Altura descalço: 1,81 m. */
export const ALTURA = 1.81;
/** O solado do tênis levanta o corpo inteiro. */
export const SOLA = 0.024;

const soma = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const ponto = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norma = (a: V3): V3 => {
  const n = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / n, a[1] / n, a[2] / n];
};
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Tira de b a parte paralela a a (unitário) e normaliza. */
const orto = (a: V3, b: V3): V3 => norma(soma(b, a, -ponto(a, b)));
const direcao = (a: V3, b: V3): V3 => norma(soma(b, a, -1));
const distancia = (a: V3, b: V3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

const j = (x: number, y: number, z: number): V3 => [x, y + SOLA, z];

/** Articulações do tronco e do lado esquerdo, medidas na malha. O direito é o espelho em X. */
export const JUNTA = {
  quadril: j(0, 0.955, -0.004),
  lombar: j(0, 1.055, -0.018),
  torax: j(0, 1.185, -0.034),
  peito: j(0, 1.33, -0.05),
  pescoco: j(0, 1.507, -0.034),
  cabeca: j(0, 1.645, 0.022),
  clavicula: j(0.022, 1.458, 0.045),
  ombro: j(0.188, 1.443, -0.004),
  cotovelo: j(0.315, 1.171, -0.002),
  punho: j(0.4025, 0.95, 0.068),
  coxa: j(0.092, 0.93, -0.002),
  joelho: j(0.148, 0.492, -0.012),
  tornozelo: j(0.186, 0.082, -0.045),
} as const satisfies Record<string, V3>;

export const COMPRIMENTO = {
  braco: distancia(JUNTA.ombro, JUNTA.cotovelo),
  antebraco: distancia(JUNTA.cotovelo, JUNTA.punho),
  coxa: distancia(JUNTA.coxa, JUNTA.joelho),
  canela: distancia(JUNTA.joelho, JUNTA.tornozelo),
} as const;

/** Pé em repouso: a ponta abre um pouco para fora. */
const ABERTURA_PE = (17 * Math.PI) / 180;
const PE_FRENTE: V3 = [Math.sin(ABERTURA_PE), 0, Math.cos(ABERTURA_PE)];

/** Medidas do pé calçado, a partir da projeção do tornozelo no chão, ao longo da direção do pé. */
export const PE = {
  frente: PE_FRENTE,
  /** Do tornozelo ao chão, com o tênis. */
  alturaTornozelo: JUNTA.tornozelo[1],
  calcanhar: -0.082,
  ponta: 0.222,
  /** Onde os dedos dobram. */
  bola: 0.136,
  alturaBola: 0.03,
  meiaLargura: 0.05,
} as const;

export const espelhar = (p: V3, lado: Lado): V3 => (lado === 'E' ? p : [-p[0], p[1], p[2]]);

const TRONCO = ['quadril', 'lombar', 'torax', 'peito', 'pescoco', 'cabeca'] as const;
const LATERAIS = [
  'clavicula',
  'ombroMeio',
  'bracoA',
  'bracoM',
  'bracoB',
  'cotoveloMeio',
  'antebracoA',
  'antebracoM',
  'antebracoB',
  'mao',
  'quadrilMeio',
  'coxaA',
  'coxaB',
  'joelhoMeio',
  'canela',
  'pe',
  'dedos',
] as const;

export type OssoTronco = (typeof TRONCO)[number];
export type OssoLateral = (typeof LATERAIS)[number];
export type Osso = OssoTronco | `${OssoLateral}${Lado}`;

export const OSSOS: Osso[] = [
  ...TRONCO,
  ...LATERAIS.map((n) => `${n}E` as const),
  ...LATERAIS.map((n) => `${n}D` as const),
];

export const INDICE_OSSO = Object.fromEntries(OSSOS.map((n, i) => [n, i])) as Record<Osso, number>;

/** Ponto em torno do qual cada osso gira, em repouso. */
const PIVO: Record<OssoTronco | OssoLateral, V3> = {
  quadril: JUNTA.quadril,
  lombar: JUNTA.lombar,
  torax: JUNTA.torax,
  peito: JUNTA.peito,
  pescoco: JUNTA.pescoco,
  cabeca: JUNTA.cabeca,
  clavicula: JUNTA.clavicula,
  ombroMeio: JUNTA.ombro,
  bracoA: JUNTA.ombro,
  bracoM: JUNTA.ombro,
  bracoB: JUNTA.ombro,
  cotoveloMeio: JUNTA.cotovelo,
  antebracoA: JUNTA.cotovelo,
  antebracoM: JUNTA.cotovelo,
  antebracoB: JUNTA.cotovelo,
  mao: JUNTA.punho,
  quadrilMeio: JUNTA.coxa,
  coxaA: JUNTA.coxa,
  coxaB: JUNTA.coxa,
  joelhoMeio: JUNTA.joelho,
  canela: JUNTA.joelho,
  pe: JUNTA.tornozelo,
  dedos: soma([JUNTA.tornozelo[0], PE.alturaBola, JUNTA.tornozelo[2]], PE_FRENTE, PE.bola),
};

export const pivoDe = (osso: Osso): V3 => {
  if (osso in PIVO) return PIVO[osso as OssoTronco];
  const lado = osso.slice(-1) as Lado;
  return espelhar(PIVO[osso.slice(0, -1) as OssoLateral], lado);
};

/**
 * Referenciais de repouso dos membros, lado esquerdo.
 * eixo: do começo ao fim do segmento. dobra: para onde a ponta vai quando a articulação dobra.
 * No repouso cotovelo e joelho já estão um pouco dobrados, e é daí que sai o plano da dobra.
 */
export const MEMBRO = (() => {
  const braco = direcao(JUNTA.ombro, JUNTA.cotovelo);
  const antebraco = direcao(JUNTA.cotovelo, JUNTA.punho);
  const coxa = direcao(JUNTA.coxa, JUNTA.joelho);
  const canela = direcao(JUNTA.joelho, JUNTA.tornozelo);
  // O joelho dobra no plano que passa pela direção do pé.
  const tras: V3 = [-Math.sin(ABERTURA_PE * 0.6), 0, -Math.cos(ABERTURA_PE * 0.6)];
  return {
    braco: { eixo: braco, dobra: orto(braco, antebraco) },
    antebraco: { eixo: antebraco, dobra: orto(antebraco, soma(antebraco, braco, -1)) },
    coxa: { eixo: coxa, dobra: orto(coxa, tras) },
    canela: { eixo: canela, dobra: orto(canela, tras) },
  };
})();

/**
 * Mão em repouso, lado esquerdo.
 * dedos: do punho aos nós dos dedos. polegar: eixo da pegada, do dedo mínimo ao polegar.
 * palma: para fora da palma. Valores medidos na malha pelos nós dos dedos.
 */
export const MAO = (() => {
  const no = { minimo: j(0.4399, 0.8475, 0.0708), indicador: j(0.4395, 0.8681, 0.1393) } as const;
  const meio: V3 = [(no.minimo[0] + no.indicador[0]) / 2, (no.minimo[1] + no.indicador[1]) / 2, (no.minimo[2] + no.indicador[2]) / 2];
  const dedos = direcao(JUNTA.punho, meio);
  const polegar = orto(dedos, direcao(no.minimo, no.indicador));
  const palma = cruz(dedos, polegar);
  return {
    dedos,
    polegar,
    palma: palma[0] < 0 ? palma : ([-palma[0], -palma[1], -palma[2]] as V3),
    /** Centro da barra dentro da mão fechada, medido do punho. */
    pegada: { dedos: 0.087, palma: 0.0345 },
    /** Raio de barra para o qual a mão foi fechada. */
    raio: 0.0145,
  };
})();
