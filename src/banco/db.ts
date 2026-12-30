import Dexie, { type Table } from 'dexie';
import { CARDAPIO_PADRAO } from '../dados/cardapio.ts';
import type { DataISO, DiaAlimentar, FotoProgresso, Preferencias, RegistroPeso, Serie, Sessao } from '../dominio/tipos.ts';
import { hojeISO } from '../logica/datas.ts';

/**
 * - `preferencias`: só o que o usuário mudou. O resto vem de PREFERENCIAS_PADRAO, para um padrão novo chegar a quem não mexeu.
 * - `inicio`: dia da primeira abertura do app. Vale mais que `perfil.dataInicio` guardado.
 */
export type RegistroConfig =
  | { chave: 'preferencias'; valor: Partial<Preferencias> }
  | { chave: 'inicio'; valor: DataISO };

export interface BancoThor extends Dexie {
  sessoes: Table<Sessao, string>;
  series: Table<Serie, string>;
  pesos: Table<RegistroPeso, DataISO>;
  dias: Table<DiaAlimentar, DataISO>;
  fotos: Table<FotoProgresso, string>;
  config: Table<RegistroConfig, RegistroConfig['chave']>;
}

export const banco = new Dexie('projeto-thor') as BancoThor;

banco.version(1).stores({
  sessoes: 'id, inicio',
  series: 'id, sessao, exercicio, feitaEm',
  pesos: 'data',
  dias: 'data',
  fotos: 'id, data',
  config: 'chave',
});

export const PREFERENCIAS_PADRAO: Preferencias = {
  perfil: {
    alturaCm: 181,
    pesoInicial: 67.6,
    dataInicio: hojeISO(),
    metaMin: 73,
    metaMax: 76,
    prazoMeses: 12,
    ganhoSemanalMin: 0.2,
    ganhoSemanalMax: 0.35,
    academia: 'AllpFit',
  },
  metaKcal: 2900,
  metaProteina: 145,
  creatinaG: 5,
  equipamentos: {},
  incrementos: { menorAnilha: 1.25, halter: 2, maquina: 5, polia: 5, porExercicio: {} },
  barraKg: 20,
  trocas: {},
  series: {},
  descansos: {},
  cardapio: CARDAPIO_PADRAO,
  ajustes: [],
  som: true,
  vibracao: true,
  telaLigada: true,
};
