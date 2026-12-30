/** Contas sobre a malha fina: vizinhança, normais, suavização e médias. */

export interface Vizinhanca {
  ini: Uint32Array;
  lista: Uint32Array;
}

export function vizinhanca(nv: number, quads: Uint32Array): Vizinhanca {
  // Cada aresta aparece nas duas faces que a dividem; aqui guarda só uma vez em cada ponta.
  const grau = new Uint32Array(nv + 1);
  for (let i = 0; i < quads.length; i++) grau[quads[i] + 1]++;
  const ini = new Uint32Array(nv + 1);
  for (let i = 0; i < nv; i++) ini[i + 1] = ini[i] + grau[i + 1];
  const lista = new Uint32Array(ini[nv]);
  const q = ini.slice(0, nv);
  // Em uma superfície fechada, "o próximo vértice" de cada face dá cada vizinho exatamente uma vez.
  for (let f = 0; f < quads.length; f += 4) for (let e = 0; e < 4; e++) lista[q[quads[f + e]]++] = quads[f + ((e + 1) & 3)];
  return { ini, lista };
}

export function normais(pos: Float32Array, quads: Uint32Array): Float32Array {
  const n = new Float32Array(pos.length);
  for (let f = 0; f < quads.length; f += 4) {
    const [a, b, c, d] = [quads[f] * 3, quads[f + 1] * 3, quads[f + 2] * 3, quads[f + 3] * 3];
    // Produto das diagonais: normal média do quadrado, com peso pela área.
    const ux = pos[c] - pos[a];
    const uy = pos[c + 1] - pos[a + 1];
    const uz = pos[c + 2] - pos[a + 2];
    const vx = pos[d] - pos[b];
    const vy = pos[d + 1] - pos[b + 1];
    const vz = pos[d + 2] - pos[b + 2];
    const x = uy * vz - uz * vy;
    const y = uz * vx - ux * vz;
    const z = ux * vy - uy * vx;
    for (const i of [a, b, c, d]) {
      n[i] += x;
      n[i + 1] += y;
      n[i + 2] += z;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const t = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= t;
    n[i + 1] /= t;
    n[i + 2] /= t;
  }
  return n;
}

/**
 * Média com os vizinhos, repetida. `itens` por vértice; `peso` (0 a 1) diz quanto cada vértice anda.
 * Com peso ausente, todos andam por igual.
 */
export function suavizar(dado: Float32Array, itens: number, viz: Vizinhanca, voltas: number, passo = 0.5, peso?: Float32Array): Float32Array<ArrayBuffer> {
  let a = new Float32Array(dado);
  let b = new Float32Array(a.length);
  const nv = a.length / itens;
  const s = new Float64Array(itens);
  for (let v = 0; v < voltas; v++) {
    for (let i = 0; i < nv; i++) {
      const p = passo * (peso ? peso[i] : 1);
      if (p === 0) {
        for (let k = 0; k < itens; k++) b[i * itens + k] = a[i * itens + k];
        continue;
      }
      s.fill(0);
      const g = viz.ini[i + 1] - viz.ini[i];
      for (let j = viz.ini[i]; j < viz.ini[i + 1]; j++) for (let k = 0; k < itens; k++) s[k] += a[viz.lista[j] * itens + k];
      for (let k = 0; k < itens; k++) b[i * itens + k] = a[i * itens + k] * (1 - p) + (s[k] / g) * p;
    }
    [a, b] = [b, a];
  }
  return a;
}

export const rampa = (a: number, b: number, x: number): number => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
