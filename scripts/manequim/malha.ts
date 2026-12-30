/** Transforma a função de distância em malha: superfície por "surface nets", relaxada e projetada de volta. */

export interface Malha {
  pos: Float32Array;
  nor: Float32Array;
  ind: Uint32Array;
}

type F = (x: number, y: number, z: number) => number;

export interface Caixa {
  min: [number, number, number];
  max: [number, number, number];
}

export function extrair(f: F, caixa: Caixa, h: number, espelho: boolean): Malha {
  // Grade alinhada em x = 0 para a malha sair simétrica.
  const x0 = Math.floor(caixa.min[0] / h) - 1;
  const x1 = Math.ceil(caixa.max[0] / h) + 1;
  const y0 = Math.floor(caixa.min[1] / h) - 1;
  const y1 = Math.ceil(caixa.max[1] / h) + 1;
  const z0 = Math.floor(caixa.min[2] / h) - 1;
  const z1 = Math.ceil(caixa.max[2] / h) + 1;
  const nx = x1 - x0 + 1;
  const ny = y1 - y0 + 1;
  const nz = z1 - z0 + 1;
  const idx = (i: number, j: number, k: number) => (i * ny + j) * nz + k;
  const val = new Float32Array(nx * ny * nz).fill(1);

  // Passo grosso primeiro: só refina perto da superfície.
  const G = 4;
  const margem = h * G * 0.95 * Math.sqrt(3);
  for (let i = 0; i < nx; i += G)
    for (let j = 0; j < ny; j += G)
      for (let k = 0; k < nz; k += G) {
        const cx = (x0 + i + (G - 1) / 2) * h;
        const cy = (y0 + j + (G - 1) / 2) * h;
        const cz = (z0 + k + (G - 1) / 2) * h;
        const xReal = cx;
        if (espelho && xReal < -h * G) continue;
        const d = f(cx, cy, cz);
        const longe = Math.abs(d) > margem;
        for (let a = i; a < Math.min(i + G, nx); a++)
          for (let b = j; b < Math.min(j + G, ny); b++)
            for (let c = k; c < Math.min(k + G, nz); c++)
              val[idx(a, b, c)] = longe ? d : f((x0 + a) * h, (y0 + b) * h, (z0 + c) * h);
      }
  if (espelho) {
    for (let i = 0; i < nx; i++) {
      const gx = x0 + i;
      if (gx >= 0) continue;
      const m = -gx - x0;
      if (m >= nx) continue;
      for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) val[idx(i, j, k)] = val[idx(m, j, k)];
    }
  }

  const vert: number[] = [];
  const mapa = new Int32Array(nx * ny * nz).fill(-1);
  const cantos = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1];
  const arestas = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  const vs = new Float64Array(8);
  for (let i = 0; i < nx - 1; i++)
    for (let j = 0; j < ny - 1; j++)
      for (let k = 0; k < nz - 1; k++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const q = val[idx(i + cantos[c * 3], j + cantos[c * 3 + 1], k + cantos[c * 3 + 2])];
          vs[c] = q;
          if (q < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (let e = 0; e < 12; e++) {
          const a = arestas[e * 2];
          const b = arestas[e * 2 + 1];
          if ((vs[a] < 0) === (vs[b] < 0)) continue;
          const t = vs[a] / (vs[a] - vs[b]);
          sx += cantos[a * 3] + (cantos[b * 3] - cantos[a * 3]) * t;
          sy += cantos[a * 3 + 1] + (cantos[b * 3 + 1] - cantos[a * 3 + 1]) * t;
          sz += cantos[a * 3 + 2] + (cantos[b * 3 + 2] - cantos[a * 3 + 2]) * t;
          n++;
        }
        mapa[idx(i, j, k)] = vert.length / 3;
        vert.push((x0 + i + sx / n) * h, (y0 + j + sy / n) * h, (z0 + k + sz / n) * h);
      }

  const tri: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, inverte: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // Divide pela diagonal mais curta.
    const D = (p: number, q: number) =>
      (vert[p * 3] - vert[q * 3]) ** 2 + (vert[p * 3 + 1] - vert[q * 3 + 1]) ** 2 + (vert[p * 3 + 2] - vert[q * 3 + 2]) ** 2;
    const q = inverte ? [a, d, c, b] : [a, b, c, d];
    if (D(q[0], q[2]) <= D(q[1], q[3])) tri.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    else tri.push(q[1], q[2], q[3], q[1], q[3], q[0]);
  };
  for (let i = 1; i < nx - 1; i++)
    for (let j = 1; j < ny - 1; j++)
      for (let k = 1; k < nz - 1; k++) {
        const o = val[idx(i, j, k)];
        const dentro = o < 0;
        if (dentro !== val[idx(i + 1, j, k)] < 0)
          quad(mapa[idx(i, j - 1, k - 1)], mapa[idx(i, j, k - 1)], mapa[idx(i, j, k)], mapa[idx(i, j - 1, k)], !dentro);
        if (dentro !== val[idx(i, j + 1, k)] < 0)
          quad(mapa[idx(i - 1, j, k - 1)], mapa[idx(i - 1, j, k)], mapa[idx(i, j, k)], mapa[idx(i, j, k - 1)], !dentro);
        if (dentro !== val[idx(i, j, k + 1)] < 0)
          quad(mapa[idx(i - 1, j - 1, k)], mapa[idx(i, j - 1, k)], mapa[idx(i, j, k)], mapa[idx(i - 1, j, k)], !dentro);
      }
  return { pos: new Float32Array(vert), nor: new Float32Array(vert.length), ind: new Uint32Array(tri) };
}

export function vizinhos(m: Malha): { ini: Uint32Array; lista: Uint32Array } {
  const n = m.pos.length / 3;
  const s: Set<number>[] = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < m.ind.length; i += 3) {
    const a = m.ind[i];
    const b = m.ind[i + 1];
    const c = m.ind[i + 2];
    s[a].add(b).add(c);
    s[b].add(a).add(c);
    s[c].add(a).add(b);
  }
  const ini = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) ini[i + 1] = ini[i] + s[i].size;
  const lista = new Uint32Array(ini[n]);
  for (let i = 0; i < n; i++) {
    let q = ini[i];
    for (const j of s[i]) lista[q++] = j;
  }
  return { ini, lista };
}

export function gradiente(f: F, x: number, y: number, z: number, e: number): [number, number, number] {
  const gx = f(x + e, y, z) - f(x - e, y, z);
  const gy = f(x, y + e, z) - f(x, y - e, z);
  const gz = f(x, y, z + e) - f(x, y, z - e);
  const n = Math.hypot(gx, gy, gz) || 1;
  return [gx / n, gy / n, gz / n];
}

/** Espalha os vértices por igual sobre a superfície e calcula as normais pela função. */
export function relaxar(m: Malha, f: F, voltas: number, e = 0.0012): void {
  const n = m.pos.length / 3;
  const { ini, lista } = vizinhos(m);
  const p = m.pos;
  const novo = new Float32Array(p.length);
  const projeta = (i: number, x: number, y: number, z: number, passos: number) => {
    for (let s = 0; s < passos; s++) {
      const d = f(x, y, z);
      if (Math.abs(d) < 2e-5) break;
      const gx = (f(x + e, y, z) - f(x - e, y, z)) / (2 * e);
      const gy = (f(x, y + e, z) - f(x, y - e, z)) / (2 * e);
      const gz = (f(x, y, z + e) - f(x, y, z - e)) / (2 * e);
      const g2 = Math.max(gx * gx + gy * gy + gz * gz, 0.25);
      x -= (gx * d) / g2;
      y -= (gy * d) / g2;
      z -= (gz * d) / g2;
    }
    novo[i * 3] = x;
    novo[i * 3 + 1] = y;
    novo[i * 3 + 2] = z;
  };
  for (let volta = 0; volta < voltas; volta++) {
    for (let i = 0; i < n; i++) {
      let sx = 0;
      let sy = 0;
      let sz = 0;
      const q = ini[i + 1] - ini[i];
      for (let j = ini[i]; j < ini[i + 1]; j++) {
        const k = lista[j] * 3;
        sx += p[k];
        sy += p[k + 1];
        sz += p[k + 2];
      }
      const l = 0.6;
      const x = p[i * 3] + (sx / q - p[i * 3]) * l;
      const y = p[i * 3 + 1] + (sy / q - p[i * 3 + 1]) * l;
      const z = p[i * 3 + 2] + (sz / q - p[i * 3 + 2]) * l;
      projeta(i, x, y, z, 2);
    }
    p.set(novo);
  }
  for (let i = 0; i < n; i++) {
    const g = gradiente(f, p[i * 3], p[i * 3 + 1], p[i * 3 + 2], 0.0016);
    m.nor.set(g, i * 3);
  }
}
