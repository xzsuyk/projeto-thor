import { describe, expect, it } from 'vitest';
import { arredondar, emLista, formatarKg, formatarNumero } from './texto.ts';

describe('formatarNumero', () => {
  it('usa vírgula e corta zeros à direita', () => {
    expect(formatarNumero(62.5)).toBe('62,5');
    expect(formatarNumero(1.25)).toBe('1,25');
    expect(formatarNumero(60)).toBe('60');
    expect(formatarNumero(0.283, 2)).toBe('0,28');
    expect(formatarNumero(2900)).toBe('2.900');
  });

  it('não escreve menos zero', () => {
    expect(formatarNumero(-0.001, 1)).toBe('0');
  });
});

describe('formatarKg', () => {
  it('põe a unidade depois do número', () => {
    expect(formatarKg(62.5)).toBe('62,5 kg');
  });
});

describe('arredondar', () => {
  it('tira o ruído de ponto flutuante', () => {
    expect(67.75 - 67.6).not.toBe(0.15);
    expect(arredondar(67.75 - 67.6, 3)).toBe(0.15);
    expect(arredondar(0.1 + 0.2, 2)).toBe(0.3);
    expect(arredondar(-0.0001, 2)).toBe(0);
  });
});

describe('emLista', () => {
  it('junta com vírgula e e', () => {
    expect(emLista([])).toBe('');
    expect(emLista(['8'])).toBe('8');
    expect(emLista(['8', '7'])).toBe('8 e 7');
    expect(emLista(['8', '8', '7'])).toBe('8, 8 e 7');
  });
});
