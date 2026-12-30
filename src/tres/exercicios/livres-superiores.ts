/** Barras, halteres e barra fixa para costas, ombros, peito e braços. */
import { Group, Vector3 } from 'three';
import { espelharMao, lerp, mistura, pePelaBola, simetrica, type V3 } from './comum.ts';
import { COMPRIMENTO, JUNTA, MAO } from '../esqueleto.ts';
import { direcaoTronco, noTronco, type PoseCabeca, type PoseEscapula, type PoseMao, type PosePe, type PoseTronco } from '../pose.ts';
import { descerSubir, puxarVoltar } from '../ritmo.ts';
import { vec, type Montagem } from '../kit.ts';
import type { Exercicio3D } from '../tipos3d.ts';
import { bancoAjustavel, barraCurta, barraFixa, barraReta, halter } from '../equipamentos/livres.ts';

const RAD = Math.PI / 180;
const v3 = (v: Vector3): V3 => [v.x, v.y, v.z];

/** Vai da direção a até a direção b girando, sem encurtar: é o que mantém o arco redondo. */
function girar(a: V3, b: V3, u: number): V3 {
  const [p, q] = [vec(a).normalize(), vec(b).normalize()];
  const ang = p.angleTo(q);
  if (ang < 1e-4) return v3(p);
  return v3(p.multiplyScalar(Math.sin((1 - u) * ang)).addScaledVector(q, Math.sin(u * ang)).divideScalar(Math.sin(ang)));
}

/**
 * Punho esquerdo a partir das direções do braço e do antebraço no espaço. É a conta de `resolver` ao contrário
 * (mesmo ajuste automático da escápula), então o cotovelo fica exatamente onde o exercício pede.
 */
function punhoEm(t: PoseTronco, sup: V3, ante: V3, esc: PoseEscapula = {}): Vector3 {
  const a = vec(sup).normalize();
  const elev = a.angleTo(vec(direcaoTronco(t, 'peito', [0, -1, 0]))) / RAD;
  const sobe = 0.24 * Math.max(0, elev - 35) + (esc.sobe ?? 0);
  const avanca = 9 * Math.max(-0.7, a.dot(vec(direcaoTronco(t, 'peito', [0, 0, 1])))) + (esc.avanca ?? 0);
  const ombro = vec(JUNTA.ombro).sub(vec(JUNTA.clavicula)).applyAxisAngle(new Vector3(0, 0, 1), sobe * RAD).applyAxisAngle(new Vector3(0, 1, 0), -avanca * RAD).add(vec(JUNTA.clavicula));
  return vec(noTronco(t, 'peito', v3(ombro))).addScaledVector(a, COMPRIMENTO.braco).addScaledVector(vec(ante).normalize(), COMPRIMENTO.antebraco);
}

/** Mão fechada na ponta desse braço, com o cabo perpendicular ao antebraço. */
function braco(t: PoseTronco, sup: V3, ante: V3, eixo: V3, esc: PoseEscapula = {}): PoseMao {
  const [a, f] = [vec(sup).normalize(), vec(ante).normalize()];
  const e = vec(eixo).addScaledVector(f, -f.dot(vec(eixo))).normalize();
  const p = punhoEm(t, sup, ante, esc).addScaledVector(f, MAO.pegada.dedos).addScaledVector(new Vector3().crossVectors(f, e), MAO.pegada.palma);
  return { ponto: v3(p), eixo: v3(e), cotovelo: v3(a.sub(f)) };
}

/**
 * Empurrar com halteres: o braço gira no ombro e o antebraço fica em pé, com o punho em cima do cotovelo.
 * Só no alto ele inclina um pouco para dentro. u = 0 embaixo, 1 em cima.
 */
const empurrar = (t: PoseTronco, embaixo: V3, emcima: V3, punho: number, esc: PoseEscapula = {}) => (u: number): PoseMao => ({
  ...braco(t, girar(embaixo, emcima, u), girar([0, 1, 0], [-0.12, 1, 0], u), [-1, 0, 0], esc),
  eixo: [-1, 0, 0],
  punho,
});

/** Par de halteres que segue as mãos. */
function parDeHalteres(grupo: Group, kg: number): (e: PoseMao, d?: PoseMao) => void {
  const [hE, hD] = [halter(grupo, kg), halter(grupo, kg)];
  return (e, d = espelharMao(e)) => {
    hE.por(e.ponto, e.eixo);
    hD.por(d.ponto, d.eixo);
  };
}

const EM_PE: PoseTronco = { pos: [0, 0.968, 0], coluna: { flex: -2 } };
const PE: PosePe = { ponto: [0.14, 0, -0.02], frente: [0.22, 0, 1], joelho: [0.2, 0, 1] };
/** Sentado no banco com encosto alto: pés à frente da base do banco. */
const PE_SENTADO: PosePe = { ponto: [0.25, 0, 0.53], frente: [0.25, 0, 1], joelho: [0.3, 1, 0.4] };

export const remadaCurvada: Exercicio3D = {
  id: 'remada-curvada',
  camera: { azimute: 122, elevacao: 14, altura: 2, alvo: [0.16, 0.77, 0.24] },
  fases: puxarVoltar({ puxa: 'Puxe até a barriga', volta: 'Desça até esticar', tPuxa: 1.2, tVolta: 2.2 }),
  criar() {
    const grupo = new Group();
    const barra = barraReta(grupo, [20]);
    const tronco: PoseTronco = { pos: [0, 0.89, -0.225], inclina: 46, coluna: { flex: -3 } };
    const alto = noTronco(tronco, 'torax', [0, 1.21, 0.17]);
    return {
      grupo,
      quadro(u) {
        const p = mistura([0, 0.596, 0.13], alto, u);
        barra.por(p);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, -1, 0.95] },
          mao: { ponto: [0.29, p[1], p[2]], eixo: [-1, 0, 0], cotovelo: [lerp(0.6, 0.35, u), 0.4, -1] },
          pe: { ...PE, ponto: [0.14, 0, 0.02] },
          escapula: { avanca: lerp(6, -14, u), sobe: lerp(2, -3, u) },
        });
      },
    };
  },
};

export const desenvolvimentoHalteres: Exercicio3D = {
  id: 'desenvolvimento-halteres',
  camera: { azimute: 42, elevacao: 10, altura: 2.35, alvo: [0, 0.88, 0.1] },
  fases: puxarVoltar({ puxa: 'Empurre para cima', volta: 'Desça até as orelhas', tPuxa: 1.3, tVolta: 2.2 }),
  criar() {
    const grupo = new Group();
    const banco = bancoAjustavel(grupo, { encosto: 78 });
    const mover = parDeHalteres(grupo, 12);
    const tronco: PoseTronco = { pos: banco.noEncosto(0.12, 0.123), inclina: -12, coluna: { flex: -2 } };
    const maos = empurrar(tronco, [0.85, -0.38, 0.33], [0.1, 1, 0.08], 10);
    return {
      grupo,
      quadro(u) {
        const mao = maos(u);
        mover(mao);
        return simetrica({ tronco, cabeca: { olhar: [0, 0, 1] }, mao, pe: PE_SENTADO });
      },
    };
  },
};

/** Arco lateral: cotovelo com dobra fixa, braço um pouco à frente do corpo. */
const LATERAL = {
  bracoBaixo: [0.27, -1, 0.02] as V3, anteBaixo: [0.16, -1, 0.22] as V3,
  bracoAlto: [0.94, 0, 0.34] as V3, anteAlto: [0.85, -0.02, 0.53] as V3,
};
const maoLateral = (t: PoseTronco, u: number): PoseMao => braco(t, girar(LATERAL.bracoBaixo, LATERAL.bracoAlto, u), girar(LATERAL.anteBaixo, LATERAL.anteAlto, u), [0, 0, 1]);

export const elevacaoLateral: Exercicio3D = {
  id: 'elevacao-lateral',
  camera: { azimute: 35, elevacao: 8, altura: 2.2, alvo: [0, 0.98, 0] },
  fases: puxarVoltar({ puxa: 'Abra os braços', volta: 'Desça controlando', tPuxa: 1.3, tVolta: 2.3 }),
  criar() {
    const grupo = new Group();
    const mover = parDeHalteres(grupo, 6);
    return {
      grupo,
      quadro(u) {
        const mao = maoLateral(EM_PE, u);
        mover(mao);
        return simetrica({ tronco: EM_PE, cabeca: { olhar: [0, 0, 1] }, mao, pe: PE });
      },
    };
  },
};

export const roscaDireta: Exercicio3D = {
  id: 'rosca-direta',
  camera: { azimute: 42, elevacao: 8, altura: 2.15, alvo: [0, 0.95, 0.05] },
  fases: puxarVoltar({ puxa: 'Suba até o peito', volta: 'Desça até esticar', tPuxa: 1.3, tVolta: 2.3 }),
  criar() {
    const grupo = new Group();
    const barra = barraCurta(grupo);
    return {
      grupo,
      quadro(u) {
        const m = braco(EM_PE, [0.14, -1, 0.1], girar([-0.02, -1, 0.39], [-0.02, 0.72, 0.65], u), [1, 0, 0]);
        barra.por([0, m.ponto[1], m.ponto[2]]);
        return simetrica({
          tronco: EM_PE,
          cabeca: { olhar: [0, 0, 1] },
          mao: { ...m, ponto: [0.215, m.ponto[1], m.ponto[2]], eixo: [1, 0, 0] },
          pe: PE,
          escapula: { avanca: -4 },
        });
      },
    };
  },
};

/** Ombros para trás e para baixo, presos no banco. */
const NO_BANCO: PoseEscapula = { avanca: -4, sobe: -3 };
/** Supino com halteres: embaixo, os cotovelos ficam a 60 graus do tronco. u = 0 em cima, 1 embaixo. */
function empurrarDeitado(t: PoseTronco): (u: number) => PoseMao {
  const maos = empurrar(t, direcaoTronco(t, 'peito', [0.8, -0.46, -0.38]), [0.1, 1, 0.05], 14, NO_BANCO);
  return (u) => maos(1 - u);
}

export const supinoInclinadoHalteres: Exercicio3D = {
  id: 'supino-inclinado-halteres',
  camera: { azimute: 48, elevacao: 14, altura: 2.2, alvo: [0, 0.72, -0.08] },
  fases: descerSubir({ desce: 'Desça ao lado do peito', sobe: 'Empurre soltando o ar', tDesce: 2.3 }),
  criar() {
    const grupo = new Group();
    const banco = bancoAjustavel(grupo, { encosto: 30 });
    const mover = parDeHalteres(grupo, 16);
    const tronco: PoseTronco = { pos: banco.noEncosto(0.08, 0.128), inclina: -60, coluna: { flex: -5 } };
    const maos = empurrarDeitado(tronco);
    return {
      grupo,
      quadro(u) {
        const mao = maos(u);
        mover(mao);
        return simetrica({ tronco, cabeca: { flex: -11 }, mao, pe: { ponto: [0.3, 0, 0.38], joelho: [0.3, 1, 0.4] }, escapula: NO_BANCO });
      },
    };
  },
};

export const barraFixaPronada: Exercicio3D = {
  id: 'barra-fixa',
  camera: { azimute: 142, elevacao: 4, altura: 2.75, alvo: [0, 1.35, -0.05] },
  fases: puxarVoltar({ puxa: 'Suba soltando o ar', volta: 'Desça até esticar', tPuxa: 1.6, tVolta: 2.5 }),
  criar() {
    const grupo = new Group();
    const H = 2.3;
    barraFixa(grupo, H);
    return {
      grupo,
      quadro(u) {
        // O tronco inclina para trás na subida: o quadril fica embaixo da barra e o rosto passa sem tocar nela.
        const s = Math.sin((u * Math.PI) / 2);
        const tronco: PoseTronco = { pos: [0, lerp(1.1, 1.755, u), lerp(0.03, -0.01, s)], inclina: lerp(-2, -18, s), coluna: { flex: lerp(-2, -8, u) } };
        const [y, z] = [tronco.pos[1] - 0.6, tronco.pos[2] - 0.36];
        return simetrica({
          tronco,
          cabeca: { olhar: [0, lerp(0.15, 0.05, u), 1] },
          mao: { ponto: [0.34, H, 0], eixo: [-1, 0, 0], cotovelo: [1, -0.5, lerp(0.6, 0.3, u)] },
          pe: { ponto: [0.12, y, z - 0.106], frente: [0.08, -1, 0], cima: [0, 0, 1], joelho: [0.12, -0.5, 1] },
          escapula: { sobe: lerp(8, -8, u), avanca: lerp(0, -10, u) },
        });
      },
    };
  },
};

export const crucifixoInverso: Exercicio3D = {
  id: 'crucifixo-inverso',
  camera: { azimute: 128, elevacao: 20, altura: 2.3, alvo: [0, 0.72, 0.05] },
  fases: puxarVoltar({ puxa: 'Abra os braços', volta: 'Desça controlando', tPuxa: 1.3, tVolta: 2.3, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const mover = parDeHalteres(grupo, 5);
    const tronco: PoseTronco = { pos: [0, 0.88, -0.25], inclina: 70, coluna: { flex: -3 } };
    return {
      grupo,
      quadro(u) {
        const esc: PoseEscapula = { avanca: lerp(4, -12, u) };
        const mao = braco(tronco, girar([0.3, -1, 0.05], [1, 0.02, 0.08], u), girar([-0.06, -1, 0.05], [0.94, -0.33, 0.08], u), [0, 0, 1], esc);
        mover(mao);
        return simetrica({ tronco, cabeca: { olhar: [0, -1, 0.5] }, mao, pe: { ...PE, ponto: [0.14, 0, 0] }, escapula: esc });
      },
    };
  },
};

/** Só os ombros sobem; a mão acompanha na mesma medida. */
const ENCOLHE = (u: number): PoseEscapula => ({ sobe: lerp(-3, 16, u), avanca: -3 });

export const encolhimento: Exercicio3D = {
  id: 'encolhimento',
  camera: { azimute: 142, elevacao: 10, altura: 2.25, alvo: [0.17, 0.92, 0.13] },
  fases: puxarVoltar({ puxa: 'Suba os ombros', volta: 'Desça controlando', tPuxa: 1.1, tVolta: 2.2, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const barra = barraReta(grupo, [20]);
    return {
      grupo,
      quadro(u) {
        const esc = ENCOLHE(u);
        const { ponto, cotovelo } = braco(EM_PE, [0.14, -1, 0.3], [0.05, -1, 0.43], [-1, 0, 0], esc);
        barra.por([0, ponto[1], 0.176]);
        return simetrica({ tronco: EM_PE, cabeca: { olhar: [0, 0, 1] }, mao: { ponto: [0.25, ponto[1], 0.176], eixo: [-1, 0, 0], cotovelo }, pe: PE, escapula: esc });
      },
    };
  },
};

/** Rosca com halter: braço parado, antebraço gira no cotovelo. `palma` de 0 (neutra) a 1 (virada para cima). */
function maoRosca(u: number, palma: number): PoseMao {
  const f = girar([0.2, -1, 0.14], [0.04, 0.64, 0.77], u);
  const g = (palma * Math.PI) / 2;
  return braco(EM_PE, [0.23, -1, -0.03], f, [Math.sin(g), f[2] * Math.cos(g), -f[1] * Math.cos(g)]);
}

export const roscaMartelo: Exercicio3D = {
  id: 'rosca-martelo',
  camera: { azimute: 45, elevacao: 8, altura: 2.15, alvo: [0, 0.95, 0.05] },
  fases: puxarVoltar({ puxa: 'Suba os dois halteres', volta: 'Desça até esticar', tPuxa: 1.3, tVolta: 2.3 }),
  criar() {
    const grupo = new Group();
    const mover = parDeHalteres(grupo, 10);
    return {
      grupo,
      quadro(u) {
        const mao = maoRosca(u, 0);
        mover(mao);
        return simetrica({ tronco: EM_PE, cabeca: { olhar: [0, 0, 1] }, mao, pe: PE });
      },
    };
  },
};

/** Deitado no banco reto, com a cabeça perto da ponta. */
const DEITADO: PoseTronco = { pos: [0, 0.573, 0.06], inclina: -87.5, coluna: { flex: -5 } };
const PE_DEITADO: PosePe = { ponto: [0.3, 0, 0.42], joelho: [0.25, 1, 0.4] };
const NUCA_NO_BANCO: PoseCabeca = { flex: -20 };

export const supinoRetoHalteres: Exercicio3D = {
  id: 'supino-reto-halteres',
  camera: { azimute: 48, elevacao: 20, altura: 2.15, alvo: [0, 0.6, -0.12] },
  fases: descerSubir({ desce: 'Desça ao lado do peito', sobe: 'Empurre soltando o ar', tDesce: 2.3 }),
  criar() {
    const grupo = new Group();
    bancoAjustavel(grupo);
    const mover = parDeHalteres(grupo, 16);
    const maos = empurrarDeitado(DEITADO);
    return {
      grupo,
      quadro(u) {
        const mao = maos(u);
        mover(mao);
        return simetrica({ tronco: DEITADO, cabeca: NUCA_NO_BANCO, mao, pe: PE_DEITADO, escapula: NO_BANCO });
      },
    };
  },
};

export const crucifixoHalteres: Exercicio3D = {
  id: 'crucifixo-halteres',
  camera: { azimute: 40, elevacao: 22, altura: 2.3, alvo: [0, 0.6, -0.12] },
  fases: descerSubir({ desce: 'Abra os braços em arco', sobe: 'Feche apertando o peito', tDesce: 2.4, tSobe: 1.5 }),
  criar() {
    const grupo = new Group();
    bancoAjustavel(grupo);
    const mover = parDeHalteres(grupo, 10);
    return {
      grupo,
      quadro(u) {
        const mao = braco(DEITADO, girar([0.17, 1, 0.08], [0.95, -0.22, 0.2], u), girar([-0.34, 1, 0.08], [0.93, 0.28, 0.2], u), [0, 0, -1], NO_BANCO);
        mover(mao);
        return simetrica({ tronco: DEITADO, cabeca: NUCA_NO_BANCO, mao, pe: PE_DEITADO, escapula: NO_BANCO });
      },
    };
  },
};

export const remadaUnilateral: Exercicio3D = {
  id: 'remada-unilateral',
  camera: { azimute: 120, elevacao: 24, altura: 2, alvo: [-0.05, 0.64, -0.2] },
  fases: puxarVoltar({ puxa: 'Puxe o cotovelo para trás', volta: 'Desça até esticar', tPuxa: 1.2, tVolta: 2.2 }),
  criar() {
    const grupo = new Group();
    bancoAjustavel(grupo, { pos: [-0.13, 0, 0.24] });
    const peso = halter(grupo, 20);
    const tronco: PoseTronco = { pos: [0, 0.93, -0.25], inclina: 82, coluna: { flex: -3 } };
    return {
      grupo,
      quadro(u) {
        const escapulaE: PoseEscapula = { avanca: lerp(6, -12, u) };
        const maoE = braco(tronco, girar([0.12, -1, 0.02], [0.36, 0.34, -0.87], u), girar([0.08, -1, 0], [0.18, -1, 0.08], u), [0, 0, 1], escapulaE);
        peso.por(maoE.ponto, maoE.eixo);
        return {
          tronco,
          cabeca: { olhar: [0, -1, 0.45] },
          maoE,
          // Palma inteira no banco, um pouco à frente do ombro. O lado do polegar sobe 14 graus para assentar.
          maoD: { ponto: [-0.165, 0.453, 0.445], eixo: [0.97, 0.242, 0], dedos: [0, -0.105, 1], cotovelo: [-0.4, 0, -1] },
          peE: { ponto: [0.27, 0, -0.12], frente: [0.3, 0, 1], joelho: [0.3, 0, 1] },
          // Joelho e canela no banco, com o pé solto depois da ponta.
          peD: { ponto: [-0.13, 0.585, -0.86], frente: [0, -0.75, -0.66], cima: [0, -0.66, 0.75], joelho: [0, -1, 0.3] },
          escapulaE,
        };
      },
    };
  },
};

/**
 * Duas mãos em concha por baixo da ponta de cima de um halter em pé, com o cabo entre polegares e indicadores.
 * Põe o halter no lugar e devolve a mão esquerda. `cabo` = graus do halter: 90 em pé, mais que 90 com a ponta de cima
 * caindo para trás da cabeça. `ergue` = graus que os dedos sobem, de 0 a 12.
 */
function maosNoHalter(peso: Montagem, punho: Vector3, cabo: number, ergue: number, cotovelo: V3): PoseMao {
  const [g, e] = [cabo * RAD, ergue * RAD];
  const r = new Vector3(0, Math.sin(g), Math.cos(g));
  const tras = new Vector3(0, Math.cos(g), -Math.sin(g));
  const dedos = new Vector3(-0.574, 0, 0).addScaledVector(tras, 0.819).multiplyScalar(Math.cos(e)).addScaledVector(r, Math.sin(e));
  // O lado do polegar desce 30 graus. É o que encosta a palma no ferro.
  const lado = new Vector3(-0.819, 0, 0).addScaledVector(tras, -0.574);
  const polegar = lado.clone().multiplyScalar(0.866).addScaledVector(new Vector3().crossVectors(dedos, lado), -0.5);
  const palma = new Vector3().crossVectors(dedos, polegar);
  // Do meio do cabo até o centro da palma.
  const ate = new Vector3(0.0825, 0, 0).addScaledVector(tras, -0.03).addScaledVector(r, 0.0805 - 0.0009 * ergue);
  const meio = punho.clone().addScaledVector(dedos, 0.075).addScaledVector(palma, 0.021).sub(ate).setX(0);
  peso.por(v3(meio), v3(r));
  return { ponto: v3(meio.add(ate)), eixo: v3(polegar), dedos: v3(dedos), cotovelo };
}

export const pulloverHalter: Exercicio3D = {
  id: 'pullover-halter',
  camera: { azimute: 62, elevacao: 14, altura: 2.2, alvo: [0, 0.65, -0.24] },
  fases: descerSubir({ desce: 'Leve para trás da cabeça', sobe: 'Volte soltando o ar', tDesce: 2.8, tSobe: 1.6 }),
  criar() {
    const grupo = new Group();
    bancoAjustavel(grupo);
    const peso = halter(grupo, 16);
    return {
      grupo,
      quadro(u) {
        // Braços e halter giram juntos em volta dos ombros: a dobra do cotovelo não muda.
        const g = lerp(68, 160, u);
        const [sn, cs] = [Math.sin(g * RAD), Math.cos(g * RAD)];
        const a: V3 = [0.1, sn, cs];
        const f: V3 = [-0.356, 0.906 * sn + 0.229 * cs, 0.906 * cs - 0.229 * sn];
        const mao = maosNoHalter(peso, punhoEm(DEITADO, a, f), g + 8, 10, [a[0] - f[0], a[1] - f[1], a[2] - f[2]]);
        return simetrica({ tronco: DEITADO, cabeca: NUCA_NO_BANCO, mao, pe: PE_DEITADO });
      },
    };
  },
};

export const desenvolvimentoEmPe: Exercicio3D = {
  id: 'desenvolvimento-em-pe',
  camera: { azimute: 38, elevacao: 6, altura: 2.55, alvo: [0, 1.08, 0] },
  fases: puxarVoltar({ puxa: 'Empurre para cima', volta: 'Desça até as orelhas', tPuxa: 1.3, tVolta: 2.2 }),
  criar() {
    const grupo = new Group();
    const mover = parDeHalteres(grupo, 10);
    const maos = empurrar(EM_PE, [0.85, -0.38, 0.33], [0.1, 1, 0.06], 10);
    return {
      grupo,
      quadro(u) {
        const mao = maos(u);
        mover(mao);
        return simetrica({ tronco: EM_PE, cabeca: { olhar: [0, 0, 1] }, mao, pe: PE });
      },
    };
  },
};

export const elevacaoLateralSentado: Exercicio3D = {
  id: 'elevacao-lateral-sentado',
  camera: { azimute: 35, elevacao: 8, altura: 2.2, alvo: [0, 0.75, 0.1] },
  fases: puxarVoltar({ puxa: 'Abra os braços', volta: 'Desça controlando', tPuxa: 1.3, tVolta: 2.3 }),
  criar() {
    const grupo = new Group();
    const banco = bancoAjustavel(grupo, { encosto: 85 });
    const mover = parDeHalteres(grupo, 5);
    const tronco: PoseTronco = { pos: banco.noEncosto(0.132, 0.123), inclina: -5, coluna: { flex: -2 } };
    return {
      grupo,
      quadro(u) {
        const mao = maoLateral(tronco, u);
        mover(mao);
        return simetrica({ tronco, cabeca: { olhar: [0, 0, 1] }, mao, pe: PE_SENTADO });
      },
    };
  },
};

export const roscaHalteres: Exercicio3D = {
  id: 'rosca-halteres',
  camera: { azimute: 38, elevacao: 8, altura: 2.15, alvo: [0, 0.95, 0.05] },
  fases: [
    // u de 0 a 1 é o braço esquerdo subindo e descendo; de 1 a 2, o direito.
    { nome: 'Suba girando a palma', tipo: 'concentrica', dur: 1.2, de: 0, ate: 0.5, ar: 'solta' },
    { nome: 'Desça até esticar', tipo: 'excentrica', dur: 2, de: 0.5, ate: 1, ar: 'inspira' },
    { nome: 'Suba o outro braço', tipo: 'concentrica', dur: 1.2, de: 1, ate: 1.5, ar: 'solta' },
    { nome: 'Desça até esticar', tipo: 'excentrica', dur: 2, de: 1.5, ate: 2, ar: 'inspira' },
  ],
  criar() {
    const grupo = new Group();
    const mover = parDeHalteres(grupo, 10);
    return {
      grupo,
      quadro(u) {
        const sobe = (v: number) => Math.max(0, 1 - Math.abs(v - 0.5) * 2);
        const [e, d] = [sobe(u), sobe(u - 1)];
        const [maoE, maoD] = [maoRosca(e, Math.min(1, e * 1.6)), espelharMao(maoRosca(d, Math.min(1, d * 1.6)))];
        mover(maoE, maoD);
        return { ...simetrica({ tronco: EM_PE, cabeca: { olhar: [0, 0, 1] }, mao: maoE, pe: PE }), maoD };
      },
    };
  },
};

export const crucifixoInversoApoiado: Exercicio3D = {
  id: 'crucifixo-inverso-apoiado',
  camera: { azimute: 145, elevacao: 18, altura: 2.3, alvo: [0.16, 0.64, 0.13] },
  fases: puxarVoltar({ puxa: 'Abra os braços', volta: 'Desça controlando', tPuxa: 1.3, tVolta: 2.3, segura: 1 }),
  criar() {
    const grupo = new Group();
    // Banco virado: o encosto sobe para a frente do atleta, que fica de bruços nele.
    const banco = bancoAjustavel(grupo, { encosto: 40, vira: 180 });
    const mover = parDeHalteres(grupo, 5);
    const tronco: PoseTronco = { pos: banco.noEncosto(0.3, 0.138), inclina: 50, coluna: { flex: -3 } };
    return {
      grupo,
      quadro(u) {
        const esc: PoseEscapula = { avanca: lerp(4, -12, u) };
        const mao = braco(tronco, girar([0.3, -1, 0.05], [1, 0.02, 0.05], u), girar([-0.06, -1, 0.05], [0.94, -0.33, 0.05], u), [0, 0.3, 1], esc);
        mover(mao);
        return simetrica({ tronco, cabeca: { olhar: [0, -0.6, 1] }, mao, pe: pePelaBola([0.4, 0.006, -0.37], 35, 8, [0.3, -0.3, 1]), escapula: esc });
      },
    };
  },
};

export const encolhimentoHalteres: Exercicio3D = {
  id: 'encolhimento-halteres',
  camera: { azimute: 142, elevacao: 10, altura: 2.15, alvo: [0, 0.95, 0] },
  fases: puxarVoltar({ puxa: 'Suba os ombros', volta: 'Desça controlando', tPuxa: 1.1, tVolta: 2.2, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const mover = parDeHalteres(grupo, 20);
    return {
      grupo,
      quadro(u) {
        const esc = ENCOLHE(u);
        const mao = braco(EM_PE, [0.28, -1, 0], [0.2, -1, 0.08], [0, 0, 1], esc);
        mover(mao);
        return simetrica({ tronco: EM_PE, cabeca: { olhar: [0, 0, 1] }, mao, pe: PE, escapula: esc });
      },
    };
  },
};

export const tricepsFrancesHalter: Exercicio3D = {
  id: 'triceps-frances-halter',
  camera: { azimute: 125, elevacao: 10, altura: 2.35, alvo: [0, 0.9, 0.05] },
  fases: descerSubir({ desce: 'Desça atrás da cabeça', sobe: 'Estique soltando o ar', tDesce: 2.5, tSobe: 1.4 }),
  criar() {
    const grupo = new Group();
    const banco = bancoAjustavel(grupo, { encosto: 80 });
    const peso = halter(grupo, 12);
    const tronco: PoseTronco = { pos: banco.noEncosto(0.12, 0.123), inclina: -10, coluna: { flex: -2 } };
    const a: V3 = [0.03, 1, -0.05];
    return {
      grupo,
      quadro(u) {
        // O braço fica parado; o antebraço desce para trás e o halter continua quase na vertical.
        const g = lerp(6, 118, u) * RAD;
        const f: V3 = [-0.19, 0.98 * Math.cos(g), -0.98 * Math.sin(g)];
        const mao = maosNoHalter(peso, punhoEm(tronco, a, f), lerp(90, 80, u), lerp(12, 0, u), [a[0] - f[0], a[1] - f[1], a[2] - f[2]]);
        return simetrica({ tronco, cabeca: { olhar: [0, -0.05, 1] }, mao, pe: PE_SENTADO });
      },
    };
  },
};
