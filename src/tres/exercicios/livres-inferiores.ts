/** Pernas, terra e abdômen com barra, halteres e Smith. */
import { Group } from 'three';
import { espelharMao, lerp, pePelaBola, simetrica, soma, type V3 } from './comum.ts';
import { JUNTA, PE } from '../esqueleto.ts';
import { direcaoTronco, noTronco, resolver, type PoseEscapula, type PoseMao, type PosePe, type PoseTronco } from '../pose.ts';
import { descerSubir, puxarVoltar, type Fase } from '../ritmo.ts';
import type { Exercicio3D } from '../tipos3d.ts';
import { ALTURA_BANCO, bancoAjustavel, barraReta, colchonete, degrau, halter, medidasHalter, TOPO_COLCHONETE } from '../equipamentos/livres.ts';
import { coluna, smith } from '../equipamentos/livres-inferiores.ts';

/** Ombro ao centro da barra com o braço reto e o cotovelo destravado. */
const BRACO = 0.632;

/** Curva suave que passa por valores igualmente espaçados em u. */
function trilha(v: readonly number[], u: number): number {
  const n = v.length - 1;
  const i = Math.min(Math.floor(u * n), n - 1);
  const t = u * n - i;
  const [a, b] = [v[i], v[i + 1]];
  const m0 = i ? (b - v[i - 1]) / 2 : b - a;
  const m1 = i + 2 <= n ? (v[i + 2] - a) / 2 : b - a;
  return a + t * (m0 + t * (3 * (b - a) - 2 * m0 - m1 + t * (m0 + m1 - 2 * (b - a))));
}

/** Ombros baixos, como em todo peso pendurado. */
const ESCAPULA: PoseEscapula = { sobe: -3 };

/**
 * Tronco que segura um peso pendurado com o braço reto: o ombro fica `ombro` metros à frente da mão
 * e o quadril a `perna` metros do tornozelo (0,86 = joelho esticado). A inclinação sai dessas medidas.
 */
function pendurar(mao: PoseMao, ombro: number, perna: number, pe: V3): PoseTronco {
  const base: PoseTronco = { pos: [0, 0, 0], coluna: { flex: -2 } };
  const [o, q] = [noTronco(base, 'peito', JUNTA.ombro), noTronco(base, 'quadril', JUNTA.coxa)];
  const costas = Math.hypot(o[1] - q[1], o[2] - q[2]);
  const r = Math.sqrt(perna ** 2 - (pe[0] - JUNTA.coxa[0]) ** 2);
  const [ty, tz] = [pe[1] + PE.alturaTornozelo, pe[2]];
  let tronco = base;
  // A escápula leva o ombro na direção da mão. Desconta isso, senão o cotovelo dobra.
  let escapula: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const dx = mao.ponto[0] - JUNTA.ombro[0] - escapula[0];
    const y = mao.ponto[1] + Math.sqrt(BRACO ** 2 - dx ** 2 - ombro ** 2) - escapula[1];
    const z = mao.ponto[2] + ombro - escapula[2];
    const d = Math.hypot(y - ty, z - tz);
    const g = Math.atan2(z - tz, y - ty) - Math.acos(Math.min(1, (r ** 2 + d ** 2 - costas ** 2) / (2 * r * d)));
    const inclina = ((Math.atan2(z - tz - r * Math.sin(g), y - ty - r * Math.cos(g)) - Math.atan2(o[2] - q[2], o[1] - q[1])) * 180) / Math.PI;
    const solto = noTronco({ ...base, inclina }, 'peito', JUNTA.ombro);
    tronco = { ...base, inclina, pos: [0, y - solto[1], z - solto[2]] };
    const real = resolver(simetrica({ tronco, mao, pe: { ponto: pe, joelho: [0, 0, 1] }, escapula: ESCAPULA })).pontos.ombroE;
    escapula = [real.x - JUNTA.ombro[0], real.y - y, real.z - z];
  }
  return tronco;
}

/** Peito do pé direito deitado no banco, com o tornozelo logo para fora da beirada, que fica em z = `beira`. */
function peNoBanco(x: number, beira: number): PosePe {
  // O tênis é mais alto no tornozelo que na ponta: 30 graus de queda deixam o peito do pé rente ao estofado.
  const [c, s] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
  const cima: V3 = [0, -c, s];
  return { ponto: soma([x, ALTURA_BANCO + 0.036, beira + 0.03], cima, -PE.alturaTornozelo), frente: [0, -s, -c], cima, joelho: [0, -1, 0.7], dedos: -18 };
}
/** Da dobradiça do banco até a beirada do assento. */
const BEIRA = 0.342;

/** Halter pendurado ao lado do corpo, a um braço do ombro. */
function maoSolta(tronco: PoseTronco, x = 0.31, dz = 0.02): PoseMao {
  const o = noTronco(tronco, 'peito', JUNTA.ombro);
  return { ponto: [x, o[1] - Math.sqrt(BRACO ** 2 - (x - o[0]) ** 2 - dz ** 2), o[2] + dz], eixo: [0, 0, 1], cotovelo: [0.35, 0, -1] };
}

export const stiff: Exercicio3D = {
  id: 'stiff',
  camera: { azimute: 122, elevacao: 8, altura: 2.15, alvo: [0, 0.88, 0] },
  fases: descerSubir({ desce: 'Leve o quadril para trás', sobe: 'Suba apertando os glúteos', tDesce: 2.6, tSobe: 1.5, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const barra = barraReta(grupo, [20]);
    const pe: V3 = [0.12, 0, 0];
    return {
      grupo,
      quadro(u) {
        const p: V3 = [0.235, lerp(0.832, 0.45, u), trilha([0.128, 0.081, 0.057, 0.055, 0.022], u)];
        barra.por([0, p[1], p[2]]);
        const mao: PoseMao = { ponto: p, eixo: [-1, 0, 0], cotovelo: [1, 0, -0.5] };
        return simetrica({
          tronco: pendurar(mao, trilha([-0.161, 0.014, 0.115, 0.156, 0.21], u), 0.834, pe),
          cabeca: { flex: lerp(0, -14, u) },
          mao,
          pe: { ponto: pe, frente: [0.16, 0, 1], joelho: [0.12, 0, 1] },
          escapula: ESCAPULA,
        });
      },
    };
  },
};

export const levantamentoTerra: Exercicio3D = {
  id: 'levantamento-terra',
  camera: { azimute: 126, elevacao: 9, altura: 2.3, alvo: [0, 0.86, 0] },
  fases: puxarVoltar({ puxa: 'Empurre o chão com os pés', volta: 'Desça com o quadril para trás', tPuxa: 1.8, tVolta: 2.2, segura: 0.5, descansa: 0.7 }),
  criar() {
    const grupo = new Group();
    const barra = barraReta(grupo, [20, 20]);
    const pe: V3 = [0.12, 0, 0];
    return {
      grupo,
      quadro(u) {
        const p: V3 = [0.25, lerp(0.225, 0.85, u), trilha([0.069, 0.082, 0.08, 0.077, 0.081, 0.067, 0.066, 0.083, 0.112], u)];
        barra.por([0, p[1], p[2]]);
        const mao: PoseMao = { ponto: p, eixo: [-1, 0, 0], cotovelo: [1, 0, -0.5] };
        return simetrica({
          tronco: pendurar(mao, trilha([0.106, 0.09, 0.093, 0.096, 0.088, 0.096, 0.077, -0.003, -0.155], u), trilha([0.6, 0.745, 0.808, 0.835, 0.851], u), pe),
          cabeca: { flex: lerp(-16, 0, u) },
          mao,
          pe: { ponto: pe, frente: [0.2, 0, 1], joelho: [0.18, 0, 1] },
          escapula: ESCAPULA,
        });
      },
    };
  },
};

/** Em pé na borda do degrau: o corpo pende um pouco à frente, com o peso em cima da bola do pé, e sobe junto com o calcanhar. */
function naPonta(bola: V3, graus: number, perna: number): { pe: PosePe; tronco: PoseTronco } {
  const pe = pePelaBola(bola, graus, 8, [0.15, 0, 1]);
  const t = soma(pe.ponto, pe.cima!, PE.alturaTornozelo);
  const z = bola[2] - 0.02;
  const dx = t[0] - JUNTA.coxa[0];
  const y = t[1] + Math.sqrt(perna ** 2 - dx ** 2 - (z - t[2]) ** 2);
  return { pe, tronco: { pos: [0, y + 0.025, z], inclina: 6, coluna: { flex: -2 } } };
}
const ALTO = 34;
const FUNDO = -17;
const fasesPanturrilha = descerSubir({ desce: 'Desça os calcanhares', sobe: 'Suba na ponta dos pés', tDesce: 2.4, tSobe: 1.2, embaixo: 0.8, emcima: 0.8 });
fasesPanturrilha[3] = { ...fasesPanturrilha[3], nome: 'Segure no alto', tipo: 'isometria' };

export const panturrilhaEmPe: Exercicio3D = {
  id: 'panturrilha-em-pe',
  camera: { azimute: 132, elevacao: 6, altura: 2.25, alvo: [0, 0.98, 0.03] },
  fases: fasesPanturrilha,
  criar() {
    const grupo = new Group();
    const h = 0.14;
    degrau(grupo, h);
    const [he, hd] = [halter(grupo, 14), halter(grupo, 14)];
    return {
      grupo,
      quadro(u) {
        const { pe, tronco } = naPonta([0.12, h, 0.012], lerp(ALTO, FUNDO, u), 0.857);
        const mao = maoSolta(tronco);
        he.por(mao.ponto, mao.eixo);
        hd.por(espelharMao(mao).ponto, mao.eixo);
        return simetrica({ tronco, mao, pe, escapula: { sobe: -2 } });
      },
    };
  },
};

export const prancha: Exercicio3D = {
  id: 'prancha',
  camera: { azimute: 42, elevacao: 18, altura: 2.1, alvo: [-0.05, 0.25, 0.1] },
  fases: [
    { nome: 'Inspire com a barriga firme', tipo: 'isometria', dur: 2.2, de: 0, ate: 1, ar: 'inspira' },
    { nome: 'Solte o ar sem relaxar', tipo: 'isometria', dur: 2.6, de: 1, ate: 0, ar: 'solta' },
  ],
  criar() {
    const grupo = new Group();
    colchonete(grupo, [0, 0, 0.63], 0.66, 0.62);
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.321, 0.327, u), 0], inclina: 80, coluna: { flex: 0 } };
        const o = noTronco(tronco, 'peito', JUNTA.ombro);
        return simetrica({
          tronco,
          cabeca: { flex: -4 },
          mao: { ponto: [0.17, TOPO_COLCHONETE + 0.048, o[2] + 0.365], eixo: [0, 1, 0], cotovelo: [0.12, -1, -0.3] },
          pe: pePelaBola([0.11, 0.021, -0.932], 74, 3, [0, -1, 0.2]),
          escapula: { avanca: 8 },
        });
      },
    };
  },
};

export const bulgaro: Exercicio3D = {
  id: 'bulgaro',
  camera: { azimute: 52, elevacao: 9, altura: 2.5, alvo: [0, 0.87, -0.53] },
  fases: descerSubir({ desce: 'Desça reto', sobe: 'Empurre o chão com o pé', tDesce: 2.4, tSobe: 1.4, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const banco = -0.92;
    bancoAjustavel(grupo, { pos: [0, 0, banco] });
    const [he, hd] = [halter(grupo, 12), halter(grupo, 12)];
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.912, 0.508, u), lerp(-0.01, -0.025, u)], inclina: lerp(10, 22, u), coluna: { flex: -3 } };
        const mao = maoSolta(tronco, 0.33);
        const maoD = espelharMao(mao);
        he.por(mao.ponto, mao.eixo);
        hd.por(maoD.ponto, mao.eixo);
        return {
          tronco,
          cabeca: { flex: lerp(-4, -12, u) },
          maoE: mao,
          maoD,
          peE: { ponto: [0.11, 0, 0.29], frente: [0.08, 0, 1], joelho: [0.12, 0, 1] },
          peD: peNoBanco(-0.1, banco + BEIRA),
          escapulaE: { sobe: -2 },
          escapulaD: { sobe: -2 },
        };
      },
    };
  },
};

/** Mão esquerda aberta: a palma aponta para `palma` e os dedos para `dedos`. */
function maoAberta(ponto: V3, dedos: V3, palma: V3, cotovelo: V3): PoseMao {
  const eixo: V3 = [palma[1] * dedos[2] - palma[2] * dedos[1], palma[2] * dedos[0] - palma[0] * dedos[2], palma[0] * dedos[1] - palma[1] * dedos[0]];
  return { ponto, dedos, eixo, cotovelo };
}

export const agachamentoGoblet: Exercicio3D = {
  id: 'agachamento-goblet',
  camera: { azimute: 48, elevacao: 9, altura: 2.1, alvo: [0, 0.9, 0.03] },
  fases: descerSubir({ desce: 'Desça com o tronco reto', sobe: 'Empurre o chão com os pés', tDesce: 2.4, tSobe: 1.5, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const kg = 16;
    const peso = halter(grupo, kg);
    const { raio } = medidasHalter(kg);
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.966, 0.475, u), lerp(-0.005, -0.17, u)], inclina: lerp(1, 21, u), coluna: { flex: lerp(-3, 1, u) } };
        const c = noTronco(tronco, 'peito', [0, 1.3, 0.152 + raio]);
        const cima = direcaoTronco(tronco, 'peito', [0, 1, 0]);
        const frente = direcaoTronco(tronco, 'peito', [0, 0, 1]);
        peso.por(c, cima);
        const no = (x: number, y: number, z: number): V3 => soma(soma([x, 0, 0], cima, y), frente, z);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, lerp(-0.02, -0.12, u), 1] },
          // Palmas por baixo da ponta de cima, com os dedos subindo pelos lados.
          mao: maoAberta(soma(c, no(0.066, 0.064, 0.002)), no(-0.22, 0.5, 0.84), no(-0.49, 0.69, -0.54), no(0.12, -1, -0.45)),
          pe: { ponto: [0.2, 0, 0], frente: [0.42, 0, 1], joelho: [0.6, 0.1, 1] },
          escapula: { avanca: 4 },
        });
      },
    };
  },
};

export const afundoHalteres: Exercicio3D = {
  id: 'afundo-halteres',
  camera: { azimute: 56, elevacao: 8, altura: 2.15, alvo: [0, 0.86, -0.05] },
  fases: descerSubir({ desce: 'Desça reto', sobe: 'Empurre o chão com o pé', tDesce: 2.4, tSobe: 1.4, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const [he, hd] = [halter(grupo, 12), halter(grupo, 12)];
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.86, 0.525, u), lerp(-0.02, -0.03, u)], inclina: lerp(6, 13, u), coluna: { flex: -3 } };
        const mao = maoSolta(tronco, 0.33);
        const maoD = espelharMao(mao);
        he.por(mao.ponto, mao.eixo);
        hd.por(maoD.ponto, mao.eixo);
        return {
          tronco,
          maoE: mao,
          maoD,
          peE: { ponto: [0.11, 0, 0.355], frente: [0.08, 0, 1], joelho: [0.12, 0, 1] },
          peD: pePelaBola([-0.11, lerp(0.006, 0.016, u), -0.55], lerp(48, 68, u), 0, [-0.05, -0.6, 1]),
          escapulaE: { sobe: -2 },
          escapulaD: { sobe: -2 },
        };
      },
    };
  },
};

export const stiffHalteres: Exercicio3D = {
  id: 'stiff-halteres',
  camera: { azimute: 118, elevacao: 8, altura: 2.1, alvo: [0, 0.88, 0] },
  fases: descerSubir({ desce: 'Leve o quadril para trás', sobe: 'Suba apertando os glúteos', tDesce: 2.6, tSobe: 1.5, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const [he, hd] = [halter(grupo, 14), halter(grupo, 14)];
    const pe: V3 = [0.12, 0, 0];
    return {
      grupo,
      quadro(u) {
        const p: V3 = [0.17, trilha([0.848, 0.742, 0.642, 0.545, 0.45], u), trilha([0.186, 0.141, 0.112, 0.104, 0.064], u)];
        he.por(p);
        hd.por([-p[0], p[1], p[2]]);
        const mao: PoseMao = { ponto: p, eixo: [-1, 0, 0], cotovelo: [1, 0, -0.5] };
        return simetrica({
          tronco: pendurar(mao, trilha([-0.212, -0.048, 0.046, 0.095, 0.172], u), 0.834, pe),
          cabeca: { flex: lerp(0, -14, u) },
          mao,
          pe: { ponto: pe, frente: [0.16, 0, 1], joelho: [0.12, 0, 1] },
          escapula: ESCAPULA,
        });
      },
    };
  },
};

export const terraHalteres: Exercicio3D = {
  id: 'terra-halteres',
  camera: { azimute: 126, elevacao: 9, altura: 2.15, alvo: [0, 0.86, -0.02] },
  fases: puxarVoltar({ puxa: 'Empurre o chão com os pés', volta: 'Desça com o quadril para trás', tPuxa: 1.8, tVolta: 2.2, segura: 0.5, descansa: 0.7 }),
  criar() {
    const grupo = new Group();
    const kg = 20;
    const [he, hd] = [halter(grupo, kg), halter(grupo, kg)];
    const pe: V3 = [0.11, 0, 0];
    const chao = medidasHalter(kg).raio;
    return {
      grupo,
      quadro(u) {
        const p: V3 = [lerp(0.29, 0.3, u), lerp(chao, 0.838, u), trilha([0.075, 0.072, 0.066, 0.058, 0.05], u)];
        he.por(p, [0, 0, 1]);
        hd.por([-p[0], p[1], p[2]], [0, 0, 1]);
        const mao: PoseMao = { ponto: p, eixo: [0, 0, 1], cotovelo: [0.5, 0, -1] };
        return simetrica({
          tronco: pendurar(mao, trilha([0.1, 0.118, 0.133, 0.123, -0.02], u), trilha([0.49, 0.645, 0.768, 0.828, 0.85], u), pe),
          cabeca: { flex: lerp(-18, 0, u) },
          mao,
          pe: { ponto: pe, frente: [0.2, 0, 1], joelho: [0.12, 0, 1] },
          escapula: ESCAPULA,
        });
      },
    };
  },
};

export const flexaoPernasHalter: Exercicio3D = {
  id: 'flexao-pernas-halter',
  camera: { azimute: 122, elevacao: 14, altura: 2.2, alvo: [0, 0.55, -0.55] },
  fases: puxarVoltar({ puxa: 'Dobre os joelhos', volta: 'Desça devagar', tPuxa: 1.4, tVolta: 3 }),
  criar() {
    const grupo = new Group();
    bancoAjustavel(grupo);
    const peso = halter(grupo, 8);
    const joelho: V3 = [0.075, 0.56, -0.86];
    return {
      grupo,
      quadro(u) {
        const g = (lerp(6, 78, u) * Math.PI) / 180;
        const canela: V3 = [0, Math.sin(g), -Math.cos(g)];
        const frente: V3 = [0, -Math.cos(g), -Math.sin(g)];
        const sola = soma(joelho, canela, 0.413 + PE.alturaTornozelo);
        // O cabo passa entre os arcos dos pés, com a ponta de cima nas solas.
        peso.por(soma(soma([0, sola[1], sola[2]], frente, 0.085), canela, -0.062), canela);
        return simetrica({
          tronco: { pos: [0, 0.585, -0.39], inclina: 89, coluna: { flex: -6 } },
          cabeca: { flex: -22 },
          // Dedos por baixo da beirada do assento.
          mao: maoAberta([0.142, 0.382, 0.24], [-0.85, 0, 0.5], [0, 1, 0], [1, -0.1, -0.8]),
          pe: { ponto: [0.067, sola[1], sola[2]], frente, cima: [0, -canela[1], -canela[2]], joelho: [0.1, -1, 0] },
        });
      },
    };
  },
};

export const panturrilhaUnilateral: Exercicio3D = {
  id: 'panturrilha-unilateral',
  camera: { azimute: 160, elevacao: 6, altura: 2.3, alvo: [-0.09, 1, 0.08] },
  fases: fasesPanturrilha,
  criar() {
    const grupo = new Group();
    const h = 0.14;
    degrau(grupo, h);
    coluna(grupo, [-0.45, 0, 0.36]);
    const peso = halter(grupo, 14);
    return {
      grupo,
      quadro(u) {
        const { pe, tronco } = naPonta([0.07, h + 0.004, 0.012], lerp(ALTO, FUNDO, u), 0.851);
        tronco.pos = [0.03, tronco.pos[1], tronco.pos[2]];
        const mao = maoSolta(tronco, 0.34);
        peso.por(mao.ponto, mao.eixo);
        const [, y, z] = tronco.pos;
        return {
          tronco,
          maoE: mao,
          maoD: { ponto: [-0.42, 1.6, 0.329], dedos: [-0.1, 1, 0.12], eixo: [1, 0, 0], cotovelo: [-0.7, -1, 0] },
          peE: pe,
          peD: { ponto: [-0.09, y - 0.5, z - 0.42], frente: [-0.05, -1, -0.35], cima: [0, -0.35, 1], joelho: [-0.05, -0.4, 1] },
          escapulaE: { sobe: -2 },
        };
      },
    };
  },
};

/** Halter atravessado no peito, com uma palma em cada ponta. */
const NAS_PONTAS = (kg: number, c: V3, dedos: V3, cotovelo: V3): PoseMao => maoAberta([medidasHalter(kg).metade + 0.024, c[1], c[2]], dedos, [-1, 0, 0], cotovelo);

/**
 * Halter em pé acima de quem está deitado: palma por baixo da ponta de cima, com o cabo entre o polegar e o indicador.
 * `c` = meio do cabo; `graus` = queda da ponta de cima para o lado dos pés.
 */
function emConcha(c: V3, graus: number, cotovelo: V3): PoseMao {
  const [cs, sn] = [Math.cos((graus * Math.PI) / 180), Math.sin((graus * Math.PI) / 180)];
  const v = (x: number, y: number, z: number): V3 => [x, y * cs - z * sn, y * sn + z * cs];
  return maoAberta(soma(c, v(0.0825, 0.072, 0.03)), v(-0.56, 0.2, -0.8), v(-0.41, 0.866, 0.287), cotovelo);
}

/** Deitado de costas com a pelve encaixada: lombar, costas e cabeça encostam no colchonete. */
const DE_COSTAS: PoseTronco = { pos: [0, 0.1235, 0], inclina: -101, coluna: { flex: 24 }, peito: -14 };
const NUCA = -15;

export const abdominalHalter: Exercicio3D = {
  id: 'abdominal-halter',
  camera: { azimute: 62, elevacao: 16, altura: 2.05, alvo: [0, 0.3, -0.08] },
  fases: puxarVoltar({ puxa: 'Enrole soltando o ar', volta: 'Desça devagar', tPuxa: 1.4, tVolta: 2.4, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    colchonete(grupo, [0, 0, -0.08], 1.64, 0.56);
    const kg = 8;
    const peso = halter(grupo, kg);
    return {
      grupo,
      quadro(u) {
        // A pelve gira para trás enquanto o alto das costas enrola: a lombar não sai do colchonete.
        const tronco: PoseTronco = { pos: DE_COSTAS.pos, inclina: lerp(-101, -107.3, u), coluna: { flex: lerp(24, 54, u) }, peito: lerp(-14, 6, u) };
        const c = noTronco(tronco, 'peito', [0, 1.36, 0.161 + medidasHalter(kg).raio]);
        peso.por(c);
        const d = direcaoTronco(tronco, 'peito', [0, 0.75, 0.65]);
        return simetrica({
          tronco,
          cabeca: { flex: lerp(NUCA, 6, u) },
          mao: NAS_PONTAS(kg, c, d, direcaoTronco(tronco, 'peito', [0.9, -0.85, 0.25])),
          pe: { ponto: [0.13, TOPO_COLCHONETE, 0.44], frente: [0.12, 0, 1], joelho: [0.1, 1, 0.3] },
        });
      },
    };
  },
};

const fasesDeadBug: Fase[] = [
  { nome: 'Estique uma perna', tipo: 'concentrica', dur: 2.4, de: 0, ate: 0.5, ar: 'solta' },
  { nome: 'Volte devagar', tipo: 'excentrica', dur: 1.8, de: 0.5, ate: 1, ar: 'inspira' },
  { nome: 'Estique a outra perna', tipo: 'concentrica', dur: 2.4, de: 1, ate: 1.5, ar: 'solta' },
  { nome: 'Volte devagar', tipo: 'excentrica', dur: 1.8, de: 1.5, ate: 2, ar: 'inspira' },
];

export const deadBugHalter: Exercicio3D = {
  id: 'dead-bug-halter',
  camera: { azimute: 60, elevacao: 15, altura: 2.3, alvo: [0, 0.42, 0.12] },
  fases: fasesDeadBug,
  criar() {
    const grupo = new Group();
    colchonete(grupo, [0, 0, 0.05], 1.9);
    const peso = halter(grupo, 8);
    const o = noTronco(DE_COSTAS, 'peito', JUNTA.ombro);
    const c: V3 = [0, o[1] + 0.5, o[2] + 0.1];
    const INCLINA = 14;
    peso.por(c, [0, Math.cos((INCLINA * Math.PI) / 180), Math.sin((INCLINA * Math.PI) / 180)]);
    const mao = emConcha(c, INCLINA, [1, 0, 0.3]);
    const q = noTronco(DE_COSTAS, 'quadril', JUNTA.coxa);
    /** e = 0: quadril e joelho a 90 graus. e = 1: perna esticada, calcanhar perto do chão. */
    const perna = (e: number, x: number): PosePe => {
      const a: V3 = [x, lerp(q[1] + 0.442, 0.165, e), q[2] + lerp(0.41, 0.846, e)];
      const frente: V3 = [0, 1, lerp(0.35, 0.3, e)];
      const cima: V3 = [0, 0.33 / Math.hypot(1, 0.33), -1 / Math.hypot(1, 0.33)];
      return { ponto: soma(a, cima, -PE.alturaTornozelo), frente, cima, joelho: [0, 1, -0.4] };
    };
    return {
      grupo,
      quadro(u) {
        return {
          tronco: DE_COSTAS,
          cabeca: { flex: NUCA },
          maoE: mao,
          maoD: espelharMao(mao),
          peE: perna(Math.max(0, 1 - Math.abs(u - 0.5) * 2), 0.1),
          peD: perna(Math.max(0, 1 - Math.abs(u - 1.5) * 2), -0.1),
        };
      },
    };
  },
};

/** Onde a barra encosta no trapézio, na pose em pé. */
const NAS_COSTAS: V3 = [0, 1.519, -0.117];

/** Leva o tronco para baixo da barra do Smith, que só corre em z = 0. Devolve a altura da barra. */
function sobABarra(t: PoseTronco): number {
  const b = noTronco(t, 'peito', NAS_COSTAS);
  t.pos = [t.pos[0], t.pos[1], t.pos[2] - b[2]];
  return b[1];
}
const maoNasCostas = (y: number): PoseMao => ({ ponto: [0.37, y, 0], eixo: [-1, 0, 0], cotovelo: [0.25, -1, -0.45], punho: 20 });

export const agachamentoSmith: Exercicio3D = {
  id: 'agachamento-smith',
  camera: { azimute: 68, elevacao: 9, altura: 2.45, alvo: [0, 1.03, 0.08] },
  fases: descerSubir({ desce: 'Desça como se fosse sentar', sobe: 'Suba soltando o ar', tDesce: 2.4, tSobe: 1.5, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const maquina = smith(grupo, { altura: 0.84 });
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.96, 0.49, u), 0], inclina: lerp(4, 27, Math.sqrt(u) * 0.35 + u * 0.65), coluna: { flex: lerp(-3, 1, u) } };
        const y = sobABarra(tronco);
        maquina.barra(y);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, lerp(-0.02, -0.16, u), 1] },
          mao: maoNasCostas(y),
          pe: { ponto: [0.2, 0, 0.08], frente: [0.36, 0, 1], joelho: [0.55, 0.1, 1] },
          escapula: { avanca: -12, sobe: 4 },
        });
      },
    };
  },
};

export const bulgaroSmith: Exercicio3D = {
  id: 'bulgaro-smith',
  camera: { azimute: 70, elevacao: 9, altura: 2.6, alvo: [0, 1.03, -0.28] },
  fases: descerSubir({ desce: 'Desça reto', sobe: 'Empurre o chão com o pé', tDesce: 2.4, tSobe: 1.4, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const maquina = smith(grupo, { altura: 0.94, kgs: [10] });
    const banco = -0.892;
    bancoAjustavel(grupo, { pos: [0, 0, banco] });
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.902, 0.508, u), 0], inclina: lerp(12, 16, u), coluna: { flex: -3 } };
        const y = sobABarra(tronco);
        maquina.barra(y);
        const mao = maoNasCostas(y);
        return {
          tronco,
          cabeca: { olhar: [0, -0.08, 1] },
          maoE: mao,
          maoD: espelharMao(mao),
          peE: { ponto: [0.11, 0, 0.35], frente: [0.08, 0, 1], joelho: [0.12, 0, 1] },
          peD: peNoBanco(-0.1, banco + BEIRA),
          escapulaE: { avanca: -12, sobe: 4 },
          escapulaD: { avanca: -12, sobe: 4 },
        };
      },
    };
  },
};

export const supinoInclinadoSmith: Exercicio3D = {
  id: 'supino-inclinado-smith',
  camera: { azimute: 46, elevacao: 15, altura: 2.5, alvo: [0, 1, 0.05] },
  fases: descerSubir({ desce: 'Desça até o alto do peito', sobe: 'Empurre soltando o ar', tDesce: 2.3, tSobe: 1.3 }),
  criar() {
    const grupo = new Group();
    // Banco no lugar em que a barra desce no alto do peito (z = 0).
    const Z = 0.286;
    const maquina = smith(grupo, { altura: 0.84, vira: 180 });
    const banco = bancoAjustavel(grupo, { encosto: 30, pos: [0, 0, Z] });
    const tronco: PoseTronco = { pos: banco.noEncosto(0.068, 0.117), inclina: -60, coluna: { flex: 0 }, peito: -2 };
    const peito = noTronco(tronco, 'peito', [0, 1.385, 0.157]);
    const ombro = noTronco(tronco, 'peito', JUNTA.ombro);
    // A escápula sobe uns 2 cm com o braço: soma isso, para o cotovelo quase esticar.
    const alto = ombro[1] + 0.022 + Math.sqrt(BRACO ** 2 - (0.39 - ombro[0]) ** 2 - ombro[2] ** 2);
    return {
      grupo,
      quadro(u) {
        const y = lerp(alto, peito[1], u);
        maquina.barra(y);
        return simetrica({
          tronco,
          cabeca: { flex: -19 },
          mao: { ponto: [0.39, y, 0], eixo: [-1, 0, 0], cotovelo: [0.75, -1, 0.45], punho: 16 },
          pe: { ponto: [0.25, 0, Z + 0.36], joelho: [0.25, 1, 0.4] },
          escapula: { avanca: -3, sobe: -3 },
        });
      },
    };
  },
};

export const encolhimentoSmith: Exercicio3D = {
  id: 'encolhimento-smith',
  camera: { azimute: 140, elevacao: 8, altura: 2.45, alvo: [0, 1.05, 0.05] },
  fases: puxarVoltar({ puxa: 'Suba os ombros', volta: 'Desça devagar', tPuxa: 1.1, tVolta: 2.3, segura: 1 }),
  criar() {
    const grupo = new Group();
    const maquina = smith(grupo, { altura: 0.74 });
    const tronco: PoseTronco = { pos: [0, 0.97, -0.167], inclina: 2, coluna: { flex: -2 } };
    const o = noTronco(tronco, 'peito', JUNTA.ombro);
    return {
      grupo,
      quadro(u) {
        const sobe = lerp(-6, 20, u);
        // O ombro gira em volta da clavícula (0,166 m); a barra sobe junto, com o braço esticado.
        const y = o[1] + 0.166 * Math.sin((sobe * Math.PI) / 180) - Math.sqrt(BRACO ** 2 - 0.05 ** 2 - o[2] ** 2);
        maquina.barra(y);
        return simetrica({
          tronco,
          mao: { ponto: [0.235, y, 0], eixo: [-1, 0, 0], cotovelo: [1, 0, -0.5] },
          pe: { ponto: [0.13, 0, -0.205], frente: [0.2, 0, 1], joelho: [0.2, 0, 1] },
          escapula: { sobe },
        });
      },
    };
  },
};
