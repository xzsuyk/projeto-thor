/** Supino, agachamento e puxada: os três que definem o padrão dos outros. */
import { Group } from 'three';
import { mistura, lerp, type V3 } from './comum.ts';
import { noTronco, type PoseTronco } from '../pose.ts';
import { descerSubir, puxarVoltar, type Instantaneo } from '../ritmo.ts';
import { simetrica, type Exercicio3D } from '../tipos3d.ts';
import { bancoSupino, barraReta, suporteAgachamento } from '../equipamentos/livres.ts';
import { ARGOLA_LARGA, barraLarga, pegaLarga, puxadorAlto } from '../equipamentos/polias.ts';

export const supinoReto: Exercicio3D = {
  id: 'supino-reto',
  camera: { azimute: 48, elevacao: 20, altura: 2.35, alvo: [0.09, 0.57, -0.32] },
  fases: descerSubir({ desce: 'Desça até o peito', sobe: 'Empurre soltando o ar', tDesce: 2.2, tSobe: 1.3 }),
  criar() {
    const grupo = new Group();
    bancoSupino(grupo);
    const barra = barraReta(grupo, [20]);
    const tronco: PoseTronco = { pos: [0, 0.573, 0], inclina: -87.5, coluna: { flex: -5 } };
    return {
      grupo,
      quadro(u) {
        const p = mistura([0, 1.16, -0.46], [0, 0.752, -0.335], u);
        barra.por(p);
        return simetrica({
          tronco,
          cabeca: { flex: -20 },
          mao: { ponto: [0.39, p[1], p[2]], eixo: [-1, 0, 0], cotovelo: [0.75, -1, 0.75], punho: 18 },
          pe: { ponto: [0.27, 0, 0.36], joelho: [0.25, 1, 0.4] },
          escapula: { avanca: -8, sobe: -3 },
        });
      },
    };
  },
};

/** Segundos da subida do agachamento com o ar preso e soltando o ar, e onde o corpo está na troca (um pouco depois da metade). */
const SUBIDA = { presa: 0.95, solta: 0.75, meio: 0.39 };
/** A respiração divide a subida em duas fases, mas o movimento é um só: sem esta conta a barra pararia no meio. */
function subidaInteira(i: Instantaneo): number {
  const t = i.indice === 3 ? i.progresso * SUBIDA.presa : SUBIDA.presa + i.progresso * SUBIDA.solta;
  const p = t / (SUBIDA.presa + SUBIDA.solta);
  return 1 - p * p * p * (10 - 15 * p + 6 * p * p);
}

export const agachamento: Exercicio3D = {
  id: 'agachamento',
  camera: { azimute: 74, elevacao: 9, altura: 2.15, alvo: [0, 0.95, 0.05] },
  // O ar fica preso na descida e na parte mais pesada da subida.
  fases: [
    { nome: 'Encha a barriga de ar', tipo: 'pausa', dur: 1.2, de: 0, ate: 0, ar: 'inspira' },
    { nome: 'Desça como se fosse sentar', tipo: 'excentrica', dur: 2.4, de: 0, ate: 1, ar: 'prende' },
    { nome: 'Segure', tipo: 'isometria', dur: 0.3, de: 1, ate: 1, ar: 'prende' },
    { nome: 'Empurre o chão com os pés', tipo: 'concentrica', dur: SUBIDA.presa, de: 1, ate: SUBIDA.meio, ar: 'prende' },
    { nome: 'Termine de subir', tipo: 'concentrica', dur: SUBIDA.solta, de: SUBIDA.meio, ate: 0, ar: 'solta' },
  ],
  criar() {
    const grupo = new Group();
    suporteAgachamento(grupo, { z: 0.62, gancho: 1.42, seguranca: 0.86 });
    const barra = barraReta(grupo, [20, 10]);
    // Onde a barra encosta no trapézio, na pose em pé.
    const APOIO: V3 = [0, 1.519, -0.117];
    return {
      grupo,
      quadro(avanco, i) {
        const u = i.indice >= 3 ? subidaInteira(i) : avanco;
        const tronco: PoseTronco = {
          pos: [0, lerp(0.968, 0.49, u), 0],
          inclina: lerp(6, 36, Math.sqrt(u) * 0.35 + u * 0.65),
          coluna: { flex: lerp(-3, 2, u) },
        };
        // A barra desce quase em linha reta, em cima do meio do pé.
        const zBarra = lerp(0.015, 0.055, u);
        const b0 = noTronco(tronco, 'peito', APOIO);
        tronco.pos = [0, tronco.pos[1], zBarra - b0[2]];
        const b: V3 = [0, b0[1], zBarra];
        barra.por(b);
        return simetrica({
          tronco,
          cabeca: { olhar: [0, lerp(-0.02, -0.2, u), 1] },
          mao: { ponto: [0.37, b[1], b[2]], eixo: [-1, 0, 0], cotovelo: [0.25, -1, -0.45], punho: 20 },
          pe: { ponto: [0.2, 0, 0], frente: [0.36, 0, 1], joelho: [0.55, 0.1, 1] },
          escapula: { avanca: -12, sobe: 4 },
        });
      },
    };
  },
};

export const puxadaAberta: Exercicio3D = {
  id: 'puxada-aberta',
  camera: { azimute: 128, elevacao: 8, altura: 2.35, alvo: [0, 1.15, 0.15] },
  fases: puxarVoltar({ puxa: 'Puxe até o alto do peito', volta: 'Volte até esticar', tPuxa: 1.3, tVolta: 2.2 }),
  criar() {
    const grupo = new Group();
    const maquina = puxadorAlto(grupo, { assento: 0.46, rolos: [0, 0.7, 0.3], saida: [0, 2.16, 0.1] });
    const barra = barraLarga(grupo);
    return {
      grupo,
      quadro(u) {
        const p = mistura([0, 1.738, 0.08], [0, 1.11, 0.04], u);
        barra.por(p);
        maquina.puxar([0, p[1] + ARGOLA_LARGA, p[2]]);
        const pega = pegaLarga(p, 0.45);
        return simetrica({
          // O tronco fica parado, um pouco inclinado. Só o peito sobe para encontrar a barra.
          tronco: { pos: [0, 0.596, 0], inclina: -11, coluna: { flex: lerp(-3, -6, u) }, peito: lerp(0, -4, u) },
          cabeca: { olhar: [0, lerp(0.34, 0.2, u), 1] },
          mao: { ponto: pega.ponto, eixo: pega.eixo, cotovelo: [0.8, -1, lerp(0.1, -0.15, u)], punho: 4 },
          pe: { ponto: [0.17, 0, 0.42], joelho: [0.12, 1, 0.5] },
          escapula: { sobe: lerp(8, -5, u), avanca: lerp(0, -10, u) },
        });
      },
    };
  },
};
