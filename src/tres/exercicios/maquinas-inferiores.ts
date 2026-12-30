/** Máquinas de perna, panturrilha, abdominal e banco romano. */
import { Group } from 'three';
import { lerp, pePelaBola, simetrica, soma, type V3 } from './comum.ts';
import { COMPRIMENTO, JUNTA, PE } from '../esqueleto.ts';
import { direcaoTronco, noTronco, type PosePe, type PoseTronco } from '../pose.ts';
import { descerSubir, puxarVoltar } from '../ritmo.ts';
import type { Exercicio3D } from '../tipos3d.ts';
import {
  BORDA_LEG,
  abdominalMaquina,
  bancoRomano,
  cadeiraExtensora,
  cadeiraFlexora,
  hack,
  legPress,
  mesaFlexora,
  panturrilhaEmPe,
  panturrilhaSentado,
  pivoDaAlmofada,
} from '../equipamentos/maquinas-inferiores.ts';

const RAD = Math.PI / 180;
const sen = (g: number): number => Math.sin(g * RAD);
const cos = (g: number): number => Math.cos(g * RAD);

/** Articulação da coxa esquerda no espaço. */
const coxaDe = (t: PoseTronco): V3 => noTronco(t, 'quadril', JUNTA.coxa);

/** Joelho com a coxa apontada para `g` graus no plano ZY (0 = frente, 90 = cima, 180 = trás) e o joelho em `x`. */
function joelhoEm(coxa: V3, g: number, x: number): V3 {
  const L = Math.sqrt(COMPRIMENTO.coxa ** 2 - (x - coxa[0]) ** 2);
  return [x, coxa[1] + sen(g) * L, coxa[2] + cos(g) * L];
}

/** Pé de uma perna com o joelho parado em `j` e a canela apontada para `g`. `ponta` = graus com o pé esticado. */
function peDaCanela(coxa: V3, j: V3, g: number, ponta: number, abre = 0.12): PosePe {
  const v: V3 = [0, sen(g), cos(g)];
  const a: V3 = [0, sen(g + 90), cos(g + 90)];
  const [c, s] = [cos(ponta), sen(ponta)];
  const cima: V3 = [0, -v[1] * c + a[1] * s, -v[2] * c + a[2] * s];
  const frente: V3 = [abre, a[1] * c + v[1] * s, a[2] * c + v[2] * s];
  const t = soma(j, v, COMPRIMENTO.canela);
  const meio: V3 = [(coxa[0] + t[0]) / 2, (coxa[1] + t[1]) / 2, (coxa[2] + t[2]) / 2];
  const polo = soma(soma(j, meio, -1), a, 0.02);
  return { ponto: soma(t, cima, -PE.alturaTornozelo), frente, cima, joelho: polo };
}

/* ------------------------------------------------------------------ *
 * Leg press
 * ------------------------------------------------------------------ */

const LEG = (() => {
  const encosto = 27;
  const tronco: PoseTronco = { pos: [0, 0.4, 0], inclina: encosto - 90, coluna: { flex: -3 } };
  const c = coxaDe(tronco);
  const quadril: V3 = [0, c[1], c[2]];
  const alca: V3 = [0.32, 0.4, 0.1];
  /** Ponto da plataforma: x, altura f na plataforma, com o carrinho na distância s. */
  const ponto = (x: number, s: number, f: number): V3 => [x, quadril[1] + (s + f) * Math.SQRT1_2, quadril[2] + (s - f) * Math.SQRT1_2];
  return { encosto, tronco, coxaX: c[0], quadril, alca, ponto };
})();
const K = Math.SQRT1_2;
/** Leva uma direção do chão (pé em pé) para a plataforma do leg press. */
const naPlataforma = (v: V3): V3 => [v[0], -K * v[1] + K * v[2], -K * v[1] - K * v[2]];

const maoLeg = { ponto: LEG.alca, eixo: [0, 0.89, 0.45] as V3, cotovelo: [0.7, -0.6, -0.4] as V3, punho: 0 };

export const legPress45: Exercicio3D = {
  id: 'leg-press',
  camera: { azimute: 116, elevacao: 12, altura: 2.5, alvo: [0, 0.68, 0.22] },
  fases: descerSubir({ desce: 'Desça a plataforma', sobe: 'Empurre sem travar', tDesce: 2.6, tSobe: 1.5, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const [S0, S1] = [0.938, 0.7];
    const maquina = legPress(grupo, { ...LEG, pelve: LEG.tronco.pos, limite: S1 - 0.13 });
    return {
      grupo,
      quadro(u) {
        const s = lerp(S0, S1, u);
        maquina.carro(s);
        return simetrica({
          tronco: LEG.tronco,
          cabeca: { flex: 6 },
          mao: maoLeg,
          pe: { ponto: LEG.ponto(0.17, s, 0.1), frente: naPlataforma([0.24, 0, 1]), cima: [0, -K, -K], joelho: [0.55, 1, -0.6] },
          escapula: { sobe: -4 },
        });
      },
    };
  },
};

export const panturrilhaLegPress: Exercicio3D = {
  id: 'panturrilha-leg-press',
  camera: { azimute: 110, elevacao: 14, altura: 2.55, alvo: [0, 0.72, 0.24] },
  fases: puxarVoltar({ puxa: 'Empurre com a ponta dos pés', volta: 'Deixe o calcanhar descer', tPuxa: 1.2, tVolta: 2.4, segura: 0.8, descansa: 0.6 }),
  criar() {
    const grupo = new Group();
    const maquina = legPress(grupo, { ...LEG, pelve: LEG.tronco.pos, limite: 0.57, kgs: [10, 5] });
    const PERNA = 0.848;
    const f = BORDA_LEG + 0.02;
    const x = 0.13;
    return {
      grupo,
      quadro(u) {
        const solo = pePelaBola([0, 0, 0], lerp(-15, 32, u), 8);
        const cima = naPlataforma(solo.cima!);
        // Do ponto da bola na plataforma até o tornozelo.
        const v = soma(naPlataforma(solo.ponto), cima, PE.alturaTornozelo);
        // Acha a distância do carrinho que deixa a perna sempre com o mesmo comprimento.
        const base = LEG.ponto(x, 0, f);
        const q = soma(soma(base, v), [LEG.coxaX, LEG.quadril[1], LEG.quadril[2]], -1);
        const p = (q[1] + q[2]) * K;
        const s = -0.004 - p + Math.sqrt(p * p - (q[0] ** 2 + q[1] ** 2 + q[2] ** 2) + PERNA ** 2);
        maquina.carro(s);
        return simetrica({
          tronco: LEG.tronco,
          cabeca: { flex: 6 },
          mao: maoLeg,
          pe: { ponto: soma(LEG.ponto(x, s - 0.004, f), naPlataforma(solo.ponto)), frente: naPlataforma(solo.frente!), cima, joelho: [0.3, 1, -0.6], dedos: solo.dedos },
          escapula: { sobe: -4 },
        });
      },
    };
  },
};

/* ------------------------------------------------------------------ *
 * Joelho: mesa flexora, extensora e flexora sentada
 * ------------------------------------------------------------------ */

export const mesaFlexoraDeitado: Exercicio3D = {
  id: 'mesa-flexora',
  camera: { azimute: 114, elevacao: 14, altura: 2.3, alvo: [-0.1, 0.74, -0.06] },
  fases: puxarVoltar({ puxa: 'Leve o rolo aos glúteos', volta: 'Desça até quase esticar', tPuxa: 1.4, tVolta: 3, segura: 0.9, descansa: 0.3 }),
  criar() {
    const grupo = new Group();
    const tronco: PoseTronco = { pos: [0, 0.806, 0], inclina: 102, coluna: { flex: -3 } };
    const coxa = coxaDe(tronco);
    const COXA = 194;
    const j = joelhoEm(coxa, COXA, 0.125);
    const [INICIO, FIM] = [COXA - 7, COXA - 112];
    const rolo = { r: 0.335, fora: -0.12 };
    const alca: V3 = [0.25, 0.46, 0.8];
    const eixoAlca: V3 = [-0.2, 0.75, 0.6];
    const maquina = mesaFlexora(grupo, { joelho: [0, j[1], j[2]], dobra: [0, 0.665, 0.02], quedaPes: 7, quedaPeito: 13, rolo, alca, eixoAlca, inicio: INICIO });
    return {
      grupo,
      quadro(u) {
        const g = lerp(INICIO, FIM, u);
        maquina.canela(g);
        return simetrica({
          tronco,
          cabeca: { flex: -14 },
          mao: { ponto: alca, eixo: eixoAlca, cotovelo: [1, -0.3, -0.5], punho: 5 },
          pe: peDaCanela(coxa, j, g, lerp(12, 4, u)),
          escapula: { sobe: -2 },
        });
      },
    };
  },
};

export const cadeiraExtensoraSentado: Exercicio3D = {
  id: 'cadeira-extensora',
  camera: { azimute: 48, elevacao: 11, altura: 2.1, alvo: [-0.23, 0.78, 0.23] },
  fases: puxarVoltar({ puxa: 'Estique os joelhos', volta: 'Desça sem bater as placas', tPuxa: 1.3, tVolta: 2.5, segura: 0.9, descansa: 0.3 }),
  criar() {
    const grupo = new Group();
    const ENCOSTO = 76;
    const tronco: PoseTronco = { pos: [0, 0.65, 0], inclina: ENCOSTO - 90, coluna: { flex: 0 } };
    const coxa = coxaDe(tronco);
    const COXA = 1;
    const j = joelhoEm(coxa, COXA, 0.125);
    const [INICIO, FIM] = [COXA - 92, COXA - 5];
    const alca: V3 = [0.3, 0.55, 0.05];
    const maquina = cadeiraExtensora(grupo, { pelve: tronco.pos, encosto: ENCOSTO, assento: 6, joelho: [0, j[1], j[2]], rolo: { r: 0.32, fora: 0.07 }, alca, inicio: INICIO });
    return {
      grupo,
      quadro(u) {
        const g = lerp(INICIO, FIM, u);
        maquina.canela(g);
        return simetrica({
          tronco,
          cabeca: { flex: 8 },
          mao: { ponto: alca, eixo: [0, 0, 1], cotovelo: [0.5, 0, -1], punho: 0 },
          pe: peDaCanela(coxa, j, g, -6),
          escapula: { sobe: -4 },
        });
      },
    };
  },
};

export const cadeiraFlexoraSentado: Exercicio3D = {
  id: 'cadeira-flexora',
  camera: { azimute: 66, elevacao: 3, altura: 2.05, alvo: [-0.14, 0.78, 0.24] },
  fases: puxarVoltar({ puxa: 'Leve os calcanhares para trás', volta: 'Volte até quase esticar', tPuxa: 1.4, tVolta: 2.5, segura: 0.9, descansa: 0.3 }),
  criar() {
    const grupo = new Group();
    const ENCOSTO = 70;
    const tronco: PoseTronco = { pos: [0, 0.7, 0], inclina: ENCOSTO - 90, coluna: { flex: 0 } };
    const coxa = coxaDe(tronco);
    const COXA = 1;
    const j = joelhoEm(coxa, COXA, 0.125);
    const [INICIO, FIM] = [COXA - 10, COXA - 108];
    const alca: V3 = [0.3, 0.6, 0.04];
    const maquina = cadeiraFlexora(grupo, {
      pelve: tronco.pos,
      encosto: ENCOSTO,
      assento: 6,
      joelho: [0, j[1], j[2]],
      rolo: { r: 0.33, fora: -0.12 },
      alca,
      inicio: INICIO,
      almofada: { s: j[2] - 0.12, altura: j[1] + 0.09, graus: -4 },
    });
    return {
      grupo,
      quadro(u) {
        const g = lerp(INICIO, FIM, u);
        maquina.canela(g);
        return simetrica({
          tronco,
          cabeca: { flex: 14 },
          mao: { ponto: alca, eixo: [0, 0, 1], cotovelo: [0.5, 0, -1], punho: 0 },
          pe: peDaCanela(coxa, j, g, 0),
          escapula: { sobe: -4 },
        });
      },
    };
  },
};

/* ------------------------------------------------------------------ *
 * Hack
 * ------------------------------------------------------------------ */

export const hackAgachamento: Exercicio3D = {
  id: 'hack',
  camera: { azimute: 62, elevacao: 8, altura: 2.46, alvo: [-0.02, 0.77, 0.1] },
  fases: descerSubir({ desce: 'Desça com as costas coladas', sobe: 'Empurre com o pé inteiro', tDesce: 2.6, tSobe: 1.5, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const GRAUS = 30;
    const CURSO = 0.402;
    const sola: V3 = [0.17, 0.2, 0.77];
    // Quadril no fundo, medido na plataforma: coxa paralela a ela.
    const [p, q] = [-0.262, 0.462];
    const quadril: V3 = [0, sola[1] + sen(GRAUS) * p + cos(GRAUS) * q, sola[2] + cos(GRAUS) * p - sen(GRAUS) * q];
    const inclinado = { inclina: -45, coluna: { flex: -3 } };
    const c = coxaDe({ pos: [0, 0, 0], ...inclinado });
    const fundo: V3 = [0, quadril[1] - c[1], quadril[2] - c[2]];
    const alca: V3 = [0.33, -0.03, 0.05];
    const maquina = hack(grupo, { fundo, curso: CURSO, sola, graus: GRAUS, alca });
    return {
      grupo,
      quadro(u) {
        const s = lerp(CURSO, 0, u);
        maquina.carro(s);
        const pos: V3 = [0, fundo[1] + K * s, fundo[2] - K * s];
        return simetrica({
          tronco: { pos, ...inclinado },
          cabeca: { flex: 10 },
          mao: { ponto: [alca[0], pos[1] + K * (alca[1] + alca[2]), pos[2] + K * (alca[2] - alca[1])], eixo: [0, 1, 1], cotovelo: [0.6, -0.5, -0.5], punho: 0 },
          pe: { ponto: sola, frente: [0.26, sen(GRAUS), cos(GRAUS)], cima: [0, cos(GRAUS), -sen(GRAUS)], joelho: [0.5, 0.5, 1] },
          escapula: { sobe: -3 },
        });
      },
    };
  },
};

/* ------------------------------------------------------------------ *
 * Panturrilhas
 * ------------------------------------------------------------------ */

export const panturrilhaMaquinaEmPe: Exercicio3D = {
  id: 'panturrilha-maquina-em-pe',
  camera: { azimute: 138, elevacao: 6, altura: 2.45, alvo: [0, 1.06, 0.2] },
  fases: puxarVoltar({ puxa: 'Suba na ponta dos pés', volta: 'Desça os calcanhares', tPuxa: 1.2, tVolta: 2.4, segura: 1, descansa: 1 }),
  criar() {
    const grupo = new Group();
    const DEGRAU = 0.17;
    const bola: V3 = [0.125, DEGRAU + 0.003, 0.02];
    const PERNA = 0.849;
    const postura = (u: number): { pe: PosePe; tronco: PoseTronco } => {
      const pe = pePelaBola(bola, lerp(-17, 33, u), 8);
      const t = soma(pe.ponto, pe.cima!, PE.alturaTornozelo);
      const z = bola[2] - 0.05;
      const y = t[1] + Math.sqrt(PERNA ** 2 - (t[0] - JUNTA.coxa[0]) ** 2 - (z - t[2]) ** 2);
      return { pe, tronco: { pos: [0, y + 0.025, z], inclina: 2, coluna: { flex: -3 } } };
    };
    const OMBRO: V3 = [0, 1.537, -0.005];
    const baixo = noTronco(postura(0).tronco, 'peito', OMBRO);
    const alca: V3 = [0.225, -0.18, 0.37];
    const eixoAlca: V3 = [0, 0.9, -0.42];
    const maquina = panturrilhaEmPe(grupo, { degrau: DEGRAU, ombroZ: baixo[2], parado: baixo[1] - 0.04, alca, eixoAlca });
    return {
      grupo,
      quadro(u) {
        const { pe, tronco } = postura(u);
        const o = noTronco(tronco, 'peito', OMBRO);
        maquina.ombros(o[1]);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, 0, 1] },
          mao: { ponto: [alca[0], o[1] + alca[1], baixo[2] + alca[2]], eixo: eixoAlca, cotovelo: [0.45, -1, 0], punho: 0 },
          pe,
        });
      },
    };
  },
};

export const panturrilhaSentadoMaquina: Exercicio3D = {
  id: 'panturrilha-sentado',
  camera: { azimute: 66, elevacao: 9, altura: 1.88, alvo: [-0.02, 0.68, 0.35] },
  fases: puxarVoltar({ puxa: 'Suba os calcanhares', volta: 'Desça até alongar', tPuxa: 1.2, tVolta: 2.4, segura: 1, descansa: 1 }),
  criar() {
    const grupo = new Group();
    const ASSENTO = 0.52;
    const tronco: PoseTronco = { pos: [0, ASSENTO + 0.136, 0], inclina: 3, coluna: { flex: -1 } };
    const coxa = coxaDe(tronco);
    const bola: V3 = [0.15, 0.138, 0.575];
    const eixo: V3 = [0, 0.485, 0.2];
    /** Joelho pela mesma conta da cinemática inversa: hipótese de perna no plano, dobrando para a frente e para cima. */
    const joelho = (t: V3): V3 => {
      const d = soma(t, coxa, -1);
      const L = Math.hypot(...d);
      const n = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
      const dir = n(d, 1 / L);
      const pontas = POLO[0] * dir[0] + POLO[1] * dir[1] + POLO[2] * dir[2];
      const x = soma(POLO, dir, -pontas);
      const m = n(x, 1 / Math.hypot(...x));
      const c = (COMPRIMENTO.coxa ** 2 + L * L - COMPRIMENTO.canela ** 2) / (2 * COMPRIMENTO.coxa * L);
      return soma(soma(coxa, dir, COMPRIMENTO.coxa * c), m, COMPRIMENTO.coxa * Math.sqrt(1 - c * c));
    };
    const POLO: V3 = [0.2, 0.7, 1];
    const FOLGA = 0.1;
    /** A coxa afina perto do joelho: a almofada cai um pouco mais que ela. */
    const QUEDA = 10;
    const postura = (u: number, r?: number) => {
      const pe: PosePe = { ...pePelaBola(bola, lerp(-15, 32, u), 6), joelho: POLO };
      const j = joelho(soma(pe.ponto, pe.cima!, PE.alturaTornozelo));
      const [dy, dz] = [j[1] - coxa[1], j[2] - coxa[2]];
      const g = Math.atan2(dy, dz) / RAD;
      // A almofada corre na coxa o pouco que o arco da alavanca pede.
      const em = (s: number, h: number): V3 => [0, coxa[1] + sen(g) * s + cos(g) * h, coxa[2] + cos(g) * s - sen(g) * h];
      const raio = (s: number): number => {
        const q = pivoDaAlmofada(em(s, FOLGA), g - QUEDA);
        return Math.hypot(q[1] - eixo[1], q[2] - eixo[2]);
      };
      let s = 0.345;
      if (r) for (let k = 0; k < 20; k++) s += (r - raio(s)) / ((raio(s + 0.01) - raio(s)) / 0.01);
      return { pe, g: g - QUEDA, c: em(s, FOLGA), r: raio(s) };
    };
    const zero = postura(0.4);
    const maquina = panturrilhaSentado(grupo, { assento: ASSENTO, eixo, pivo: pivoDaAlmofada(zero.c, zero.g), borda: [0, bola[1] - 0.003, bola[2] - 0.02] });
    return {
      grupo,
      quadro(u) {
        const p = postura(u, zero.r);
        maquina.almofada(p.c, p.g);
        // Mão pousada na face de cima da almofada, com as pontas dos dedos encostando também.
        const m = soma(soma(p.c, [0, cos(p.g), -sen(p.g)], 0.09), [0, sen(p.g), cos(p.g)], -0.035);
        const dedos = p.g - 6;
        return simetrica({
          tronco,
          cabeca: { olhar: [0, -0.12, 1] },
          mao: { ponto: [0.135, m[1], m[2]], eixo: [-1, 0.18, 0.1], dedos: [-0.08, sen(dedos), cos(dedos)], cotovelo: [0.8, -0.6, -0.7] },
          pe: p.pe,
          escapula: { sobe: -2 },
        });
      },
    };
  },
};

/* ------------------------------------------------------------------ *
 * Abdominal na máquina
 * ------------------------------------------------------------------ */

export const abdominalMaquinaSentado: Exercicio3D = {
  id: 'abdominal-maquina',
  camera: { azimute: 58, elevacao: 8, altura: 2.14, alvo: [-0.14, 0.83, 0.08] },
  fases: puxarVoltar({ puxa: 'Enrole soltando todo o ar', volta: 'Volte sem arquear', tPuxa: 1.5, tVolta: 2.5, segura: 1, descansa: 0.3 }),
  criar() {
    const grupo = new Group();
    const pelve: V3 = [0, 0.62, 0];
    const ENCOSTO = 86;
    const inclina = ENCOSTO - 90;
    const reto: PoseTronco = { pos: pelve, inclina, coluna: { flex: 0 } };
    const coxa = coxaDe(reto);
    const eixo = noTronco(reto, 'torax', [0, 1.17, -0.005]);
    const pegada = noTronco(reto, 'peito', [0.262, 1.685, 0.115]);
    const j = joelhoEm(coxa, 0, 0.14);
    const CANELA = -86;
    const pe = peDaCanela(coxa, j, CANELA, 4);
    const rolo = soma(soma(j, [0, sen(CANELA), cos(CANELA)], 0.325), [0, sen(CANELA + 90), cos(CANELA + 90)], 0.06);
    const maquina = abdominalMaquina(grupo, { pelve, encosto: ENCOSTO, eixo, pegada, rolo, pes: pe.ponto });
    return {
      grupo,
      quadro(u) {
        const g = lerp(0, 48, u);
        maquina.braco(g);
        const [dy, dz] = [pegada[1] - eixo[1], pegada[2] - eixo[2]];
        return simetrica({
          tronco: { pos: pelve, inclina, coluna: { flex: lerp(0, 55, u) } },
          cabeca: { flex: lerp(4, 12, u) },
          mao: { ponto: [pegada[0], eixo[1] + dy * cos(g) - dz * sen(g), eixo[2] + dy * sen(g) + dz * cos(g)], eixo: [0, sen(g), -cos(g)], cotovelo: [0.9, -1, 0.25], punho: 0 },
          pe,
          escapula: { sobe: -2 },
        });
      },
    };
  },
};

/* ------------------------------------------------------------------ *
 * Banco romano
 * ------------------------------------------------------------------ */

export const bancoRomanoExtensao: Exercicio3D = {
  id: 'banco-romano',
  camera: { azimute: 124, elevacao: 9, altura: 2.05, alvo: [0, 0.78, 0.22] },
  fases: descerSubir({ desce: 'Desça com as costas retas', sobe: 'Suba apertando os glúteos', tDesce: 2.6, tSobe: 1.6, embaixo: 0.4, emcima: 1 }),
  criar() {
    const grupo = new Group();
    const PERNA = 45;
    const PES = 38;
    const quadril: V3 = [0, 0.86, 0.22];
    const tornozelo: V3 = [0.12, quadril[1] - sen(PERNA) * 0.848, quadril[2] - cos(PERNA) * 0.848];
    const cima: V3 = [0, cos(PES), sen(PES)];
    const sola = soma(tornozelo, cima, -PE.alturaTornozelo);
    // Atrás do tendão, logo acima do tênis.
    const rolo = soma(soma(tornozelo, [0, sen(PERNA), cos(PERNA)], 0.075), [0, cos(PERNA), -sen(PERNA)], 0.107);
    bancoRomano(grupo, { quadril, perna: PERNA, frente: 0.137, topo: 0.082, sola, pes: PES, rolo });
    return {
      grupo,
      quadro(u) {
        const giro = { inclina: lerp(PERNA, 120, u), coluna: { flex: lerp(-3, -1, u) } };
        // A pelve gira em volta da articulação da coxa, que não sai do lugar.
        const c = coxaDe({ pos: [0, 0, 0], ...giro });
        const tronco: PoseTronco = { pos: [0, quadril[1] - c[1], quadril[2] - c[2]], ...giro };
        const dir = (v: V3): V3 => direcaoTronco(tronco, 'peito', v);
        const mao = (x: number, y: number, z: number, lado: number) => ({
          ponto: noTronco(tronco, 'peito', [-x * lado, y, z]),
          dedos: dir([-0.8 * lado, 0.5, -0.42]),
          eixo: dir([0.5 * lado, 0.86, 0]),
          cotovelo: dir([0.7 * lado, -1, 0.1]),
        });
        return {
          tronco,
          cabeca: { flex: -4 },
          maoE: mao(0.135, 1.42, 0.106, 1),
          maoD: mao(0.15, 1.4, 0.138, -1),
          peE: { ponto: sola, frente: [0.15, -sen(PES), cos(PES)], cima, joelho: [0.1, -1, 1] },
          peD: { ponto: [-sola[0], sola[1], sola[2]], frente: [-0.15, -sen(PES), cos(PES)], cima, joelho: [-0.1, -1, 1] },
          escapulaE: { avanca: 10 },
          escapulaD: { avanca: 10 },
        };
      },
    };
  },
};
