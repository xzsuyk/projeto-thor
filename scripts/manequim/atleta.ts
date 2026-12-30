/**
 * Transforma a malha de partida no atleta: marca os músculos, veste o short e prepara as regiões.
 * Trabalha sempre na malha fina; a escolha do detalhe final fica em montar.ts.
 */
import { JUNTA, COMPRIMENTO, MEMBRO, SOLA, type V3 } from '../../src/tres/esqueleto.ts';
import { finos, lerBase, REGIAO, type Base } from './base.ts';
import { normais, rampa, suavizar, vizinhanca, type Vizinhanca } from './topologia.ts';

export interface Atleta {
  base: Base;
  /** Quadrados finos, quatro índices cada. */
  quads: Uint32Array;
  viz: Vizinhanca;
  /** Pele original, já na altura do tênis. Serve de referência para medidas. */
  pele: Float32Array;
  pos: Float32Array;
  nor: Float32Array;
  /** Distância até a borda do short, em metros. Positiva dentro do pano. */
  pano: Float32Array;
  /** As duas distâncias separadas: até o cós e até a barra da perna. */
  cos: Float32Array;
  barra: Float32Array;
}

/** Fração das faces em volta do vértice que pertencem às regiões dadas (0 a 1). */
export function mascara(b: Base, regioes: readonly number[]): Float32Array {
  const nv = b.pos.length / 3;
  const s = new Float32Array(nv);
  const t = new Float32Array(nv);
  const tem = new Set(regioes);
  for (let f = 0; f < b.regiao.length; f++) {
    const d = tem.has(b.regiao[f]) ? 1 : 0;
    for (const q of finos(b, f)) for (const v of q) (s[v] += d), t[v]++;
  }
  for (let i = 0; i < nv; i++) s[i] /= t[i] || 1;
  return s;
}

const projecao = (p: Float32Array, i: number, o: V3, eixo: V3): number =>
  (Math.abs(p[i * 3]) - o[0]) * eixo[0] + (p[i * 3 + 1] - o[1]) * eixo[1] + (p[i * 3 + 2] - o[2]) * eixo[2];

/** Barra do short: a 58% da coxa. Cós: logo abaixo do umbigo, um pouco mais alto atrás. */
const BARRA_SHORT = 0.58 * COMPRIMENTO.coxa;
const COS_SHORT = 1.05 + SOLA;

export function criarAtleta(): Atleta {
  const base = lerBase();
  const nv = base.pos.length / 3;
  const quads = new Uint32Array(base.regiao.length * 16);
  let o = 0;
  for (let f = 0; f < base.regiao.length; f++) for (const q of finos(base, f)) (quads.set(q, o), (o += 4));
  const viz = vizinhanca(nv, quads);
  const pele = base.pos.slice();
  for (let i = 1; i < pele.length; i += 3) pele[i] += SOLA;

  let pos = pele.slice();
  let nor = normais(pos, quads);

  /* 1. Definição: aumenta o relevo que já existe na escultura, sem mudar as proporções. */
  const corpo = [REGIAO.torso, REGIAO.barriga, REGIAO.pelve, ...REGIAO.braco, ...REGIAO.antebraco, ...REGIAO.coxa, ...REGIAO.canela];
  const mCorpo = suavizar(mascara(base, corpo), 1, viz, 14, 0.6);
  const liso = suavizar(pos, 3, viz, 46, 0.5);
  const relevo = new Float32Array(nv);
  for (let i = 0; i < nv; i++)
    relevo[i] =
      (pos[i * 3] - liso[i * 3]) * nor[i * 3] +
      (pos[i * 3 + 1] - liso[i * 3 + 1]) * nor[i * 3 + 1] +
      (pos[i * 3 + 2] - liso[i * 3 + 2]) * nor[i * 3 + 2];
  const fundo = suavizar(relevo, 1, viz, 160, 0.6);
  for (let i = 0; i < nv; i++) {
    const d = Math.max(-0.005, Math.min(0.005, (relevo[i] - fundo[i]) * 0.9)) * mCorpo[i];
    for (let k = 0; k < 3; k++) pos[i * 3 + k] += nor[i * 3 + k] * d;
  }

  /* 2. Short: cobre os vãos e fica um pouco solto na barra. */
  const pano = new Float32Array(nv).fill(-1);
  const cos = new Float32Array(nv).fill(-1);
  const barra = new Float32Array(nv).fill(-1);
  const quadril = mascara(base, [REGIAO.pelve, REGIAO.barriga, ...REGIAO.coxa]);
  for (let i = 0; i < nv; i++) {
    if (quadril[i] === 0) continue;
    cos[i] = COS_SHORT - (pos[i * 3 + 2] - 0.02) * 0.09 - pos[i * 3 + 1];
    barra[i] = BARRA_SHORT - projecao(pos, i, JUNTA.coxa, MEMBRO.coxa.eixo);
    pano[i] = Math.min(cos[i], barra[i]);
  }
  const dentro = Float32Array.from(pano, (d) => rampa(-0.001, 0.014, d));
  const esticado = suavizar(pos, 3, viz, 90, 0.6, dentro);
  for (let i = 0; i < nv; i++) {
    if (dentro[i] === 0) continue;
    let h = 0;
    for (let k = 0; k < 3; k++) h += (esticado[i * 3 + k] - pos[i * 3 + k]) * nor[i * 3 + k];
    const usa = rampa(-0.002, 0.003, h) * dentro[i];
    for (let k = 0; k < 3; k++) pos[i * 3 + k] += (esticado[i * 3 + k] - pos[i * 3 + k]) * usa;
  }
  pos = suavizar(pos, 3, viz, 6, 0.5, dentro);
  nor = normais(pos, quads);
  const nLisa = suavizar(nor, 3, viz, 8, 0.6, dentro);
  for (let i = 0; i < nv; i++) {
    if (pano[i] < -0.002) continue;
    const borda = 1 - rampa(0, 0.05, pano[i]);
    const solto = 0.0032 + 0.0022 * borda;
    const e = solto * rampa(-0.0015, 0.0045, pano[i]);
    for (let k = 0; k < 3; k++) pos[i * 3 + k] += nLisa[i * 3 + k] * e;
  }
  nor = normais(pos, quads);
  return { base, quads, viz, pele, pos, nor, pano, cos, barra };
}
