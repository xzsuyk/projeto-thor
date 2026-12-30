/**
 * Lê a malha de partida (base/atleta.bin), convertida do pacote "Human Base Meshes" do Blender Studio (CC0).
 * Metros, Y para cima, frente = +Z, esquerda do corpo = +X, pés no chão em y = 0. Ver base/LEIAME.md.
 *
 * Os três níveis de detalhe usam os mesmos vértices: um quadrado grosso (N0) vira quatro médios (N1),
 * e cada médio vira quatro finos (N2).
 */
import { readFileSync } from 'node:fs';

export interface FaceN0 {
  regiao: number;
  /** Cantos, no sentido da face. */
  cantos: number[];
  /** Três pontos no meio de cada aresta (aresta i vai do canto i ao i+1). */
  arestas: [number, number, number][];
  centro: number;
  /** Faces N1 que ela contém. */
  filhos: number[];
}

export interface Base {
  /** Posições xyz de todos os vértices finos. */
  pos: Float32Array;
  /** Faces N1, nove índices cada: 4 cantos, 4 meios de aresta, 1 centro. */
  n1: Uint32Array;
  n0: FaceN0[];
  /** Região anatômica de cada face N1 (números do arquivo original). */
  regiao: Uint8Array;
}

export function lerBase(caminho = new URL('./base/atleta.bin', import.meta.url)): Base {
  const b = readFileSync(caminho);
  if (b.toString('ascii', 0, 4) !== 'BAS2') throw new Error('base/atleta.bin inválido');
  const nv = b.readUInt32LE(4);
  const nf = b.readUInt32LE(8);
  const nl = b.readUInt32LE(12);
  const a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  let o = 20;
  const pos = new Float32Array(a.slice(o, (o += nv * 12)));
  const n1 = new Uint32Array(a.slice(o, (o += nf * 36)));
  const lin = new Uint32Array(a.slice(o, (o += nl * 4)));
  const regiao = new Uint8Array(a.slice(o, o + nf));
  const n0: FaceN0[] = [];
  for (let i = 0; i < nl; ) {
    const n = lin[i];
    const regiaoFace = lin[i + 1];
    const cantos = [...lin.subarray(i + 2, i + 2 + n)];
    i += 2 + n;
    const arestas: [number, number, number][] = [];
    for (let e = 0; e < n; e++, i += 3) arestas.push([lin[i], lin[i + 1], lin[i + 2]]);
    n0.push({ regiao: regiaoFace, cantos, arestas, centro: lin[i], filhos: [...lin.subarray(i + 1, i + 1 + n)] });
    i += 1 + n;
  }
  return { pos, n1, n0, regiao };
}

/** Os quatro quadrados finos de uma face N1. */
export function finos(b: Base, f: number): [number, number, number, number][] {
  const q = b.n1.subarray(f * 9, f * 9 + 9);
  return [0, 1, 2, 3].map((i) => [q[i], q[4 + i], q[8], q[4 + ((i + 3) % 4)]] as [number, number, number, number]);
}

/** Números das regiões. Cada par é [esquerda, direita]. */
export const REGIAO = {
  torso: 1,
  barriga: 19,
  pelve: 18,
  cranio: 17,
  rosto: 22,
  labios: [7, 8],
  palpebras: [2, 3],
  orelhas: [4, 5],
  braco: [21, 20],
  antebraco: [12, 11],
  palma: [9, 10],
  coxa: [24, 23],
  canela: [15, 16],
  calcanhar: [14, 13],
  frentePe: [25, 26],
} as const;

/** Falanges da mão esquerda, da base para a ponta, com a unha. */
export const DEDOS_E = {
  minimo: [64, 65, 66, 67],
  anelar: [68, 69, 70, 71],
  medio: [72, 73, 74, 75],
  indicador: [76, 77, 78, 79],
  polegar: [80, 81, 82, 83],
} as const;
