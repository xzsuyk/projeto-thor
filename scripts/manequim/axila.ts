/**
 * Pele da axila com o braço levantado. A soma de ossos comum dobra a pele para dentro ali e o resultado parece rasgado.
 * Aqui a dobra é trocada por uma membrana lisa: cada ponto vai para a média dos vizinhos JÁ na posição final.
 * Como a posição final é linear nas matrizes dos ossos, dá para resolver a média uma vez só, por osso, e guardar o resultado.
 */
import { Matrix4, Vector3 } from 'three';
import { OSSOS, pivoDe, type Lado, type V3 } from '../../src/tres/esqueleto.ts';
import { resolver, type EsqueletoResolvido } from '../../src/tres/pose.ts';
import { simetrica } from '../../src/tres/tipos3d.ts';
import type { Atleta } from './atleta.ts';
import { rampa } from './topologia.ts';

export interface Axila {
  lado: Lado;
  /** Pontos da malha fina. */
  pontos: number[];
  /** Quanto a membrana vale em cada ponto, de 0 a 1. */
  mascara: Float32Array;
  ossos: number[];
  /** Por ponto e por osso: posição de repouso pesada (3) e peso (1), já com a média. */
  vetores: Float32Array;
}

const NUCLEO = 0.02;
const BORDA = 0.075;

const pose = (ponto: V3, cotovelo: V3): EsqueletoResolvido =>
  resolver(simetrica({ tronco: { pos: [0, 0.968, 0], coluna: { flex: 0 } }, mao: { ponto, eixo: [-1, 0, 0], cotovelo }, pe: { ponto: [0.186, 0, -0.045], joelho: [0.2, 0, 1] } }));

export function axilas(a: Atleta, pesos: (i: number) => Map<number, number>): Axila[] {
  const poses = [pose([0.3, 2.05, 0.02], [1, 0, 0.1]), pose([0.25, 2.0, 0.25], [1, 0.2, 0.4]), pose([0.8, 1.45, 0.05], [0, -1, -0.3]), pose([0.3, 1.45, 0.6], [1, -0.6, 0]), pose([0.45, 1.72, 0.12], [1, -0.4, 0.2])].map((r) =>
    OSSOS.map((o, k) => {
      const [x, y, z] = pivoDe(o);
      return new Matrix4().compose(r.ossos[k].pos, r.ossos[k].rot, new Vector3(1, 1, 1)).multiply(new Matrix4().makeTranslation(-x, -y, -z));
    }),
  );
  const nv = a.pos.length / 3;
  return (['E', 'D'] as const).map((lado) => {
    const s = lado === 'E' ? 1 : -1;
    const zona: number[] = [];
    const local = new Int32Array(nv).fill(-1);
    for (let i = 0; i < nv; i++) {
      const [x, y, z] = [a.pos[i * 3] * s, a.pos[i * 3 + 1], a.pos[i * 3 + 2]];
      if (x > 0.05 && x < 0.36 && y > 1.12 && y < 1.6 && Math.abs(z) < 0.22) {
        local[i] = zona.length;
        zona.push(i);
      }
    }
    const w = zona.map((i) => pesos(i));
    const vizinhos = zona.map((i) => [...a.viz.lista.subarray(a.viz.ini[i], a.viz.ini[i + 1])].map((j) => local[j]).filter((j) => j >= 0));

    /* 1. Onde a pele dobra: a normal somada pelos ossos discorda da normal da superfície. */
    const dist = new Float32Array(zona.length).fill(9);
    const quads: number[] = [];
    for (let f = 0; f < a.quads.length; f += 4) {
      const q = [0, 1, 2, 3].map((k) => local[a.quads[f + k]]);
      if (q.every((k) => k >= 0)) quads.push(...q);
    }
    const [p, n, t] = [new Vector3(), new Vector3(), new Vector3()];
    for (const M of poses) {
      const pos = new Float32Array(zona.length * 3);
      const osso = new Float32Array(zona.length * 3);
      const real = new Float32Array(zona.length * 3);
      zona.forEach((i, k) => {
        for (const [b, q] of w[k]) {
          t.set(a.pos[i * 3], a.pos[i * 3 + 1], a.pos[i * 3 + 2]).applyMatrix4(M[b]);
          for (let e = 0; e < 3; e++) pos[k * 3 + e] += t.getComponent(e) * q;
          t.set(a.nor[i * 3], a.nor[i * 3 + 1], a.nor[i * 3 + 2]).transformDirection(M[b]);
          for (let e = 0; e < 3; e++) osso[k * 3 + e] += t.getComponent(e) * q;
        }
      });
      for (let f = 0; f < quads.length; f += 4) {
        const [q0, q1, q2, q3] = quads.slice(f, f + 4);
        p.fromArray(pos, q2 * 3).sub(t.fromArray(pos, q0 * 3));
        n.fromArray(pos, q3 * 3).sub(t.fromArray(pos, q1 * 3));
        p.cross(n);
        for (const q of [q0, q1, q2, q3]) for (let e = 0; e < 3; e++) real[q * 3 + e] += p.getComponent(e);
      }
      for (let k = 0; k < zona.length; k++) {
        const y = a.pos[zona[k] * 3 + 1];
        const x = a.pos[zona[k] * 3] * s;
        // Só a dobra debaixo do braço; o alto do ombro fica de fora.
        if (y > 1.45 || y < 1.24 || x < 0.1 || x > 0.27) continue;
        n.fromArray(osso, k * 3).normalize();
        p.fromArray(real, k * 3).normalize();
        if (n.dot(p) < 0.55) dist[k] = 0;
      }
    }

    /* 2. Distância pela pele a partir da dobra: miolo todo liso, borda some aos poucos. */
    for (let volta = 0; volta < 60; volta++) {
      let mudou = false;
      for (let k = 0; k < zona.length; k++)
        for (const j of vizinhos[k]) {
          const [i0, i1] = [zona[k] * 3, zona[j] * 3];
          const d = dist[j] + Math.hypot(a.pos[i0] - a.pos[i1], a.pos[i0 + 1] - a.pos[i1 + 1], a.pos[i0 + 2] - a.pos[i1 + 2]);
          if (d < dist[k] - 1e-5) {
            dist[k] = d;
            mudou = true;
          }
        }
      if (!mudou) break;
    }
    const dentro: number[] = [];
    zona.forEach((_, k) => dist[k] < BORDA && vizinhos[k].length > 2 && dentro.push(k));

    /* 3. Resolve p = (1 − m)·p0 + m·média(p) para o vetor de cada osso, com sobrerrelaxação. */
    const ossos = [...new Set(dentro.flatMap((k) => [...w[k].keys()]))].sort((x, y) => x - y);
    const C = ossos.length * 4;
    const v = new Float64Array(zona.length * C);
    zona.forEach((i, k) => ossos.forEach((b, j) => {
      const q = w[k].get(b) ?? 0;
      for (let e = 0; e < 3; e++) v[k * C + j * 4 + e] = q * a.pos[i * 3 + e];
      v[k * C + j * 4 + 3] = q;
    }));
    const v0 = v.slice();
    const m = dentro.map((k) => 1 - rampa(NUCLEO, BORDA, dist[k]));
    for (let volta = 0; volta < 260; volta++)
      dentro.forEach((k, ki) => {
        const viz = vizinhos[k];
        for (let c = 0; c < C; c++) {
          let media = 0;
          for (const j of viz) media += v[j * C + c];
          const alvo = v0[k * C + c] * (1 - m[ki]) + (media / viz.length) * m[ki];
          v[k * C + c] += (alvo - v[k * C + c]) * 1.6 * (m[ki] > 0.02 ? 1 : 0.6);
        }
      });
    const vetores = new Float32Array(dentro.length * C);
    dentro.forEach((k, ki) => vetores.set(v.subarray(k * C, k * C + C), ki * C));
    return { lado, pontos: dentro.map((k) => zona[k]), mascara: Float32Array.from(dentro, (k) => 1 - rampa(BORDA * 0.72, BORDA, dist[k])), ossos, vetores };
  });
}
