import { describe, expect, it } from 'vitest';
import { montarBarra } from './anilhas.ts';

const ANILHAS = [20, 15, 10, 5, 2.5, 1.25];

describe('montarBarra', () => {
  it('monta o peso exato, da maior para a menor', () => {
    expect(montarBarra({ total: 62.5, barra: 20, anilhas: ANILHAS })).toEqual({ porLado: [20, 1.25], montado: 62.5, sobra: 0 });
    expect(montarBarra({ total: 100, barra: 20, anilhas: ANILHAS })).toEqual({ porLado: [20, 20], montado: 100, sobra: 0 });
    expect(montarBarra({ total: 20, barra: 20, anilhas: ANILHAS })).toEqual({ porLado: [], montado: 20, sobra: 0 });
  });

  it('aceita anilhas fora de ordem e repetidas', () => {
    expect(montarBarra({ total: 65, barra: 20, anilhas: [2.5, 20, 10, 20, 5] }).porLado).toEqual([20, 2.5]);
  });

  it('sem combinação exata fica no peso logo abaixo e diz quanto sobra', () => {
    expect(montarBarra({ total: 63, barra: 20, anilhas: ANILHAS })).toEqual({ porLado: [20, 1.25], montado: 62.5, sobra: 0.5 });
    expect(montarBarra({ total: 62.5, barra: 20, anilhas: [20, 10, 5] })).toEqual({ porLado: [20], montado: 60, sobra: 2.5 });
  });

  it('acha a combinação exata mesmo quando pegar a maior primeiro falharia', () => {
    // 14 por lado: começar pela de 10 deixaria 4 sobrando; 7 + 7 fecha.
    expect(montarBarra({ total: 48, barra: 20, anilhas: [10, 7] })).toEqual({ porLado: [7, 7], montado: 48, sobra: 0 });
  });

  it('prefere menos anilhas quando há empate', () => {
    expect(montarBarra({ total: 60, barra: 20, anilhas: [5, 10, 20] }).porLado).toEqual([20]);
  });

  it('carga menor que a barra: nada para pôr, sobra negativa', () => {
    expect(montarBarra({ total: 15, barra: 20, anilhas: ANILHAS })).toEqual({ porLado: [], montado: 20, sobra: -5 });
  });

  it('sem anilha válida devolve a barra vazia', () => {
    expect(montarBarra({ total: 60, barra: 20, anilhas: [] })).toEqual({ porLado: [], montado: 20, sobra: 40 });
    expect(montarBarra({ total: 60, barra: 20, anilhas: [0, -5, Number.NaN] })).toEqual({ porLado: [], montado: 20, sobra: 40 });
  });

  it('funciona com anilhas quebradas, sem ruído de conta', () => {
    expect(montarBarra({ total: 21, barra: 20, anilhas: [0.5, 0.25] })).toEqual({ porLado: [0.5], montado: 21, sobra: 0 });
    expect(montarBarra({ total: 20.6, barra: 20, anilhas: [0.1, 0.2] })).toEqual({ porLado: [0.2, 0.1], montado: 20.6, sobra: 0 });
  });
});
