/** Tempo do exercício: fases, avanço do movimento, respiração e força. */

export type TipoFase = 'excentrica' | 'concentrica' | 'pausa' | 'isometria';
export type Respiracao = 'inspira' | 'solta' | 'prende';

export interface Fase {
  /** Texto curto que aparece no visor. Ex.: Desça controlando */
  nome: string;
  tipo: TipoFase;
  /** Duração em segundos. */
  dur: number;
  /** Avanço do movimento no começo e no fim da fase. 0 = posição inicial, 1 = fim do primeiro movimento. */
  de: number;
  ate: number;
  ar: Respiracao;
}

export interface Instantaneo {
  u: number;
  indice: number;
  fase: Fase;
  /** 0 a 1 dentro da fase. */
  progresso: number;
  /** Ar nos pulmões, 0 a 1. */
  ar: number;
  /** Força do músculo principal, 0 a 1. */
  contracao: number;
}

const suave = (p: number): number => p * p * p * (10 - 15 * p + 6 * p * p);

export const duracao = (fases: readonly Fase[]): number => fases.reduce((s, f) => s + f.dur, 0);

/** Volume de ar no fim de cada fase, já em regime de repetição. */
function arNoFim(fases: readonly Fase[], i: number): number {
  for (let k = 0; k < fases.length; k++) {
    const f = fases[(i - k + fases.length * 2) % fases.length];
    if (f.ar === 'inspira') return 1;
    if (f.ar === 'solta') return 0;
  }
  return 0.4;
}

const FORCA: Record<TipoFase, number> = { excentrica: 0.55, concentrica: 1, pausa: 0.4, isometria: 0.85 };

export function amostrar(fases: readonly Fase[], t: number): Instantaneo {
  const total = duracao(fases);
  let r = ((t % total) + total) % total;
  let i = 0;
  while (i < fases.length - 1 && r >= fases[i].dur) r -= fases[i++].dur;
  const f = fases[i];
  const p = Math.min(1, r / f.dur);
  const antes = arNoFim(fases, i - 1);
  const depois = f.ar === 'inspira' ? 1 : f.ar === 'solta' ? 0 : antes;
  const ant = fases[(i - 1 + fases.length) % fases.length];
  const c0 = FORCA[ant.tipo];
  const c1 = FORCA[f.tipo];
  return {
    u: f.de + (f.ate - f.de) * suave(p),
    indice: i,
    fase: f,
    progresso: p,
    ar: antes + (depois - antes) * suave(p),
    contracao: c0 + (c1 - c0) * suave(Math.min(1, p * 3)),
  };
}

/** Repetição comum: desce, segura, sobe, segura. */
export const descerSubir = (o: { desce?: string; sobe?: string; tDesce?: number; tSobe?: number; embaixo?: number; emcima?: number } = {}): Fase[] => [
  { nome: o.desce ?? 'Desça controlando', tipo: 'excentrica', dur: o.tDesce ?? 2.2, de: 0, ate: 1, ar: 'inspira' },
  { nome: 'Segure', tipo: 'isometria', dur: o.embaixo ?? 0.25, de: 1, ate: 1, ar: 'prende' },
  { nome: o.sobe ?? 'Suba soltando o ar', tipo: 'concentrica', dur: o.tSobe ?? 1.3, de: 1, ate: 0, ar: 'solta' },
  { nome: 'Prepare', tipo: 'pausa', dur: o.emcima ?? 0.5, de: 0, ate: 0, ar: 'prende' },
];

/** Repetição que começa pela força: puxa ou levanta, segura, volta. */
export const puxarVoltar = (o: { puxa?: string; volta?: string; tPuxa?: number; tVolta?: number; segura?: number; descansa?: number } = {}): Fase[] => [
  { nome: o.puxa ?? 'Puxe soltando o ar', tipo: 'concentrica', dur: o.tPuxa ?? 1.3, de: 0, ate: 1, ar: 'solta' },
  { nome: 'Segure', tipo: 'isometria', dur: o.segura ?? 0.4, de: 1, ate: 1, ar: 'prende' },
  { nome: o.volta ?? 'Volte devagar', tipo: 'excentrica', dur: o.tVolta ?? 2.1, de: 1, ate: 0, ar: 'inspira' },
  { nome: 'Prepare', tipo: 'pausa', dur: o.descansa ?? 0.3, de: 0, ate: 0, ar: 'prende' },
];
