/** Para cada vértice da malha fina, quais ossos o movem e quanto. */
import { COMPRIMENTO, INDICE_OSSO, JUNTA, MEMBRO, OSSOS, PE, type Lado, type Osso, type OssoLateral, type V3 } from '../../src/tres/esqueleto.ts';
import { mascara, type Atleta } from './atleta.ts';
import { DEDOS_E, REGIAO } from './base.ts';
import { rampa, suavizar } from './topologia.ts';

export const N_OSSOS = OSSOS.length;

/** Divide um peso (0 a 1) em três trechos: antes, meio giro, depois. */
const tresPartes = (w: number): [number, number, number] => [Math.max(0, 1 - 2 * w), 1 - Math.abs(2 * w - 1), Math.max(0, 2 * w - 1)];
const ponto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norma = (a: V3): V3 => {
  const n = Math.hypot(...a);
  return [a[0] / n, a[1] / n, a[2] / n];
};
const meio = (a: V3, b: V3): V3 => norma([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const dif = (p: V3, o: V3): V3 => [p[0] - o[0], p[1] - o[1], p[2] - o[2]];

const PLANO_COTOVELO = meio(MEMBRO.braco.eixo, MEMBRO.antebraco.eixo);
const PLANO_JOELHO = meio(MEMBRO.coxa.eixo, MEMBRO.canela.eixo);

const maoE = [REGIAO.palma[0], ...Object.values(DEDOS_E).flat()];
const maoD = [REGIAO.palma[1], ...Array.from({ length: 20 }, (_, i) => 84 + i)];

export function pesosOssos(a: Atleta): (i: number) => Map<number, number> {
  // O braço começa na emenda anatômica do ombro; a influência se espalha pela pele a partir dali.
  const braco = suavizar(mascara(a.base, [...REGIAO.braco, ...REGIAO.antebraco, ...maoE, ...maoD]), 1, a.viz, 60, 0.62);
  const axila = (i: number): number => rampa(1.47, 1.38, a.pele[i * 3 + 1]) * rampa(-0.13, -0.05, -Math.abs(a.pele[i * 3 + 2]) + 0.02);
  const mao = mascara(a.base, [...maoE, ...maoD]);
  const w = new Float32Array(N_OSSOS);

  return (i) => {
    w.fill(0);
    const xr = a.pele[i * 3];
    const x = Math.abs(xr);
    const y = a.pele[i * 3 + 1];
    const z = a.pele[i * 3 + 2];
    const p: V3 = [x, y, z];
    const lado: Lado = xr >= 0 ? 'E' : 'D';
    const add = (o: Osso, q: number) => {
      if (q > 1e-4) w[INDICE_OSSO[o]] += q;
    };
    const addL = (o: OssoLateral, l: Lado, q: number) => add(`${o}${l}`, q);

    const distribuirPerna = (q: number, l: Lado) => {
      if (q <= 0) return;
      const s = ponto(dif(p, JUNTA.joelho), PLANO_JOELHO);
      const [ka, kb, kc] = tresPartes(rampa(-0.062, 0.062, s));
      const t = ponto(dif(p, JUNTA.coxa), MEMBRO.coxa.eixo) / COMPRIMENTO.coxa;
      const tor = rampa(0.12, 0.8, t);
      addL('coxaA', l, q * ka * (1 - tor));
      addL('coxaB', l, q * ka * tor);
      addL('joelhoMeio', l, q * kb);
      const tz = rampa(JUNTA.tornozelo[1] + 0.05, JUNTA.tornozelo[1] - 0.008, y);
      addL('canela', l, q * kc * (1 - tz));
      addL('pe', l, q * kc * tz);
    };

    const distribuirBraco = (q: number) => {
      if (q <= 0) return;
      const s = ponto(dif(p, JUNTA.cotovelo), PLANO_COTOVELO);
      const [ka, kb, kc] = tresPartes(rampa(-0.045, 0.045, s));
      const t = ponto(dif(p, JUNTA.ombro), MEMBRO.braco.eixo) / COMPRIMENTO.braco;
      const m1 = rampa(0.12, 0.5, t);
      const m2 = rampa(0.5, 0.88, t);
      addL('bracoA', lado, q * ka * (1 - m1));
      addL('bracoM', lado, q * ka * m1 * (1 - m2));
      addL('bracoB', lado, q * ka * m2);
      addL('cotoveloMeio', lado, q * kb);
      const ta = ponto(dif(p, JUNTA.cotovelo), MEMBRO.antebraco.eixo) / COMPRIMENTO.antebraco;
      const wm = Math.max(rampa(0.86, 0.99, ta), mao[i] > 0 ? 1 : 0);
      const n1 = rampa(0.15, 0.55, ta);
      const n2 = rampa(0.5, 0.9, ta);
      addL('mao', lado, q * kc * wm);
      addL('antebracoA', lado, q * kc * (1 - n1) * (1 - wm));
      addL('antebracoM', lado, q * kc * n1 * (1 - n2) * (1 - wm));
      addL('antebracoB', lado, q * kc * n2 * (1 - wm));
    };

    const wb = braco[i];
    /* quadril: plano inclinado que passa pela virilha e pela dobra do glúteo */
    const larg = z < 0 ? 0.085 : 0.06;
    const sPerna = (x - (JUNTA.coxa[0] + 0.012)) * 0.55 - (y - (JUNTA.coxa[1] - 0.008)) * 0.835;
    const wp = y < 1.06 && wb < 0.02 ? rampa(-larg, larg, sPerna) : 0;

    if (wp > 0) {
      const [pA, pM, pD] = tresPartes(wp);
      const q = rampa(-0.03, 0.03, xr);
      const lados: [Lado, number][] = x < 0.03 && y > 0.8 ? [['E', q], ['D', 1 - q]] : [[lado, 1]];
      tronco(pA);
      for (const [l, s] of lados) {
        addL('quadrilMeio', l, pM * s);
        distribuirPerna(pD * s, l);
      }
    } else if (wb > 0.004) {
      // Em cima o osso de meio giro mantém o volume do ombro; embaixo a mistura direta afunda a axila.
      const ax = axila(i);
      const t3 = tresPartes(wb);
      const [bA, bM, bD] = [t3[0] + (1 - wb - t3[0]) * ax, t3[1] * (1 - ax), t3[2] + (wb - t3[2]) * ax];
      tronco(bA, rampa(0, 0.5, wb));
      addL('ombroMeio', lado, bM);
      distribuirBraco(bD);
    } else tronco(1);

    function tronco(q: number, perto = 0): void {
      if (q <= 0) return;
      const yi = y + (z - 0.02) * 0.45;
      const c1 = rampa(1.005, 1.115, y);
      const c2 = rampa(1.14, 1.265, y);
      const c3 = rampa(1.285, 1.415, y);
      const c4 = rampa(1.5, 1.572, y - z * 0.25);
      const c5 = rampa(1.605, 1.66, yi);
      const fatias = [1 - c1, c1 * (1 - c2), c2 * (1 - c3), c3 * (1 - c4), c4 * (1 - c5), c5];
      const nomes: Osso[] = ['quadril', 'lombar', 'torax', 'peito', 'pescoco', 'cabeca'];
      // Escápula e clavícula levam o ombro inteiro; o peito segue menos.
      let clav = rampa(0.045, 0.15, x) * rampa(1.28, 1.44, y) * (1 - c4);
      if (z > 0.02) clav *= 1 - 0.5 * rampa(0.02, 0.08, z) * (1 - rampa(1.42, 1.49, y));
      clav = Math.max(clav, perto * 0.85);
      fatias.forEach((s, j) => add(nomes[j], s * q * (1 - clav)));
      addL('clavicula', lado, q * clav);
    }

    const m = new Map<number, number>();
    for (let k = 0; k < N_OSSOS; k++) if (w[k] > 1e-4) m.set(k, w[k]);
    return m;
  };
}

/** Tênis: gira com o pé, e a ponta dobra com os dedos. */
export const pesoDedos = (u: number): number => rampa(PE.bola - 0.024, PE.bola + 0.028, u);
