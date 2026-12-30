/** Exercícios no cabo: polia ajustável, crossover e remada baixa. */
import { Group, Mesh, SphereGeometry, Vector3 } from 'three';
import { espelharMao, espelharPe, lerp, mistura, pePelaBola, simetrica, soma, type V3 } from './comum.ts';
import { COMPRIMENTO, JUNTA, MAO, PE } from '../esqueleto.ts';
import { direcaoTronco, noTronco, resolver, type EsqueletoResolvido, type Pose, type PoseEscapula, type PoseMao, type PosePe, type PoseTronco } from '../pose.ts';
import { descerSubir, puxarVoltar } from '../ritmo.ts';
import { Cabo, distancia, tinta, vec, type Montagem } from '../kit.ts';
import type { Exercicio3D } from '../tipos3d.ts';
import { colchonete, degrau, TOPO_COLCHONETE } from '../equipamentos/livres.ts';
import {
  ARGOLA_ESTRIBO, ARGOLA_TRIANGULO, barraPolia, duasPolias, estribo, MEIO_TRIANGULO, PEGADOR, pegadores, polia, remadaBaixa, tornozeleira, triangulo,
  type SaidaCabo,
} from '../equipamentos/polias.ts';

const RAD = Math.PI / 180;
const v3 = (v: Vector3): V3 => [v.x, v.y, v.z];
/** Direção unitária de a até b. */
const rumo = (a: V3, b: V3): V3 => v3(vec(b).sub(vec(a)).normalize());

/** Vai da direção a até a direção b girando, sem encurtar. */
function girar(a: V3, b: V3, u: number): V3 {
  const [p, q] = [vec(a).normalize(), vec(b).normalize()];
  const ang = p.angleTo(q);
  if (ang < 1e-4) return v3(p);
  return v3(p.multiplyScalar(Math.sin((1 - u) * ang)).addScaledVector(q, Math.sin(u * ang)).divideScalar(Math.sin(ang)));
}

/** Direção que sai de `de` e abre `graus` para o lado de `para`. Com ela o cotovelo mantém a mesma dobra o movimento todo. */
function dobrar(de: V3, para: V3, graus: number): V3 {
  const a = vec(de).normalize();
  const lado = vec(para).addScaledVector(a, -a.dot(vec(para))).normalize();
  return v3(a.multiplyScalar(Math.cos(graus * RAD)).addScaledVector(lado, Math.sin(graus * RAD)));
}

/** Onde fica o ombro esquerdo com o braço apontado para `a` (unitário), já com o ajuste automático da escápula de `resolver`. */
function ombroCom(t: PoseTronco, a: Vector3, esc: PoseEscapula): Vector3 {
  const elev = a.angleTo(vec(direcaoTronco(t, 'peito', [0, -1, 0]))) / RAD;
  const sobe = 0.24 * Math.max(0, elev - 35) + (esc.sobe ?? 0);
  const avanca = 9 * Math.max(-0.7, a.dot(vec(direcaoTronco(t, 'peito', [0, 0, 1])))) + (esc.avanca ?? 0);
  const p = vec(JUNTA.ombro).sub(vec(JUNTA.clavicula)).applyAxisAngle(new Vector3(0, 0, 1), sobe * RAD).applyAxisAngle(new Vector3(0, 1, 0), -avanca * RAD).add(vec(JUNTA.clavicula));
  return vec(noTronco(t, 'peito', v3(p)));
}

/**
 * Mão esquerda a partir das direções do braço e do antebraço no espaço. É a conta de `resolver` ao contrário,
 * então o cotovelo fica exatamente onde o exercício pede. `esc` tem de ser a mesma escápula que vai na pose.
 */
function braco(t: PoseTronco, sup: V3, ante: V3, eixo: V3, esc: PoseEscapula = {}): PoseMao {
  const [a, f] = [vec(sup).normalize(), vec(ante).normalize()];
  const e = vec(eixo).addScaledVector(f, -f.dot(vec(eixo))).normalize();
  const p = ombroCom(t, a, esc)
    .addScaledVector(a, COMPRIMENTO.braco)
    .addScaledVector(f, COMPRIMENTO.antebraco + MAO.pegada.dedos)
    .addScaledVector(new Vector3().crossVectors(f, e), MAO.pegada.palma);
  return { ponto: v3(p), eixo: v3(e), cotovelo: v3(a.sub(f)) };
}

/**
 * Ponto da pegada a `alcance` metros do ombro esquerdo, no lado `x` e na direção (y, z) dada.
 * O padrão deixa o braço quase esticado, com o cotovelo em uns 168 graus.
 */
const BRACO_LONGO = 0.633;
function esticado(t: PoseTronco, x: number, dy: number, dz: number, esc: PoseEscapula = {}, alcance = BRACO_LONGO): V3 {
  let o = vec(noTronco(t, 'peito', JUNTA.ombro));
  let p: V3 = [x, 0, 0];
  for (let i = 0; i < 6; i++) {
    const r = Math.sqrt(alcance ** 2 - (x - o.x) ** 2) / Math.hypot(dy, dz);
    p = [x, o.y + dy * r, o.z + dz * r];
    o = ombroCom(t, vec(p).sub(o).normalize(), esc);
  }
  return p;
}

/**
 * Marca onde as placas descansam, um pouco antes do ponto em que o cabo fica mais curto (`curto`, em metros da roldana
 * até a argola). Assim elas acompanham o movimento todo sem encostar embaixo.
 */
const suspender = (maq: SaidaCabo, curto: number): void => maq.puxar(soma(maq.saida, FRENTE, curto - 0.07));

/**
 * Prende o estribo na mão, com o cabo da pegada perpendicular ao cabo de aço. Devolve a mão com o eixo corrigido.
 * `solta` é quanto a alça pode torcer para poupar o punho (0 = nada, 1 = segue a mão).
 * `frente` empurra a argola para a frente quando as fitas se apoiam no antebraço.
 */
function noEstribo(e: Montagem, maq: SaidaCabo, m: PoseMao, solta = 0, frente = 0): PoseMao {
  const d = vec(rumo([0, 0, 0], soma(rumo(m.ponto, maq.saida), [0, 0, frente])));
  const x = vec(m.eixo).normalize();
  const reto = x.clone().addScaledVector(d, -x.dot(d)).normalize();
  const eixo = reto.lerp(x, solta).normalize();
  e.por(m.ponto, v3(eixo), v3(d));
  maq.puxar(soma(m.ponto, v3(d.addScaledVector(eixo, -d.dot(eixo)).normalize()), ARGOLA_ESTRIBO));
  return { ...m, eixo: v3(eixo) };
}

/** Prende a barra curta no cabo, com o centro em `p`. */
const ARGOLA_BARRA = 0.075;
function naBarra(b: Montagem, maq: SaidaCabo, p: V3): void {
  const d = rumo(p, maq.saida);
  b.por(p, [1, 0, 0], d);
  maq.puxar(soma(p, d, ARGOLA_BARRA));
}

/** Corda que sai reta de dentro da mão e só depois faz a curva até a argola, sem quebrar no meio do punho. */
const TRECHOS = 14;
class Corda extends Group {
  private readonly fio = new Cabo(2 * TRECHOS + 5, 0.0125, 'corda');
  private readonly bolas = [1, -1].map(() => new Mesh(new SphereGeometry(0.027, 18, 14), tinta('borracha', false)));
  constructor(pai: Group) {
    super();
    this.name = 'corda';
    for (const b of this.bolas) b.castShadow = true;
    this.add(this.fio, ...this.bolas);
    pai.add(this);
  }
  /** `lado` são os pontos da metade esquerda, da bola até a argola. A direita é o espelho. */
  passar(lado: V3[]): void {
    const outro = lado.map(([x, y, z]): V3 => [-x, y, z]);
    this.fio.passar([...lado, ...[...outro].reverse()]);
    this.bolas[0].position.set(...lado[0]);
    this.bolas[1].position.set(...outro[0]);
  }
}

/** Até onde a corda sai reta da mão, do lado do dedo mindinho. */
const SAIDA_MAO = 0.05;
/**
 * Metade esquerda da corda: bola, mão, saída reta e curva até a argola.
 * `junta` 0 = as metades já saem abertas da argola, em V; 1 = saem juntas, na direção `d` do cabo.
 */
function meiaCorda(m: V3, ponta: V3, argola: V3, d: V3, junta: number): V3[] {
  const [a, b] = [soma(m, ponta, -SAIDA_MAO), soma(argola, [0.012, 0, 0])];
  const L = distancia(a, b);
  // Em V, a corda dobra logo na saída do punho e segue quase reta.
  const [c1, c2] = [soma(a, ponta, -L * lerp(0.17, 0.36, junta)), soma(b, mistura(rumo(b, a), oposto(d), junta), L * 0.36)];
  const curva = Array.from({ length: TRECHOS }, (_, i) => {
    const t = (i + 1) / TRECHOS;
    const w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
    return [0, 1, 2].map((e) => a[e] * w[0] + c1[e] * w[1] + c2[e] * w[2] + b[e] * w[3]) as unknown as V3;
  });
  return [soma(m, ponta, 0.075), m, a, ...curva];
}

/**
 * Passa a corda pelas duas mãos (iguais dos dois lados). `ponta` é para onde a bola aponta, na mão esquerda.
 * `meia` é o comprimento de cada metade. `junta`: veja `meiaCorda`; sem ele a corda vai reta da mão à argola.
 */
function naCorda(c: Corda, maq: SaidaCabo, m: V3, ponta: V3, meia: number, junta?: number): void {
  const p = v3(vec(ponta).normalize());
  // O cabo puxa na linha de onde a corda sai da mão, então corda e cabo ficam alinhados.
  const a = junta === undefined ? m : soma(m, p, -SAIDA_MAO);
  const meio: V3 = [0, a[1], a[2]];
  const d = rumo(meio, maq.saida);
  let argola = soma(meio, d, Math.sqrt(Math.max(meia ** 2 - a[0] ** 2, 0.0025)));
  let fio = [soma(m, p, 0.075), m, argola];
  // A curva é mais comprida que a reta: aproxima a argola até a corda voltar ao tamanho dela.
  for (let i = 0; junta !== undefined && i < 4; i++) {
    fio = meiaCorda(m, p, argola, d, junta);
    const L = fio.slice(1).reduce((s, q, j) => s + distancia(fio[j], q), 0) - 0.075;
    if (i < 3) argola = soma(argola, d, meia - L);
  }
  c.passar(fio);
  maq.puxar(argola);
}
const oposto = (v: V3): V3 => [-v[0], -v[1], -v[2]];

const FRENTE: V3 = [0, 0, 1];
const PE_NO_CHAO: PosePe = { ponto: [0.14, 0, -0.02], frente: [0.22, 0, 1], joelho: [0.2, 0, 1] };
/** Em pé, joelhos soltos, tronco um pouco inclinado. */
const emPe = (inclina = 0, y = 0.962): PoseTronco => ({ pos: [0, y, -0.004 - inclina * 0.0045], inclina, coluna: { flex: -2 } });
/** Pé esquerdo à frente e o direito atrás, com o calcanhar um pouco levantado. */
const PASSADA = {
  peE: { ponto: [0.12, 0, 0.17], frente: [0.14, 0, 1], joelho: [0.12, 0, 1] } as PosePe,
  peD: pePelaBola([-0.13, 0, -0.2], 22, -12, [-0.12, 0, 1]),
};
/** Mão esquerda aberta apoiada na cintura. */
const CINTURA: PoseMao = { ponto: [0.17, 1.1, 0.03], eixo: [0.1, 0.9, -0.2], dedos: [-0.42, -0.15, 0.88], cotovelo: [1, 0, -0.55] };

const naCintura = (t: PoseTronco): PoseMao => ({ ...CINTURA, ponto: noTronco(t, 'lombar', CINTURA.ponto) });

/* ------------------------------------------------------------------ *
 * Plano principal
 * ------------------------------------------------------------------ */

export const remadaBaixaTriangulo: Exercicio3D = {
  id: 'remada-baixa',
  camera: { azimute: 124, elevacao: 11, altura: 2.05, alvo: [0, 0.78, 0.42] },
  fases: puxarVoltar({ puxa: 'Puxe até a barriga', volta: 'Volte até esticar', tPuxa: 1.3, tVolta: 2.3, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const maquina = remadaBaixa(grupo, { pes: { y: 0.38, z: 0.86, inclina: 62 } });
    const tri = triangulo(grupo);
    // Sola na placa de 62 graus: 7 cm abaixo do meio dela, porque o tornozelo fica perto do calcanhar.
    const [s, c] = [Math.sin(62 * RAD), Math.cos(62 * RAD)];
    const pe: PosePe = { ponto: [0.16, 0.38 - 0.07 * s + 0.01 * c, 0.86 - 0.07 * c - 0.01 * s], frente: [0.05, s, c], cima: [0, c, -s], joelho: [0.12, 1, 0] };
    const tronco = (u: number): PoseTronco => ({ pos: [0, 0.496, -0.1], inclina: lerp(5, -4, u), coluna: { flex: lerp(-1, -6, u) }, peito: lerp(0, -4, u) });
    const escapula = (u: number): PoseEscapula => ({ avanca: lerp(8, -14, u), sobe: lerp(1, -4, u) });
    const longe = esticado(tronco(0), MEIO_TRIANGULO, -0.21, 0.58, escapula(0));
    suspender(maquina, 0.4);
    return {
      grupo,
      quadro(u) {
        const p: V3 = [0, lerp(0.685, longe[1], (1 - u) ** 1.5), lerp(longe[2], 0.115, u)];
        const d = rumo(p, maquina.saida);
        tri.por(p, [1, 0, 0], d);
        maquina.puxar(soma(p, d, ARGOLA_TRIANGULO));
        return simetrica({
          tronco: tronco(u),
          cabeca: { olhar: [0, -0.05, 1] },
          mao: { ponto: [MEIO_TRIANGULO, p[1], p[2]], eixo: [0, d[2], -d[1]], cotovelo: [lerp(0.4, 0.6, u), -0.56, lerp(-0.8, -0.55, u)] },
          pe,
          escapula: escapula(u),
        });
      },
    };
  },
};

export const tricepsCorda: Exercicio3D = {
  id: 'triceps-corda',
  camera: { azimute: 112, elevacao: 8, altura: 2.35, alvo: [0, 1.06, 0.3] },
  fases: puxarVoltar({ puxa: 'Empurre e abra a corda', volta: 'Suba até o peito', tPuxa: 1.3, tVolta: 2.4, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 0.98], vira: 180, altura: 2 });
    const corda = new Corda(grupo);
    const tronco = emPe(10, 0.955);
    const escapula: PoseEscapula = { sobe: -4 };
    suspender(maquina, 0.59);
    return {
      grupo,
      quadro(u) {
        const mao = braco(tronco, [0.16, -1, 0.06], girar([-0.3, 0.42, 0.87], [0.2, -1, 0.22], u), mistura([0, 0.9, -0.3], [-0.55, 0.2, 0.8], u), escapula);
        naCorda(corda, maquina, mao.ponto, oposto(mao.eixo), 0.36, 0);
        return simetrica({ tronco, cabeca: { olhar: [0, -0.1, 1] }, mao, pe: PE_NO_CHAO, escapula });
      },
    };
  },
};

export const abdominalPolia: Exercicio3D = {
  id: 'abdominal-polia',
  camera: { azimute: 62, elevacao: 8, altura: 2.4, alvo: [0, 1, 0.2] },
  fases: puxarVoltar({ puxa: 'Enrole a coluna para baixo', volta: 'Volte até quase reto', tPuxa: 1.6, tVolta: 2.4, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 0.92], vira: 180, altura: 2 });
    colchonete(grupo, [0, 0, -0.2], 0.9);
    const corda = new Corda(grupo);
    suspender(maquina, 0.58);
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, 0.555, -0.03], inclina: lerp(12, 26, u), coluna: { flex: lerp(4, 66, u) } };
        const mao: PoseMao = {
          ponto: noTronco(tronco, 'peito', [0.165, 1.69, 0.13]),
          eixo: direcaoTronco(tronco, 'peito', [0.05, -0.6, -0.7]),
          cotovelo: direcaoTronco(tronco, 'peito', [0.3, -0.6, 1]),
        };
        naCorda(corda, maquina, mao.ponto, mao.eixo, 0.4);
        return simetrica({ tronco, cabeca: { flex: 8 }, mao, pe: pePelaBola([0.13, TOPO_COLCHONETE, -0.48], 78, 3, [0.08, -0.4, 1]) });
      },
    };
  },
};

/* ------------------------------------------------------------------ *
 * Alternativas
 * ------------------------------------------------------------------ */

export const crossover: Exercicio3D = {
  id: 'crossover',
  camera: { azimute: 32, elevacao: 9, altura: 2.55, alvo: [0, 1.12, 0.05] },
  fases: puxarVoltar({ puxa: 'Junte as mãos em arco', volta: 'Abra controlando', tPuxa: 1.4, tVolta: 2.4, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const { e, d } = duasPolias(grupo, { altura: 1.36, z: -0.15 });
    const [aE, aD] = [estribo(grupo), estribo(grupo)];
    const tronco: PoseTronco = { pos: [0, 0.94, -0.04], inclina: 10, coluna: { flex: -4 } };
    for (const p of [e, d]) suspender(p, 0.34);
    return {
      grupo,
      quadro(u) {
        const sup = girar([1, -0.16, 0], [0.09, -0.22, 1], u);
        const m = braco(tronco, sup, dobrar(sup, girar([0, 0.2, 1], [-1, 0.35, 0.1], u), 26), [0, 1, 0]);
        m.punho = 12;
        const maoE = noEstribo(aE, e, m);
        return { tronco, cabeca: { olhar: FRENTE }, maoE, maoD: noEstribo(aD, d, espelharMao(m)), ...PASSADA };
      },
    };
  },
};

export const crossoverBaixo: Exercicio3D = {
  id: 'crossover-baixo',
  camera: { azimute: 32, elevacao: 9, altura: 2.55, alvo: [0, 1.12, 0.05] },
  fases: puxarVoltar({ puxa: 'Suba juntando as mãos', volta: 'Desça pelo mesmo arco', tPuxa: 1.4, tVolta: 2.4, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const { e, d } = duasPolias(grupo, { altura: 0.22, z: -0.12 });
    const [aE, aD] = [estribo(grupo), estribo(grupo)];
    const tronco: PoseTronco = { pos: [0, 0.94, -0.03], inclina: 5, coluna: { flex: -5 } };
    for (const p of [e, d]) suspender(p, 0.83);
    return {
      grupo,
      quadro(u) {
        const sup = girar([0.62, -1, -0.05], [0.07, -0.1, 1], u);
        const m = braco(tronco, sup, dobrar(sup, girar([-0.1, 0.1, 1], [-1, 0.35, 0.1], u), 28), mistura([1, 0.2, 0], [0.75, 1, 0.1], u));
        const maoE = noEstribo(aE, e, m);
        return { tronco, cabeca: { olhar: FRENTE }, maoE, maoD: noEstribo(aD, d, espelharMao(m)), ...PASSADA };
      },
    };
  },
};

export const remadaUnilateralPolia: Exercicio3D = {
  id: 'remada-unilateral-polia',
  camera: { azimute: 122, elevacao: 9, altura: 2.35, alvo: [0, 1.02, 0.4] },
  fases: puxarVoltar({ puxa: 'Puxe até a cintura', volta: 'Volte até esticar', tPuxa: 1.3, tVolta: 2.3, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0.16, 0, 1.4], vira: 180, altura: 1.08 });
    const alca = estribo(grupo);
    const tronco = (u: number): PoseTronco => ({ pos: [0, 0.93, -0.05], inclina: 8, coluna: { flex: -3, torce: lerp(-5, 3, u) } });
    const escapula = (u: number): PoseEscapula => ({ avanca: lerp(10, -14, u), sobe: lerp(1, -5, u) });
    const longe = esticado(tronco(0), 0.18, -0.18, 0.6, escapula(0));
    suspender(maquina, 0.46);
    return {
      grupo,
      quadro(u) {
        const p: V3 = [lerp(longe[0], 0.255, u), lerp(1.12, longe[1], (1 - u) ** 2), lerp(longe[2], 0.1, u)];
        return {
          tronco: tronco(u),
          cabeca: { olhar: FRENTE },
          maoE: noEstribo(alca, maquina, { ponto: p, eixo: [0, 1, lerp(0.3, 0, u)], cotovelo: [lerp(0.4, 0.15, u), -0.6, -0.8] }, 0.5),
          maoD: espelharMao(naCintura(tronco(u))),
          peE: pePelaBola([0.13, 0, -0.2], 14, 12, [0.15, 0, 1]),
          peD: { ponto: [-0.12, 0, 0.17], frente: [-0.14, 0, 1], joelho: [-0.12, 0, 1] },
          escapulaE: escapula(u),
        };
      },
    };
  },
};

export const desenvolvimentoPolia: Exercicio3D = {
  id: 'desenvolvimento-polia',
  camera: { azimute: 32, elevacao: 8, altura: 2.65, alvo: [0, 1.14, 0] },
  fases: puxarVoltar({ puxa: 'Empurre para cima', volta: 'Desça até os ombros', tPuxa: 1.4, tVolta: 2.4 }),
  criar() {
    const grupo = new Group();
    const { e, d } = duasPolias(grupo, { altura: 0.22, z: -0.12 });
    const [aE, aD] = [estribo(grupo), estribo(grupo)];
    const tronco = emPe();
    for (const p of [e, d]) suspender(p, 1.41);
    return {
      grupo,
      quadro(u) {
        // Antebraço sempre de pé: a mão acompanha o cotovelo e o cabo desce por fora do braço.
        const m = braco(tronco, girar([0.52, -1, 0.4], [0.42, 1, 0.2], u), [lerp(0.1, -0.05, u), 1, 0.04], [-1, 0, 0]);
        const maoE = noEstribo(aE, e, m, 0.55, 0.32);
        return { tronco, cabeca: { olhar: FRENTE }, maoE, maoD: noEstribo(aD, d, espelharMao(m), 0.55, 0.32), peE: PE_NO_CHAO, peD: espelharPe(PE_NO_CHAO) };
      },
    };
  },
};

export const pulldownBracoReto: Exercicio3D = {
  id: 'pulldown-braco-reto',
  camera: { azimute: 118, elevacao: 8, altura: 2.4, alvo: [0, 1.08, 0.38] },
  fases: puxarVoltar({ puxa: 'Leve a barra até as coxas', volta: 'Suba em arco', tPuxa: 1.5, tVolta: 2.4, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 1.36], vira: 180, altura: 2 });
    const barra = barraPolia(grupo, 0.6);
    const tronco: PoseTronco = { pos: [0, 0.945, -0.11], inclina: 22, coluna: { flex: -4 } };
    suspender(maquina, 0.55);
    return {
      grupo,
      quadro(u) {
        // A mão fica sempre à mesma distância do ombro, então o cotovelo não dobra nem estica.
        const escapula: PoseEscapula = { sobe: lerp(3, -5, u) };
        const [, dy, dz] = girar([0, 0.52, 0.85], [0, -1, 0.14], u);
        const p = esticado(tronco, 0.2, dy, dz, escapula, 0.629);
        naBarra(barra, maquina, [0, p[1], p[2]]);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, lerp(0.05, -0.12, u), 1] },
          mao: { ponto: p, eixo: [-1, 0, 0], cotovelo: [1, lerp(-0.4, 0, u), -0.5] },
          pe: PE_NO_CHAO,
          escapula,
        });
      },
    };
  },
};

export const elevacaoLateralPolia: Exercicio3D = {
  id: 'elevacao-lateral-polia',
  camera: { azimute: 28, elevacao: 8, altura: 2.4, alvo: [-0.12, 1, 0.05] },
  fases: puxarVoltar({ puxa: 'Abra o braço para o lado', volta: 'Desça controlando', tPuxa: 1.4, tVolta: 2.4 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [-1, 0, 0.3], vira: 90, altura: 0.22 });
    const alca = estribo(grupo);
    const tronco = emPe();
    suspender(maquina, 1);
    return {
      grupo,
      quadro(u) {
        const sup = girar([0.03, -1, 0.44], [0.94, 0.01, 0.2], u);
        const m = braco(tronco, sup, dobrar(sup, girar([-1, 0.1, 0.15], [-0.3, -0.1, 1], u), 24), [0, 0, 1]);
        return {
          tronco,
          cabeca: { olhar: FRENTE },
          maoE: noEstribo(alca, maquina, m, 0.5),
          maoD: espelharMao(naCintura(tronco)),
          peE: PE_NO_CHAO,
          peD: espelharPe(PE_NO_CHAO),
        };
      },
    };
  },
};

export const roscaPolia: Exercicio3D = {
  id: 'rosca-polia',
  camera: { azimute: 62, elevacao: 8, altura: 2.25, alvo: [0, 0.98, 0.22] },
  fases: puxarVoltar({ puxa: 'Suba até o peito', volta: 'Desça até esticar', tPuxa: 1.3, tVolta: 2.4, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 0.86], vira: 180, altura: 0.22 });
    const barra = barraPolia(grupo, 0.6);
    const tronco = emPe(0);
    const escapula: PoseEscapula = { sobe: -3 };
    suspender(maquina, 0.74);
    return {
      grupo,
      quadro(u) {
        const m = braco(tronco, [0.11, -1, 0.21], girar([0.07, -1, 0.37], [0.02, 0.66, 0.75], u), [1, 0, 0], escapula);
        naBarra(barra, maquina, [0, m.ponto[1], m.ponto[2]]);
        return simetrica({ tronco, cabeca: { olhar: FRENTE }, mao: m, pe: PE_NO_CHAO, escapula });
      },
    };
  },
};

export const roscaMarteloCorda: Exercicio3D = {
  id: 'rosca-martelo-corda',
  camera: { azimute: 62, elevacao: 8, altura: 2.25, alvo: [0, 0.98, 0.22] },
  fases: puxarVoltar({ puxa: 'Suba até o peito', volta: 'Desça até esticar', tPuxa: 1.3, tVolta: 2.4, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 0.92], vira: 180, altura: 0.22 });
    const corda = new Corda(grupo);
    const tronco = emPe(0);
    const escapula: PoseEscapula = { sobe: -3 };
    suspender(maquina, 0.6);
    return {
      grupo,
      quadro(u) {
        const m = braco(tronco, [0.14, -1, 0.3], girar([-0.1, -1, 0.5], [-0.2, 0.66, 0.74], u), mistura([0, 0.4, 1], [0, 0.75, -0.66], u), escapula);
        // Embaixo o polegar sobe um pouco, para a corda passar na frente da coxa.
        const mao = { ...m, eixo: mistura([0, 0.66, 0.75], m.eixo, Math.min(1, u * 2)) };
        naCorda(corda, maquina, mao.ponto, mao.eixo, 0.34, 0);
        return simetrica({ tronco, cabeca: { olhar: FRENTE }, mao, pe: PE_NO_CHAO, escapula });
      },
    };
  },
};

export const agachamentoPolia: Exercicio3D = {
  id: 'agachamento-polia',
  camera: { azimute: 66, elevacao: 9, altura: 2.45, alvo: [0, 1, 0.62] },
  fases: descerSubir({ desce: 'Desça com o quadril atrás', sobe: 'Empurre o chão com os pés', tDesce: 2.4, tSobe: 1.5, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 1.32], vira: 180, altura: 0.22 });
    const corda = new Corda(grupo);
    const escapula: PoseEscapula = { avanca: -6, sobe: -2 };
    suspender(maquina, 0.41);
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.962, 0.49, u), lerp(-0.01, -0.21, u)], inclina: lerp(2, 32, Math.sqrt(u) * 0.35 + u * 0.65), coluna: { flex: lerp(-3, 0, u) } };
        const o = noTronco(tronco, 'peito', JUNTA.ombro);
        const p = esticado(tronco, 0.075, maquina.saida[1] - o[1], maquina.saida[2] - o[2], escapula);
        const eixo: V3 = [0, 0.75, 0.6];
        naCorda(corda, maquina, p, eixo, 0.36, 0);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, lerp(0, -0.12, u), 1] },
          mao: { ponto: p, eixo, cotovelo: [0.6, -1, -0.3] },
          pe: { ponto: [0.2, 0, 0], frente: [0.36, 0, 1], joelho: [0.55, 0.1, 1] },
          escapula,
        });
      },
    };
  },
};

export const pullThrough: Exercicio3D = {
  id: 'pull-through',
  camera: { azimute: 112, elevacao: 8, altura: 2.5, alvo: [0, 0.98, -0.52] },
  fases: descerSubir({ desce: 'Leve o quadril para trás', sobe: 'Suba apertando os glúteos', tDesce: 2.4, tSobe: 1.4, embaixo: 0.3, emcima: 1 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, -1.45], altura: 0.22 });
    const corda = new Corda(grupo);
    const escapula: PoseEscapula = { sobe: -3 };
    suspender(maquina, 1.02);
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.95, 0.872, u), lerp(0, -0.25, u)], inclina: lerp(3, 60, u), coluna: { flex: -3 } };
        // Os braços pendem na frente das coxas e, embaixo, as mãos entram entre os joelhos.
        const p = esticado(tronco, 0.052, -1, lerp(0.45, -0.235, u), escapula, lerp(0.626, 0.632, u));
        const eixo: V3 = [0.3, lerp(0.85, 0.05, u), 1];
        naCorda(corda, maquina, p, eixo, 0.36, 1);
        return simetrica({
          tronco,
          cabeca: { flex: lerp(0, -12, u) },
          mao: { ponto: p, eixo, cotovelo: [lerp(1, 0.6, u), 0, lerp(-0.3, -1, u)] },
          pe: { ponto: [0.25, 0, 0], frente: [0.32, 0, 1], joelho: [0.42, 0, 1] },
          escapula,
        });
      },
    };
  },
};

export const panturrilhaPolia: Exercicio3D = {
  id: 'panturrilha-polia',
  camera: { azimute: 126, elevacao: 6, altura: 2.35, alvo: [0, 1.02, 0.15] },
  fases: descerSubir({ desce: 'Desça os calcanhares', sobe: 'Suba na ponta dos pés', tDesce: 2.4, tSobe: 1.2, embaixo: 0.9, emcima: 0.9 }),
  criar() {
    const grupo = new Group();
    const h = 0.14;
    degrau(grupo, h);
    const maquina = polia(grupo, { pos: [0, 0, 0.64], vira: 180, altura: 0.22 });
    const barra = barraPolia(grupo, 0.6);
    const z = -0.03;
    const escapula: PoseEscapula = { sobe: -3 };
    suspender(maquina, 0.73);
    return {
      grupo,
      quadro(u) {
        const pe = pePelaBola([0.12, h, 0.02], lerp(34, -16, u), 8, [0.15, 0, 1]);
        const t = soma(pe.ponto, pe.cima!, PE.alturaTornozelo);
        // O quadril fica em cima da bola do pé e sobe junto com o calcanhar, com o joelho quase esticado.
        const y = t[1] + Math.sqrt(0.857 ** 2 - (t[0] - JUNTA.coxa[0]) ** 2 - (z - t[2]) ** 2);
        const tronco: PoseTronco = { pos: [0, y + 0.025, z], inclina: 1, coluna: { flex: -2 } };
        const p = esticado(tronco, 0.21, -1, 0.3, escapula);
        naBarra(barra, maquina, [0, p[1], p[2]]);
        return simetrica({ tronco, cabeca: { olhar: FRENTE }, mao: { ponto: p, eixo: [-1, 0, 0], cotovelo: [1, 0, -0.5] }, pe, escapula });
      },
    };
  },
};

export const pallof: Exercicio3D = {
  id: 'pallof',
  camera: { azimute: 36, elevacao: 10, altura: 2.4, alvo: [-0.2, 1, 0.1] },
  fases: puxarVoltar({ puxa: 'Estique os braços', volta: 'Volte até o peito', tPuxa: 2, tVolta: 2, segura: 2, descansa: 0.5 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [-1.2, 0, 0.36], vira: 90, altura: 1.3 });
    const alca = estribo(grupo);
    const tronco = emPe(2, 0.952);
    suspender(maquina, 0.89);
    return {
      grupo,
      quadro(u) {
        const p: V3 = [-0.024, lerp(1.27, 1.3, u), lerp(0.222, 0.632, u)];
        const eixo: V3 = [0, 1, lerp(-0.36, 0.1, u)];
        // A mão direita segura o puxador e a esquerda fecha por cima, com os dedos encaixados entre os dela.
        const maoD = noEstribo(alca, maquina, { ponto: p, eixo, cotovelo: [-1, -0.75, -0.2] });
        return {
          tronco,
          cabeca: { olhar: FRENTE },
          maoD,
          maoE: { ponto: [p[0] + 0.045, p[1] + 0.01, p[2]], eixo, cotovelo: [1, -0.75, -0.2] },
          peE: { ...PE_NO_CHAO, ponto: [0.19, 0, -0.02] },
          peD: espelharPe({ ...PE_NO_CHAO, ponto: [0.19, 0, -0.02] }),
          escapulaE: { sobe: -4, avanca: 8 * u },
          escapulaD: { sobe: -4, avanca: 8 * u },
        };
      },
    };
  },
};

export const facePull: Exercicio3D = {
  id: 'face-pull',
  camera: { azimute: 128, elevacao: 9, altura: 2.35, alvo: [0, 1.08, 0.35] },
  fases: puxarVoltar({ puxa: 'Puxe na direção do rosto', volta: 'Volte até esticar', tPuxa: 1.4, tVolta: 2.4, segura: 1 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 1.45], vira: 180, altura: 1.85 });
    const corda = new Corda(grupo);
    const tronco: PoseTronco = { pos: [0, 0.94, -0.04], inclina: 0, coluna: { flex: -3 } };
    suspender(maquina, 0.44);
    return {
      grupo,
      quadro(u) {
        const esc: PoseEscapula = { avanca: lerp(4, -14, u), sobe: lerp(0, -6, u) };
        const m = braco(tronco, girar([-0.1, 0.08, 1], [1, -0.02, -0.08], u), girar([-0.24, 0.25, 1], [-0.62, 0.6, 0.5], u), mistura([0, 1, -0.2], [0.4, 0.35, -0.85], u), esc);
        // Com os braços esticados os polegares já apontam um pouco para trás.
        const mao = { ...m, eixo: mistura([0, 0.86, -0.5], m.eixo, u) };
        naCorda(corda, maquina, mao.ponto, mao.eixo, 0.4, 0);
        return { ...simetrica({ tronco, cabeca: { olhar: FRENTE }, mao, pe: PE_NO_CHAO, escapula: esc }), ...PASSADA };
      },
    };
  },
};

export const encolhimentoPolia: Exercicio3D = {
  id: 'encolhimento-polia',
  camera: { azimute: 138, elevacao: 9, altura: 2.35, alvo: [0, 1, 0.12] },
  fases: puxarVoltar({ puxa: 'Suba os ombros', volta: 'Desça controlando', tPuxa: 1.1, tVolta: 2.2, segura: 0.9 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 0.5], vira: 180, altura: 0.22 });
    const barra = barraPolia(grupo, 0.6);
    const tronco = emPe();
    suspender(maquina, 0.61);
    return {
      grupo,
      quadro(u) {
        const esc: PoseEscapula = { sobe: lerp(-4, 17, u), avanca: -3 };
        const p = esticado(tronco, 0.22, -1, lerp(0.35, 0.34, u), esc, 0.6355);
        naBarra(barra, maquina, [0, p[1], p[2]]);
        return simetrica({ tronco, cabeca: { olhar: FRENTE }, mao: { ponto: p, eixo: [-1, 0, 0], cotovelo: [1, 0, -0.8] }, pe: PE_NO_CHAO, escapula: esc });
      },
    };
  },
};

export const tricepsBarraPolia: Exercicio3D = {
  id: 'triceps-barra-polia',
  camera: { azimute: 112, elevacao: 8, altura: 2.35, alvo: [0, 1.06, 0.3] },
  fases: puxarVoltar({ puxa: 'Empurre até esticar', volta: 'Suba até o peito', tPuxa: 1.3, tVolta: 2.4, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [0, 0, 0.98], vira: 180, altura: 2 });
    const barra = barraPolia(grupo, 0.5);
    const tronco = emPe(10, 0.955);
    const escapula: PoseEscapula = { sobe: -4 };
    suspender(maquina, 0.79);
    return {
      grupo,
      quadro(u) {
        const m = braco(tronco, [0.12, -1, 0.2], girar([-0.08, 0.42, 0.87], [-0.02, -1, 0.38], u), [-1, 0, 0], escapula);
        naBarra(barra, maquina, [0, m.ponto[1], m.ponto[2]]);
        return simetrica({ tronco, cabeca: { olhar: [0, -0.1, 1] }, mao: { ...m, ponto: [0.19, m.ponto[1], m.ponto[2]], eixo: [-1, 0, 0] }, pe: PE_NO_CHAO, escapula });
      },
    };
  },
};

export const afundoPolia: Exercicio3D = {
  id: 'afundo-polia',
  camera: { azimute: 60, elevacao: 8, altura: 2.55, alvo: [0, 1, 0.5] },
  fases: descerSubir({ desce: 'Desça reto', sobe: 'Empurre o chão com o pé', tDesce: 2.4, tSobe: 1.4, embaixo: 0.3 }),
  criar() {
    const grupo = new Group();
    const maquina = polia(grupo, { pos: [-0.17, 0, 1.4], vira: 180, altura: 0.22 });
    const alca = estribo(grupo);
    const escapula: PoseEscapula = { avanca: -4, sobe: -3 };
    suspender(maquina, 0.71);
    return {
      grupo,
      quadro(u) {
        const tronco: PoseTronco = { pos: [0, lerp(0.85, 0.525, u), lerp(-0.03, -0.045, u)], inclina: lerp(2, 6, u), coluna: { flex: -3 } };
        const o = noTronco(tronco, 'peito', JUNTA.ombro);
        const p = esticado(tronco, 0.2, maquina.saida[1] - o[1], maquina.saida[2] - o[2], escapula);
        return {
          tronco,
          cabeca: { olhar: FRENTE },
          maoE: naCintura(tronco),
          maoD: noEstribo(alca, maquina, { ponto: [-p[0], p[1], p[2]], eixo: [0, 1, 0.6], cotovelo: [-0.5, -1, -0.4] }),
          peE: { ponto: [0.11, 0, 0.33], frente: [0.08, 0, 1], joelho: [0.12, 0, 1] },
          peD: pePelaBola([-0.11, lerp(0.006, 0.016, u), -0.55], lerp(48, 73, u), 0, [-0.05, -0.6, 1]),
          escapulaD: escapula,
        };
      },
    };
  },
};

export const flexaoPernaPolia: Exercicio3D = {
  id: 'flexao-perna-polia',
  camera: { azimute: 112, elevacao: 8, altura: 2.35, alvo: [0, 1, 0.12] },
  fases: puxarVoltar({ puxa: 'Dobre o joelho', volta: 'Desça controlando', tPuxa: 1.3, tVolta: 2.4, segura: 0.8 }),
  criar() {
    const grupo = new Group();
    const pos: V3 = [-0.01, 0, 0.66];
    const maquina = polia(grupo, { pos, vira: 180, altura: 0.22 });
    pegadores(maquina.grupo, 1.2);
    const faixa = tornozeleira(grupo);
    // O corpo fica em cima da perna de apoio, a direita.
    const tronco: PoseTronco = { pos: [-0.065, 0.965, -0.02], inclina: 4, coluna: { flex: -1 } };
    const apoio = (s: number): PoseMao => ({ ponto: [pos[0] + s * PEGADOR.x, 1.2, pos[2] - PEGADOR.z], eixo: [0, 1, 0], cotovelo: [s * 0.6, -1, -0.2] });
    // A coxa fica parada e só a canela gira em volta do joelho.
    const joelho: V3 = [0.055, 0.496, -0.02];
    const pose = (u: number): Pose => {
      const a = lerp(24, 102, u) * RAD;
      const t: V3 = [joelho[0] + 0.02, joelho[1] - COMPRIMENTO.canela * Math.cos(a), joelho[2] - COMPRIMENTO.canela * Math.sin(a)];
      const p = a - lerp(24, 0, u) * RAD;
      const cima: V3 = [0, Math.cos(p), Math.sin(p)];
      return {
        tronco,
        cabeca: { olhar: FRENTE },
        maoE: apoio(1),
        maoD: apoio(-1),
        peE: { ponto: soma(t, cima, -PE.alturaTornozelo), cima, frente: [0.08, -Math.sin(p), Math.cos(p)], joelho: [0.05, 0, 1] },
        peD: { ponto: [-0.1, 0, 0], frente: [-0.12, 0, 1], joelho: [-0.12, 0, 1] },
      };
    };
    const prender = (r: EsqueletoResolvido): void => {
      const [j, t] = [v3(r.pontos.joelhoE), v3(r.pontos.tornozeloE)];
      const canela = rumo(j, t);
      const c = soma(t, canela, -0.075);
      const d = vec(rumo(c, maquina.saida));
      const lado = v3(d.addScaledVector(vec(canela), -d.dot(vec(canela))).normalize());
      faixa.por(c, canela, oposto(lado));
      maquina.puxar(soma(c, lado, 0.074));
    };
    suspender(maquina, 0.62);
    prender(resolver(pose(0)));
    return { grupo, quadro: pose, depois: prender };
  },
};
