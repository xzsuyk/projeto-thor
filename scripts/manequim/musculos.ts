/**
 * Mapa dos músculos: polígonos traçados sobre os mapas planos de cartas.ts.
 * Quem passa de 180 graus (costas dos membros) ou da linha do meio do tronco vai um pouco além da borda, para não deixar emenda.
 */
import { MUSCULOS_IDS, type MusculoId } from '../../src/dominio/ids.ts';
import type { Atleta } from './atleta.ts';
import { comprimentoDaCarta, mascaraDaCarta, noMapa, type NomeCarta } from './cartas.ts';
import { rampa, suavizar } from './topologia.ts';

type P = [number, number];
interface Zona {
  carta: NomeCarta;
  musculo: MusculoId;
  pts: P[];
}

const ZONAS: Zona[] = [
  /* tronco, frente */
  { carta: 'tronco', musculo: 'peitoral-superior', pts: [[3, 1.475], [20, 1.487], [45, 1.497], [64, 1.495], [72, 1.46], [66, 1.42], [45, 1.425], [25, 1.415], [3, 1.41]] },
  { carta: 'tronco', musculo: 'peitoral', pts: [[2, 1.412], [25, 1.417], [45, 1.427], [66, 1.422], [80, 1.41], [82, 1.362], [73, 1.338], [60, 1.308], [45, 1.297], [30, 1.297], [15, 1.308], [6, 1.325], [2, 1.345]] },
  { carta: 'tronco', musculo: 'abdomen', pts: [[-20, 1.3], [20, 1.288], [38, 1.283], [42, 1.24], [40, 1.19], [36, 1.14], [37, 1.09], [36, 1.056], [14, 1.05], [-20, 1.05]] },
  { carta: 'tronco', musculo: 'serratil', pts: [[62, 1.3], [72, 1.332], [82, 1.352], [92, 1.35], [98, 1.335], [96, 1.3], [90, 1.265], [82, 1.235], [72, 1.215], [62, 1.225], [56, 1.255], [56, 1.285]] },
  { carta: 'tronco', musculo: 'obliquos', pts: [[43, 1.283], [55, 1.283], [55, 1.255], [62, 1.222], [72, 1.212], [82, 1.232], [92, 1.258], [99, 1.222], [103, 1.183], [108, 1.158], [120, 1.12], [114, 1.082], [95, 1.09], [75, 1.088], [58, 1.062], [46, 1.056], [38, 1.056], [40, 1.09], [39, 1.14], [43, 1.19], [45, 1.24]] },
  { carta: 'tronco', musculo: 'pescoco', pts: [[-20, 1.5], [30, 1.512], [60, 1.524], [80, 1.55], [105, 1.57], [128, 1.592], [140, 1.62], [100, 1.64], [40, 1.62], [-20, 1.6]] },
  { carta: 'tronco', musculo: 'quadriceps', pts: [[36, 0.88], [42, 0.925], [55, 0.95], [70, 0.955], [82, 0.935], [92, 0.9], [92, 0.8], [36, 0.8]] },
  { carta: 'tronco', musculo: 'adutores', pts: [[10, 0.86], [20, 0.885], [32, 0.895], [36, 0.8], [10, 0.8]] },
  /* tronco, costas */
  { carta: 'tronco', musculo: 'trapezio-superior', pts: [[60, 1.505], [75, 1.512], [95, 1.51], [112, 1.505], [125, 1.495], [134, 1.488], [150, 1.483], [200, 1.488], [200, 1.61], [165, 1.612], [150, 1.602], [130, 1.587], [110, 1.562], [90, 1.55], [72, 1.536], [60, 1.522]] },
  { carta: 'tronco', musculo: 'trapezio-medio', pts: [[134, 1.486], [150, 1.481], [200, 1.486], [200, 1.372], [168, 1.367], [157, 1.387], [149, 1.42], [140, 1.455]] },
  { carta: 'tronco', musculo: 'trapezio-inferior', pts: [[200, 1.37], [168, 1.365], [157, 1.385], [160, 1.33], [167, 1.27], [176, 1.215], [200, 1.21]] },
  { carta: 'tronco', musculo: 'redondo', pts: [[118, 1.385], [126, 1.425], [138, 1.43], [148, 1.405], [144, 1.38], [132, 1.368]] },
  { carta: 'tronco', musculo: 'dorsal', pts: [[108, 1.345], [118, 1.383], [132, 1.366], [145, 1.376], [149, 1.345], [154, 1.31], [162, 1.275], [161, 1.24], [156, 1.2], [149, 1.155], [139, 1.115], [124, 1.128], [111, 1.158], [104, 1.188], [100, 1.225], [94, 1.262], [98, 1.3], [101, 1.333]] },
  { carta: 'tronco', musculo: 'lombar', pts: [[163, 1.238], [168, 1.25], [176, 1.215], [200, 1.21], [200, 1.035], [170, 1.028], [157, 1.045], [149, 1.085], [149, 1.145], [157, 1.195]] },
  { carta: 'tronco', musculo: 'gluteo', pts: [[178, 1.008], [165, 1.022], [150, 1.032], [139, 1.01], [128, 0.988], [119, 0.965], [110, 0.93], [108, 0.88], [120, 0.8], [200, 0.8], [181, 0.9]] },
  { carta: 'tronco', musculo: 'gluteo-medio', pts: [[66, 1.0], [75, 1.047], [88, 1.077], [105, 1.085], [122, 1.072], [135, 1.042], [138, 1.012], [128, 0.99], [118, 0.975], [105, 0.985], [90, 0.985], [78, 0.97], [68, 0.965]] },
  { carta: 'tronco', musculo: 'deltoide-posterior', pts: [[118, 1.44], [124, 1.49], [137, 1.482], [143, 1.462], [134, 1.432], [124, 1.42]] },
  /* braço: 0 no ombro, 1 no cotovelo */
  { carta: 'braco', musculo: 'peitoral', pts: [[-60, -0.1], [-20, -0.06], [-11, 0.08], [-14, 0.2], [-32, 0.33], [-60, 0.36]] },
  { carta: 'braco', musculo: 'deltoide-anterior', pts: [[-20, -0.08], [-11, 0.06], [-13, 0.2], [-28, 0.3], [-15, 0.33], [5, 0.37], [25, 0.45], [40, 0.48], [42, 0.3], [38, 0.1], [30, -0.3], [-20, -0.3]] },
  { carta: 'braco', musculo: 'deltoide-lateral', pts: [[31, -0.3], [39, 0.1], [43, 0.3], [44, 0.49], [60, 0.47], [80, 0.44], [98, 0.4], [103, 0.2], [104, 0], [105, -0.3]] },
  { carta: 'braco', musculo: 'deltoide-posterior', pts: [[106, -0.3], [105, 0], [104, 0.2], [99, 0.395], [120, 0.355], [145, 0.325], [165, 0.28], [185, 0.2], [212, 0.1], [212, -0.3]] },
  { carta: 'braco', musculo: 'biceps', pts: [[-78, 0.42], [-55, 0.37], [-32, 0.34], [-12, 0.37], [8, 0.43], [20, 0.5], [22, 0.62], [15, 0.75], [0, 0.88], [-18, 0.95], [-42, 0.95], [-62, 0.87], [-78, 0.72], [-83, 0.56]] },
  { carta: 'braco', musculo: 'braquial', pts: [[24, 0.52], [45, 0.51], [58, 0.58], [60, 0.72], [52, 0.86], [30, 0.94], [4, 0.9], [16, 0.77], [24, 0.63]] },
  { carta: 'braco', musculo: 'braquial', pts: [[-104, 0.62], [-85, 0.58], [-80, 0.72], [-66, 0.86], [-80, 0.9], [-100, 0.8]] },
  { carta: 'braco', musculo: 'triceps', pts: [[70, 0.5], [85, 0.455], [100, 0.42], [122, 0.38], [148, 0.35], [215, 0.4], [215, 0.86], [160, 0.86], [135, 0.8], [110, 0.78], [85, 0.72], [70, 0.62]] },
  { carta: 'braco', musculo: 'triceps', pts: [[-215, 0.35], [-180, 0.31], [-165, 0.37], [-145, 0.43], [-120, 0.46], [-108, 0.52], [-108, 0.66], [-122, 0.76], [-145, 0.84], [-215, 0.86]] },
  { carta: 'braco', musculo: 'antebraco', pts: [[45, 0.87], [70, 0.82], [92, 0.87], [100, 1.3], [-100, 1.3], [-92, 0.98], [-40, 0.99], [5, 0.96]] },
  /* antebraço: 0 no cotovelo, 1 no punho */
  { carta: 'antebraco', musculo: 'antebraco', pts: [[-220, 0.08], [-120, 0.02], [0, -0.3], [90, -0.3], [130, 0.06], [220, 0.08], [220, 0.66], [120, 0.74], [40, 0.72], [-40, 0.7], [-120, 0.74], [-220, 0.66]] },
  /* coxa: 0 no quadril, 1 no joelho */
  { carta: 'coxa', musculo: 'quadriceps', pts: [[-16, 0], [-24, 0.2], [-29, 0.3], [-31, 0.42], [-37, 0.55], [-53, 0.66], [-62, 0.76], [-48, 0.86], [-28, 0.84], [-12, 0.8], [8, 0.79], [25, 0.83], [45, 0.84], [68, 0.8], [82, 0.72], [92, 0.6], [99, 0.45], [97, 0.3], [92, 0.18], [92, 0]] },
  { carta: 'coxa', musculo: 'adutores', pts: [[-24, 0.05], [-32, 0.22], [-37, 0.32], [-42, 0.45], [-51, 0.58], [-72, 0.61], [-94, 0.55], [-110, 0.45], [-120, 0.32], [-118, 0.05]] },
  { carta: 'coxa', musculo: 'posterior-coxa', pts: [[215, 0.36], [150, 0.345], [128, 0.365], [113, 0.46], [111, 0.6], [107, 0.72], [112, 0.84], [130, 0.9], [150, 0.87], [165, 0.85], [215, 0.86]] },
  { carta: 'coxa', musculo: 'posterior-coxa', pts: [[-215, 0.35], [-150, 0.325], [-128, 0.31], [-116, 0.42], [-102, 0.56], [-88, 0.66], [-92, 0.8], [-110, 0.9], [-135, 0.92], [-160, 0.86], [-215, 0.84]] },
  { carta: 'coxa', musculo: 'gluteo', pts: [[106, -0.1], [112, 0.18], [128, 0.29], [150, 0.31], [215, 0.31], [215, -0.1]] },
  { carta: 'coxa', musculo: 'gluteo', pts: [[-215, -0.1], [-215, 0.31], [-150, 0.285], [-130, 0.265], [-118, 0.2], [-118, -0.1]] },
  /* canela: 0 no joelho, 1 no tornozelo */
  { carta: 'canela', musculo: 'panturrilha', pts: [[212, 0.02], [150, 0.03], [128, 0.09], [119, 0.2], [119, 0.34], [128, 0.43], [150, 0.475], [168, 0.51], [212, 0.55]] },
  { carta: 'canela', musculo: 'panturrilha', pts: [[-212, 0.03], [-150, 0.04], [-130, 0.12], [-120, 0.24], [-120, 0.38], [-130, 0.5], [-150, 0.56], [-168, 0.55], [-212, 0.48]] },
  { carta: 'canela', musculo: 'soleo', pts: [[117, 0.24], [107, 0.35], [106, 0.55], [120, 0.72], [150, 0.8], [215, 0.82], [215, 0.56], [168, 0.52], [150, 0.485], [127, 0.44], [117, 0.34]] },
  { carta: 'canela', musculo: 'soleo', pts: [[-118, 0.24], [-102, 0.28], [-93, 0.36], [-98, 0.5], [-112, 0.66], [-135, 0.78], [-160, 0.82], [-215, 0.8], [-215, 0.48], [-168, 0.56], [-150, 0.57], [-129, 0.51], [-118, 0.38]] },
  { carta: 'canela', musculo: 'tibial', pts: [[5, 0.14], [25, 0.1], [45, 0.14], [62, 0.22], [66, 0.4], [55, 0.6], [35, 0.75], [12, 0.8], [2, 0.6], [0, 0.35]] },
];

/** Volume extra por músculo, em metros: deixa o corpo mais treinado sem virar fisiculturista. */
const VOLUME: Partial<Record<MusculoId, number>> = {
  peitoral: 0.0055,
  'peitoral-superior': 0.0045,
  'deltoide-anterior': 0.005,
  'deltoide-lateral': 0.007,
  'deltoide-posterior': 0.0055,
  'trapezio-superior': 0.0045,
  'trapezio-medio': 0.002,
  dorsal: 0.006,
  redondo: 0.003,
  biceps: 0.0045,
  triceps: 0.005,
  braquial: 0.002,
  antebraco: 0.0028,
  gluteo: 0.003,
  quadriceps: 0.005,
  'posterior-coxa': 0.003,
  adutores: 0.001,
  panturrilha: 0.004,
  soleo: 0.0015,
  obliquos: -0.004,
  serratil: 0.0005,
};

const RAD = Math.PI / 180;

/** Distância com sinal até o polígono (positiva dentro), já em metros. */
function distancia(pts: P[], u: number, v: number, ku: number, kv: number): number {
  let d = 9;
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const ax = (pts[j][0] - u) * ku;
    const ay = (pts[j][1] - v) * kv;
    const bx = (pts[i][0] - u) * ku;
    const by = (pts[i][1] - v) * kv;
    const ex = bx - ax;
    const ey = by - ay;
    const t = Math.min(Math.max(-(ax * ex + ay * ey) / (ex * ex + ey * ey || 1), 0), 1);
    d = Math.min(d, Math.hypot(ax + ex * t, ay + ey * t));
    if (by > 0 !== ay > 0 && 0 < ((ax - bx) * -by) / (ay - by) + bx) dentro = !dentro;
  }
  return dentro ? d : -d;
}

export const N_MUSC = MUSCULOS_IDS.length;

/** Peso (0 a 1) de cada músculo em cada vértice fino. */
export function pesosMusculos(a: Atleta): Float32Array {
  const nv = a.pele.length / 3;
  const w = new Float32Array(nv * N_MUSC);
  const cartas = [...new Set(ZONAS.map((z) => z.carta))];
  for (const nome of cartas) {
    const m = mascaraDaCarta(nome, a);
    const zonas = ZONAS.filter((z) => z.carta === nome).map((z) => ({ k: MUSCULOS_IDS.indexOf(z.musculo), pts: z.pts }));
    const kv = comprimentoDaCarta(nome);
    for (let i = 0; i < nv; i++) {
      if (m[i] === 0) continue;
      const q = noMapa(nome, a.pele[i * 3], a.pele[i * 3 + 1], a.pele[i * 3 + 2]);
      if (nome === 'tronco' && q.v > 1.66) continue;
      const ku = RAD * q.raio;
      for (const z of zonas)
        for (const volta of nome === 'tronco' ? [0] : [-360, 0, 360]) {
          const u = q.u + volta;
          if (u < -225 || u > 225) continue;
          const p = rampa(-0.003, 0.003, distancia(z.pts, u, q.v, ku, kv));
          if (p > w[i * N_MUSC + z.k]) w[i * N_MUSC + z.k] = p;
        }
    }
  }
  const s = suavizar(w, N_MUSC, a.viz, 7, 0.55);
  for (let i = 0; i < nv; i++) {
    let t = 0;
    for (let k = 0; k < N_MUSC; k++) t += s[i * N_MUSC + k];
    if (t > 1) for (let k = 0; k < N_MUSC; k++) s[i * N_MUSC + k] /= t;
  }
  return s;
}

/** Quanto cada vértice cresce para fora, em metros. */
export function volume(a: Atleta, w: Float32Array): Float32Array {
  const nv = a.pele.length / 3;
  const d = new Float32Array(nv);
  const v = MUSCULOS_IDS.map((id) => VOLUME[id] ?? 0);
  for (let i = 0; i < nv; i++) for (let k = 0; k < N_MUSC; k++) d[i] += w[i * N_MUSC + k] * v[k];
  return suavizar(d, 1, a.viz, 26, 0.6);
}
