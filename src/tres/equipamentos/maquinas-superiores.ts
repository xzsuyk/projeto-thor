/** Máquinas de peito, costas, ombros e braços. Medidas reais em metros; o atleta senta olhando para +Z, com os ombros perto de z = 0. */
import { Group } from 'three';
import type { V3 } from '../esqueleto.ts';
import { Cabo, Montagem, Pilha } from '../kit.ts';
import type { PoseTronco } from '../pose.ts';
import { RAIO_BARRA, anilha, carregar } from './livres.ts';

const RAD = Math.PI / 180;
const LADOS = [-1, 1] as const;

/* ------------------------------------------------------------------ *
 * Peças comuns
 * ------------------------------------------------------------------ */

/** Leva um ponto (y, z) da pose em pé para o tronco reto e inclinado de quem está sentado. */
export function rente(t: PoseTronco, y: number, z: number): V3 {
  const a = (t.inclina ?? 0) * RAD;
  const [dy, dz] = [y - 0.979, z + 0.004];
  return [t.pos[0], t.pos[1] + dy * Math.cos(a) - dz * Math.sin(a), t.pos[2] + dy * Math.sin(a) + dz * Math.cos(a)];
}

/** Encosto paralelo às costas: `de` e `ate` são alturas da pose em pé, `frente` é a face que toca o corpo. */
function encosto(m: Montagem, t: PoseTronco, o: { de: number; ate: number; larg: number; frente: number; esp?: number }): void {
  const e = o.esp ?? 0.07;
  m.almofada(rente(t, (o.de + o.ate) / 2, o.frente - e / 2), [o.larg, e, o.ate - o.de], { gira: [90 + (t.inclina ?? 0), 0, 0] });
}

/** Almofada do peito: vertical, com a face para o atleta em z = `face`. */
function peitoral(m: Montagem, o: { y: number; alt: number; larg: number; face: number; esp?: number }): void {
  const e = o.esp ?? 0.07;
  m.almofada([0, o.y, o.face + e / 2], [o.larg, e, o.alt], { gira: [-90, 0, 0] });
}

/** Assento com coluna telescópica e alavanca de altura em azul-gelo. `y` é o topo da almofada. */
function assento(m: Montagem, o: { y: number; z?: number; larg?: number; prof?: number; pe?: number; lado?: number }): void {
  const z = o.z ?? 0.04;
  const [larg, prof] = [o.larg ?? 0.36, o.prof ?? 0.38];
  const p = z + (o.pe ?? 0);
  const s = o.lado ?? 1;
  m.almofada([0, o.y - 0.035, z], [larg, 0.07, prof]);
  m.perfil('aco', [0, 0.05, p], [0, o.y - 0.17, p], 0.075, 0.075);
  m.perfil('cromo', [0, o.y - 0.18, p], [0, o.y - 0.08, p], 0.052, 0.052);
  m.caixa('aco', [0, o.y - 0.085, z], [larg * 0.55, 0.02, prof * 0.7], { fantasma: true });
  // Alavanca de altura, do lado de fora da coluna.
  m.tubo('detalhe', [s * 0.036, o.y - 0.2, p], [s * 0.13, o.y - 0.185, p], 0.008);
  m.tubo('detalhe', [s * 0.12, o.y - 0.187, p], [s * 0.185, o.y - 0.177, p], 0.014);
}

/** Pino de regulagem com bola, saindo de `a` na direção `d`. */
function pino(m: Montagem, a: V3, d: V3, L = 0.05): void {
  const b: V3 = [a[0] + d[0] * L, a[1] + d[1] * L, a[2] + d[2] * L];
  m.tubo('detalhe', a, b, 0.008, { fantasma: true });
  m.esfera('detalhe', b, 0.018);
}

/** Came: disco com canal para o cabo e furos, para se ver o giro. */
function came(m: Montagem, c: V3, eixo: V3, r: number): void {
  const e = 0.014;
  m.torno('ferro', c, eixo, [[0.012, -e], [r * 0.9, -e], [r, -e * 0.8], [r * 0.93, 0], [r, e * 0.8], [r * 0.9, e], [0.012, e]], { lados: 40, fantasma: true });
  for (const s of LADOS) m.argola('acoClaro', [c[0] + eixo[0] * e * s, c[1] + eixo[1] * e * s, c[2] + eixo[2] * e * s], eixo, r * 0.78, 0.0035);
}

interface Torre {
  pilha: Pilha;
  /** Altura do topo da roldana de cima. */
  topo: number;
}

/** Torre de placas com colunas arredondadas, cabeçote com a etiqueta e fundo fechado. A frente (pino) olha para `vira` graus. */
function torre(pai: Group, o: { pos: V3; vira?: number; usadas?: number; altura?: number; placas?: number }): Torre {
  const h = o.altura ?? 1.7;
  const m = new Montagem('torre');
  for (const s of LADOS) {
    m.curva('acoClaro', [[s * 0.2, 0.02, -0.07], [s * 0.2, h * 0.5, -0.07], [s * 0.2, h - 0.12, -0.07], [s * 0.185, h - 0.02, -0.045], [s * 0.17, h, 0.02]], 0.026);
    m.curva('acoClaro', [[s * 0.2, 0.02, 0.075], [s * 0.2, h * 0.5, 0.075], [s * 0.2, h - 0.12, 0.075], [s * 0.185, h - 0.02, 0.05], [s * 0.17, h, -0.01]], 0.026);
    m.caixa('aco', [s * 0.2, h * 0.47, 0], [0.012, h * 0.88, 0.13], { fantasma: true });
  }
  m.caixa('aco', [0, 0.035, 0], [0.5, 0.07, 0.26], { canto: 0.02 });
  m.caixa('aco', [0, h - 0.005, 0], [0.4, 0.05, 0.13], { canto: 0.02 });
  m.caixa('ferro', [0, h * 0.47, -0.088], [0.38, h * 0.88, 0.01]);
  // Cabeçote com a etiqueta de instruções.
  m.caixa('ferro', [0, h - 0.11, 0.078], [0.36, 0.17, 0.014], { canto: 0.006 });
  m.caixa('acoClaro', [0, h - 0.062, 0.086], [0.3, 0.014, 0.003], { fantasma: true, canto: 0.001 });
  for (let k = 0; k < 3; k++) m.caixa('acoClaro', [-0.1 + k * 0.1, h - 0.125, 0.086], [0.07, 0.07, 0.003], { fantasma: true, canto: 0.001 });
  m.polia([0, h + 0.03, 0], [1, 0, 0], 0.05);
  const g = new Group();
  g.position.set(...o.pos);
  g.rotation.y = (o.vira ?? 0) * RAD;
  g.add(m.fechar());
  pai.add(g);
  const pilha = new Pilha({ base: [o.pos[0], 0.055, o.pos[2]], vira: o.vira, usadas: o.usadas, placas: o.placas ?? 14, altura: h - 0.09, larg: 0.27 });
  pai.add(pilha);
  return { pilha, topo: h + 0.085 };
}

/** Pé de apoio atravessado, com pontas de borracha. */
function pe(m: Montagem, z: number, larg: number): void {
  m.caixa('aco', [0, 0.03, z], [larg, 0.055, 0.07]);
  for (const s of LADOS) m.caixa('borracha', [s * larg * 0.5, 0.03, z], [0.024, 0.06, 0.076]);
}

/** Pegador de borracha com pontas cromadas. */
function pegador(m: Montagem, a: V3, b: V3): void {
  m.manopla(a, b, RAIO_BARRA + 0.0005);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const d: V3 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L];
  m.tubo('cromo', b, [b[0] + d[0] * 0.008, b[1] + d[1] * 0.008, b[2] + d[2] * 0.008], 0.018, { pega: true });
}

/* ------------------------------------------------------------------ *
 * Voador
 * ------------------------------------------------------------------ */

/** Eixos verticais acima dos ombros e raio até as pegadas. */
const VOADOR = { x: 0.2, raio: 0.56 };

export interface Voador {
  /** Gira os braços: 0 = abertos na linha dos ombros, 90 = para a frente do atleta (+Z). Devolve a pegada esquerda na altura y. */
  abrir(graus: number, y: number): V3;
}

/** `inverso`: o atleta senta de frente para o encosto, então a torre fica em +Z. */
export function voador(pai: Group, o: { assento: number; inverso?: boolean }): Voador {
  const g = new Group();
  if (o.inverso) g.rotation.y = Math.PI;
  pai.add(g);
  const m = new Montagem('voador');
  const zc = -0.265;
  const zt = -0.88;
  const TOPO = 2.03;
  assento(m, { y: o.assento, z: 0.05, larg: 0.34, prof: 0.36, lado: o.inverso ? -1 : 1 });
  m.almofada([0, 0.9, -0.16], [0.235, 0.07, 0.46], { gira: [90, 0, 0] });
  if (!o.inverso) {
    // Apoio de cabeça de encaixe.
    m.almofada([0, 1.33, -0.128], [0.2, 0.06, 0.2], { gira: [90, 0, 0] });
    m.perfil('acoClaro', [0, 1.33, -0.16], [0, 1.33, zc], 0.05, 0.035);
  }
  for (const y of [0.78, 1.02]) m.caixa('acoClaro', [0, y, -0.215], [0.06, 0.05, 0.06], { fantasma: true });
  m.perfil('aco', [0, 0.05, zc], [0, TOPO, zc], 0.07, 0.09);
  m.perfil('aco', [0, 0.035, 0.24], [0, 0.035, zt], 0.09, 0.07);
  pe(m, 0.2, 0.56);
  // Cabeçote: viga que segura os dois eixos e vai até a torre.
  m.perfil('aco', [0, TOPO, 0.06], [0, TOPO, zt], 0.09, 0.08);
  m.caixa('aco', [0, TOPO, 0], [0.6, 0.075, 0.2], { canto: 0.03 });
  for (const s of LADOS) {
    m.tubo('acoClaro', [s * VOADOR.x, TOPO - 0.05, 0], [s * VOADOR.x, TOPO + 0.055, 0], 0.045, { fantasma: true });
    pino(m, [s * 0.275, TOPO - 0.03, 0.055], [0, -1, 0], 0.065);
  }
  // Ligação da viga com o topo da torre.
  for (const s of LADOS) m.perfil('aco', [s * 0.1, 1.92, zt], [s * 0.1, TOPO, zt], 0.05, 0.05);
  m.caixa('aco', [0, TOPO, zt], [0.25, 0.08, 0.09], { canto: 0.012 });
  g.add(m.fechar());
  const t = torre(g, { pos: [0, 0, zt], usadas: 4, altura: 1.93 });
  for (const s of LADOS) {
    const r = new Montagem('roldanas');
    r.polia([s * 0.045, 1.925, zc - 0.09], [0, 1, 0], 0.035);
    r.caixa('acoClaro', [s * 0.03, 1.955, zc - 0.07], [0.07, 0.008, 0.09]);
    g.add(r.fechar());
  }
  const cabos = LADOS.map(() => {
    const c = new Cabo(6);
    g.add(c);
    return c;
  });
  const bracos = LADOS.map((s) => {
    const b = new Montagem('voador-braco', false);
    const R = VOADOR.raio;
    b.tubo('acoClaro', [0, 1.885, 0], [0, 1.975, 0], 0.036);
    came(b, [0, 1.925, 0], [0, 1, 0], 0.095);
    b.curva('acoClaro', [[0.02, 1.9, 0], [R - 0.16, 1.88, 0], [R - 0.03, 1.8, 0], [R, 1.62, 0], [R, 1.3, 0], [R, 1.13, 0]], 0.023, { tensao: 0.5 });
    b.tubo('aco', [R, 1.145, 0], [R, 1.115, 0], 0.028, { pega: true });
    pegador(b, [R, 1.12, 0], [R, 0.86, 0]);
    b.position.set(s * VOADOR.x, 0, 0);
    pai.add(b.fechar());
    return b;
  });
  let zero: number | undefined;
  return {
    abrir(graus, y) {
      const a = graus * RAD;
      bracos[1].rotation.y = -a;
      bracos[0].rotation.y = Math.PI + a;
      zero ??= a;
      t.pilha.subir(Math.abs(a - zero) * 0.13);
      LADOS.forEach((s, i) => cabos[i].passar([t.pilha.ponta, [0, t.topo - 0.02, zt], [s * 0.012, 1.925, zc - 0.09], [s * 0.105, 1.925, 0]]));
      return [VOADOR.x + VOADOR.raio * Math.cos(a), y, VOADOR.raio * Math.sin(a)];
    },
  };
}

/* ------------------------------------------------------------------ *
 * Supino
 * ------------------------------------------------------------------ */

/** Eixo baixo, embaixo do assento. Os braços sobem por fora das pernas até as pegadas. */
const SUPINO = { y: 0.14, z: 0.28, raio: 0.804, x: 0.365 };

export interface Alavanca {
  /** Gira os braços e devolve o centro da pegada esquerda. */
  girar(graus: number): V3;
}

/** Supino sentado. 0 = braço na vertical; positivo = pegadas para a frente. */
export function supinoSentado(pai: Group, t: PoseTronco, o: { assento: number }): Alavanca {
  const m = new Montagem('supino-maquina');
  const zt = -0.72;
  assento(m, { y: o.assento, z: 0.09, larg: 0.36, prof: 0.36, pe: -0.02 });
  encosto(m, t, { de: 1.0, ate: 1.58, larg: 0.27, frente: -0.143 });
  encosto(m, t, { de: 1.6, ate: 1.8, larg: 0.22, frente: -0.083 });
  m.perfil('acoClaro', rente(t, 1.7, -0.15), rente(t, 1.66, -0.235), 0.05, 0.05, { fantasma: true });
  // Coluna do encosto.
  const [a, b] = [rente(t, 1.02, -0.235), rente(t, 1.7, -0.235)];
  m.perfil('aco', [0, 0.05, a[2] + 0.06], b, 0.065, 0.075);
  for (const y of [1.12, 1.45]) m.perfil('acoClaro', rente(t, y, -0.19), rente(t, y, -0.24), 0.07, 0.05, { fantasma: true });
  m.perfil('aco', [0, 0.035, 0.36], [0, 0.035, zt], 0.09, 0.07);
  m.caixa('borracha', [0, 0.035, 0.365], [0.096, 0.076, 0.03]);
  pe(m, -0.3, 0.62);
  for (const s of LADOS) m.caixa('aco', [s * 0.05, 0.11, SUPINO.z], [0.014, 0.13, 0.1], { fantasma: true });
  pai.add(m.fechar());
  const tw = torre(pai, { pos: [0, 0, zt], usadas: 6, altura: 1.68 });
  const cabo = new Cabo(6);
  pai.add(cabo);

  const r = new Montagem('supino-braco', false);
  r.tubo('acoClaro', [-0.44, 0, 0], [0.44, 0, 0], 0.024);
  came(r, [0.085, 0, 0], [1, 0, 0], 0.075);
  for (const s of LADOS) {
    r.curva('acoClaro', [[s * 0.42, 0, 0], [s * 0.475, 0.06, 0], [s * 0.5, 0.3, 0.03], [s * 0.5, 0.6, 0.03], [s * 0.485, 0.75, 0.012], [s * 0.45, SUPINO.raio, 0]], 0.026);
    r.esfera('acoClaro', [s * 0.45, SUPINO.raio, 0], 0.026);
    r.tubo('acoClaro', [s * 0.45, SUPINO.raio, 0], [s * 0.43, SUPINO.raio, 0], 0.022, { pega: true });
    pegador(r, [s * 0.44, SUPINO.raio, 0], [s * 0.285, SUPINO.raio, 0]);
  }
  r.position.set(0, SUPINO.y, SUPINO.z);
  pai.add(r.fechar());
  let zero: number | undefined;
  return {
    girar(graus) {
      const f = graus * RAD;
      r.rotation.x = f;
      zero ??= f;
      tw.pilha.subir((f - zero) * 0.3);
      cabo.passar([tw.pilha.ponta, [0, tw.topo, zt], [0, tw.topo - 0.05, zt - 0.115], [0.02, 0.1, zt - 0.115], [0.085, 0.085, zt + 0.16], [0.085, SUPINO.y - 0.07, SUPINO.z]]);
      return [SUPINO.x, SUPINO.y + SUPINO.raio * Math.cos(f), SUPINO.z + SUPINO.raio * Math.sin(f)];
    },
  };
}

/* ------------------------------------------------------------------ *
 * Remada
 * ------------------------------------------------------------------ */

/** Um eixo baixo de cada lado, por fora dos pés. As anilhas ficam na frente do eixo e sobem quando a pegada vem para trás. */
const REMADA = { y: 0.17, z: 0.42, raio: 0.703, x: 0.27 };

/** Remada de anilhas com apoio no peito. 0 = braço na vertical; positivo = pegadas longe do corpo. */
export function remadaApoiada(pai: Group, o: { assento: number; peito: number }): Alavanca {
  const m = new Montagem('remada-maquina');
  assento(m, { y: o.assento, z: -0.01, larg: 0.34, prof: 0.34 });
  const zc = o.peito + 0.19;
  peitoral(m, { y: 0.93, alt: 0.36, larg: 0.24, face: o.peito });
  m.perfil('aco', [0, 0.05, zc], [0, 1.0, zc], 0.055, 0.07);
  // Apoio do peito desliza no tubo e trava no pino.
  m.tubo('cromo', [0, 0.95, o.peito + 0.075], [0, 0.95, zc + 0.12], 0.02);
  m.caixa('acoClaro', [0, 0.95, zc], [0.075, 0.075, 0.09]);
  pino(m, [0, 0.985, zc], [0, 1, 0], 0.05);
  m.perfil('aco', [0, 0.035, -0.2], [0, 0.035, 0.8], 0.09, 0.07);
  pe(m, -0.17, 0.5);
  pe(m, 0.76, 0.84);
  for (const s of LADOS) {
    m.perfil('aco', [s * 0.36, 0.035, 0.2], [s * 0.36, 0.035, 0.78], 0.07, 0.07);
    m.perfil('aco', [s * 0.36, 0.05, REMADA.z], [s * 0.36, REMADA.y + 0.045, REMADA.z], 0.05, 0.11);
    m.tubo('cromo', [s * 0.33, REMADA.y, REMADA.z], [s * 0.392, REMADA.y, REMADA.z], 0.028);
    m.caixa('borracha', [s * 0.36, 0.03, 0.2], [0.076, 0.062, 0.03]);
  }
  pai.add(m.fechar());
  const bracos = LADOS.map((s) => {
    const b = new Montagem('remada-braco', false, ['ferro']);
    const [R, x] = [REMADA.raio, s * 0.425];
    b.tubo('aco', [s * 0.394, 0, 0], [s * 0.456, 0, 0], 0.05);
    b.curva('acoClaro', [[x, 0, 0], [x, 0.3, -0.02], [x, R - 0.05, -0.015], [s * 0.41, R + 0.085, -0.005], [s * 0.35, R + 0.125, 0], [s * 0.29, R + 0.115, 0], [s * REMADA.x, R + 0.085, 0]], 0.024, { tensao: 0.45 });
    b.tubo('aco', [s * REMADA.x, R + 0.095, 0], [s * REMADA.x, R + 0.068, 0], 0.025, { pega: true });
    pegador(b, [s * REMADA.x, R + 0.07, 0], [s * REMADA.x, R - 0.075, 0]);
    // Haste das anilhas.
    b.curva('acoClaro', [[x, 0.02, 0.01], [x, 0.1, 0.15], [x, 0.16, 0.36]], 0.026);
    b.tubo('acoClaro', [s * 0.4, 0.16, 0.36], [s * 0.452, 0.16, 0.36], 0.036);
    b.tubo('cromo', [s * 0.45, 0.16, 0.36], [s * 0.62, 0.16, 0.36], 0.025);
    const d = carregar(b, [15, 10], [s * 0.455, 0.16, 0.36], [s, 0, 0]);
    b.tubo('detalhe', [s * (0.457 + d), 0.16, 0.36], [s * (0.48 + d), 0.16, 0.36], 0.033);
    b.position.set(0, REMADA.y, REMADA.z);
    pai.add(b.fechar());
    return b;
  });
  return {
    girar(graus) {
      const f = graus * RAD;
      for (const b of bracos) b.rotation.x = f;
      return [REMADA.x, REMADA.y + REMADA.raio * Math.cos(f), REMADA.z + REMADA.raio * Math.sin(f)];
    },
  };
}

/* ------------------------------------------------------------------ *
 * Desenvolvimento
 * ------------------------------------------------------------------ */

/** Eixo atrás da cabeça; os braços vêm para a frente por fora dos ombros. */
const DESENV = { y: 1.35, z: -0.62, raio: 0.697, x: 0.395 };

/** Desenvolvimento sentado. 0 = braço na horizontal; positivo = pegadas para cima. */
export function desenvolvimentoSentado(pai: Group, t: PoseTronco, o: { assento: number }): Alavanca {
  const m = new Montagem('desenvolvimento-maquina');
  const zt = -0.98;
  assento(m, { y: o.assento, z: 0.08, larg: 0.36, prof: 0.36, pe: -0.02 });
  encosto(m, t, { de: 1.0, ate: 1.56, larg: 0.27, frente: -0.128 });
  encosto(m, t, { de: 1.58, ate: 1.8, larg: 0.2, frente: -0.07 });
  const b = rente(t, 1.72, -0.225);
  m.perfil('aco', [0, 0.05, rente(t, 1.0, -0.225)[2] + 0.03], b, 0.065, 0.07);
  for (const y of [1.12, 1.45]) m.perfil('acoClaro', rente(t, y, -0.18), rente(t, y, -0.23), 0.07, 0.05, { fantasma: true });
  m.perfil('acoClaro', rente(t, 1.69, -0.13), rente(t, 1.69, -0.225), 0.05, 0.05, { fantasma: true });
  m.perfil('aco', [0, 0.035, 0.34], [0, 0.035, zt], 0.09, 0.07);
  m.caixa('borracha', [0, 0.035, 0.345], [0.096, 0.076, 0.03]);
  pe(m, -0.12, 0.6);
  // Duas colunas que seguram o eixo, com o came no meio.
  for (const s of LADOS) {
    m.perfil('aco', [s * 0.085, 0.04, DESENV.z], [s * 0.085, DESENV.y + 0.07, DESENV.z], 0.045, 0.09);
    m.caixa('acoClaro', [s * 0.085, DESENV.y, DESENV.z], [0.052, 0.1, 0.1], { fantasma: true });
  }
  m.caixa('aco', [0, 0.04, DESENV.z], [0.24, 0.07, 0.14]);
  m.perfil('aco', [0, 1.13, DESENV.z], [0, 1.13, rente(t, 1.5, -0.225)[2]], 0.05, 0.05);
  m.caixa('aco', [0, 1.13, DESENV.z], [0.17, 0.06, 0.06]);
  pai.add(m.fechar());
  const tw = torre(pai, { pos: [0, 0, zt], usadas: 5, altura: 1.72 });
  const cabo = new Cabo(4);
  pai.add(cabo);

  const r = new Montagem('desenvolvimento-braco', false);
  const R = DESENV.raio;
  r.tubo('cromo', [-0.3, 0, 0], [0.3, 0, 0], 0.024, { fantasma: true });
  came(r, [0, 0, 0], [1, 0, 0], 0.115);
  for (const s of LADOS) {
    r.tubo('acoClaro', [s * 0.125, 0, 0], [s * 0.3, 0, 0], 0.036);
    r.curva('acoClaro', [[s * 0.28, 0, 0], [s * 0.36, 0, 0.03], [s * 0.5, 0.015, 0.2], [s * 0.535, 0.02, 0.42], [s * 0.525, 0.01, R - 0.08], [s * 0.49, 0, R]], 0.025, { tensao: 0.5 });
    r.esfera('acoClaro', [s * 0.49, 0, R], 0.025);
    pegador(r, [s * 0.49, 0, R], [s * 0.315, 0, R]);
    // Segunda pegada: palmas viradas uma para a outra.
    r.tubo('acoClaro', [s * 0.32, 0, R - 0.005], [s * 0.3, 0, R - 0.03], 0.0165, { pega: true });
    pegador(r, [s * 0.3, 0, R - 0.025], [s * 0.3, 0, R - 0.15]);
  }
  r.position.set(0, DESENV.y, DESENV.z);
  pai.add(r.fechar());
  let zero: number | undefined;
  return {
    girar(graus) {
      const f = graus * RAD;
      r.rotation.x = -f;
      zero ??= f;
      tw.pilha.subir((f - zero) * 0.3);
      cabo.passar([tw.pilha.ponta, [0, tw.topo, zt], [0, tw.topo - 0.03, zt + 0.045], [0, DESENV.y, DESENV.z - 0.108]]);
      return [DESENV.x, DESENV.y + R * Math.sin(f), DESENV.z + R * Math.cos(f)];
    },
  };
}

/* ------------------------------------------------------------------ *
 * Puxada articulada
 * ------------------------------------------------------------------ */

/** Eixo na frente, acima dos joelhos. As anilhas ficam do outro lado e sobem quando a pegada desce. */
const PUXADA = { y: 1.42, z: 0.95, raio: 0.854, x: 0.415 };

/** Puxada de anilhas com dois braços independentes. 0 = braço na horizontal; positivo = pegadas no alto. */
export function puxadaDeAnilhas(pai: Group, o: { assento: number; rolos: V3 }): Alavanca {
  const m = new Montagem('puxada-articulada');
  assento(m, { y: o.assento, z: 0.02, larg: 0.36, prof: 0.36 });
  m.perfil('aco', [0, 0.035, -0.22], [0, 0.035, PUXADA.z + 0.1], 0.09, 0.07);
  pe(m, -0.2, 0.56);
  pe(m, PUXADA.z + 0.08, 0.96);
  // Rolos das coxas.
  const [, yr, zr] = o.rolos;
  const rolos = new Montagem('puxada-rolos', false, [], true);
  for (const s of LADOS) {
    rolos.tubo('estofado', [s * 0.04, yr, zr], [s * 0.27, yr, zr], 0.055, { lados: 28 });
    rolos.tubo('borracha', [s * 0.27, yr, zr], [s * 0.28, yr, zr], 0.045);
  }
  rolos.tubo('cromo', [-0.27, yr, zr], [0.27, yr, zr], 0.012);
  pai.add(rolos.fechar());
  const zp = zr + 0.24;
  m.perfil('acoClaro', [0, yr, zr], [0, yr + 0.03, zp], 0.04, 0.045);
  m.perfil('aco', [0, 0.06, zp], [0, yr + 0.12, zp], 0.06, 0.06);
  m.perfil('aco', [0, yr + 0.09, zp], [0, 1.12, PUXADA.z], 0.06, 0.06);
  pino(m, [0.03, yr - 0.05, zp], [1, 0, 0]);
  // Quadro da frente.
  for (const s of LADOS) {
    m.perfil('aco', [s * 0.27, 0.03, PUXADA.z], [s * 0.27, PUXADA.y + 0.09, PUXADA.z], 0.06, 0.1);
    m.tubo('cromo', [s * 0.24, PUXADA.y, PUXADA.z], [s * 0.316, PUXADA.y, PUXADA.z], 0.03);
    // Porta-anilhas embaixo.
    m.tubo('cromo', [s * 0.3, 0.5, PUXADA.z], [s * 0.46, 0.5, PUXADA.z], 0.024);
    anilha(m, 10, [s * 0.325, 0.5, PUXADA.z], [s, 0, 0]);
  }
  for (const y of [0.32, 1.12]) m.perfil('aco', [-0.27, y, PUXADA.z], [0.27, y, PUXADA.z], 0.06, 0.06);
  m.perfil('aco', [-0.27, PUXADA.y + 0.07, PUXADA.z], [0.27, PUXADA.y + 0.07, PUXADA.z], 0.05, 0.08);
  pai.add(m.fechar());
  const bracos = LADOS.map((s) => {
    const b = new Montagem('puxada-braco', false, ['ferro']);
    const R = PUXADA.raio;
    b.tubo('aco', [s * 0.318, 0, 0], [s * 0.38, 0, 0], 0.052);
    b.curva('acoClaro', [[s * 0.35, 0, 0], [s * 0.38, 0.03, -0.16], [s * 0.51, 0.06, -0.42], [s * 0.565, 0.05, -0.68], [s * 0.55, 0.02, -R + 0.05], [s * 0.52, 0, -R]], 0.026, { tensao: 0.5 });
    b.esfera('acoClaro', [s * 0.52, 0, -R], 0.026);
    pegador(b, [s * 0.525, 0, -R], [s * 0.325, 0, -R]);
    b.curva('acoClaro', [[s * 0.35, 0, 0], [s * 0.35, -0.04, 0.16], [s * 0.35, -0.1, 0.36]], 0.026);
    b.tubo('acoClaro', [s * 0.33, -0.1, 0.36], [s * 0.385, -0.1, 0.36], 0.036);
    b.tubo('cromo', [s * 0.38, -0.1, 0.36], [s * 0.55, -0.1, 0.36], 0.025);
    const d = carregar(b, [15, 10], [s * 0.388, -0.1, 0.36], [s, 0, 0]);
    b.tubo('detalhe', [s * (0.39 + d), -0.1, 0.36], [s * (0.413 + d), -0.1, 0.36], 0.033);
    b.position.set(0, PUXADA.y, PUXADA.z);
    pai.add(b.fechar());
    return b;
  });
  return {
    girar(graus) {
      const f = graus * RAD;
      for (const b of bracos) b.rotation.x = f;
      return [PUXADA.x, PUXADA.y + PUXADA.raio * Math.sin(f), PUXADA.z - PUXADA.raio * Math.cos(f)];
    },
  };
}

/* ------------------------------------------------------------------ *
 * Graviton
 * ------------------------------------------------------------------ */

/** Altura da barra e topo do apoio dos joelhos na posição mais baixa usada. */
export const GRAVITON = { barra: 2.25, apoio: 0.545, curso: 0.605 };

export interface Graviton {
  /** Leva o apoio dos joelhos até `h` metros acima do ponto mais baixo. O contrapeso desce na mesma medida. */
  subir(h: number): void;
}

/** Barra fixa com ajuda. Barra em z = 0, torre em +Z, apoio dos joelhos embaixo da barra. */
export function graviton(pai: Group): Graviton {
  const H = GRAVITON.barra;
  const m = new Montagem('graviton');
  const zc = 0.34;
  const zt = 0.62;
  for (const s of LADOS) {
    m.perfil('aco', [s * 0.34, 0.03, zc], [s * 0.34, H + 0.08, zc], 0.065, 0.085);
    m.perfil('aco', [s * 0.34, 0.035, zt + 0.12], [s * 0.34, 0.035, -0.4], 0.07, 0.07);
    m.caixa('borracha', [s * 0.34, 0.034, -0.405], [0.076, 0.072, 0.03]);
    // Trilhos do apoio.
    m.tubo('cromo', [s * 0.12, 0.3, zc], [s * 0.12, H + 0.04, zc], 0.016, { lados: 20, fantasma: true });
    // Degraus de cada lado.
    m.perfil('aco', [s * 0.36, 0.05, -0.2], [s * 0.36, 0.43, -0.2], 0.05, 0.05);
    for (const [y, z] of [[0.2, -0.27], [0.44, -0.2]] as const) {
      m.caixa('acoClaro', [s * 0.37, y, z], [0.15, 0.02, 0.24], { canto: 0.008 });
      for (let k = -2; k <= 2; k++) m.caixa('borracha', [s * 0.37, y + 0.011, z + k * 0.042], [0.13, 0.005, 0.018], { fantasma: true });
    }
    // Barras paralelas, com pegadores para subir.
    m.curva('acoClaro', [[s * 0.35, 1.3, zc], [s * 0.35, 1.3, 0.2], [s * 0.34, 1.3, 0.08]], 0.021);
    m.esfera('acoClaro', [s * 0.34, 1.3, 0.08], 0.021);
    pegador(m, [s * 0.34, 1.3, 0.09], [s * 0.34, 1.3, -0.06]);
    // Pegada larga: sai da viga, vem para o atleta e desce nas pontas.
    m.curva('acoClaro', [[s * 0.15, H + 0.06, zc - 0.02], [s * 0.16, H + 0.05, 0.14], [s * 0.18, H + 0.015, 0.03], [s * 0.23, H, 0]], 0.0165);
    m.tubo('borracha', [s * 0.225, H, 0], [s * 0.42, H, 0], RAIO_BARRA + 0.0005, { pega: true, lados: 18 });
    m.curva('borracha', [[s * 0.415, H, 0], [s * 0.45, H - 0.004, 0], [s * 0.6, H - 0.07, -0.02]], RAIO_BARRA + 0.0005, { pega: true });
    m.esfera('borracha', [s * 0.6, H - 0.07, -0.02], 0.0185);
    // Pegada fechada, palmas viradas uma para a outra.
    m.tubo('acoClaro', [s * 0.09, H + 0.09, zc - 0.03], [s * 0.09, H + 0.13, 0.22], 0.0165);
    pegador(m, [s * 0.09, H + 0.128, 0.23], [s * 0.09, H + 0.15, 0.09]);
  }
  m.perfil('aco', [-0.34, H + 0.08, zc], [0.34, H + 0.08, zc], 0.07, 0.08);
  m.caixa('aco', [0, 0.3, zc], [0.62, 0.05, 0.05]);
  m.perfil('aco', [-0.34, 0.035, zt], [0.34, 0.035, zt], 0.07, 0.07);
  for (const z of [zc, zt]) m.polia([0, H + 0.12, z], [1, 0, 0], 0.05);
  m.perfil('aco', [0, H + 0.08, zc], [0, H + 0.08, zt + 0.02], 0.09, 0.05);
  m.perfil('aco', [0, 1.7, zt], [0, H + 0.08, zt], 0.09, 0.05, { fantasma: true });
  pai.add(m.fechar());
  const tw = torre(pai, { pos: [0, 0, zt], vira: 180, usadas: 7, altura: 1.72 });

  // Apoio almofadado no carrinho.
  const a = new Montagem('graviton-apoio', false);
  a.almofada([0, -0.04, -0.09], [0.42, 0.08, 0.36]);
  a.caixa('aco', [0, -0.095, -0.03], [0.3, 0.025, 0.3]);
  for (const s of LADOS) {
    a.perfil('acoClaro', [s * 0.12, -0.12, -0.12], [s * 0.12, -0.12, zc - 0.03], 0.035, 0.05);
    a.tubo('acoClaro', [s * 0.12, -0.17, zc], [s * 0.12, 0.05, zc], 0.027, { fantasma: true });
    a.perfil('acoClaro', [s * 0.12, 0.03, zc - 0.03], [s * 0.12, -0.11, 0.12], 0.03, 0.03);
  }
  a.caixa('acoClaro', [0, -0.12, zc], [0.24, 0.05, 0.035], { fantasma: true });
  pai.add(a.fechar());
  const cabo = new Cabo(5);
  pai.add(cabo);
  return {
    subir(h) {
      const y = GRAVITON.apoio + h;
      a.position.y = y;
      tw.pilha.subir(GRAVITON.curso - h + 0.02);
      cabo.passar([tw.pilha.ponta, [0, H + 0.12, zt - 0.05], [0, H + 0.17, zt - 0.02], [0, H + 0.17, zc + 0.02], [0, H + 0.12, zc - 0.05], [0, y - 0.1, zc - 0.02]]);
    },
  };
}

/* ------------------------------------------------------------------ *
 * Elevação lateral
 * ------------------------------------------------------------------ */

/** Eixo na linha do ombro, de trás para a frente. */
const LATERAL = { x: 0.192, y: 1.085, mao: 0.325, cotovelo: 0.3 };

export interface MaquinaLateral {
  /** Abre as alavancas. 0 = braço na vertical, 90 = na horizontal. Devolve a pegada esquerda e a direção dela. */
  abrir(graus: number): { ponto: V3; eixo: V3 };
}

/** Elevação lateral sentado: almofadas por fora dos braços, pegadas na frente dos cotovelos. */
export function elevacaoSentada(pai: Group, t: PoseTronco, o: { assento: number }): MaquinaLateral {
  const m = new Montagem('elevacao-lateral-maquina');
  const zc = -0.36;
  const zt = -0.84;
  const TOPO = 1.66;
  assento(m, { y: o.assento, z: 0.07, larg: 0.36, prof: 0.36 });
  encosto(m, t, { de: 1.02, ate: 1.52, larg: 0.22, frente: -0.122 });
  for (const y of [0.76, 1.02]) m.perfil('acoClaro', [0, y, -0.2], [0, y, zc], 0.06, 0.045, { fantasma: true });
  m.perfil('aco', [0, 0.05, zc], [0, TOPO, zc], 0.07, 0.09);
  m.perfil('aco', [0, 0.035, 0.34], [0, 0.035, zt], 0.09, 0.07);
  m.caixa('borracha', [0, 0.035, 0.345], [0.096, 0.076, 0.03]);
  pe(m, -0.16, 0.6);
  m.perfil('aco', [0, TOPO, zc + 0.05], [0, TOPO, zt + 0.06], 0.08, 0.07);
  // Travessa com os dois mancais na altura dos ombros.
  m.perfil('aco', [-0.24, LATERAL.y, zc], [0.24, LATERAL.y, zc], 0.07, 0.08);
  for (const s of LADOS) {
    m.tubo('acoClaro', [s * LATERAL.x, LATERAL.y, zc + 0.03], [s * LATERAL.x, LATERAL.y, zc - 0.06], 0.048, { fantasma: true });
    m.polia([s * 0.087, TOPO - 0.01, zc + 0.005], [1, 0, 0], 0.045);
    m.tubo('cromo', [0, TOPO - 0.01, zc + 0.005], [s * 0.1, TOPO - 0.01, zc + 0.005], 0.01, { fantasma: true });
  }
  pai.add(m.fechar());
  const tw = torre(pai, { pos: [0, 0, zt], usadas: 4, altura: 1.62 });
  const cabos = LADOS.map(() => {
    const c = new Cabo(6);
    pai.add(c);
    return c;
  });
  const bracos = LADOS.map((s) => {
    const b = new Montagem('lateral-braco', false);
    // Desenhado com o braço para baixo; +X é o lado de fora.
    const f = (x: number, y: number, z: number): V3 => [s * x, y, z];
    b.tubo('cromo', [0, 0, zc + 0.041], [0, 0, zc + 0.135], 0.022, { fantasma: true });
    came(b, [0, 0, zc + 0.065], [0, 0, 1], 0.105);
    b.tubo('acoClaro', [0, 0, zc + 0.085], [0, 0, zc + 0.13], 0.04);
    b.curva('acoClaro', [f(0, 0, zc + 0.11), f(0.09, -0.05, zc + 0.115), f(0.145, -0.15, -0.19), f(0.158, -0.23, -0.06), f(0.158, -0.24, 0.1), f(0.13, -0.225, 0.26), f(0.07, -0.2, LATERAL.mao), f(0, -0.195, LATERAL.mao)], 0.019, { tensao: 0.45 });
    b.almofada(f(0.092, -0.235, 0.015), [0.17, 0.065, 0.17], { gira: [0, 0, s * 90] });
    b.caixa('acoClaro', f(0.142, -0.235, 0.015), [0.03, 0.09, 0.09], { fantasma: true });
    b.esfera('acoClaro', [0, -0.195, LATERAL.mao], 0.019);
    pegador(b, [0, -0.2, LATERAL.mao], [0, -0.37, LATERAL.mao]);
    b.position.set(s * LATERAL.x, LATERAL.y, 0);
    pai.add(b.fechar());
    return b;
  });
  let zero: number | undefined;
  return {
    abrir(graus) {
      const a = graus * RAD;
      LADOS.forEach((s, i) => {
        bracos[i].rotation.z = s * a;
      });
      zero ??= a;
      tw.pilha.subir((a - zero) * 0.16);
      LADOS.forEach((s, i) => cabos[i].passar([tw.pilha.ponta, [0, tw.topo, zt], [s * 0.087, TOPO + 0.035, zc - 0.01], [s * 0.087, TOPO + 0.02, zc + 0.04], [s * 0.087, LATERAL.y, zc + 0.065]]));
      const [c, sn] = [Math.cos(a), Math.sin(a)];
      return { ponto: [LATERAL.x + LATERAL.cotovelo * sn, LATERAL.y - LATERAL.cotovelo * c, LATERAL.mao], eixo: [-sn, c, 0] };
    },
  };
}

/* ------------------------------------------------------------------ *
 * Rosca Scott
 * ------------------------------------------------------------------ */

/** Eixo nos cotovelos. `raio` vai até o centro da pegada. */
export interface EixoScott {
  y: number;
  z: number;
  raio: number;
  /** Graus que o braço desce abaixo da horizontal: a inclinação da almofada. */
  queda: number;
}

/** Rosca Scott com placas. 0 = antebraço apontando para a frente; 90 = para cima. `x` é a pegada esquerda. */
export function scottSentado(pai: Group, o: { assento: number; assentoZ: number; eixo: EixoScott; x: number }): Alavanca {
  const m = new Montagem('rosca-scott-maquina');
  const { y, z, raio: R, queda } = o.eixo;
  const zt = 0.86;
  assento(m, { y: o.assento, z: o.assentoZ, larg: 0.36, prof: 0.34 });
  // Almofada: `ao` sobe pelo braço a partir do cotovelo, `fora` afasta da face.
  const q = queda * RAD;
  const naAlmofada = (ao: number, fora: number): V3 => [0, y + ao * Math.sin(q) + fora * Math.cos(q), z - ao * Math.cos(q) + fora * Math.sin(q)];
  const pad = new Montagem('scott-almofada', false, [], true);
  pad.almofada(naAlmofada(0.07, -0.115), [0.56, 0.075, 0.2], { gira: [queda, 0, 0] });
  pai.add(pad.fechar());
  const pBase = naAlmofada(0.04, -0.178);
  m.perfil('aco', [0, 0.05, pBase[2] + 0.04], [0, pBase[1] - 0.005, pBase[2]], 0.07, 0.07);
  m.caixa('aco', pBase, [0.42, 0.04, 0.12], { gira: [queda, 0, 0] });
  // Braçadeiras que levam os mancais até a linha dos cotovelos.
  for (const s of LADOS) {
    m.perfil('aco', [s * 0.18, pBase[1], pBase[2]], [s * 0.4, pBase[1], pBase[2]], 0.04, 0.05);
    m.perfil('aco', [s * 0.4, pBase[1] - 0.015, pBase[2]], [s * 0.4, y + 0.02, z], 0.03, 0.07);
    m.tubo('cromo', [s * 0.375, y, z], [s * 0.425, y, z], 0.026, { fantasma: true });
    m.polia([s * 0.455, 0.1, z + 0.025], [1, 0, 0], 0.045);
    m.perfil('aco', [s * 0.42, 0.035, z + 0.025], [s * 0.42, 0.12, z + 0.025], 0.03, 0.05);
    m.perfil('aco', [s * 0.42, 0.03, z - 0.01], [s * 0.42, 0.03, 0.5], 0.045, 0.055);
  }
  // A travessa passa na frente dos pés e volta por fora até as roldanas.
  m.perfil('aco', [-0.45, 0.03, 0.49], [0.45, 0.03, 0.49], 0.055, 0.06);
  m.perfil('aco', [0, 0.035, o.assentoZ - 0.2], [0, 0.035, zt], 0.09, 0.07);
  pe(m, o.assentoZ - 0.18, 0.52);
  pai.add(m.fechar());
  const tw = torre(pai, { pos: [0, 0, zt], usadas: 4, altura: 1.5 });
  const cabos = LADOS.map(() => {
    const c = new Cabo(6);
    pai.add(c);
    return c;
  });
  const r = new Montagem('scott-braco', false);
  for (const s of LADOS) {
    r.tubo('acoClaro', [s * 0.345, 0, 0], [s * 0.38, 0, 0], 0.036);
    r.tubo('cromo', [s * 0.425, 0, 0], [s * 0.47, 0, 0], 0.018, { fantasma: true });
    came(r, [s * 0.455, 0, 0], [1, 0, 0], 0.07);
    r.curva('acoClaro', [[s * 0.36, 0, 0], [s * 0.365, -0.012, 0.12], [s * 0.36, -0.012, R - 0.06], [s * 0.335, 0, R], [s * 0.3, 0, R]], 0.02, { tensao: 0.45 });
    pegador(r, [s * 0.305, 0, R], [s * (o.x - 0.075), 0, R]);
  }
  r.position.set(0, y, z);
  pai.add(r.fechar());
  let zero: number | undefined;
  return {
    girar(graus) {
      const f = graus * RAD;
      r.rotation.x = -f;
      zero ??= f;
      tw.pilha.subir((f - zero) * 0.13);
      LADOS.forEach((s, i) => cabos[i].passar([tw.pilha.ponta, [0, tw.topo, zt], [0, tw.topo - 0.05, zt + 0.115], [s * 0.05, 0.09, zt + 0.115], [s * 0.455, 0.055, z + 0.025], [s * 0.455, 0.1, z + 0.07], [s * 0.455, y, z + 0.07]]));
      return [o.x, y + R * Math.sin(f), z + R * Math.cos(f)];
    },
  };
}

/* ------------------------------------------------------------------ *
 * Tríceps
 * ------------------------------------------------------------------ */

/** Eixo atrás do encosto; as pegadas passam ao lado do quadril, com a ponta da frente `sobe` graus mais alta que o braço. */
export const MERGULHO = { y: 0.56, z: -0.56, raio: 0.626, x: 0.325, sobe: 28 };

/** Mergulho sentado. 0 = braço na horizontal; negativo = pegadas embaixo. */
export function mergulhoSentado(pai: Group, t: PoseTronco, o: { assento: number }): Alavanca {
  const m = new Montagem('triceps-maquina');
  const zt = -0.94;
  assento(m, { y: o.assento, z: 0.1, larg: 0.32, prof: 0.36, pe: -0.03 });
  encosto(m, t, { de: 1.0, ate: 1.56, larg: 0.26, frente: -0.128 });
  const topo = rente(t, 1.5, -0.225);
  m.perfil('aco', [0, 0.05, rente(t, 1.0, -0.225)[2] + 0.03], topo, 0.065, 0.07);
  for (const y of [1.12, 1.42]) m.perfil('acoClaro', rente(t, y, -0.18), rente(t, y, -0.23), 0.07, 0.05, { fantasma: true });
  m.perfil('aco', [0, 0.035, 0.34], [0, 0.035, zt], 0.09, 0.07);
  m.caixa('borracha', [0, 0.035, 0.345], [0.096, 0.076, 0.03]);
  pe(m, -0.2, 0.6);
  for (const s of LADOS) {
    m.perfil('aco', [s * 0.085, 0.04, MERGULHO.z], [s * 0.085, MERGULHO.y + 0.07, MERGULHO.z], 0.045, 0.09);
    m.caixa('acoClaro', [s * 0.085, MERGULHO.y, MERGULHO.z], [0.052, 0.1, 0.1], { fantasma: true });
  }
  m.caixa('aco', [0, 0.04, MERGULHO.z], [0.24, 0.07, 0.14]);
  m.polia([0, 0.115, MERGULHO.z - 0.145], [1, 0, 0], 0.045);
  pai.add(m.fechar());
  const tw = torre(pai, { pos: [0, 0, zt], vira: 90, usadas: 6, altura: 1.62 });
  const cabo = new Cabo(6);
  pai.add(cabo);
  const r = new Montagem('triceps-braco', false);
  const R = MERGULHO.raio;
  const TAN = Math.tan(MERGULHO.sobe * RAD);
  r.tubo('cromo', [-0.3, 0, 0], [0.3, 0, 0], 0.024, { fantasma: true });
  came(r, [0, 0, 0], [1, 0, 0], 0.1);
  for (const s of LADOS) {
    r.tubo('acoClaro', [s * 0.125, 0, 0], [s * 0.32, 0, 0], 0.034);
    r.curva('acoClaro', [[s * 0.3, 0, 0], [s * 0.35, -0.01, 0.04], [s * 0.365, -0.03, 0.2], [s * 0.35, -0.045, R - 0.2], [s * MERGULHO.x, -0.085 * TAN, R - 0.085]], 0.025, { tensao: 0.45 });
    r.esfera('acoClaro', [s * MERGULHO.x, -0.085 * TAN, R - 0.085], 0.025);
    pegador(r, [s * MERGULHO.x, -0.09 * TAN, R - 0.09], [s * MERGULHO.x, 0.075 * TAN, R + 0.075]);
  }
  r.position.set(0, MERGULHO.y, MERGULHO.z);
  pai.add(r.fechar());
  let zero: number | undefined;
  return {
    girar(graus) {
      const f = graus * RAD;
      r.rotation.x = -f;
      zero ??= f;
      tw.pilha.subir((zero - f) * 0.6);
      cabo.passar([tw.pilha.ponta, [0, tw.topo, zt], [-0.115, tw.topo - 0.05, zt], [-0.115, 0.09, zt], [0, 0.07, MERGULHO.z - 0.145], [0, MERGULHO.y, MERGULHO.z - 0.1]]);
      return [MERGULHO.x, MERGULHO.y + R * Math.sin(f), MERGULHO.z + R * Math.cos(f)];
    },
  };
}
