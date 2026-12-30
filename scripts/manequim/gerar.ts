/**
 * Gera public/modelos/atleta.bin: o corpo com short, tênis, cabelo e olhos, e as duas mãos (fechada e aberta).
 * Parte da malha CC0 em base/ e das medidas de src/tres/esqueleto.ts. Uso: npm run manequim
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { INDICE_OSSO, SOLA, type Lado } from '../../src/tres/esqueleto.ts';
import { criarAtleta } from './atleta.ts';
import { axilas } from './axila.ts';
import { DEDOS_E, REGIAO } from './base.ts';
import { olho, pelos } from './cabeca.ts';
import { ABERTA, FECHADA, posarMao, type MaoPosta } from './maos.ts';
import { N_MUSC, pesosMusculos, volume } from './musculos.ts';
import { pesoDedos, pesosOssos } from './ossos.ts';
import { alturaGola, criarTenis, noPe } from './tenis.ts';
import { normais, rampa, suavizar } from './topologia.ts';

const t0 = performance.now();
const a = criarAtleta();
const nv = a.pos.length / 3;

/* 1. forma final na malha fina */
const musc = pesosMusculos(a);
const mais = volume(a, musc);
const cabelo = pelos(a);
for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) a.pos[i * 3 + k] += a.nor[i * 3 + k] * (mais[i] + cabelo.altura[i]);
a.nor = normais(a.pos, a.quads);

/** Sombra dos vãos: quanto a pele está abaixo da média dos vizinhos, em duas escalas. */
function vaos(pos: Float32Array, nor: Float32Array, viz: typeof a.viz, curtas: number, longas: number, escala: [number, number]): Float32Array {
  const c1 = suavizar(pos, 3, viz, curtas, 0.55);
  const c2 = suavizar(pos, 3, viz, longas, 0.6);
  const s = new Float32Array(pos.length / 3);
  for (let i = 0; i < s.length; i++) {
    let p = 0;
    let q = 0;
    for (let k = 0; k < 3; k++) {
      p += (c1[i * 3 + k] - pos[i * 3 + k]) * nor[i * 3 + k];
      q += (c2[i * 3 + k] - pos[i * 3 + k]) * nor[i * 3 + k];
    }
    s[i] = 1 - 0.34 * rampa(0, escala[0], p) - 0.4 * rampa(0.0002, escala[1], q);
  }
  return suavizar(s, 1, viz, 2, 0.5);
}
const sombra = vaos(a.pos, a.nor, a.viz, 14, 110, [0.0022, 0.011]);
const ossos = pesosOssos(a);

/* O anel do punho direito copia o esquerdo, porque a mão direita é o espelho da esquerda. */
{
  const anel = (palma: number, antebr: number) => {
    const [m, n] = [new Set<number>(), new Set<number>()];
    a.base.regiao.forEach((r, f) => {
      if (r !== palma && r !== antebr) return;
      for (let k = 0; k < 8; k++) (r === palma ? m : n).add(a.base.n1[f * 9 + k]);
    });
    return [...m].filter((v) => n.has(v));
  };
  const [e, d] = [anel(REGIAO.palma[0], REGIAO.antebraco[0]), anel(REGIAO.palma[1], REGIAO.antebraco[1])];
  for (const v of d) {
    let melhor = e[0];
    let m = 9;
    for (const q of e) {
      const h = Math.hypot(a.pos[q * 3] + a.pos[v * 3], a.pos[q * 3 + 1] - a.pos[v * 3 + 1], a.pos[q * 3 + 2] - a.pos[v * 3 + 2]);
      if (h < m) (m = h), (melhor = q);
    }
    for (let k = 0; k < 3; k++) {
      a.pos[v * 3 + k] = a.pos[melhor * 3 + k] * (k === 0 ? -1 : 1);
      a.nor[v * 3 + k] = a.nor[melhor * 3 + k] * (k === 0 ? -1 : 1);
    }
  }
}

/* 2. malha com detalhe variável: fino onde há músculo, grosso onde quase não se vê */
const FINO = new Set<number>([REGIAO.torso, REGIAO.barriga, ...REGIAO.coxa]);
const GROSSO = new Set<number>([REGIAO.cranio, ...REGIAO.orelhas, ...REGIAO.palpebras, ...REGIAO.labios, ...REGIAO.calcanhar, ...REGIAO.frentePe]);
const maos = new Set<number>([...REGIAO.palma, ...Object.values(DEDOS_E).flat(), ...Array.from({ length: 20 }, (_, i) => 84 + i)]);
const pes = new Set<number>([...REGIAO.calcanhar, ...REGIAO.frentePe, ...Array.from({ length: 37 }, (_, i) => 27 + i)]);
const nivel = (r: number) => (FINO.has(r) ? 2 : GROSSO.has(r) ? 0 : 1);

const some = a.base.n0.map((f) => {
  if (maos.has(f.regiao)) return true;
  if (!pes.has(f.regiao)) return false;
  // Do pé só fica o que aparece acima da gola do tênis.
  return f.cantos.every((v) => {
    const [u] = noPe(Math.abs(a.pele[v * 3]), a.pele[v * 3 + 2]);
    return a.pele[v * 3 + 1] < alturaGola(u) - 0.012;
  });
});
const chave = (p: number, q: number) => (p < q ? p * nv + q : q * nv + p);
const nivelAresta = new Map<number, number>();
a.base.n0.forEach((f, i) => {
  if (some[i]) return;
  const n = nivel(f.regiao);
  f.cantos.forEach((c, e) => {
    const k = chave(c, f.cantos[(e + 1) % f.cantos.length]);
    nivelAresta.set(k, Math.max(nivelAresta.get(k) ?? 0, n));
  });
});

const tri: number[] = [];
const dist2 = (p: number, q: number, r: number) => {
  // distância do meio de pq até r
  let s = 0;
  for (let k = 0; k < 3; k++) s += ((a.pos[p * 3 + k] + a.pos[q * 3 + k]) / 2 - a.pos[r * 3 + k]) ** 2;
  return s;
};
const quad = (p: number, q: number, r: number, s: number, centro?: number) => {
  const usaPR = centro === undefined ? true : dist2(p, r, centro) <= dist2(q, s, centro);
  if (usaPR) tri.push(p, q, r, p, r, s);
  else tri.push(p, q, s, q, r, s);
};
const leque = (c: number, volta: number[]) => {
  for (let i = 0; i < volta.length; i++) tri.push(c, volta[i], volta[(i + 1) % volta.length]);
};
a.base.n0.forEach((f, fi) => {
  if (some[fi]) return;
  const n = nivel(f.regiao);
  const m = f.cantos.length;
  const niv = f.cantos.map((c, e) => nivelAresta.get(chave(c, f.cantos[(e + 1) % m]))!);
  if (n === 2) {
    for (const g of f.filhos) {
      const q = a.base.n1.subarray(g * 9, g * 9 + 9);
      for (let i = 0; i < 4; i++) quad(q[i], q[4 + i], q[8], q[4 + ((i + 3) % 4)]);
    }
    return;
  }
  if (n === 1) {
    // Um filho por canto: canto, meio da aresta seguinte, centro, meio da aresta anterior.
    for (let i = 0; i < m; i++) {
      const ant = (i + m - 1) % m;
      const [q1, meio] = f.arestas[i];
      const [, meioA, q3A] = f.arestas[ant];
      const volta = [f.cantos[i], ...(niv[i] === 2 ? [q1] : []), meio, f.centro, meioA, ...(niv[ant] === 2 ? [q3A] : [])];
      if (volta.length === 4) quad(volta[0], volta[1], volta[2], volta[3]);
      else {
        const ini = volta.indexOf(f.centro);
        const r = [...volta.slice(ini), ...volta.slice(0, ini)];
        for (let k = 1; k + 1 < r.length; k++) tri.push(r[0], r[k], r[k + 1]);
      }
    }
    return;
  }
  const volta: number[] = [];
  for (let e = 0; e < m; e++) {
    volta.push(f.cantos[e]);
    if (niv[e] === 1) volta.push(f.arestas[e][1]);
    else if (niv[e] === 2) volta.push(...f.arestas[e]);
  }
  if (volta.length === 4) quad(volta[0], volta[1], volta[2], volta[3], f.centro);
  else if (volta.length === 3) tri.push(...volta);
  else leque(f.centro, volta);
});

/* 3. partes no formato do app */
interface Parte {
  pos: number[];
  nor: number[];
  ind: number[];
  /** Distâncias com sinal, em metros: cós, barra da perna ou sola, meia ou raio, cabelo. */
  marca: number[];
  /** Multiplicador da pele (128 = 1) ou cor absoluta nos olhos; quarto valor: barba. */
  cor: number[];
  /** sombra, costela, material, força do pelo. */
  misto: number[];
  ossoIdx: number[];
  ossoPeso: number[];
  /** Pontos com mais de quatro ossos, e os ossos que sobram. */
  extras: number[];
  ossoIdxB: number[];
  ossoPesoB: number[];
  muscIdx: number[];
  muscPeso: number[];
}
const nova = (): Parte => ({ pos: [], nor: [], ind: [], marca: [], cor: [], misto: [], ossoIdx: [], ossoPeso: [], extras: [], ossoIdxB: [], ossoPesoB: [], muscIdx: [], muscPeso: [] });
const b8 = (x: number) => Math.round(Math.min(Math.max(x, 0), 1) * 255);

/**
 * Até oito ossos por ponto. Os quatro maiores somam 1 sozinhos (sombra e conferência usam só esses);
 * os outros quatro guardam a parte que falta, e o shader junta tudo. No ombro, cortar em quatro rasgava a axila.
 */
function porOssos(p: Parte, w: Map<number, number>): void {
  const l = [...w.entries()].sort((x, y) => y[1] - x[1]).slice(0, 8);
  const soma = (q: [number, number][]) => q.reduce((s, e) => s + e[1], 0);
  const [t, t4] = [soma(l), soma(l.slice(0, 4))];
  let falta = 65535;
  const idx = new Array<number>(8).fill(0);
  const peso = new Array<number>(8).fill(0);
  l.forEach(([o, q], j) => {
    idx[j] = o;
    if (j > 3) {
      peso[j] = Math.round((q / t) * 65535);
      return;
    }
    peso[j] = j === Math.min(3, l.length - 1) ? falta : Math.min(falta, Math.round((q / t4) * 65535));
    falta -= peso[j];
  });
  p.ossoIdx.push(...idx.slice(0, 4));
  p.ossoPeso.push(...peso.slice(0, 4));
  if (l.length < 5) return;
  p.extras.push(p.ossoIdx.length / 4 - 1);
  p.ossoIdxB.push(...idx.slice(4));
  p.ossoPesoB.push(...peso.slice(4));
}
function porMusculos(p: Parte, i: number): void {
  const l = Array.from({ length: N_MUSC }, (_, k) => k).sort((x, y) => musc[i * N_MUSC + y] - musc[i * N_MUSC + x]).slice(0, 4);
  p.muscIdx.push(...l);
  p.muscPeso.push(...l.map((k) => b8(musc[i * N_MUSC + k])));
}
const MATERIAL = { pele: 0, tenis: 1, olho: 2 } as const;

const corpo = nova();
/** Axilas primeiro na lista de pontos: o app atualiza só esse começo a cada quadro. */
const cabAxilas: { lado: Lado; ini: number; n: number; ossos: number[] }[] = [];
const axMascara: number[] = [];
const axVetores: number[] = [];
{
  const novo = new Map<number, number>();
  const usados = new Set(tri);
  const ordem: number[] = [];
  for (const x of axilas(a, ossos)) {
    const C = x.ossos.length * 4;
    const ini = ordem.length;
    x.pontos.forEach((v, k) => {
      if (!usados.has(v)) return;
      ordem.push(v);
      axMascara.push(b8(x.mascara[k]));
      axVetores.push(...x.vetores.subarray(k * C, k * C + C));
    });
    cabAxilas.push({ lado: x.lado, ini, n: ordem.length - ini, ossos: x.ossos });
  }
  const ponto = (v: number): number => {
    let i = novo.get(v);
    if (i === undefined) {
      i = corpo.pos.length / 3;
      novo.set(v, i);
      const [x, y, z] = [a.pos[v * 3], a.pos[v * 3 + 1], a.pos[v * 3 + 2]];
      corpo.pos.push(x, y, z);
      corpo.nor.push(a.nor[v * 3], a.nor[v * 3 + 1], a.nor[v * 3 + 2]);
      const meia = y < 0.4 ? SOLA + 0.142 - y : -0.04;
      corpo.marca.push(a.cos[v], a.barra[v], meia, cabelo.borda[v]);
      const l = Math.min(1, cabelo.labio[v] * 1.3);
      // Lábios e pontas um pouco mais corados.
      corpo.cor.push(128 * (1 - 0.1 * l), 128 * (1 - 0.3 * l), 128 * (1 - 0.26 * l), b8(cabelo.barba[v]));
      const costela = rampa(1.13, 1.25, y) * (1 - rampa(1.41, 1.5, y)) * (Math.abs(x) < 0.2 ? 1 : 0) * (0.45 + 0.55 * rampa(-0.06, 0.08, z));
      corpo.misto.push(b8(sombra[v]), b8(costela), MATERIAL.pele, b8(cabelo.forca[v]));
      const w = ossos(v);
      porOssos(corpo, w);
      porMusculos(corpo, v);
    }
    return i;
  };
  ordem.forEach(ponto);
  for (const v of tri) corpo.ind.push(ponto(v));
}
const nCorpo = corpo.pos.length / 3;

/* tênis dos dois lados */
const tenis = criarTenis(a);
for (const lado of ['E', 'D'] as Lado[]) {
  const s = lado === 'E' ? 1 : -1;
  const v0 = corpo.pos.length / 3;
  const m = tenis.malha;
  for (let i = 0; i < m.pos.length / 3; i++) {
    const [x, y, z] = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
    corpo.pos.push(x * s, y, z);
    corpo.nor.push(m.nor[i * 3] * s, m.nor[i * 3 + 1], m.nor[i * 3 + 2]);
    corpo.marca.push(-0.04, tenis.corteA[i], -0.04, -0.04);
    corpo.cor.push(128, 128, 128, 0);
    const junta = Math.exp(-((tenis.corteA[i] / 0.005) ** 2));
    corpo.misto.push(b8(1 - 0.35 * junta), 0, MATERIAL.tenis, 0);
    const [u] = noPe(x, z);
    const w = pesoDedos(u);
    porOssos(corpo, new Map([[INDICE_OSSO[`pe${lado}`], 1 - w + 1e-6], [INDICE_OSSO[`dedos${lado}`], w]]));
    corpo.muscIdx.push(0, 0, 0, 0);
    corpo.muscPeso.push(0, 0, 0, 0);
  }
  for (let i = 0; i < m.ind.length; i += 3) {
    const [p, q, r] = [m.ind[i] + v0, m.ind[i + 1] + v0, m.ind[i + 2] + v0];
    corpo.ind.push(...(s === 1 ? [p, q, r] : [p, r, q]));
  }
}

/* olhos */
for (const s of [1, -1] as const) {
  const o = olho(s);
  const v0 = corpo.pos.length / 3;
  corpo.pos.push(...o.pos);
  corpo.nor.push(...o.nor);
  corpo.ind.push(...o.ind.map((i) => i + v0));
  for (const c of o.cor) {
    corpo.marca.push(-0.04, -0.04, -0.04, -0.04);
    corpo.cor.push(...c, 0);
    corpo.misto.push(b8(0.86), 0, MATERIAL.olho, 0);
    porOssos(corpo, new Map([[INDICE_OSSO.cabeca, 1]]));
    corpo.muscIdx.push(0, 0, 0, 0);
    corpo.muscPeso.push(0, 0, 0, 0);
  }
}

/* mãos */
function parteMao(m: MaoPosta): Parte {
  const p = nova();
  const usado = new Map<number, number>();
  for (let f = 0; f < m.medios.length; f += 4) {
    const q = [0, 1, 2, 3].map((k) => {
      const v = m.medios[f + k];
      let i = usado.get(v);
      if (i === undefined) {
        i = p.pos.length / 3;
        usado.set(v, i);
        p.pos.push(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]);
        const o = m.origem[v];
        // No anel do punho a normal vem do corpo: sem emenda.
        const w = m.borda[v];
        p.nor.push(...[0, 1, 2].map((e) => m.nor[v * 3 + e] * (1 - w) + a.nor[o * 3 + e] * w));
        p.marca.push(-0.04, -0.04, -0.04, -0.04);
        p.cor.push(128, 128, 128, 0);
        p.misto.push(b8(m.sombra[v] * (1 - w) + sombra[o] * w), 0, MATERIAL.pele, 0);
      }
      return i;
    });
    p.ind.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  return p;
}
const partes: Record<string, Parte> = { corpo, maoFechada: parteMao(posarMao(a, FECHADA)), maoAberta: parteMao(posarMao(a, ABERTA)) };

/* 4. grava: cabeçalho JSON + blocos binários alinhados em 4 bytes */
const blocos: Uint8Array[] = [];
let off = 0;
const bloco = (d: ArrayBufferView): [number, number] => {
  const b = new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  const ini = off;
  blocos.push(b);
  off += b.length;
  const pad = (4 - (off % 4)) % 4;
  if (pad) blocos.push(new Uint8Array(pad));
  off += pad;
  return [ini, b.length];
};
const cab: Record<string, unknown> = {};
for (const [nome, p] of Object.entries(partes)) {
  const n = p.pos.length / 3;
  const min = [9, 9, 9];
  const max = [-9, -9, -9];
  p.pos.forEach((v, i) => {
    min[i % 3] = Math.min(min[i % 3], v);
    max[i % 3] = Math.max(max[i % 3], v);
  });
  const esc = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 65535;
  const pos = new Uint16Array(n * 4);
  const nor = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = Math.hypot(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]) || 1;
    for (let k = 0; k < 3; k++) {
      pos[i * 4 + k] = Math.round((p.pos[i * 3 + k] - min[k]) / esc);
      nor[i * 4 + k] = Math.round((p.nor[i * 3 + k] / t) * 127);
    }
  }
  const extra: Record<string, ArrayBufferView> = {
    marca: Int8Array.from(p.marca, (d) => Math.round(Math.min(Math.max(d / 0.04, -1), 1) * 127)),
    cor: Uint8Array.from(p.cor, (c) => Math.round(c)),
    misto: Uint8Array.from(p.misto),
  };
  if (p.ossoIdx.length)
    Object.assign(extra, {
      ossoIdx: Uint8Array.from(p.ossoIdx),
      ossoPeso: Uint16Array.from(p.ossoPeso),
      extras: Uint32Array.from(p.extras),
      ossoIdxB: Uint8Array.from(p.ossoIdxB),
      ossoPesoB: Uint16Array.from(p.ossoPesoB),
      muscIdx: Uint8Array.from(p.muscIdx),
      muscPeso: Uint8Array.from(p.muscPeso),
      axMascara: Uint8Array.from(axMascara),
      axVetores: Float32Array.from(axVetores),
    });
  cab[nome] = {
    vertices: n,
    indices: p.ind.length,
    origem: min,
    escala: esc,
    pos: bloco(pos),
    nor: bloco(nor),
    ind: bloco(n < 65536 ? Uint16Array.from(p.ind) : Uint32Array.from(p.ind)),
    extra: Object.fromEntries(Object.entries(extra).map(([k, d]) => [k, bloco(d)])),
    ...(nome === 'corpo' ? { axilas: cabAxilas } : {}),
  };
}
const json = Buffer.from(JSON.stringify(cab));
const topo = Buffer.alloc(8);
topo.write('THR2', 0, 'ascii');
topo.writeUInt32LE(json.length, 4);
const enche = Buffer.alloc((4 - ((8 + json.length) % 4)) % 4);
mkdirSync('public/modelos', { recursive: true });
const tudo = Buffer.concat([topo, json, enche, ...blocos]);
writeFileSync(process.env.SAIDA ?? 'public/modelos/atleta.bin', tudo);
console.log(`corpo sem tênis e olhos: ${nCorpo} vértices, ${tri.length / 3} triângulos; tênis: ${tenis.malha.pos.length / 3} vértices cada`);
for (const [n, p] of Object.entries(partes)) console.log(n, p.pos.length / 3, 'vértices,', p.ind.length / 3, 'triângulos');
console.log(`${(tudo.length / 1024).toFixed(0)} KB em ${((performance.now() - t0) / 1000).toFixed(1)} s`);

/* 5. confere a emenda dos punhos: cada vértice do anel precisa ter par na mão, dos dois lados */
{
  const anel = (lado: 1 | -1) => {
    const regs = lado === 1 ? [REGIAO.palma[0]] : [REGIAO.palma[1]];
    const antebr = lado === 1 ? REGIAO.antebraco[0] : REGIAO.antebraco[1];
    const m = new Set<number>();
    const n = new Set<number>();
    a.base.regiao.forEach((r, f) => {
      for (let k = 0; k < 4; k++) if (regs.includes(r as never)) m.add(a.base.n1[f * 9 + k]);
      else if (r === antebr) n.add(a.base.n1[f * 9 + k]);
    });
    return [...m].filter((v) => n.has(v));
  };
  const f = partes.maoFechada;
  for (const s of [1, -1] as const) {
    let pior = 0;
    const l = anel(s);
    for (const v of l) {
      let d = 9;
      for (let i = 0; i < f.pos.length; i += 3) d = Math.min(d, Math.hypot(f.pos[i] * s - a.pos[v * 3], f.pos[i + 1] - a.pos[v * 3 + 1], f.pos[i + 2] - a.pos[v * 3 + 2]));
      pior = Math.max(pior, d);
    }
    console.log(`punho ${s === 1 ? 'esquerdo' : 'direito'}: ${l.length} pontos, maior folga ${(pior * 1000).toFixed(2)} mm`);
  }
}
