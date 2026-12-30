/** Funções de distância com sinal usadas para esculpir o manequim. Medidas de entrada em centímetros. */
import type { MusculoId } from '../../src/dominio/ids.ts';

export type P3 = readonly [number, number, number];
export type Material = 'pele' | 'tenis' | 'sola' | 'faixa';

export interface Peca {
  nome: string;
  f: (x: number, y: number, z: number) => number;
  /** Esfera que contém a peça (metros). */
  cx: number;
  cy: number;
  cz: number;
  r: number;
  /** Raio de fusão com o que já existe (metros). */
  k: number;
  musculo?: MusculoId;
  material?: Material;
  corta?: boolean;
}

const CM = 0.01;

export const v = {
  soma: (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  menos: (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  vezes: (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k],
  ponto: (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cruz: (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  tam: (a: P3): number => Math.hypot(a[0], a[1], a[2]),
  norma: (a: P3): P3 => {
    const n = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / n, a[1] / n, a[2] / n];
  },
  mistura: (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

/** Tira de b a parte paralela a a e normaliza. */
export const orto = (a: P3, b: P3): P3 => v.norma(v.soma(b, a, -v.ponto(a, b)));

export const fundir = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const cortar = (a: number, b: number, k: number): number => -fundir(-a, b, k);

interface Comum {
  k?: number;
  musculo?: MusculoId;
  material?: Material;
  corta?: boolean;
}

/** Elipsoide. raios: [ao longo do eixo, lateral, para a frente]. */
export function elipse(nome: string, centro: P3, raios: P3, op: Comum & { eixo?: P3; frente?: P3 } = {}): Peca {
  const e1 = v.norma(op.eixo ?? [0, 1, 0]);
  const e3 = orto(e1, op.frente ?? [0, 0, 1]);
  const e2 = v.cruz(e1, e3);
  const c = v.vezes(centro, CM);
  const r = v.vezes(raios, CM);
  const f = (x: number, y: number, z: number): number => {
    const dx = x - c[0];
    const dy = y - c[1];
    const dz = z - c[2];
    const a = (dx * e1[0] + dy * e1[1] + dz * e1[2]) / r[0];
    const b = (dx * e2[0] + dy * e2[1] + dz * e2[2]) / r[1];
    const g = (dx * e3[0] + dy * e3[1] + dz * e3[2]) / r[2];
    const k0 = Math.sqrt(a * a + b * b + g * g);
    if (k0 < 1e-6) return -Math.min(r[0], r[1], r[2]);
    const a2 = a / r[0];
    const b2 = b / r[1];
    const g2 = g / r[2];
    const k1 = Math.sqrt(a2 * a2 + b2 * b2 + g2 * g2);
    return (k0 * (k0 - 1)) / k1;
  };
  return { nome, f, cx: c[0], cy: c[1], cz: c[2], r: Math.max(...r), k: (op.k ?? 1.2) * CM, ...rotulo(op) };
}

/** Cone de pontas redondas entre a e b. */
export function cone(nome: string, pa: P3, pb: P3, ra: number, rb: number, op: Comum = {}): Peca {
  const a = v.vezes(pa, CM);
  const b = v.vezes(pb, CM);
  const r1 = ra * CM;
  const r2 = rb * CM;
  const ba = v.menos(b, a);
  const l2 = v.ponto(ba, ba);
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const f = (x: number, y: number, z: number): number => {
    const px = x - a[0];
    const py = y - a[1];
    const pz = z - a[2];
    const yy = px * ba[0] + py * ba[1] + pz * ba[2];
    const zz = yy - l2;
    const qx = px * l2 - ba[0] * yy;
    const qy = py * l2 - ba[1] * yy;
    const qz = pz * l2 - ba[2] * yy;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yy * yy * l2;
    const z2 = zz * zz * l2;
    const kk = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > kk) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < kk) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
  const m = v.mistura(a, b, 0.5);
  return { nome, f, cx: m[0], cy: m[1], cz: m[2], r: Math.sqrt(l2) / 2 + Math.max(r1, r2), k: (op.k ?? 1.2) * CM, ...rotulo(op) };
}

export interface Secao {
  /** Posição no eixo, de 0 a 1 (ou em cm quando `emCm`). */
  t: number;
  /** Raios em cm: lateral (+X), medial, frente, trás. */
  l: number;
  m?: number;
  f: number;
  b: number;
}

/** Volume torneado: seções elípticas com raios próprios em cada quadrante, interpoladas ao longo do eixo. */
export function torneado(
  nome: string,
  pa: P3,
  pb: P3,
  secoes: Secao[],
  op: Comum & { frente?: P3; expoente?: number; pontaA?: number; pontaB?: number } = {},
): Peca {
  const a = v.vezes(pa, CM);
  const b = v.vezes(pb, CM);
  const eixo = v.menos(b, a);
  const L = v.tam(eixo);
  const w = v.norma(eixo);
  const fr = orto(w, op.frente ?? [0, 0, 1]);
  let lat = v.cruz(w, fr);
  if (lat[0] < 0) lat = v.vezes(lat, -1);
  const ts = secoes.map((s) => s.t);
  const col = [
    secoes.map((s) => s.l * CM),
    secoes.map((s) => (s.m ?? s.l) * CM),
    secoes.map((s) => s.f * CM),
    secoes.map((s) => s.b * CM),
  ];
  // Tabela fina com interpolação de Hermite monotônica: rápida e sem ondulação.
  const N = 256;
  const tab = col.map((c) => tabelar(ts, c, N));
  const e = op.expoente ?? 2;
  const pA = (op.pontaA ?? 3) * CM;
  const pB = (op.pontaB ?? 3) * CM;
  let rMax = 0;
  for (const c of col) for (const x of c) rMax = Math.max(rMax, x);
  const f = (x: number, y: number, z: number): number => {
    const qx = x - a[0];
    const qy = y - a[1];
    const qz = z - a[2];
    const t = (qx * w[0] + qy * w[1] + qz * w[2]) / L;
    const tc = t < 0 ? 0 : t > 1 ? 1 : t;
    const pos = tc * (N - 1);
    const i = pos | 0;
    const j = i < N - 1 ? i + 1 : i;
    const u = pos - i;
    const px = qx * lat[0] + qy * lat[1] + qz * lat[2];
    const py = qx * fr[0] + qy * fr[1] + qz * fr[2];
    const tx = px > 0 ? tab[0] : tab[1];
    const ty = py > 0 ? tab[2] : tab[3];
    const rx = tx[i] + (tx[j] - tx[i]) * u;
    const ry = ty[i] + (ty[j] - ty[i]) * u;
    let s: number;
    if (e === 2) {
      const ax = px / rx;
      const ay = py / ry;
      s = ax * ax + ay * ay;
    } else {
      s = Math.pow(Math.pow(Math.abs(px) / rx, e) + Math.pow(Math.abs(py) / ry, e), 2 / e);
    }
    let len2 = px * px + py * py;
    if (t < 0 || t > 1) {
      const da = t < 0 ? -t * L : (t - 1) * L;
      const h = da / (t < 0 ? pA : pB);
      s += h * h;
      len2 += da * da;
    }
    const len = Math.sqrt(len2);
    if (len < 1e-5) return -Math.min(rx, ry);
    return len * (1 - 1 / Math.sqrt(s));
  };
  const c = v.mistura(a, b, 0.5);
  return { nome, f, cx: c[0], cy: c[1], cz: c[2], r: L / 2 + rMax + Math.max(pA, pB), k: (op.k ?? 1.5) * CM, ...rotulo(op) };
}

function rotulo(op: Comum): Pick<Peca, 'musculo' | 'material' | 'corta'> {
  return {
    ...(op.musculo ? { musculo: op.musculo } : {}),
    ...(op.material ? { material: op.material } : {}),
    ...(op.corta ? { corta: true } : {}),
  };
}

/** Interpolação cúbica monotônica (Fritsch–Carlson) amostrada em N pontos de 0 a 1. */
export function tabelar(xs: number[], ys: number[], N: number): Float64Array {
  const n = xs.length;
  const d: number[] = [];
  const m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0] ?? 0;
  m[n - 1] = d[n - 2] ?? 0;
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  const out = new Float64Array(N);
  let s = 0;
  for (let q = 0; q < N; q++) {
    const x = q / (N - 1);
    if (x <= xs[0]) {
      out[q] = ys[0];
      continue;
    }
    if (x >= xs[n - 1]) {
      out[q] = ys[n - 1];
      continue;
    }
    while (s < n - 2 && x > xs[s + 1]) s++;
    const h = xs[s + 1] - xs[s];
    const t = (x - xs[s]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    out[q] =
      (2 * t3 - 3 * t2 + 1) * ys[s] + (t3 - 2 * t2 + t) * h * m[s] + (-2 * t3 + 3 * t2) * ys[s + 1] + (t3 - t2) * h * m[s + 1];
  }
  return out;
}

/** Avalia a união suave de todas as peças. `espelho` usa |x| (corpo simétrico). */
export function avaliador(pecas: Peca[], espelho: boolean): (x: number, y: number, z: number) => number {
  const lista = pecas;
  return (x0, y, z) => {
    const x = espelho ? Math.abs(x0) : x0;
    let d = 1;
    for (let i = 0; i < lista.length; i++) {
      const p = lista[i];
      const dx = x - p.cx;
      const dy = y - p.cy;
      const dz = z - p.cz;
      const alcance = d + p.k + p.r;
      if (!p.corta && alcance > 0 && dx * dx + dy * dy + dz * dz > alcance * alcance) continue;
      const e = p.f(x, y, z);
      d = p.corta ? cortar(d, e, p.k) : fundir(d, e, p.k);
    }
    return d;
  };
}
