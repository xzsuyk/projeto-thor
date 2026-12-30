/** Cabelo raspado, sobrancelha, barba por fazer e olhos. */
import { SOLA } from '../../src/tres/esqueleto.ts';
import type { Atleta } from './atleta.ts';
import { mascara } from './atleta.ts';
import { REGIAO } from './base.ts';
import { rampa, suavizar } from './topologia.ts';

type P = [number, number];

/** Linha do cabelo vista de lado, em (z, altura). Vale para a cabeça toda, da testa à nuca. */
const CABELO: P[] = [
  [0.12, 1.79], [0.1, 1.788], [0.0905, 1.781], [0.086, 1.766], [0.083, 1.745], [0.075, 1.716], [0.07, 1.69], [0.059, 1.688], [0.056, 1.71], [0.05, 1.727],
  [0.036, 1.734], [0.02, 1.728], [0.01, 1.704], [0.004, 1.672], [-0.012, 1.648], [-0.04, 1.632], [-0.08, 1.618], [-0.3, 1.61], [-0.3, 2.1], [0.4, 2.1],
];
/** Sobrancelha vista de frente, em (|x|, altura). */
const SOBRANCELHA: P[] = [[0.0125, 1.7252], [0.0145, 1.7345], [0.032, 1.739], [0.047, 1.7392], [0.0625, 1.7298], [0.046, 1.7328], [0.031, 1.7305]];
/** Barba vista de lado. */
const BARBA: P[] = [
  [0.07, 1.692], [0.078, 1.672], [0.09, 1.656], [0.104, 1.65], [0.114, 1.665], [0.2, 1.67], [0.2, 1.5], [0.13, 1.578], [0.09, 1.586], [0.06, 1.606], [0.046, 1.63], [0.05, 1.665], [0.058, 1.692],
];

function distancia(pts: P[], x: number, y: number): number {
  let d = 9;
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j];
    const [bx, by] = pts[i];
    const ex = bx - ax;
    const ey = by - ay;
    const t = Math.min(Math.max(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0), 1);
    d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
    if (by > y !== ay > y && x < ((ax - bx) * (y - by)) / (ay - by) + bx) dentro = !dentro;
  }
  return dentro ? d : -d;
}

export interface Pelos {
  /** Distância até a borda do cabelo ou da sobrancelha (positiva dentro). */
  borda: Float32Array;
  /** Quanto o pelo cobre a pele, de 0 a 1. */
  forca: Float32Array;
  /** Barba por fazer, de 0 a 1. */
  barba: Float32Array;
  /** Altura do cabelo em metros. */
  altura: Float32Array;
  labio: Float32Array;
}

export function pelos(a: Atleta): Pelos {
  const nv = a.pele.length / 3;
  const cabeca = mascara(a.base, [REGIAO.cranio, REGIAO.rosto, ...REGIAO.palpebras]);
  const orelha = mascara(a.base, [...REGIAO.orelhas]);
  const labio = suavizar(mascara(a.base, [...REGIAO.labios]), 1, a.viz, 5, 0.5);
  const p: Pelos = {
    borda: new Float32Array(nv).fill(-0.04),
    forca: new Float32Array(nv),
    barba: new Float32Array(nv),
    altura: new Float32Array(nv),
    labio,
  };
  for (let i = 0; i < nv; i++) {
    if (cabeca[i] === 0 || orelha[i] > 0.6) continue;
    const x = Math.abs(a.pele[i * 3]);
    const y = a.pele[i * 3 + 1];
    const z = a.pele[i * 3 + 2];
    if (y < 1.55) continue;
    const dc = distancia(CABELO, z, y);
    const ds = z > 0.085 ? distancia(SOBRANCELHA, x, y) : -1;
    p.borda[i] = Math.max(dc, ds);
    if (dc > ds) {
      // Lateral batida na máquina, topo cheio.
      p.forca[i] = 0.5 + 0.5 * rampa(1.715, 1.79, y + Math.max(0, -z) * 0.25);
      p.altura[i] = 0.0008 * rampa(0, 0.006, dc) + 0.0062 * rampa(0.004, 0.05, dc) * rampa(1.735, 1.8, y);
    } else p.forca[i] = 0.86;
    if (z > 0.03) p.barba[i] = rampa(-0.006, 0.01, distancia(BARBA, z, y)) * (1 - Math.min(1, labio[i] * 2.4)) * rampa(1.574, 1.592, y);
  }
  p.barba = suavizar(p.barba, 1, a.viz, 4, 0.5);
  p.altura = suavizar(p.altura, 1, a.viz, 10, 0.6);
  return p;
}

export interface Olho {
  pos: number[];
  nor: number[];
  ind: number[];
  /** Cor absoluta, 0 a 255. */
  cor: [number, number, number][];
}

export function olho(lado: 1 | -1): Olho {
  const c = [0.0348 * lado, 1.6908 + SOLA, 0.1298];
  const r = 0.01275;
  const aneis = [0, 11, 12.5, 26, 29, 42, 58, 78];
  const cores: [number, number, number][] = [[20, 17, 16], [20, 17, 16], [116, 82, 58], [84, 58, 42], [186, 184, 182], [196, 194, 192], [182, 176, 172], [140, 128, 124]];
  // Olhar levemente para cima: a pálpebra cobre o topo da íris, como em um olho relaxado.
  const sobe = (5 * Math.PI) / 180;
  const S = 20;
  const out: Olho = { pos: [], nor: [], ind: [], cor: [] };
  aneis.forEach((g, j) => {
    const a = (g * Math.PI) / 180;
    // A córnea é um pouco mais saltada.
    const ra = r + 0.0006 * Math.max(0, 1 - (g / 30) ** 2);
    for (let k = 0; k < S; k++) {
      const t = (k / S) * 2 * Math.PI;
      const n0 = [Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t), Math.cos(a)];
      const n = [n0[0], n0[1] * Math.cos(sobe) + n0[2] * Math.sin(sobe), n0[2] * Math.cos(sobe) - n0[1] * Math.sin(sobe)];
      out.pos.push(c[0] + n[0] * ra, c[1] + n[1] * ra, c[2] + n[2] * ra);
      out.nor.push(...n);
      out.cor.push(cores[j]);
    }
    if (j === 0) return;
    for (let k = 0; k < S; k++) {
      const [p, q] = [(j - 1) * S + k, (j - 1) * S + ((k + 1) % S)];
      out.ind.push(p, p + S, q + S);
      if (j > 1) out.ind.push(p, q + S, q);
    }
  });
  return out;
}
