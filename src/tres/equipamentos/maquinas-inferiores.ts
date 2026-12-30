/** Máquinas de perna, panturrilha, abdominal e banco romano. Medidas reais em metros. */
import { Group } from 'three';
import type { V3 } from '../esqueleto.ts';
import { Cabo, Montagem, Pilha } from '../kit.ts';
import { RAIO_BARRA, carregar } from './livres.ts';

const RAD = Math.PI / 180;
const sen = (g: number): number => Math.sin(g * RAD);
const cos = (g: number): number => Math.cos(g * RAD);
const LADOS = [-1, 1] as const;

/* ------------------------------------------------------------------ *
 * Peças comuns
 * ------------------------------------------------------------------ */

/** Superfície do encosto: s sobe pelas costas a partir da pelve, d é a altura acima da almofada. */
export const encostoDe =
  (pelve: V3, graus: number, folga = 0.123) =>
  (s: number, d = 0): V3 => [0, pelve[1] + sen(graus) * s + cos(graus) * (d - folga), pelve[2] - cos(graus) * s + sen(graus) * (d - folga)];

/** Superfície do assento: s vai para a frente a partir da pelve, d é a altura acima da almofada. */
export const assentoDe =
  (pelve: V3, graus: number, folga = 0.136) =>
  (s: number, d = 0): V3 => [0, pelve[1] + sen(graus) * s + cos(graus) * (d - folga), pelve[2] + cos(graus) * s - sen(graus) * (d - folga)];

/** Pino de regulagem com bolinha, saindo na direção dada. */
function pino(m: Montagem, p: V3, dir: V3, comp = 0.055): void {
  const q: V3 = [p[0] + dir[0] * comp, p[1] + dir[1] * comp, p[2] + dir[2] * comp];
  m.tubo('detalhe', p, q, 0.009);
  m.esfera('detalhe', q, 0.019);
}

/** Pé de borracha embaixo de uma travessa. */
const sapata = (m: Montagem, p: V3, tam: V3): void => void m.caixa('borracha', [p[0], tam[1] / 2, p[2]], tam);

interface TorreDePlacas {
  /** Gira o came e sobe as placas. `rad` = quanto o braço já girou desde o começo. */
  girar(rad: number): void;
}

/**
 * Torre de placas ao lado direito do atleta (-X), com as placas viradas para ele, e o came no eixo do braço.
 * `eixo` é o centro do came. `lado` diz de que lado do eixo (em Z) o cabo sobe: 1 = frente, -1 = trás.
 */
function torreComCame(pai: Group, o: { eixo: V3; lado: 1 | -1; x?: number; raio?: number; usadas?: number; altura?: number }): TorreDePlacas {
  const x = o.x ?? -0.84;
  const R = o.raio ?? 0.105;
  const H = o.altura ?? 1.5;
  const [xc, ey, ez] = o.eixo;
  const z = ez + o.lado * R;
  const m = new Montagem('torre');
  m.caixa('aco', [x - 0.03, 0.035, z], [0.3, 0.07, 0.5], { canto: 0.014 });
  for (const s of LADOS) m.caixa('acoClaro', [x - 0.03, H / 2 + 0.03, z + s * 0.205], [0.2, H - 0.02, 0.05], { canto: 0.02 });
  m.caixa('ferro', [x - 0.128, H / 2 + 0.03, z], [0.012, H - 0.06, 0.37]);
  m.caixa('aco', [x - 0.03, H + 0.045, z], [0.25, 0.09, 0.49], { canto: 0.035 });
  m.caixa('ferro', [x + 0.066, H - 0.09, z], [0.012, 0.18, 0.37]);
  m.caixa('acoClaro', [x + 0.073, H - 0.09, z], [0.004, 0.09, 0.2], { fantasma: true });
  // Roldanas: em cima das placas, embaixo da torre e embaixo do came.
  const yb = 0.045;
  const yt = H - 0.24;
  m.polia([x - 0.045, yt, z], [0, 0, 1], 0.045);
  m.polia([x - 0.045, yb + 0.045, z], [0, 0, 1], 0.045);
  m.polia([xc - 0.045, yb + 0.045, z], [0, 0, 1], 0.045);
  for (const s of LADOS) m.caixa('aco', [xc - 0.05, 0.055, z + s * 0.02], [0.075, 0.09, 0.006]);
  m.perfil('aco', [x + 0.1, 0.03, z], [xc - 0.09, 0.03, z], 0.07, 0.06);
  pai.add(m.fechar());
  const pilha = new Pilha({ base: [x, 0.07, z], placas: 14, usadas: o.usadas ?? 6, altura: yt - 0.02, vira: 90, larg: 0.3 });
  pai.add(pilha);
  const c = new Montagem('came', false);
  c.torno('acoClaro', [0, 0, 0], [1, 0, 0], [[0.02, -0.013], [R + 0.006, -0.013], [R + 0.006, -0.008], [R - 0.004, 0], [R + 0.006, 0.008], [R + 0.006, 0.013], [0.02, 0.013]], { lados: 40 });
  // Furos do ponto de partida.
  for (let k = 0; k < 7; k++) c.tubo('ferro', [-0.0136, R * 0.72 * sen(k * 26), R * 0.72 * cos(k * 26)], [0.0136, R * 0.72 * sen(k * 26), R * 0.72 * cos(k * 26)], 0.009, { fantasma: true });
  pai.add(c.fechar());
  c.position.set(xc, ey, ez);
  const cabo = new Cabo(18);
  pai.add(cabo);
  return {
    girar(rad) {
      c.rotation.x = -o.lado * rad;
      pilha.subir(R * rad);
      const p: V3[] = [pilha.ponta, [x, yt, z], [x - 0.013, yt + 0.032, z], [x - 0.045, yt + 0.045, z], [x - 0.077, yt + 0.032, z], [x - 0.09, yt, z], [x - 0.09, yb + 0.045, z], [x - 0.077, yb + 0.013, z], [x - 0.045, yb, z], [xc - 0.045, yb, z], [xc - 0.013, yb + 0.013, z], [xc, yb + 0.045, z]];
      const fim = rad + 0.35;
      for (let k = 0; k <= 5; k++) p.push([xc, ey + R * Math.sin((fim * k) / 5), ez + o.lado * R * Math.cos((fim * k) / 5)]);
      cabo.passar(p);
    },
  };
}

/** Braço com rolo, girando no joelho. Desenhado com a canela para baixo e a frente dela em +Z. */
function bracoDeRolo(pai: Group, eixo: V3, o: { x: number; r: number; fora: number; raioRolo?: number; ate?: number; came: number }): Montagem {
  const b = new Montagem('braco-rolo', false, ['aco', 'acoClaro']);
  const s = Math.sign(o.fora);
  // Eixo, braço regulável e haste do rolo.
  b.tubo('cromo', [o.came + 0.02, 0, 0], [o.x + 0.03, 0, 0], 0.017, { fantasma: true });
  b.torno('acoClaro', [o.x, 0, 0], [1, 0, 0], [[0.0001, -0.032], [0.045, -0.032], [0.05, -0.026], [0.05, 0.026], [0.045, 0.032], [0.0001, 0.032]]);
  b.perfil('aco', [o.x, 0, 0], [o.x, -o.r + 0.1, o.fora * 0.5], 0.05, 0.055);
  b.perfil('acoClaro', [o.x, -o.r + 0.13, o.fora * 0.42], [o.x, -o.r, o.fora], 0.034, 0.036);
  pino(b, [o.x, -o.r + 0.12, o.fora * 0.45 + s * 0.02], [0, 0, s], 0.05);
  const fim = o.ate ?? 0.25;
  b.tubo('cromo', [o.x, -o.r, o.fora], [fim + 0.018, -o.r, o.fora], 0.013);
  pai.add(b.fechar());
  // O rolo aparece sempre: é ele que mostra onde a perna encosta.
  const rolo = new Montagem('rolo', false);
  const R = o.raioRolo ?? 0.055;
  rolo.torno('estofado', [(o.x + 0.045 + fim) / 2, -o.r, o.fora], [1, 0, 0], perfilRolo(R, fim - o.x - 0.045), { macio: true });
  b.add(rolo.fechar());
  b.position.set(0, eixo[1], eixo[2]);
  return b;
}
/** Perfil de rolo acolchoado, com as pontas arredondadas. */
function perfilRolo(r: number, comp: number): [number, number][] {
  const h = comp / 2;
  return [[0.013, -h], [r * 0.8, -h], [r * 0.95, -h + 0.006], [r, -h + 0.018], [r, h - 0.018], [r * 0.95, h - 0.006], [r * 0.8, h], [0.013, h]];
}

/** Direção da canela no plano ZY: 0 = para a frente, -90 = para baixo, 180 = para trás. Gira o braço para lá. */
const giroDaCanela = (g: number): number => -(g + 90) * RAD;

/** Alça lateral, com a manopla ao longo de Z, presa na estrutura. */
function alcaLateral(m: Montagem, s: number, p: V3, raiz: V3): void {
  m.curva('cromo', [[s * raiz[0], raiz[1], raiz[2]], [s * (p[0] - 0.02), raiz[1], raiz[2] - 0.005], [s * p[0], (raiz[1] + p[1]) / 2, p[2] - 0.105], [s * p[0], p[1], p[2] - 0.07]], 0.013);
  m.tubo('cromo', [s * p[0], p[1], p[2] - 0.075], [s * p[0], p[1], p[2] + 0.08], 0.013, { pega: true });
  m.manopla([s * p[0], p[1], p[2] - 0.065], [s * p[0], p[1], p[2] + 0.085], RAIO_BARRA + 0.0005);
}

/* ------------------------------------------------------------------ *
 * Leg press 45 graus
 * ------------------------------------------------------------------ */

export interface LegPress {
  /** Leva a plataforma até a distância `s` do quadril, medida ao longo do trilho. */
  carro(s: number): void;
}

/** Borda de baixo da plataforma, medida a partir da linha do quadril. */
export const BORDA_LEG = -0.05;

/**
 * Leg press de 45 graus. `quadril` é o ponto de onde se mede o trilho (articulação da coxa, x = 0).
 * No referencial do carrinho, y = 0 é a face da plataforma, +y aponta para o atleta e +z sobe pela plataforma.
 */
export function legPress(pai: Group, o: { pelve: V3; quadril: V3; encosto: number; limite: number; alca: V3; kgs?: readonly number[] }): LegPress {
  const GIRO = -135 * RAD;
  const d: V3 = [0, Math.SQRT1_2, Math.SQRT1_2];
  const [qy, qz] = [o.quadril[1], o.quadril[2]];
  /** Do referencial do trilho para o espaço: s ao longo do trilho, f para cima da plataforma. */
  const w = (x: number, s: number, f: number): V3 => [x, qy + (s + f) * Math.SQRT1_2, qz + (s - f) * Math.SQRT1_2];
  const X = 0.375;
  const TOPO = 1.5;
  const m = new Montagem('leg-press');
  for (const s of LADOS) {
    // Longarina, guia cromada e batentes.
    m.perfil('aco', w(s * X, -0.27, -0.2), w(s * X, TOPO, -0.2), 0.07, 0.09);
    m.tubo('cromo', w(s * X, 0.3, -0.105), w(s * X, TOPO - 0.03, -0.105), 0.017, { lados: 20 });
    for (const t of [0.31, TOPO - 0.04]) m.caixa('aco', w(s * X, t, -0.135), [0.06, 0.04, 0.12], { gira: [-135, 0, 0] });
    // Limitador de segurança, logo abaixo do fundo.
    m.tubo('detalhe', w(s * X, o.limite - 0.035, -0.105), w(s * X, o.limite - 0.012, -0.105), 0.032);
    m.tubo('borracha', w(s * X, o.limite - 0.012, -0.105), w(s * X, o.limite, -0.105), 0.032);
    // Coluna que sustenta o alto dos trilhos e base no chão.
    const alto = w(s * X, TOPO - 0.1, -0.24);
    m.perfil('aco', [s * X, 0.05, alto[2] + 0.02], alto, 0.07, 0.07);
    m.perfil('aco', [s * X, 0.035, -0.34], [s * X, 0.035, alto[2] + 0.08], 0.075, 0.07);
    // Trava: alavanca ao lado do assento.
    const e = w(s * (X + 0.06), 0.2, -0.2);
    m.tubo('acoClaro', [s * (X + 0.03), e[1], e[2]], [s * (X + 0.075), e[1], e[2]], 0.022);
    m.perfil('detalhe', [s * (X + 0.065), e[1], e[2]], [s * (X + 0.065), e[1] + 0.13, e[2] + 0.1], 0.014, 0.03);
    m.tubo('detalhe', [s * (X + 0.055), e[1] + 0.13, e[2] + 0.1], [s * (X + 0.15), e[1] + 0.13, e[2] + 0.1], 0.013);
    // Alça ao lado do quadril.
    const a = o.alca;
    m.curva('cromo', [[s * X, a[1] - 0.2, a[2] - 0.02], [s * a[0], a[1] - 0.14, a[2] - 0.05], [s * a[0], a[1] - 0.055, a[2] - 0.028]], 0.014);
    m.tubo('cromo', [s * a[0], a[1] - 0.06, a[2] - 0.03], [s * a[0], a[1] + 0.07, a[2] + 0.035], 0.0135, { pega: true });
    m.manopla([s * a[0], a[1] - 0.055, a[2] - 0.0275], [s * a[0], a[1] + 0.075, a[2] + 0.0375]);
  }
  const alto = w(0, TOPO - 0.03, -0.2);
  m.perfil('aco', [-X, alto[1], alto[2]], [X, alto[1], alto[2]], 0.07, 0.07);
  m.perfil('aco', [-X, 0.035, alto[2] + 0.03], [X, 0.035, alto[2] + 0.03], 0.07, 0.07);
  m.perfil('aco', [-X, 0.035, -0.3], [X, 0.035, -0.3], 0.07, 0.07);
  m.perfil('aco', [-X, 0.035, 0.18], [X, 0.035, 0.18], 0.07, 0.07);
  // Assento e encosto regulável.
  const g = o.encosto;
  const enc = encostoDe(o.pelve, g);
  const b = 14;
  const ass = assentoDe(o.pelve, b);
  const e = 0.075;
  m.almofada(enc(0.29, -e / 2), [0.44, e, 0.62], { gira: [g, 0, 0] });
  // Apoio da cabeça mais alto que o encosto, no calço que o prende na trave.
  m.almofada(enc(0.715, -e / 2 + 0.06), [0.32, e, 0.21], { gira: [g, 0, 0] });
  m.caixa('aco', enc(0.715, -e + 0.022), [0.1, 0.056, 0.09], { gira: [g, 0, 0] });
  m.almofada(ass(0.075, -e / 2), [0.44, e, 0.25], { gira: [-b, 0, 0] });
  m.perfil('aco', enc(0.02, -e - 0.03), enc(0.78, -e - 0.03), 0.07, 0.05);
  m.perfil('aco', [0, 0.05, -0.02], ass(0.06, -e - 0.02), 0.08, 0.08);
  m.perfil('aco', [0, 0.035, 0.18], [0, 0.035, -0.62], 0.08, 0.07);
  m.caixa('aco', [0, 0.03, -0.64], [0.5, 0.06, 0.08]);
  const apoio = enc(0.5, -e - 0.055);
  m.perfil('acoClaro', [0, 0.08, -0.5], apoio, 0.04, 0.045);
  for (let k = 0; k < 5; k++) m.tubo('ferro', [-0.041, 0.045, -0.36 - k * 0.055], [0.041, 0.045, -0.36 - k * 0.055], 0.01, { fantasma: true });
  pino(m, [0.02, 0.1, -0.5], [1, 0, 0], 0.08);
  for (const s of LADOS) sapata(m, [s * X, 0, -0.35], [0.085, 0.075, 0.03]);
  pai.add(m.fechar());

  const c = new Montagem('carrinho', false, ['aco', 'ferro', 'acoClaro', 'cromo']);
  // Plataforma com borracha estriada e moldura.
  const [f0, f1] = [BORDA_LEG, 0.38];
  c.caixa('aco', [0, -0.026, (f0 + f1) / 2], [0.64, 0.026, f1 - f0], { canto: 0.01 });
  c.caixa('borracha', [0, -0.0065, (f0 + f1) / 2], [0.6, 0.013, f1 - f0 - 0.004], { canto: 0.005 });
  for (let f = f0 + 0.05; f < f1 - 0.02; f += 0.045) c.caixa('piso', [0, 0.0002, f], [0.56, 0.0016, 0.012], { canto: 0.0006, fantasma: true });
  // Quadro que leva a plataforma até os trilhos.
  for (const s of LADOS) {
    c.perfil('aco', [s * 0.24, -0.06, 0.02], [s * 0.24, -0.06, 0.35], 0.05, 0.05);
    c.perfil('acoClaro', [s * 0.24, -0.06, 0.33], [s * 0.34, -0.36, -0.08], 0.05, 0.05);
    c.caixa('acoClaro', [s * 0.33, -0.2, -0.055], [0.05, 0.38, 0.06]);
    // Luvas em volta da guia, com rodas.
    for (const y of [-0.06, -0.34]) c.torno('acoClaro', [s * X, y, -0.105], [0, 1, 0], [[0.0185, -0.045], [0.034, -0.045], [0.034, 0.045], [0.0185, 0.045], [0.0185, -0.045]], { fantasma: true, lados: 24 });
    // Porta-anilhas.
    c.tubo('acoClaro', [s * 0.35, -0.2, -0.05], [s * 0.47, -0.2, -0.05], 0.036, { fantasma: true });
    c.tubo('cromo', [s * 0.47, -0.2, -0.05], [s * 0.76, -0.2, -0.05], 0.025, { lados: 24 });
    const n = carregar(c, o.kgs ?? [20, 20], [s * 0.472, -0.2, -0.05], [s, 0, 0]);
    c.tubo('detalhe', [s * (0.474 + n), -0.2, -0.05], [s * (0.5 + n), -0.2, -0.05], 0.034);
  }
  c.perfil('aco', [-0.34, -0.36, -0.06], [0.34, -0.36, -0.06], 0.05, 0.05);
  c.perfil('aco', [-0.34, -0.085, 0.03], [0.34, -0.085, 0.03], 0.05, 0.05);
  c.fechar();
  c.rotation.x = GIRO;
  pai.add(c);
  return { carro: (s) => void c.position.set(0, qy + d[1] * s, qz + d[2] * s) };
}

/* ------------------------------------------------------------------ *
 * Extensora e flexoras
 * ------------------------------------------------------------------ */

export interface MaquinaDeRolo {
  /** Aponta o braço para onde a canela está. `g` em graus: 0 = frente, -90 = baixo, 180 = trás. */
  canela(g: number): void;
}

export interface MedidasCadeira {
  pelve: V3;
  /** Graus do encosto e do assento em relação ao chão. */
  encosto: number;
  assento: number;
  /** Centro dos joelhos, com x = 0. */
  joelho: V3;
  /** Rolo: distância do joelho e afastamento do eixo da canela (positivo = na frente dela). */
  rolo: { r: number; fora: number };
  /** Centro da mão nas alças. */
  alca: V3;
  /** Ângulo da canela no começo. */
  inicio: number;
}

const X_BRACO = -0.315;
const X_CAME = -0.425;

/** Cadeira com braço no joelho. Serve para a extensora e, com `almofada`, para a flexora. */
function cadeira(pai: Group, nome: string, o: MedidasCadeira, extra: { almofada?: { s: number; altura: number; graus: number }; lado: 1 | -1; comprido: number }): MaquinaDeRolo {
  const [, jy, jz] = o.joelho;
  const m = new Montagem(nome);
  const enc = encostoDe(o.pelve, o.encosto);
  const ass = assentoDe(o.pelve, o.assento);
  const e = 0.08;
  const L = extra.comprido;
  m.almofada(ass(L / 2 - 0.13, -e / 2), [0.44, e, L], { gira: [-o.assento, 0, 0] });
  m.almofada(enc(0.36, -e / 2), [0.4, e, 0.62], { gira: [o.encosto, 0, 0] });
  // Trave embaixo do assento, coluna e base.
  const [a0, a1] = [ass(-0.2, -e - 0.03), ass(L - 0.2, -e - 0.03)];
  m.perfil('aco', a0, a1, 0.07, 0.06);
  const col = ass(0.1, -e - 0.03);
  m.perfil('aco', [0, 0.05, col[2] - 0.05], col, 0.08, 0.09);
  m.perfil('aco', [0, 0.035, -0.5], [0, 0.035, jz - 0.1], 0.08, 0.07);
  m.caixa('aco', [0, 0.03, -0.5], [0.5, 0.06, 0.08]);
  for (const s of LADOS) sapata(m, [s * 0.235, 0, -0.5], [0.035, 0.066, 0.086]);
  // Encosto regulável: corrediça com pino.
  const costas = enc(0.3, -e - 0.03);
  m.perfil('acoClaro', a0, [0, a0[1], costas[2] - 0.13], 0.045, 0.045);
  m.perfil('acoClaro', [0, a0[1] - 0.02, costas[2] - 0.11], costas, 0.05, 0.045);
  m.perfil('aco', [0, 0.05, costas[2] - 0.06], [0, a0[1] + 0.005, costas[2] - 0.06], 0.06, 0.07);
  pino(m, [0.02, a0[1], costas[2] + 0.02], [1, 0, 0], 0.1);
  // Mancal do braço, no lado da torre.
  m.perfil('aco', [-0.37, 0.03, jz - 0.1], [-0.37, jy + 0.02, jz], 0.045, 0.075);
  m.torno('acoClaro', [-0.376, jy, jz], [1, 0, 0], [[0.0001, -0.026], [0.05, -0.026], [0.05, 0.026], [0.0001, 0.026]]);
  m.perfil('aco', [-0.4, 0.035, jz - 0.1], [0.04, 0.035, jz - 0.1], 0.07, 0.07);
  m.perfil('aco', [-0.355, a1[1] - 0.03, a1[2] - 0.12], [0, a1[1] - 0.03, a1[2] - 0.12], 0.05, 0.05);
  m.perfil('aco', [-0.37, a1[1] - 0.03, a1[2] - 0.13], [-0.37, a1[1] - 0.03, jz - 0.03], 0.045, 0.05);
  for (const s of LADOS) alcaLateral(m, s, o.alca, [0.19, ass(0.02, -e - 0.01)[1], o.alca[2] - 0.09]);
  m.perfil('aco', [-0.2, ass(0.02, -e - 0.015)[1], o.alca[2] - 0.09], [0.2, ass(0.02, -e - 0.015)[1], o.alca[2] - 0.09], 0.04, 0.035);
  pai.add(m.fechar());

  if (extra.almofada) {
    const q = extra.almofada;
    // Almofada que segura as coxas: sempre à vista, com alavanca de altura.
    const p = new Montagem('almofada-coxa', false, [], true);
    const h = 0.085;
    const c: V3 = [0, q.altura + h / 2, q.s];
    p.almofada(c, [0.42, h, 0.15], { gira: [-q.graus, 0, 0], base: false });
    p.perfil('acoClaro', [-0.37, c[1] + h / 2 + 0.018, c[2]], [0.16, c[1] + h / 2 + 0.018, c[2]], 0.045, 0.036);
    p.perfil('acoClaro', [-0.37, jy + 0.03, jz - 0.01], [-0.37, c[1] + h / 2 + 0.035, c[2]], 0.04, 0.045);
    for (let k = 0; k < 4; k++) p.tubo('ferro', [-0.392, jy + 0.07 + k * 0.028, jz - 0.03 - k * 0.012], [-0.348, jy + 0.07 + k * 0.028, jz - 0.03 - k * 0.012], 0.006, { fantasma: true });
    pino(p, [-0.345, jy + 0.09, jz - 0.04], [1, 0, 0], 0.05);
    // Alavanca para baixar a almofada.
    p.perfil('detalhe', [0.12, c[1] + h / 2 + 0.03, c[2]], [0.12, c[1] + h / 2 + 0.13, c[2] + 0.035], 0.03, 0.016);
    p.tubo('detalhe', [0.08, c[1] + h / 2 + 0.135, c[2] + 0.037], [0.16, c[1] + h / 2 + 0.135, c[2] + 0.037], 0.013);
    pai.add(p.fechar());
  }

  const b = bracoDeRolo(pai, o.joelho, { x: X_BRACO, r: o.rolo.r, fora: o.rolo.fora, came: X_CAME });
  const t = torreComCame(pai, { eixo: [X_CAME, jy, jz], lado: extra.lado });
  return {
    canela(g) {
      b.rotation.x = giroDaCanela(g);
      t.girar(Math.abs(g - o.inicio) * RAD);
    },
  };
}

export const cadeiraExtensora = (pai: Group, o: MedidasCadeira): MaquinaDeRolo => cadeira(pai, 'cadeira-extensora', o, { lado: 1, comprido: 0.425 });
export const cadeiraFlexora = (pai: Group, o: MedidasCadeira & { almofada: { s: number; altura: number; graus: number } }): MaquinaDeRolo =>
  cadeira(pai, 'cadeira-flexora', o, { lado: -1, comprido: 0.38, almofada: o.almofada });

export interface MedidasMesa {
  joelho: V3;
  /** Quadril na mesa: ponto mais alto do estofado, com x = 0. */
  dobra: V3;
  /** Queda do estofado para os pés e para a cabeça, em graus. */
  quedaPes: number;
  quedaPeito: number;
  rolo: { r: number; fora: number };
  alca: V3;
  eixoAlca: V3;
  inicio: number;
}

/** Mesa flexora: o atleta deita de bruços com a cabeça para +Z. O estofado dobra no quadril. */
export function mesaFlexora(pai: Group, o: MedidasMesa): MaquinaDeRolo {
  const [, jy, jz] = o.joelho;
  const [, hy, hz] = o.dobra;
  const m = new Montagem('mesa-flexora');
  const e = 0.08;
  const pes = (s: number, d: number): V3 => [0, hy - sen(o.quedaPes) * s + cos(o.quedaPes) * d, hz - cos(o.quedaPes) * s - sen(o.quedaPes) * d];
  const peito = (s: number, d: number): V3 => [0, hy - sen(o.quedaPeito) * s + cos(o.quedaPeito) * d, hz + cos(o.quedaPeito) * s + sen(o.quedaPeito) * d];
  const Lp = 0.37;
  m.almofada(pes(Lp / 2 + 0.003, -e / 2), [0.42, e, Lp], { gira: [-o.quedaPes, 0, 0] });
  m.almofada(peito(0.265, -e / 2), [0.34, e, 0.52], { gira: [o.quedaPeito, 0, 0] });
  // Trave embaixo do estofado, duas colunas e base.
  m.perfil('aco', pes(Lp - 0.03, -e - 0.03), pes(-0.02, -e - 0.035), 0.07, 0.06);
  m.perfil('aco', peito(-0.02, -e - 0.035), peito(0.56, -e - 0.03), 0.07, 0.06);
  const [c1, c2] = [pes(0.13, -e - 0.04), peito(0.42, -e - 0.04)];
  m.perfil('aco', [0, 0.05, c1[2]], c1, 0.08, 0.09);
  m.perfil('aco', [0, 0.05, c2[2] - 0.05], c2, 0.07, 0.07);
  m.perfil('aco', [0, 0.035, jz + 0.08], [0, 0.035, c2[2] + 0.16], 0.08, 0.07);
  m.caixa('aco', [0, 0.03, c2[2] + 0.16], [0.5, 0.06, 0.08]);
  for (const s of LADOS) sapata(m, [s * 0.235, 0, c2[2] + 0.16], [0.035, 0.066, 0.086]);
  // Mancal do braço.
  m.perfil('aco', [-0.37, 0.03, jz + 0.14], [-0.37, jy + 0.02, jz], 0.045, 0.075);
  m.torno('acoClaro', [-0.376, jy, jz], [1, 0, 0], [[0.0001, -0.026], [0.05, -0.026], [0.05, 0.026], [0.0001, 0.026]]);
  m.perfil('aco', [-0.4, 0.035, jz + 0.14], [0.04, 0.035, jz + 0.14], 0.07, 0.07);
  m.perfil('aco', [-0.36, c1[1] - 0.14, c1[2] - 0.0], [0, c1[1] - 0.14, c1[2]], 0.05, 0.05);
  m.perfil('aco', [-0.37, c1[1] - 0.14, c1[2] + 0.02], [-0.37, c1[1] - 0.14, jz + 0.05], 0.045, 0.05);
  // Alças da frente.
  const [a, x] = [o.alca, o.eixoAlca];
  const n = Math.hypot(...x);
  const at = (s: number, k: number): V3 => [s * (a[0] + (x[0] / n) * k), a[1] + (x[1] / n) * k, a[2] + (x[2] / n) * k];
  const raiz = peito(0.5, -e - 0.04);
  for (const s of LADOS) {
    m.curva('cromo', [[0, raiz[1], raiz[2]], [s * 0.12, raiz[1] - 0.06, raiz[2] + 0.02], at(s, -0.15), at(s, -0.06)], 0.014);
    m.tubo('cromo', at(s, -0.065), at(s, 0.07), 0.0135, { pega: true });
    m.manopla(at(s, -0.06), at(s, 0.075));
  }
  pai.add(m.fechar());
  const b = bracoDeRolo(pai, o.joelho, { x: X_BRACO, r: o.rolo.r, fora: o.rolo.fora, came: X_CAME });
  const t = torreComCame(pai, { eixo: [X_CAME, jy, jz], lado: -1 });
  return {
    canela(g) {
      b.rotation.x = giroDaCanela(g);
      t.girar(Math.abs(g - o.inicio) * RAD);
    },
  };
}

/* ------------------------------------------------------------------ *
 * Hack
 * ------------------------------------------------------------------ */

export interface Hack {
  /** Sobe o carrinho `s` metros pelo trilho, a partir do fundo. */
  carro(s: number): void;
}

/**
 * Hack de 45 graus. O carrinho usa o referencial do corpo deitado no encosto: y sobe pelas costas e z sai do peito,
 * com origem na pelve. `fundo` é a pelve no ponto mais baixo. `sola` é o ponto do meio da plataforma embaixo do tornozelo.
 */
export function hack(pai: Group, o: { fundo: V3; curso: number; sola: V3; graus: number; alca: V3; kgs?: readonly number[] }): Hack {
  const GIRO = -45 * RAD;
  const C = Math.SQRT1_2;
  const [py, pz] = [o.fundo[1], o.fundo[2]];
  const w = (x: number, y: number, z: number): V3 => [x, py + C * (y + z), pz + C * (z - y)];
  const m = new Montagem('hack');
  const X = 0.36;
  const FIM = o.curso + 0.84;
  const zg = -0.255;
  const zt = -0.345;
  const pe = (py - 0.05) / C - zt > 0 ? -(py - 0.05) / C - zt : -0.3;
  const alto = w(0, FIM - 0.06, zt);
  const frente = o.sola[2] + 0.3;
  for (const s of LADOS) {
    m.perfil('aco', w(s * X, pe, zt), w(s * X, FIM, zt), 0.07, 0.09);
    m.tubo('cromo', w(s * X, -0.2, zg), w(s * X, FIM - 0.03, zg), 0.017, { lados: 20 });
    for (const t of [-0.2, FIM - 0.03]) m.caixa('aco', w(s * X, t, (zg + zt) / 2), [0.055, 0.035, 0.12], { gira: [-45, 0, 0] });
    // Limitador, logo abaixo do fundo.
    m.tubo('detalhe', w(s * X, -0.135, zg), w(s * X, -0.11, zg), 0.032);
    m.tubo('borracha', w(s * X, -0.11, zg), w(s * X, -0.098, zg), 0.032);
    // Coluna de trás e base.
    m.perfil('aco', [s * X, 0.05, alto[2]], [s * X, alto[1] - 0.03, alto[2]], 0.07, 0.07);
    m.perfil('aco', [s * X, 0.035, alto[2] - 0.1], [s * X, 0.035, frente], 0.075, 0.07);
    sapata(m, [s * X, 0, alto[2] - 0.11], [0.085, 0.075, 0.03]);
    sapata(m, [s * X, 0, frente + 0.01], [0.085, 0.075, 0.03]);
  }
  m.perfil('aco', [-X, alto[1], alto[2]], [X, alto[1], alto[2]], 0.07, 0.07);
  m.perfil('aco', [-X, 0.035, alto[2]], [X, 0.035, alto[2]], 0.07, 0.07);
  m.perfil('aco', [-X, 0.035, frente - 0.04], [X, 0.035, frente - 0.04], 0.07, 0.07);
  // Plataforma inclinada dos pés, com escoras.
  const g = o.graus;
  const pl = (x: number, s: number, d: number): V3 => [x, o.sola[1] + sen(g) * s + cos(g) * d, o.sola[2] + cos(g) * s - sen(g) * d];
  m.caixa('borracha', pl(0, 0.08, -0.007), [0.62, 0.014, 0.5], { gira: [-g, 0, 0], canto: 0.005 });
  m.caixa('aco', pl(0, 0.08, -0.03), [0.66, 0.032, 0.53], { gira: [-g, 0, 0], canto: 0.01 });
  for (let k = 0; k < 9; k++) m.caixa('piso', pl(0, -0.12 + k * 0.05, 0.0002), [0.58, 0.0016, 0.012], { gira: [-g, 0, 0], canto: 0.0006, fantasma: true });
  for (const s of LADOS) {
    m.perfil('aco', [s * 0.27, 0.05, pl(0, 0.27, -0.05)[2]], pl(s * 0.27, 0.27, -0.05), 0.05, 0.05);
    m.perfil('aco', [s * 0.27, 0.05, pl(0, -0.09, -0.05)[2]], pl(s * 0.27, -0.09, -0.05), 0.05, 0.05);
    m.perfil('aco', [s * 0.27, 0.035, pl(0, -0.09, -0.05)[2]], [s * X, 0.035, pl(0, -0.09, -0.05)[2]], 0.05, 0.05);
  }
  pai.add(m.fechar());

  const c = new Montagem('carrinho-hack', false, ['aco', 'ferro', 'acoClaro', 'cromo']);
  // Encosto comprido, apoio da cabeça e ombreiras.
  c.caixa('estofado', [0, 0.17, -0.16], [0.36, 0.7, 0.075], { canto: 0.026 });
  c.caixa('estofado', [0, 0.72, -0.103], [0.2, 0.2, 0.1], { canto: 0.026 });
  c.caixa('aco', [0, 0.72, -0.175], [0.3, 0.07, 0.05]);
  for (const s of LADOS) {
    c.caixa('estofado', [s * 0.152, 0.6, 0.0], [0.13, 0.075, 0.26], { gira: [0, 0, -s * 17], canto: 0.03 });
    c.perfil('aco', [s * 0.165, 0.648, -0.22], [s * 0.165, 0.648, 0.1], 0.05, 0.03);
    // Quadro de trás.
    c.perfil('aco', [s * 0.13, -0.16, -0.215], [s * 0.13, 0.8, -0.215], 0.05, 0.045);
    c.caixa('acoClaro', [s * X, 0.33, zg + 0.045], [0.05, 0.86, 0.03]);
    for (const y of [-0.03, 0.72]) c.torno('acoClaro', [s * X, y, zg], [0, 1, 0], [[0.0185, -0.055], [0.034, -0.055], [0.034, 0.055], [0.0185, 0.055], [0.0185, -0.055]], { fantasma: true, lados: 24 });
    // Porta-anilhas na altura dos ombros.
    c.tubo('acoClaro', [s * 0.35, 0.46, zg + 0.064], [s * 0.45, 0.46, zg + 0.064], 0.036, { fantasma: true });
    c.tubo('cromo', [s * 0.45, 0.46, zg + 0.064], [s * 0.72, 0.46, zg + 0.064], 0.025, { lados: 24 });
    const n = carregar(c, o.kgs ?? [20, 15], [s * 0.452, 0.46, zg + 0.064], [s, 0, 0]);
    c.tubo('detalhe', [s * (0.454 + n), 0.46, zg + 0.064], [s * (0.48 + n), 0.46, zg + 0.064], 0.034);
    // Alça ao lado do quadril e alavanca da trava na frente dela.
    const a = o.alca;
    c.curva('cromo', [[s * 0.13, a[1] - 0.02, -0.215], [s * (a[0] - 0.02), a[1] - 0.01, -0.2], [s * a[0], a[1], -0.13], [s * a[0], a[1], a[2] - 0.06]], 0.013);
    c.tubo('cromo', [s * a[0], a[1], a[2] - 0.065], [s * a[0], a[1], a[2] + 0.08], 0.0135, { pega: true });
    c.manopla([s * a[0], a[1], a[2] - 0.06], [s * a[0], a[1], a[2] + 0.075]);
    c.tubo('detalhe', [s * a[0], a[1], a[2] + 0.08], [s * a[0], a[1], a[2] + 0.1], 0.02);
    c.perfil('detalhe', [s * a[0], a[1], a[2] + 0.09], [s * a[0], a[1] + 0.11, a[2] + 0.12], 0.024, 0.012);
  }
  for (const y of [-0.03, 0.72]) c.perfil('aco', [-X, y, zg + 0.05], [X, y, zg + 0.05], 0.05, 0.04);
  c.fechar();
  c.rotation.x = GIRO;
  pai.add(c);
  return { carro: (s) => void c.position.set(0, py + C * s, pz - C * s) };
}

/* ------------------------------------------------------------------ *
 * Panturrilha em pé
 * ------------------------------------------------------------------ */

export interface PanturrilhaEmPe {
  /** Leva as ombreiras para a altura `y` (parte de baixo da almofada) e sobe as placas junto. */
  ombros(y: number): void;
}

/** Máquina de panturrilha em pé: torre na frente (+Z), ombreiras em braços e degrau com a borda de trás em z = 0. */
export function panturrilhaEmPe(pai: Group, o: { degrau: number; ombroZ: number; parado: number; alca: V3; eixoAlca: V3 }): PanturrilhaEmPe {
  const m = new Montagem('panturrilha-em-pe');
  const [X, zc, H] = [0.25, 0.66, 2.0];
  const h = o.degrau;
  // Torre: colunas cromadas onde corre o carrinho, cabeçote e placas no meio.
  for (const s of LADOS) {
    m.tubo('cromo', [s * X, 0.07, zc - 0.1], [s * X, H, zc - 0.1], 0.024, { lados: 24 });
    m.perfil('aco', [s * X, 0.04, zc + 0.1], [s * X, H, zc + 0.1], 0.07, 0.1);
    m.perfil('aco', [s * X, 0.035, -0.12], [s * X, 0.035, zc + 0.3], 0.075, 0.07);
    sapata(m, [s * X, 0, -0.13], [0.085, 0.075, 0.03]);
    sapata(m, [s * X, 0, zc + 0.31], [0.085, 0.075, 0.03]);
    // Batente onde o carrinho descansa.
    m.tubo('borracha', [s * X, o.parado - 0.24, zc - 0.1], [s * X, o.parado - 0.2, zc - 0.1], 0.036);
    m.caixa('aco', [s * X, o.parado - 0.22, zc], [0.05, 0.05, 0.16]);
  }
  m.caixa('aco', [0, H + 0.03, zc], [0.6, 0.1, 0.34], { canto: 0.03 });
  m.caixa('ferro', [0, H / 2, zc + 0.125], [0.44, H - 0.1, 0.012]);
  m.caixa('aco', [0, 0.035, zc], [0.5, 0.07, 0.24]);
  // Degrau com borracha estriada, preso na base.
  m.caixa('aco', [0, h / 2 - 0.008, 0.15], [0.56, h - 0.016, 0.28], { canto: 0.012 });
  m.caixa('borracha', [0, h - 0.008, 0.15], [0.57, 0.016, 0.295], { canto: 0.007 });
  for (let i = 0; i < 6; i++) m.caixa('piso', [0, h + 0.0005, 0.025 + i * 0.03], [0.52, 0.003, 0.008], { fantasma: true });
  const [zf, zb] = [zc - 0.075, zc + 0.075];
  m.polia([0, 0.12, zf + 0.04], [1, 0, 0], 0.04);
  m.polia([0, 0.12, zb - 0.04], [1, 0, 0], 0.04);
  m.polia([0, H - 0.08, zc + 0.0375], [1, 0, 0], 0.0375);
  pai.add(m.fechar());
  const pilha = new Pilha({ base: [0, 0.17, zc], placas: 18, usadas: 9, altura: H - 0.2, vira: 180, larg: 0.32 });
  pai.add(pilha);
  // Carrinho com os braços. Origem na parte de baixo das ombreiras, em cima do ombro.
  const c = new Montagem('ombreiras', false, ['aco', 'acoClaro']);
  const zg = zc - 0.1 - o.ombroZ;
  for (const s of LADOS) {
    c.torno('acoClaro', [s * X, 0.02, zg], [0, 1, 0], [[0.0255, -0.15], [0.042, -0.15], [0.042, 0.15], [0.0255, 0.15], [0.0255, -0.15]], { fantasma: true, lados: 28 });
    c.caixa('estofado', [s * 0.158, 0.043, 0.0], [0.13, 0.08, 0.24], { gira: [0, 0, -s * 15], canto: 0.032 });
    c.perfil('aco', [s * X, 0.1, zg - 0.03], [s * 0.18, 0.1, -0.1], 0.05, 0.04);
    c.perfil('aco', [s * X, -0.09, zg - 0.03], [s * 0.222, 0.085, zg * 0.55], 0.035, 0.035);
    // Pegador embaixo do braço.
    const a: V3 = [o.alca[0], o.alca[1], o.alca[2]];
    const na = Math.hypot(...o.eixoAlca);
    const at = (k: number): V3 => [s * a[0], a[1] + (o.eixoAlca[1] / na) * k, a[2] + (o.eixoAlca[2] / na) * k];
    c.curva('cromo', [[s * a[0], 0.09, a[2] - 0.06], [s * a[0], 0.02, a[2] - 0.07], at(0.09), at(0.05)], 0.0135);
    c.tubo('cromo', at(0.07), at(-0.075), 0.0135, { pega: true });
    c.manopla(at(0.06), at(-0.08));
    // Pino que regula a altura.
    pino(c, [s * (X + 0.04), 0.05, zg], [s, 0, 0], 0.05);
  }
  c.perfil('acoClaro', [-X + 0.03, -0.06, zg], [X - 0.03, -0.06, zg], 0.05, 0.04);
  pai.add(c.fechar());
  const cabo = new Cabo(12);
  pai.add(cabo);
  return {
    ombros(y) {
      c.position.set(0, y, o.ombroZ);
      pilha.subir(y - o.parado);
      cabo.passar([[0, y - 0.08, zc - 0.1], [0, 0.12, zf], [0, 0.092, zf + 0.012], [0, 0.08, zf + 0.04], [0, 0.08, zb - 0.04], [0, 0.092, zb - 0.012], [0, 0.12, zb], [0, H - 0.08, zb], [0, H - 0.0425, zc + 0.0375], [0, H - 0.08, zc], pilha.ponta]);
    },
  };
}

/* ------------------------------------------------------------------ *
 * Panturrilha sentado
 * ------------------------------------------------------------------ */

export interface PanturrilhaSentado {
  /** Leva o centro da face de baixo da almofada para `c`, inclinada `graus`. */
  almofada(c: V3, graus: number): void;
}

/** Banco solear. Assento em z = 0, eixo da alavanca em `eixo`, apoio dos pés com a borda em `borda`. */
export function panturrilhaSentado(pai: Group, o: { assento: number; eixo: V3; pivo: V3; borda: V3; kgs?: readonly number[] }): PanturrilhaSentado {
  const m = new Montagem('panturrilha-sentado');
  const h = o.assento;
  const [, ey, ez] = o.eixo;
  const [, by, bz] = o.borda;
  m.almofada([0, h - 0.035, -0.035], [0.38, 0.07, 0.38]);
  m.perfil('aco', [0, h - 0.1, -0.2], [0, h - 0.1, ez + 0.02], 0.07, 0.06);
  m.perfil('aco', [0, 0.05, -0.1], [0, h - 0.09, -0.06], 0.08, 0.09);
  m.perfil('aco', [0, 0.035, -0.3], [0, 0.035, bz + 0.5], 0.08, 0.07);
  m.caixa('aco', [0, 0.03, -0.3], [0.5, 0.06, 0.08]);
  m.caixa('aco', [0, 0.03, bz + 0.5], [0.5, 0.06, 0.08]);
  for (const s of LADOS) for (const z of [-0.3, bz + 0.5]) sapata(m, [s * 0.235, 0, z], [0.035, 0.066, 0.086]);
  // Mancal da alavanca, na ponta da trave do assento.
  for (const s of LADOS) m.caixa('acoClaro', [s * 0.033, (ey + h - 0.1) / 2, ez], [0.01, ey - h + 0.17, 0.07]);
  m.tubo('cromo', [-0.045, ey, ez], [0.045, ey, ez], 0.013, { fantasma: true });
  // Apoio dos pés.
  m.caixa('borracha', [0, by - 0.007, bz + 0.07], [0.52, 0.014, 0.14], { canto: 0.006 });
  m.caixa('aco', [0, by - 0.028, bz + 0.072], [0.54, 0.028, 0.136]);
  for (let k = 0; k < 4; k++) m.caixa('piso', [0, by + 0.0003, bz + 0.025 + k * 0.03], [0.48, 0.0016, 0.01], { canto: 0.0006, fantasma: true });
  for (const s of LADOS) m.perfil('aco', [s * 0.05, 0.05, bz + 0.09], [s * 0.05, by - 0.035, bz + 0.08], 0.05, 0.06);
  pai.add(m.fechar());

  // Alavanca: sobe entre as coxas até o eixo da almofada e segue para as anilhas.
  const hAlm = 0.085;
  const [ay, az] = [o.pivo[1], o.pivo[2]];
  const ang0 = Math.atan2(ay - ey, az - ez);
  const a = new Montagem('alavanca', false, ['ferro']);
  const [ry, rz] = [ay - ey, az - ez];
  a.perfil('aco', [0, 0, 0], [0, ry + 0.01, rz], 0.044, 0.055);
  a.perfil('aco', [0, ry + 0.012, rz - 0.03], [0, ry - 0.12, rz + 0.43], 0.05, 0.06);
  a.tubo('cromo', [-0.25, ry, rz], [0.25, ry, rz], 0.014);
  const pz = rz + 0.4;
  const pyy = ry - 0.112;
  a.tubo('acoClaro', [-0.06, pyy, pz], [0.06, pyy, pz], 0.036, { fantasma: true });
  for (const s of LADOS) {
    a.tubo('cromo', [s * 0.06, pyy, pz], [s * 0.27, pyy, pz], 0.025, { lados: 24 });
    const n = carregar(a, o.kgs ?? [15, 10], [s * 0.062, pyy, pz], [s, 0, 0]);
    a.tubo('detalhe', [s * (0.064 + n), pyy, pz], [s * (0.088 + n), pyy, pz], 0.034);
  }
  a.position.set(0, ey, ez);
  pai.add(a.fechar());
  // Trava: coluna com gancho e alavanca ao alcance das mãos.
  const t = new Montagem('trava', false, [], true);
  const zt = az + 0.12;
  const yt = ay - 0.17;
  t.perfil('acoClaro', [0, 0.06, zt + 0.02], [0, yt, zt], 0.04, 0.04);
  t.tubo('acoClaro', [-0.03, yt, zt], [0.075, yt, zt], 0.012);
  t.perfil('detalhe', [0.065, yt - 0.01, zt], [0.065, yt + 0.19, zt - 0.035], 0.014, 0.026);
  t.tubo('detalhe', [0.06, yt + 0.19, zt - 0.035], [0.13, yt + 0.19, zt - 0.035], 0.013);
  pai.add(t.fechar());
  // Almofadas, que giram no eixo de cima para acompanhar a coxa. Origem na face de baixo.
  const p = new Montagem('almofada-coxa', false, [], true);
  for (const s of LADOS) {
    p.almofada([s * 0.15, hAlm / 2, 0], [0.2, hAlm, 0.17], { base: false });
    p.caixa('acoClaro', [s * 0.15, hAlm / 2, 0.088], [0.15, 0.05, 0.012], { fantasma: true });
    for (const x of [0.09, 0.21]) p.caixa('acoClaro', [s * x, PIVO_ALMOFADA.y, 0.102], [0.01, 0.045, 0.04], { fantasma: true });
    p.tubo('detalhe', [s * 0.25, PIVO_ALMOFADA.y, PIVO_ALMOFADA.z], [s * 0.272, PIVO_ALMOFADA.y, PIVO_ALMOFADA.z], 0.022, { fantasma: true });
  }
  pai.add(p.fechar());
  return {
    almofada(c, graus) {
      p.position.set(0, c[1], c[2]);
      p.rotation.x = -graus * RAD;
      const [, y, z] = pivoDaAlmofada(c, graus);
      a.rotation.x = -(Math.atan2(y - ey, z - ez) - ang0);
    },
  };
}
/** Eixo em que a almofada das coxas gira, medido do centro da face de baixo dela: fica logo à frente da almofada. */
const PIVO_ALMOFADA = { y: 0.045, z: 0.108 };
export const pivoDaAlmofada = (c: V3, graus: number): V3 => [0, c[1] + cos(graus) * PIVO_ALMOFADA.y + sen(graus) * PIVO_ALMOFADA.z, c[2] - sen(graus) * PIVO_ALMOFADA.y + cos(graus) * PIVO_ALMOFADA.z];

/* ------------------------------------------------------------------ *
 * Abdominal
 * ------------------------------------------------------------------ */

export interface AbdominalMaquina {
  /** Desce o braço das pegadas, em graus a partir do começo. */
  braco(graus: number): void;
}

/** Cadeira abdominal com pegadas ao lado da cabeça. `eixo` fica na altura das últimas costelas; `pegada` é o centro da mão no começo. */
export function abdominalMaquina(pai: Group, o: { pelve: V3; encosto: number; eixo: V3; pegada: V3; rolo: V3; pes: V3 }): AbdominalMaquina {
  const [, ey, ez] = o.eixo;
  const m = new Montagem('abdominal-maquina');
  const enc = encostoDe(o.pelve, o.encosto, 0.116);
  const h = o.pelve[1] - 0.136;
  m.almofada([0, h - 0.035, 0.05], [0.4, 0.07, 0.4]);
  m.almofada(enc(0.21, -0.035), [0.34, 0.07, 0.34], { gira: [o.encosto, 0, 0] });
  const zc = o.pelve[2] - 0.34;
  // Coluna de trás, base e haste do assento com pino.
  m.perfil('aco', [0, 0.04, zc], [0, ey + 0.06, zc], 0.09, 0.09);
  m.perfil('aco', [0, 0.035, zc - 0.14], [0, 0.035, o.pes[2] + 0.26], 0.09, 0.07);
  m.caixa('aco', [0, 0.03, zc - 0.14], [0.5, 0.06, 0.08]);
  m.caixa('aco', [0, 0.03, o.pes[2] + 0.26], [0.5, 0.06, 0.08]);
  for (const s of LADOS) for (const z of [zc - 0.14, o.pes[2] + 0.26]) sapata(m, [s * 0.235, 0, z], [0.035, 0.066, 0.086]);
  m.perfil('aco', [0, 0.05, 0.02], [0, h - 0.19, 0.02], 0.085, 0.085);
  m.perfil('acoClaro', [0, h - 0.2, 0.02], [0, h - 0.07, 0.02], 0.06, 0.06);
  pino(m, [0.035, h - 0.22, 0.02], [1, 0, 0], 0.06);
  const costas = enc(0.21, -0.075);
  m.perfil('acoClaro', [0, costas[1], zc], costas, 0.05, 0.05);
  // Forquilha que leva o eixo aos dois lados do tronco.
  for (const s of LADOS) {
    m.curva('aco', [[0, ey - 0.02, zc], [s * 0.2, ey - 0.02, zc], [s * 0.36, ey - 0.01, zc + 0.08], [s * 0.4, ey, ez - 0.05]], 0.028);
    m.torno('acoClaro', [s * 0.4, ey, ez], [1, 0, 0], [[0.0001, -0.02], [0.05, -0.02], [0.05, 0.02], [0.0001, 0.02]]);
  }
  // Plataforma dos pés.
  m.caixa('borracha', [0, o.pes[1] - 0.007, o.pes[2] + 0.06], [0.46, 0.014, 0.34], { canto: 0.005 });
  m.caixa('aco', [0, o.pes[1] - 0.03, o.pes[2] + 0.06], [0.48, 0.032, 0.35]);
  pai.add(m.fechar());
  // Rolos que prendem os pés, sempre à vista.
  const r = new Montagem('rolo-pes', false, [], true);
  const [, ry, rz] = o.rolo;
  for (const s of LADOS) r.torno('estofado', [s * 0.14, ry, rz], [1, 0, 0], perfilRolo(0.045, 0.2), { macio: true });
  r.tubo('cromo', [-0.255, ry, rz], [0.255, ry, rz], 0.012);
  r.perfil('acoClaro', [0, 0.05, rz + 0.07], [0, ry, rz], 0.04, 0.05);
  pai.add(r.fechar());

  // Braço móvel: sobe dos dois lados e termina nas pegadas.
  const b = new Montagem('braco-abdominal', false, ['aco', 'acoClaro', 'cromo']);
  const [gx, gy, gz] = [o.pegada[0], o.pegada[1] - ey, o.pegada[2] - ez];
  const zb = gz - 0.17;
  for (const s of LADOS) {
    b.torno('acoClaro', [s * 0.355, 0, 0], [1, 0, 0], [[0.0001, -0.022], [0.045, -0.022], [0.045, 0.022], [0.0001, 0.022]]);
    b.perfil('aco', [s * 0.355, 0, 0], [s * 0.355, gy - 0.12, zb - 0.02], 0.04, 0.055);
    b.curva('acoClaro', [[s * 0.355, gy - 0.14, zb - 0.02], [s * 0.355, gy - 0.04, zb - 0.015], [s * 0.325, gy, zb], [s * (gx + 0.01), gy, zb + 0.03], [s * gx, gy, zb + 0.09]], 0.017);
    b.tubo('cromo', [s * gx, gy, zb + 0.08], [s * gx, gy, gz + 0.08], 0.0135, { pega: true });
    b.manopla([s * gx, gy, gz - 0.07], [s * gx, gy, gz + 0.085]);
  }
  // Travessa atrás da cabeça, que junta os dois braços.
  b.curva('aco', [[-0.355, gy - 0.16, zb - 0.02], [-0.25, gy - 0.16, zb - 0.16], [0, gy - 0.16, zb - 0.2], [0.25, gy - 0.16, zb - 0.16], [0.355, gy - 0.16, zb - 0.02]], 0.02);
  b.position.set(0, ey, ez);
  pai.add(b.fechar());
  const eixo = new Montagem('eixo-came', false);
  eixo.tubo('cromo', [-0.47, 0, 0], [-0.42, 0, 0], 0.017, { fantasma: true });
  eixo.position.set(0, ey, ez);
  pai.add(eixo.fechar());
  const t = torreComCame(pai, { eixo: [-0.475, ey, ez], lado: -1, usadas: 5, x: -0.86, altura: 1.55 });
  return {
    braco(g) {
      b.rotation.x = g * RAD;
      t.girar(g * RAD);
    },
  };
}

/* ------------------------------------------------------------------ *
 * Banco romano
 * ------------------------------------------------------------------ */

/**
 * Banco romano de 45 graus. `quadril` é a articulação da coxa e `perna` a direção das pernas em graus.
 * `sola` é o ponto da plataforma embaixo do tornozelo, com a inclinação `pes`. `rolo` é o centro do rolo atrás do tornozelo.
 */
export function bancoRomano(pai: Group, o: { quadril: V3; perna: number; frente: number; topo: number; sola: V3; pes: number; rolo: V3 }): Montagem {
  const g = o.perna;
  /** s sobe pela perna a partir do quadril; n sai pela frente dela. */
  const w = (x: number, s: number, n: number): V3 => [x, o.quadril[1] + sen(g) * s - cos(g) * n, o.quadril[2] + cos(g) * s + sen(g) * n];
  const m = new Montagem('banco-romano');
  const e = 0.085;
  const L = 0.27;
  const meio = -o.topo - L / 2;
  const viga = o.frente + e + 0.055;
  // Viga inclinada com escala de altura, da base até as almofadas.
  const sBase = -(o.quadril[1] - cos(g) * viga - 0.05) / sen(g);
  m.perfil('aco', w(0, sBase, viga), w(0, meio - 0.02, viga), 0.075, 0.07);
  m.perfil('acoClaro', w(0, meio - 0.1, viga), w(0, meio + 0.06, viga), 0.055, 0.05);
  for (let k = 0; k < 6; k++) m.tubo('ferro', [-0.039, w(0, meio - 0.12 - k * 0.04, viga)[1], w(0, meio - 0.12 - k * 0.04, viga)[2]], [0.039, w(0, meio - 0.12 - k * 0.04, viga)[1], w(0, meio - 0.12 - k * 0.04, viga)[2]], 0.009, { fantasma: true });
  pino(m, w(0.03, meio - 0.07, viga), [1, 0, 0], 0.075);
  m.perfil('aco', w(-0.2, meio + 0.02, o.frente + e + 0.02), w(0.2, meio + 0.02, o.frente + e + 0.02), 0.06, 0.03);
  // Apoio da frente e base.
  const f = w(0, meio - 0.06, viga);
  m.perfil('aco', [0, 0.05, f[2] + 0.06], f, 0.07, 0.07);
  const [zf, zt] = [f[2] + 0.3, o.sola[2] - 0.14];
  m.perfil('aco', [0, 0.035, zt], [0, 0.035, zf], 0.08, 0.07);
  m.caixa('aco', [0, 0.03, zf], [0.62, 0.06, 0.08]);
  m.caixa('aco', [0, 0.03, zt], [0.5, 0.06, 0.08]);
  for (const s of LADOS) {
    sapata(m, [s * 0.295, 0, zf], [0.035, 0.066, 0.086]);
    sapata(m, [s * 0.235, 0, zt], [0.035, 0.066, 0.086]);
  }
  // Plataforma dos pés: chapa antiderrapante inclinada.
  const pl = (x: number, s: number, d: number): V3 => [x, o.sola[1] - sen(o.pes) * s + cos(o.pes) * d, o.sola[2] + cos(o.pes) * s + sen(o.pes) * d];
  m.caixa('borracha', pl(0, 0.055, -0.007), [0.42, 0.014, 0.3], { gira: [o.pes, 0, 0], canto: 0.005 });
  m.caixa('aco', pl(0, 0.055, -0.024), [0.44, 0.02, 0.31], { gira: [o.pes, 0, 0] });
  for (let k = 0; k < 7; k++) m.caixa('piso', pl(0, -0.06 + k * 0.038, 0.0002), [0.39, 0.0016, 0.01], { gira: [o.pes, 0, 0], canto: 0.0006, fantasma: true });
  m.perfil('aco', [0, 0.05, pl(0, -0.05, -0.03)[2]], pl(0, -0.05, -0.03), 0.07, 0.07);
  // Alças para entrar e sair, dos lados da almofada.
  for (const s of LADOS) {
    m.curva('aco', [w(s * 0.15, meio + 0.02, o.frente + e + 0.02), w(s * 0.27, meio + 0.02, o.frente + e + 0.02), w(s * 0.32, meio + 0.07, o.frente + e - 0.01), w(s * 0.335, meio + 0.13, o.frente + e - 0.04)], 0.015);
    m.tubo('cromo', w(s * 0.335, meio + 0.12, o.frente + e - 0.035), w(s * 0.35, meio + 0.27, o.frente + e - 0.11), 0.0135);
    m.tubo('borracha', w(s * 0.336, meio + 0.13, o.frente + e - 0.04), w(s * 0.35, meio + 0.275, o.frente + e - 0.1125), 0.0165);
  }
  pai.add(m.fechar());
  // Almofadas e rolo: seguram o corpo, ficam sempre à vista.
  const a = new Montagem('almofada-quadril', false, [], true);
  for (const s of LADOS) a.caixa('estofado', w(s * 0.115, meio, o.frente + e / 2), [0.17, L, e], { gira: [90 - g, 0, 0], canto: 0.034 });
  pai.add(a.fechar());
  const r = new Montagem('rolo-tornozelo', false, [], true);
  const [, ry, rz] = o.rolo;
  for (const s of LADOS) r.torno('estofado', [s * 0.14, ry, rz], [1, 0, 0], perfilRolo(0.05, 0.2), { macio: true });
  r.tubo('cromo', [-0.255, ry, rz], [0.255, ry, rz], 0.012);
  r.perfil('acoClaro', [0, 0.05, zt + 0.02], [0, ry, rz], 0.045, 0.05);
  pai.add(r.fechar());
  return m;
}
