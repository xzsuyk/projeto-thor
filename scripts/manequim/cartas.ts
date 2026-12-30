/**
 * Mapas planos do corpo: cada parte é desenrolada como um rótulo de garrafa.
 * Neles os músculos são desenhados como polígonos (ver musculos.ts).
 * No tronco, u é o ângulo em graus (0 = frente, 90 = lado, 180 = costas) e v é a altura em metros.
 * Nos membros, u é o ângulo em volta do osso (0 = frente do segmento, positivo para fora) e v vai de 0 (começo) a 1 (fim).
 */
import { JUNTA, SOLA, type V3 } from '../../src/tres/esqueleto.ts';
import type { Atleta } from './atleta.ts';
import { mascara } from './atleta.ts';
import { REGIAO } from './base.ts';
import { rampa } from './topologia.ts';

export type NomeCarta = 'tronco' | 'braco' | 'antebraco' | 'coxa' | 'canela';

interface Carta {
  u: [number, number];
  v: [number, number];
  passoU: number;
  passoV: number;
  /** Proporção altura/largura do desenho de conferência. */
  alturaDesenho: number;
  /** Regiões da malha que entram neste mapa. */
  regioes: number[];
}

export const CARTAS: Record<NomeCarta, Carta> = {
  tronco: { u: [-10, 190], v: [0.84, 1.62], passoU: 10, passoV: 0.05, alturaDesenho: 1.15, regioes: [REGIAO.torso, REGIAO.barriga, REGIAO.pelve, REGIAO.cranio] },
  braco: { u: [-190, 190], v: [-0.35, 1.1], passoU: 30, passoV: 0.1, alturaDesenho: 0.8, regioes: [...REGIAO.braco] },
  antebraco: { u: [-190, 190], v: [-0.1, 1.05], passoU: 30, passoV: 0.1, alturaDesenho: 0.7, regioes: [...REGIAO.antebraco] },
  coxa: { u: [-190, 190], v: [-0.2, 1.1], passoU: 30, passoV: 0.1, alturaDesenho: 0.8, regioes: [...REGIAO.coxa] },
  canela: { u: [-190, 190], v: [-0.1, 1.05], passoU: 30, passoV: 0.1, alturaDesenho: 0.8, regioes: [...REGIAO.canela] },
};

/** Meio do tronco (z) em cada altura. */
export const centroTronco = (y: number): number => 0.006 - 0.028 * rampa(1.42 + SOLA, 1.54 + SOLA, y) + 0.008 * rampa(1.12, 0.98, y);

const eixos = (() => {
  const seg = (a: V3, b: V3, frente: V3) => {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const n = Math.hypot(...d);
    const e = d.map((x) => x / n) as unknown as V3;
    const k = frente[0] * e[0] + frente[1] * e[1] + frente[2] * e[2];
    const f0 = [frente[0] - e[0] * k, frente[1] - e[1] * k, frente[2] - e[2] * k];
    const m = Math.hypot(...f0);
    const f = f0.map((x) => x / m) as unknown as V3;
    // lado: para fora do corpo (+X)
    let l: V3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (l[0] < 0) l = [-l[0], -l[1], -l[2]];
    return { o: a, e, f, l, n };
  };
  return {
    braco: seg(JUNTA.ombro, JUNTA.cotovelo, [0, 0, 1]),
    antebraco: seg(JUNTA.cotovelo, JUNTA.punho, [0, 0, 1]),
    coxa: seg(JUNTA.coxa, JUNTA.joelho, [0, 0, 1]),
    canela: seg(JUNTA.joelho, JUNTA.tornozelo, [0, 0, 1]),
  };
})();

/** Coordenadas do ponto no mapa e o raio local (para medir distâncias em metros). */
export function noMapa(nome: NomeCarta, x0: number, y: number, z: number): { u: number; v: number; raio: number } {
  const x = Math.abs(x0);
  if (nome === 'tronco') {
    const dz = z - centroTronco(y);
    return { u: (Math.atan2(x, dz) * 180) / Math.PI, v: y, raio: Math.max(Math.hypot(x, dz), 0.03) };
  }
  const { o, e, f, l, n } = eixos[nome];
  const d = [x - o[0], y - o[1], z - o[2]];
  const p = (a: V3) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2];
  const [pf, pl] = [p(f), p(l)];
  return { u: (Math.atan2(pl, pf) * 180) / Math.PI, v: p(e) / n, raio: Math.max(Math.hypot(pf, pl), 0.012) };
}

export const comprimentoDaCarta = (nome: NomeCarta): number => (nome === 'tronco' ? 1 : eixos[nome].n);

const cacheMascara = new Map<NomeCarta, Float32Array>();
export const mascaraDaCarta = (nome: NomeCarta, a: Atleta): Float32Array => {
  let m = cacheMascara.get(nome);
  if (!m) cacheMascara.set(nome, (m = mascara(a.base, CARTAS[nome].regioes)));
  return m;
};

/** (u, v) do vértice, ou nada se ele não pertence ao mapa. Só o lado esquerdo do corpo. */
export function cartaDe(nome: NomeCarta, a: Atleta, i: number): [number, number] | undefined {
  if (mascaraDaCarta(nome, a)[i] === 0 || a.pele[i * 3] < -0.001) return undefined;
  const { u, v } = noMapa(nome, a.pele[i * 3], a.pele[i * 3 + 1], a.pele[i * 3 + 2]);
  return [u, v];
}
