/** Tênis moldado em volta do pé da malha de partida: cabedal e sola. */
import { JUNTA, PE, SOLA } from '../../src/tres/esqueleto.ts';
import type { Atleta } from './atleta.ts';
import { finos } from './base.ts';
import { extrair, relaxar, type Malha } from './malha.ts';
import { fundir } from './sdf.ts';
import { rampa } from './topologia.ts';

export interface PartePintada {
  malha: Malha;
  /** Distância até a borda da sola, em metros. Positiva na sola. */
  corteA: Float32Array;
}

type F = (x: number, y: number, z: number) => number;

/** Coordenadas do pé: u para a ponta, w para fora do corpo. */
export const noPe = (x: number, z: number): [number, number] => {
  const dx = x - JUNTA.tornozelo[0];
  const dz = z - JUNTA.tornozelo[2];
  return [dx * PE.frente[0] + dz * PE.frente[2], dx * PE.frente[2] - dz * PE.frente[0]];
};

/** Altura da gola: baixa nos lados do tornozelo, alta na língua e no tendão. */
export const alturaGola = (u: number): number => SOLA + 0.063 + 0.02 * rampa(-0.012, -0.058, u) + 0.05 * rampa(0.004, 0.066, u);

export function criarTenis(a: Atleta): PartePintada {
  // Esferas logo abaixo da pele do pé; a união suave delas fecha o espaço entre os dedos.
  const doPe = new Set([14, 25, ...Array.from({ length: 18 }, (_, i) => 46 + i)]);
  const cel = 0.011;
  const visto = new Set<string>();
  const esferas: [number, number, number][] = [];
  const FUNDO = 0.011;
  for (let f = 0; f < a.base.regiao.length; f++) {
    const r = a.base.regiao[f];
    if (!doPe.has(r) && r !== 15) continue;
    for (const q of finos(a.base, f))
      for (const v of q) {
        const [x, y, z] = [a.pele[v * 3], a.pele[v * 3 + 1], a.pele[v * 3 + 2]];
        if (x < 0 || y > SOLA + 0.13) continue;
        const k = `${Math.round(x / cel)},${Math.round(y / cel)},${Math.round(z / cel)}`;
        if (visto.has(k)) continue;
        visto.add(k);
        esferas.push([x - a.nor[v * 3] * FUNDO, y - a.nor[v * 3 + 1] * FUNDO, z - a.nor[v * 3 + 2] * FUNDO]);
      }
  }
  const K = 0.0062;
  let R = 0;
  // Grade de busca: cada célula guarda as esferas que importam ali.
  const G = 0.012;
  const cache = new Map<number, [number, number, number][]>();
  const perto = (x: number, y: number, z: number) => {
    const [i, j, k] = [Math.floor(x / G), Math.floor(y / G), Math.floor(z / G)];
    const ch = (i + 512) * 1048576 + (j + 512) * 1024 + (k + 512);
    let l = cache.get(ch);
    if (!l) {
      const c = [(i + 0.5) * G, (j + 0.5) * G, (k + 0.5) * G];
      const d = esferas.map((e) => Math.hypot(e[0] - c[0], e[1] - c[1], e[2] - c[2]));
      const m = Math.min(...d);
      l = esferas.filter((_, n) => d[n] < m + G * 1.75 + K * 3.2);
      cache.set(ch, l);
    }
    return l;
  };
  const cabedal: F = (x, y, z) => {
    let s = 0;
    for (const e of perto(x, y, z)) s += Math.exp(-(Math.hypot(e[0] - x, e[1] - y, e[2] - z) - R) / K);
    return s > 0 ? -K * Math.log(s) : 0.2;
  };
  const bico = (u: number) => 0.011 * rampa(0.12, 0.235, u) ** 1.4;
  // A união suave infla mais onde há muitas esferas. Acerta o raio para o tecido ficar 5 mm acima da pele.
  {
    const amostra: number[] = [];
    for (let v = 0; v < a.pele.length / 3; v += 1) {
      const [x, y, z] = [a.pele[v * 3], a.pele[v * 3 + 1], a.pele[v * 3 + 2]];
      if (x < 0.1 || y > SOLA + 0.1 || y < SOLA + 0.02 || v % 9) continue;
      amostra.push(cabedal(x, y, z));
    }
    amostra.sort((p, q) => p - q);
    R = amostra[Math.floor(amostra.length * 0.6)] + 0.005;
  }

  // Contorno da sola: o cabedal cortado logo acima dela, guardado em uma grade para não recalcular.
  const P = 0.003;
  const [px, pz, nx, nz] = [0.09, -0.18, 90, 130];
  const plano = new Float32Array(nx * nz);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [x, z] = [px + i * P, pz + j * P];
      plano[i * nz + j] = cabedal(x, SOLA + 0.012 + bico(noPe(x, z)[0]), z);
    }
  const cubica = (t: number): number[] => {
    const t2 = t * t;
    const t3 = t2 * t;
    return [(1 - 3 * t + 3 * t2 - t3) / 6, (4 - 6 * t2 + 3 * t3) / 6, (1 + 3 * t + 3 * t2 - 3 * t3) / 6, t3 / 6];
  };
  const planta = (x: number, z: number): number => {
    const a1 = Math.min(Math.max((x - px) / P, 1), nx - 3.001);
    const b1 = Math.min(Math.max((z - pz) / P, 1), nz - 3.001);
    const [i, j] = [Math.floor(a1), Math.floor(b1)];
    const [ca, cb] = [cubica(a1 - i), cubica(b1 - j)];
    let s = 0;
    for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) s += ca[m] * cb[n] * plano[(i + m - 1) * nz + j + n - 1];
    return s;
  };
  const sola: F = (x, y, z) => {
    const [u] = noPe(x, z);
    const yy = y - bico(u);
    const alto = SOLA + 0.012 - 0.005 * rampa(0.0, 0.14, u);
    const meio = alto / 2;
    const bojo = 0.0035 * (1 - ((yy - meio) / meio) ** 2);
    const lado = planta(x, z) - 0.0028 - bojo;
    const v = Math.abs(yy - meio) - meio;
    const r = 0.005;
    const dx = Math.max(lado + r, 0);
    const dy = Math.max(v + r, 0);
    return Math.hypot(dx, dy) + Math.min(Math.max(lado + r, v + r), 0) - r;
  };
  const cortado: F = (x, y, z) => {
    const [u] = noPe(x, z);
    const topo = (y - alturaGola(u)) * 0.8;
    return -fundir(-cabedal(x, y, z), -topo, 0.007);
  };
  const f: F = (x, y, z) => {
    const s = sola(x, y, z);
    // Bem abaixo da linha da sola o cabedal não aparece.
    return y < 0.008 ? s : fundir(cortado(x, y, z), s, 0.0022);
  };

  const malha = extrair(f, { min: [0.12, -0.004, -0.15], max: [0.33, SOLA + 0.105, 0.2] }, 0.0072, false);
  relaxar(malha, f, 4, 0.0008);
  const n = malha.pos.length / 3;
  const corteA = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [malha.pos[i * 3], malha.pos[i * 3 + 1], malha.pos[i * 3 + 2]];
    const [u] = noPe(x, z);
    // A borda da sola segue uma linha reta na altura; o raio da lateral é desenhado no material.
    corteA[i] = SOLA + 0.0135 - 0.005 * rampa(0, 0.14, u) + bico(u) - y;
  }
  return { malha, corteA };
}
