/**
 * Mãos do atleta: a mão da malha de partida, dobrada junta por junta.
 * Fechada em volta de uma barra de 29 mm, ou aberta para apoiar. Sempre a mão esquerda, no lugar de repouso.
 */
import { JUNTA, MAO, SOLA, type V3 } from '../../src/tres/esqueleto.ts';
import type { Atleta } from './atleta.ts';
import { DEDOS_E, finos, REGIAO } from './base.ts';
import { normais, rampa, suavizar, vizinhanca } from './topologia.ts';

type M3 = readonly [number, number, number, number, number, number, number, number, number];
const ident: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const soma = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const ponto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const tam = (a: V3) => Math.hypot(...a);
const norma = (a: V3): V3 => {
  const n = tam(a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const aplica = (m: M3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const vezes = (a: M3, b: M3): M3 => {
  const r: number[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
  return r as unknown as M3;
};
const giro = (eixo: V3, ang: number): M3 => {
  const [x, y, z] = eixo;
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
};
/** Menor giro que leva a direção a até b. */
const levar = (a: V3, b: V3): M3 => {
  const e = cruz(a, b);
  const s = tam(e);
  return s < 1e-6 ? ident : giro(norma(e), Math.atan2(s, ponto(a, b)));
};
/** Parte de um giro, no mesmo eixo. */
const fracao = (m: M3, t: number): M3 => {
  const tr = (m[0] + m[4] + m[8] - 1) / 2;
  const ang = Math.acos(Math.min(Math.max(tr, -1), 1));
  if (ang < 1e-5) return ident;
  return giro(norma([m[7] - m[5], m[2] - m[6], m[3] - m[1]]), ang * t);
};

const E1 = MAO.dedos;
const E2 = MAO.polegar;
const E3 = MAO.palma;
const O = JUNTA.punho;
/** Do mundo para (dedos, polegar, palma), a partir do punho. */
const local = (p: V3): V3 => {
  const d = soma(p, O, -1);
  return [ponto(d, E1), ponto(d, E2), ponto(d, E3)];
};
const mundo = (v: V3): V3 => soma(soma(soma(O, E1, v[0]), E2, v[1]), E3, v[2]);

const j = (x: number, y: number, z: number): V3 => local([x, y + SOLA, z]);
/** Centros das juntas medidos na malha: nó, meio, ponta da última dobra e ponta do dedo. */
const DEDO: Record<'minimo' | 'anelar' | 'medio' | 'indicador', V3[]> = {
  minimo: [j(0.4399, 0.8475, 0.0708), j(0.4511, 0.8177, 0.0676), j(0.4537, 0.798, 0.067), j(0.4548, 0.7778, 0.0675)],
  anelar: [j(0.4486, 0.8504, 0.0947), j(0.4608, 0.8192, 0.1052), j(0.4583, 0.7913, 0.1139), j(0.4575, 0.7685, 0.1196)],
  medio: [j(0.4491, 0.8579, 0.1185), j(0.4602, 0.8295, 0.1323), j(0.4629, 0.798, 0.1459), j(0.4622, 0.7738, 0.1527)],
  indicador: [j(0.4395, 0.8681, 0.1393), j(0.4493, 0.8449, 0.1581), j(0.4498, 0.8197, 0.1718), j(0.448, 0.7988, 0.1759)],
};
const POLEGAR: V3[] = [j(0.392, 0.932, 0.0985), j(0.3945, 0.9095, 0.1375), j(0.3959, 0.8816, 0.1693), j(0.3937, 0.8657, 0.1844)];

interface Segmento {
  /** Junta de repouso em torno da qual o segmento gira, e para onde ela foi. */
  de: V3;
  para: V3;
  giro: M3;
}

export interface MaoPosta {
  pos: Float32Array;
  nor: Float32Array;
  /** Quadrados finos e médios da mão, índices próprios. */
  medios: Uint32Array;
  regiao: Uint8Array;
  /** Vértice original de cada vértice da mão. */
  origem: Uint32Array;
  /** 1 no anel do punho, caindo a 0 em 2 cm: ali a mão usa a forma e a normal do corpo. */
  borda: Float32Array;
  sombra: Float32Array;
}

/** Ângulos em graus. Positivo fecha para a palma. */
export interface PoseMao {
  /** [nó, meio, ponta] de cada dedo, como inclinação final do osso em relação à direção da mão. */
  dedos: Record<keyof typeof DEDO, [number, number, number]>;
  /** Quanto cada dedo se afasta do vizinho (graus, para o lado do polegar). */
  abre: Record<keyof typeof DEDO, number>;
  /** Direções finais dos três ossos do polegar em (dedos, polegar, palma). */
  polegar: [V3, V3, V3];
  /** Giro do polegar em torno do próprio eixo, em graus. */
  roloPolegar: number;
}

/** Segmentos de um dedo já na pose pedida. */
function dedo(js: V3[], alvo: [number, number, number], abre: number): Segmento[] {
  // O nó de verdade fica 2 cm antes da membrana entre os dedos.
  const no: V3 = [js[0][0] - 0.021, js[0][1] - 0.004 * Math.sign(js[0][1] || 1), js[0][2] - 0.004];
  const cadeia = [no, js[1], js[2], js[3]];
  const out: Segmento[] = [];
  let para = no;
  for (let k = 0; k < 3; k++) {
    const d = soma(cadeia[k + 1], cadeia[k], -1);
    const dir = norma(d);
    const a = (alvo[k] * Math.PI) / 180;
    const b = (abre * Math.PI) / 180;
    const nova = norma([Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]);
    // Primeiro desfaz a inclinação lateral, depois dobra no plano da palma: assim a unha não torce.
    const lat = levar(dir, norma([Math.hypot(dir[0], 0.0001) * Math.sign(dir[0] || 1), dir[1] * 0 + Math.sin(b), dir[2]]));
    const d2 = aplica(lat, dir);
    const g = vezes(levar(norma(d2), nova), lat);
    out.push({ de: cadeia[k], para, giro: g });
    para = soma(para, aplica(g, d));
  }
  return out;
}

function polegar(dirs: [V3, V3, V3], rolo: number): Segmento[] {
  const out: Segmento[] = [];
  let para = POLEGAR[0];
  for (let k = 0; k < 3; k++) {
    const d = soma(POLEGAR[k + 1], POLEGAR[k], -1);
    const alvo = norma(dirs[k]);
    const g = vezes(giro(alvo, (rolo * Math.PI) / 180), levar(norma(d), alvo));
    out.push({ de: POLEGAR[k], para, giro: g });
    para = soma(para, aplica(g, d));
  }
  return out;
}

/** Recorta a mão esquerda da malha fina e guarda de que falange é cada vértice. */
function recortar(a: Atleta) {
  const regs = new Set<number>([9, ...Object.values(DEDOS_E).flat()]);
  const faces: number[] = [];
  for (let f = 0; f < a.base.regiao.length; f++) if (regs.has(a.base.regiao[f])) faces.push(f);
  const novo = new Map<number, number>();
  const origem: number[] = [];
  const idx = (v: number) => {
    let i = novo.get(v);
    if (i === undefined) (i = origem.length), novo.set(v, i), origem.push(v);
    return i;
  };
  const quads: number[] = [];
  const medios: number[] = [];
  const regiao: number[] = [];
  for (const f of faces) {
    for (const q of finos(a.base, f)) quads.push(...q.map(idx));
    medios.push(...[0, 1, 2, 3].map((i) => idx(a.base.n1[f * 9 + i])));
    regiao.push(a.base.regiao[f]);
  }
  return { origem: Uint32Array.from(origem), quads: Uint32Array.from(quads), medios: Uint32Array.from(medios), regiao: Uint8Array.from(regiao), faces };
}

export function posarMao(a: Atleta, pose: PoseMao): MaoPosta {
  const { origem, quads, medios, regiao, faces } = recortar(a);
  const n = origem.length;
  const p0 = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p0.set(local([a.pos[origem[i] * 3], a.pos[origem[i] * 3 + 1], a.pos[origem[i] * 3 + 2]]), i * 3);

  const cadeias: { regs: readonly number[]; segs: Segmento[]; polegar: boolean }[] = [
    ...(['minimo', 'anelar', 'medio', 'indicador'] as const).map((d) => ({ regs: DEDOS_E[d], segs: dedo(DEDO[d], pose.dedos[d], pose.abre[d]), polegar: false })),
    { regs: DEDOS_E.polegar, segs: polegar(pose.polegar, pose.roloPolegar), polegar: true },
  ];

  // Peso de cada osso: 0 = palma; depois três por dedo. Começa pela região e se espalha pela vizinhança.
  const nOssos = 1 + cadeias.length * 3;
  const peso = new Float32Array(n * nOssos);
  const conta = new Float32Array(n);
  const novo = new Map<number, number>();
  origem.forEach((v, i) => novo.set(v, i));
  faces.forEach((f, k) => {
    const r = regiao[k];
    let osso = 0;
    cadeias.forEach((c, ci) => {
      const q = c.regs.indexOf(r);
      if (q >= 0) osso = 1 + ci * 3 + Math.min(q, 2);
    });
    for (const q of finos(a.base, f)) for (const v of q) (peso[novo.get(v)! * nOssos + osso] += 1), conta[novo.get(v)!]++;
  });
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < nOssos; k++) peso[i * nOssos + k] /= conta[i];
    // A carne em volta do nó acompanha o começo do dedo.
    const p: V3 = [p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]];
    if (peso[i * nOssos] < 0.5) continue;
    let melhor = -1;
    let dist = 0.0125;
    cadeias.forEach((c, ci) => {
      const s = c.segs[0];
      const fim = c.polegar ? POLEGAR[1] : soma(s.de, [0.03, 0, 0]);
      const e = soma(fim, s.de, -1);
      const t = ponto(soma(p, s.de, -1), e) / ponto(e, e);
      if (t < (c.polegar ? 0.1 : 0.12)) return;
      const d = tam(soma(p, soma(s.de, e, Math.min(t, 1)), -1)) - (c.polegar ? 0.006 : 0);
      if (d < dist) (dist = d), (melhor = ci);
    });
    if (melhor >= 0) {
      peso[i * nOssos] = 0;
      peso[i * nOssos + 1 + melhor * 3] = 1;
    }
  }
  const viz = vizinhancaAberta(n, quads);
  const w = suavizar(peso, nOssos, viz, 12, 0.6);

  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p: V3 = [p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]];
    const palma = w[i * nOssos];
    let r: V3 = [0, 0, 0];
    let tot = 0;
    for (let c = 0; c < cadeias.length; c++) {
      const ws = [1, 2, 3].map((k) => w[i * nOssos + c * 3 + k]);
      const W = ws[0] + ws[1] + ws[2];
      if (W < 1e-4) continue;
      // Posição ao longo do dedo: 0 é a palma, 1, 2 e 3 são os ossos. No meio de uma junta, meio giro.
      const s = ((ws[0] + 2 * ws[1] + 3 * ws[2]) / W) * (1 - palma) + 0 * palma;
      const k = Math.min(Math.floor(s), 2);
      const fr = s - k;
      const seg = cadeias[c].segs[k];
      const antes = k === 0 ? ident : cadeias[c].segs[k - 1].giro;
      const rel = vezes(seg.giro, inversa(antes));
      const g = vezes(fracao(rel, fr), antes);
      r = soma(r, soma(seg.para, aplica(g, soma(p, seg.de, -1))), W);
      tot += W;
    }
    if (tot < 1) r = soma(r, p, tot === 0 ? 1 : 0);
    pos.set(tot === 0 ? p : [r[0] / tot, r[1] / tot, r[2] / tot], i * 3);
  }
  // Relaxa só onde a pele dobrou muito.
  const mexeu = new Float32Array(n);
  for (let i = 0; i < n; i++) mexeu[i] = rampa(0.004, 0.02, Math.hypot(pos[i * 3] - p0[i * 3], pos[i * 3 + 1] - p0[i * 3 + 1], pos[i * 3 + 2] - p0[i * 3 + 2]));
  const liso = suavizar(pos, 3, viz, 2, 0.35, mexeu);

  const m = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) m.set(mundo([liso[i * 3], liso[i * 3 + 1], liso[i * 3 + 2]]), i * 3);
  // Anel do punho: vértices que também pertencem ao antebraço.
  const fora = new Set<number>();
  for (let f = 0; f < a.base.regiao.length; f++) if (a.base.regiao[f] === REGIAO.antebraco[0]) for (const q of finos(a.base, f)) for (const v of q) fora.add(v);
  let borda = new Float32Array(n);
  const anel: V3[] = [];
  for (let i = 0; i < n; i++) if (fora.has(origem[i])) anel.push([m[i * 3], m[i * 3 + 1], m[i * 3 + 2]]);
  for (let i = 0; i < n; i++) {
    let d = 9;
    for (const q of anel) d = Math.min(d, Math.hypot(q[0] - m[i * 3], q[1] - m[i * 3 + 1], q[2] - m[i * 3 + 2]));
    borda[i] = 1 - rampa(0, 0.018, d);
  }
  const nor = normais(m, quads);
  const c1 = suavizar(m, 3, viz, 8, 0.5);
  const c2 = suavizar(m, 3, viz, 40, 0.6);
  let sombra = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let p = 0;
    let q = 0;
    for (let k = 0; k < 3; k++) {
      p += (c1[i * 3 + k] - m[i * 3 + k]) * nor[i * 3 + k];
      q += (c2[i * 3 + k] - m[i * 3 + k]) * nor[i * 3 + k];
    }
    sombra[i] = 1 - 0.3 * rampa(0, 0.0012, p) - 0.45 * rampa(0.0002, 0.004, q);
  }
  sombra = suavizar(sombra, 1, viz, 2, 0.5);
  borda = suavizar(borda, 1, viz, 1, 0.3, Float32Array.from(borda, (b) => (b > 0.98 ? 0 : 1)));
  return { pos: m, nor, medios, regiao, origem, borda, sombra };
}

const inversa = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/** Vizinhança de malha com borda: junta os dois sentidos de cada aresta. */
function vizinhancaAberta(nv: number, quads: Uint32Array) {
  const s: Set<number>[] = Array.from({ length: nv }, () => new Set());
  for (let f = 0; f < quads.length; f += 4)
    for (let e = 0; e < 4; e++) {
      const a = quads[f + e];
      const b = quads[f + ((e + 1) & 3)];
      s[a].add(b);
      s[b].add(a);
    }
  const ini = new Uint32Array(nv + 1);
  s.forEach((x, i) => (ini[i + 1] = ini[i] + x.size));
  const lista = new Uint32Array(ini[nv]);
  s.forEach((x, i) => [...x].forEach((v, k) => (lista[ini[i] + k] = v)));
  return { ini, lista } as ReturnType<typeof vizinhanca>;
}

/** Mede a palma na linha dos nós: serve para saber onde a barra encosta. */
export function alturaDaPalma(a: Atleta, noDedos: number): number {
  const { origem } = recortar(a);
  let m = -1;
  for (const v of origem) {
    const [d, p, q] = local([a.pele[v * 3], a.pele[v * 3 + 1], a.pele[v * 3 + 2]]);
    if (Math.abs(d - noDedos) < 0.006 && p > -0.02 && p < 0.03) m = Math.max(m, q);
  }
  return m;
}

const g = (a: number, b: number, c: number): [number, number, number] => [a, b, c];

/** Meia espessura de cada falange, do osso até a pele do lado da palma. */
const ESPESSURA: Record<keyof typeof DEDO, [number, number, number]> = {
  minimo: [0.0085, 0.0072, 0.0066],
  anelar: [0.0095, 0.008, 0.0074],
  medio: [0.0098, 0.0083, 0.0076],
  indicador: [0.0096, 0.0082, 0.0075],
};

/** Dobra cada dedo até encostar na barra, osso por osso. */
export function fecharNaBarra(raio: number, folga = 0.0008): PoseMao['dedos'] {
  const C = [MAO.pegada.dedos, MAO.pegada.palma];
  const out = {} as PoseMao['dedos'];
  for (const nome of Object.keys(DEDO) as (keyof typeof DEDO)[]) {
    const js = DEDO[nome];
    let p = [js[0][0] - 0.021, js[0][2] - 0.004];
    const comp = [tam(soma(js[1], [p[0], js[0][1], p[1]], -1)), tam(soma(js[2], js[1], -1)), tam(soma(js[3], js[2], -1))];
    let ang = 0;
    out[nome] = comp.map((L, k) => {
      const alvo = raio + ESPESSURA[nome][k] - folga;
      let melhor = ang;
      for (let a = ang; a < ang + 105; a += 0.5) {
        const r = (a * Math.PI) / 180;
        const d = [Math.cos(r), Math.sin(r)];
        const t = Math.min(Math.max((C[0] - p[0]) * d[0] + (C[1] - p[1]) * d[1], 0), L);
        if (Math.hypot(p[0] + d[0] * t - C[0], p[1] + d[1] * t - C[1]) < alvo) break;
        melhor = a;
      }
      const r = (melhor * Math.PI) / 180;
      p = [p[0] + Math.cos(r) * L, p[1] + Math.sin(r) * L];
      ang = melhor;
      return melhor;
    }) as [number, number, number];
  }
  return out;
}

export const FECHADA: PoseMao = {
  dedos: fecharNaBarra(MAO.raio),
  abre: { minimo: 7, anelar: 2, medio: -1, indicador: -6 },
  polegar: [
    [0.022, 0.026, 0.027],
    [0.0205, -0.016, 0.023],
    [0.016, -0.015, 0.0025],
  ],
  roloPolegar: 0,
};

export const ABERTA: PoseMao = {
  dedos: { minimo: g(6, 10, 14), anelar: g(3, 7, 10), medio: g(1, 5, 8), indicador: g(2, 5, 8) },
  abre: { minimo: -9, anelar: -3, medio: 2, indicador: 7 },
  polegar: [
    [0.62, 0.72, 0.3],
    [0.72, 0.66, 0.2],
    [0.86, 0.48, 0.16],
  ],
  roloPolegar: 0,
};
