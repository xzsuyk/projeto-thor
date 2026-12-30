import { describe, expect, it } from 'vitest';
import { validarPreferencias } from '../banco/validar.ts';
import { TREINOS, treinoPorId } from '../dados/treinos.ts';
import { acharNoPlano, descreverSeries, planoCom, treinoCom } from './plano.ts';

const seriesDe = (treino: Parameters<typeof treinoCom>[0], exercicio: string, escolha: Parameters<typeof planoCom>[0]): number => treinoCom(treino, escolha).itens.find((i) => i.exercicio === exercicio)!.series;

describe('número de séries escolhido', () => {
  it('sem escolha, vale o plano', () => {
    expect(planoCom({})).toEqual(TREINOS);
  });
  it('muda só o exercício do treino escolhido e não mexe no plano original', () => {
    const escolha = { 'superior-a/elevacao-lateral': 3 } as const;
    expect(seriesDe('superior-a', 'elevacao-lateral', escolha)).toBe(3);
    expect(seriesDe('superior-b', 'elevacao-lateral', escolha)).toBe(4);
    expect(seriesDe('superior-a', 'supino-reto', escolha)).toBe(4);
    expect(treinoPorId('superior-a').itens.find((i) => i.exercicio === 'elevacao-lateral')!.series).toBe(4);
  });
  it('a mesma escolha devolve os mesmos objetos', () => {
    const escolha = { 'superior-a/supino-reto': 5 } as const;
    const [lugar] = acharNoPlano('supino-reto', {}, escolha);
    expect(lugar.item.series).toBe(5);
    expect(treinoCom('superior-a', escolha).itens).toContain(lugar.item);
  });
  it('a escolha acompanha a troca de exercício', () => {
    const [lugar] = acharNoPlano('supino-halteres' as never, { 'supino-reto': 'supino-halteres' as never }, { 'superior-a/supino-reto': 2 });
    expect(lugar.item.series).toBe(2);
  });
  it('escreve uma série no singular', () => {
    const [{ item }] = acharNoPlano('supino-reto', {}, { 'superior-a/supino-reto': 1 });
    expect(descreverSeries(item)).toMatch(/^1 série de /);
  });
  it('só aceita número inteiro de 1 a 8 e ignora item fora do plano', () => {
    for (const ruim of [0, 9, 2.5, '3']) expect(() => validarPreferencias({ series: { 'superior-a/supino-reto': ruim } })).toThrow('O número de séries precisa ser de 1 a 8.');
    expect(validarPreferencias({ series: { 'superior-a/supino-reto': 5, 'superior-a/agachamento': 5 } })).toEqual({ series: { 'superior-a/supino-reto': 5 } });
  });
});
