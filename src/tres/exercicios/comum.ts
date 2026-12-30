/** Atalhos usados por todas as animações. */
import type { PoseMao, PosePe } from '../pose.ts';
import { PE, type V3 } from '../esqueleto.ts';

export type { V3 } from '../esqueleto.ts';
export { distancia, espelho, lerp, mistura, rampa, soma } from '../kit.ts';
export { espelharMao, espelharPe, simetrica } from '../tipos3d.ts';

const RAD = Math.PI / 180;

/** Ponto em um arco: centro, raio e ângulo em graus no plano ZY (0 = para +Z, 90 = para cima). */
export const arcoZY = (c: V3, r: number, g: number): V3 => [c[0], c[1] + r * Math.sin(g * RAD), c[2] + r * Math.cos(g * RAD)];
/** Ponto em um arco no plano XY (0 = para +X, 90 = para cima). */
export const arcoXY = (c: V3, r: number, g: number): V3 => [c[0] + r * Math.cos(g * RAD), c[1] + r * Math.sin(g * RAD), c[2]];

/**
 * Pé apoiado na bola, girando em volta dela. graus > 0 levanta o calcanhar; < 0 desce abaixo do degrau.
 * `bola` é o ponto da sola sob a bola do pé. Os dedos continuam planos no apoio.
 */
export function pePelaBola(bola: V3, graus: number, aberto = 8, joelho: V3 = [0.15, 0, 1]): PosePe {
  const [c, s] = [Math.cos(graus * RAD), Math.sin(graus * RAD)];
  const [ca, sa] = [Math.cos(aberto * RAD), Math.sin(aberto * RAD)];
  const frente: V3 = [sa * c, -s, ca * c];
  const cima: V3 = [sa * s, c, ca * s];
  const d = PE.bola;
  return { ponto: [bola[0] - frente[0] * d, bola[1] - frente[1] * d, bola[2] - frente[2] * d], frente, cima, joelho, dedos: graus };
}

/** Pé esquerdo no chão, em pé, com a largura do quadril. */
export const PE_EM_PE: PosePe = { ponto: [0.14, 0, -0.02], frente: [0.22, 0, 1], joelho: [0.2, 0, 1] };
/** Braço esquerdo solto ao lado do corpo, segurando um halter com a palma para dentro. */
export const MAO_AO_LADO: PoseMao = { ponto: [0.3, 0.86, 0.03], eixo: [0, 0, 1], cotovelo: [0.35, 0, -1] };
