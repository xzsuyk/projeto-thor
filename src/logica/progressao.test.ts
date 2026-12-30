import { describe, expect, it } from 'vitest';
import { TREINOS } from '../dados/treinos.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import type { Exercicio, Incrementos, ItemTreino } from '../dominio/tipos.ts';
import { criarExercicio, criarItem, criarSerie, criarSessaoAnterior } from './fabricaDeTeste.ts';
import { aquecimento, faixaPara, menorSubida, primeiroPesado, sugerirCarga, sugerirTroca } from './progressao.ts';

const INC: Incrementos = { menorAnilha: 1.25, halter: 2, maquina: 5, polia: 5, porExercicio: {} };

const supino = criarExercicio();
const itemSupino = criarItem('supino-reto', 4, 6, 8);
const terra = criarExercicio({ id: 'levantamento-terra', nomeCurto: 'Terra' });
const itemTerra = criarItem('levantamento-terra', 3, 5, 5);
const barraFixa = criarExercicio({ id: 'barra-fixa', tipoCarga: 'peso-corporal', nomeCurto: 'Barra fixa' });
const itemBarraFixa = TREINOS.find((t) => t.id === 'superior-b')!.itens.find((i) => i.exercicio === 'barra-fixa')!;
const prancha = criarExercicio({ id: 'prancha', tipoCarga: 'peso-corporal', medida: 'segundos', pesado: false });
const itemPrancha = criarItem('prancha', 3, 30, 60, 'segundos');
const lateral = criarExercicio({ id: 'elevacao-lateral', tipoCarga: 'halter', pesado: false });
const itemLateral = criarItem('elevacao-lateral', 4, 12, 15);
const graviton = criarExercicio({ id: 'graviton', tipoCarga: 'maquina' });

describe('menorSubida', () => {
  it('na barra é uma anilha de cada lado', () => {
    expect(menorSubida(supino, INC)).toBe(2.5);
    expect(menorSubida(supino, { ...INC, menorAnilha: 2.5 })).toBe(5);
  });

  it('segue o passo de cada tipo', () => {
    expect(menorSubida(lateral, INC)).toBe(2);
    expect(menorSubida(criarExercicio({ tipoCarga: 'maquina' }), INC)).toBe(5);
    expect(menorSubida(criarExercicio({ tipoCarga: 'polia' }), { ...INC, polia: 2.5 })).toBe(2.5);
    expect(menorSubida(barraFixa, INC)).toBe(1.25);
  });

  it('o passo do exercício vence tudo', () => {
    expect(menorSubida(supino, { ...INC, porExercicio: { 'supino-reto': 4 } })).toBe(4);
    expect(menorSubida(lateral, { ...INC, porExercicio: { 'supino-reto': 4 } })).toBe(2);
  });

  it('ignora passo zerado ou inválido em vez de sugerir subir 0 kg', () => {
    expect(menorSubida(supino, { ...INC, porExercicio: { 'supino-reto': 0 } })).toBe(2.5);
    expect(menorSubida(lateral, { ...INC, halter: 0 })).toBe(2);
    expect(menorSubida(lateral, { ...INC, halter: Number.NaN })).toBe(2);
  });
});

describe('sugerirCarga: primeira vez', () => {
  it('não inventa carga e preenche o piso da faixa', () => {
    const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico: [], incrementos: INC });
    expect(s.tipo).toBe('primeira-vez');
    expect(s.carga).toBeNull();
    expect(s.subida).toBe(0);
    expect(s.series).toEqual(Array.from({ length: 4 }, () => ({ carga: null, reps: 6 })));
    expect(s.motivo).toContain('6 a 8');
  });

  it('com o peso do corpo a carga começa em zero', () => {
    const s = sugerirCarga({ item: itemPrancha, exercicio: prancha, historico: [], incrementos: INC });
    expect(s.carga).toBe(0);
    expect(s.series).toEqual(Array.from({ length: 3 }, () => ({ carga: 0, reps: 30 })));
    expect(s.motivo).toContain('30 a 60 segundos');
  });

  it('sem teto não chuta repetições', () => {
    const s = sugerirCarga({ item: itemBarraFixa, exercicio: barraFixa, historico: [], incrementos: INC });
    expect(s.carga).toBe(0);
    expect(s.series).toEqual(Array.from({ length: 4 }, () => ({ carga: 0, reps: null })));
    expect(s.motivo).toContain('falha');
    expect(s.motivo).toContain('graviton');
  });

  it('na faixa de um número só escreve um número só', () => {
    const s = sugerirCarga({ item: itemTerra, exercicio: terra, historico: [], incrementos: INC });
    expect(s.motivo).toContain('faça 5 repetições');
    expect(s.motivo).not.toContain('5 a 5');
  });

  it('treino só com aquecimento conta como primeira vez', () => {
    const historico = [
      { data: '2026-12-14', series: [criarSerie({ carga: 20, reps: 10, aquecimento: true })] },
      { data: '2026-12-07', series: [] },
    ];
    expect(sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC }).tipo).toBe('primeira-vez');
  });
});

describe('sugerirCarga: subir', () => {
  it('sobe a menor carga quando bate o teto em todas as séries', () => {
    const historico = [criarSessaoAnterior('2026-12-14', [[60, 8], [60, 8], [60, 8], [60, 8]])];
    const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC });
    expect(s.tipo).toBe('subir');
    expect(s.carga).toBe(62.5);
    expect(s.subida).toBe(2.5);
    expect(s.series).toEqual(Array.from({ length: 4 }, () => ({ carga: 62.5, reps: 6 })));
    expect(s.motivo).toContain('62,5 kg');
    expect(s.motivo).toContain('6 repetições');
  });

  it('passar do teto também vale', () => {
    const historico = [criarSessaoAnterior('2026-12-14', [[60, 10], [60, 9], [60, 8], [60, 8]])];
    expect(sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC }).tipo).toBe('subir');
  });

  it('série a mais, fora do plano, não atrapalha', () => {
    const historico = [criarSessaoAnterior('2026-12-14', [[60, 8], [60, 8], [60, 8], [60, 8], [60, 5]])];
    expect(sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC }).carga).toBe(62.5);
    // Aquecimento que ficou sem marcar: as quatro séries de verdade decidem.
    const comLeve = [criarSessaoAnterior('2026-12-14', [[40, 8], [60, 8], [60, 8], [60, 8], [60, 8]])];
    expect(sugerirCarga({ item: itemSupino, exercicio: supino, historico: comLeve, incrementos: INC }).carga).toBe(62.5);
  });

  it('usa só o treino mais recente', () => {
    const historico = [
      criarSessaoAnterior('2026-12-14', [[62.5, 7], [62.5, 6], [62.5, 6], [62.5, 6]]),
      criarSessaoAnterior('2026-12-07', [[60, 8], [60, 8], [60, 8], [60, 8]]),
    ];
    const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC });
    expect(s.tipo).toBe('manter');
    expect(s.carga).toBe(62.5);
  });

  it('terra, faixa de 5 a 5: sobe com 5 nas três e volta a 5', () => {
    const historico = [criarSessaoAnterior('2026-12-18', [[80, 5], [80, 5], [80, 5]], 'levantamento-terra')];
    const s = sugerirCarga({ item: itemTerra, exercicio: terra, historico, incrementos: INC });
    expect(s.tipo).toBe('subir');
    expect(s.carga).toBe(82.5);
    expect(s.series).toEqual(Array.from({ length: 3 }, () => ({ carga: 82.5, reps: 5 })));
  });

  it('não acumula ruído de ponto flutuante', () => {
    const inc = { ...INC, porExercicio: { 'elevacao-lateral': 0.1 } } satisfies Incrementos;
    const historico = [criarSessaoAnterior('2026-12-14', [[0.2, 15], [0.2, 15], [0.2, 15], [0.2, 15]], 'elevacao-lateral')];
    expect(sugerirCarga({ item: itemLateral, exercicio: lateral, historico, incrementos: inc }).carga).toBe(0.3);
  });
});

describe('sugerirCarga: barra fixa, sem teto', () => {
  it('10 ou mais em todas soma a menor carga e não chuta repetições', () => {
    const historico = [criarSessaoAnterior('2026-12-17', [[0, 12], [0, 11], [0, 10], [0, 10]], 'barra-fixa')];
    const s = sugerirCarga({ item: itemBarraFixa, exercicio: barraFixa, historico, incrementos: INC });
    expect(s.tipo).toBe('subir');
    expect(s.carga).toBe(1.25);
    expect(s.subida).toBe(1.25);
    expect(s.series).toEqual(Array.from({ length: 4 }, () => ({ carga: 1.25, reps: null })));
  });

  it('menos de 10 em uma delas mantém e mostra o que bater', () => {
    const historico = [criarSessaoAnterior('2026-12-17', [[0, 11], [0, 10], [0, 9], [0, 8]], 'barra-fixa')];
    const s = sugerirCarga({ item: itemBarraFixa, exercicio: barraFixa, historico, incrementos: INC });
    expect(s.tipo).toBe('manter');
    expect(s.carga).toBe(0);
    expect(s.series.map((x) => x.reps)).toEqual([11, 10, 9, 8]);
  });

  it('primeira série abaixo de 5 aponta o graviton, sem mandar baixar carga', () => {
    const fraco = (d: string) => criarSessaoAnterior(d, [[0, 3], [0, 2], [0, 2], [0, 1]], 'barra-fixa');
    for (const historico of [[fraco('2026-12-17')], [fraco('2026-12-17'), fraco('2026-12-10')]]) {
      const s = sugerirCarga({ item: itemBarraFixa, exercicio: barraFixa, historico, incrementos: INC });
      expect(s.tipo).toBe('manter');
      expect(s.carga).toBe(0);
      expect(s.motivo).toContain('Você fez 3 repetições na primeira série. Abaixo de 5, use o graviton');
      expect(s.motivo).not.toMatch(/baix(e|ar)/i);
    }
  });

  it('escreve certo com 1 e com nenhuma repetição', () => {
    const motivo = (reps: number) =>
      sugerirCarga({
        item: itemBarraFixa,
        exercicio: barraFixa,
        historico: [criarSessaoAnterior('2026-12-17', [[0, reps], [0, 0], [0, 0], [0, 0]], 'barra-fixa')],
        incrementos: INC,
      }).motivo;
    expect(motivo(1)).toContain('Você fez 1 repetição na');
    expect(motivo(0)).toContain('Você não completou nenhuma repetição na');
  });

  it('cair abaixo de 5 só nas últimas séries é normal: o piso vale para a primeira', () => {
    const dia = (d: string) => criarSessaoAnterior(d, [[0, 6], [0, 5], [0, 4], [0, 3]], 'barra-fixa');
    const s = sugerirCarga({
      item: itemBarraFixa,
      exercicio: barraFixa,
      historico: [dia('2026-12-17'), dia('2026-12-10')],
      incrementos: INC,
    });
    expect(s.tipo).toBe('manter');
    expect(s.series.map((x) => x.reps)).toEqual([6, 5, 4, 3]);
    expect(s.motivo).not.toContain('graviton');
    expect(s.motivo).not.toContain('abaixo de');
  });

  it('com carga extra, a primeira abaixo de 5 em dois treinos tira carga em vez de pedir ajuda', () => {
    const dia = (d: string) => criarSessaoAnterior(d, [[10, 4], [10, 3], [10, 3], [10, 2]], 'barra-fixa');
    const s = sugerirCarga({
      item: itemBarraFixa,
      exercicio: barraFixa,
      historico: [dia('2026-12-17'), dia('2026-12-10')],
      incrementos: INC,
    });
    expect(s.tipo).toBe('baixar');
    expect(s.carga).toBe(8.75);
    expect(s.motivo).toContain('a primeira série ficou abaixo de 5 repetições');
    expect(s.motivo).not.toContain('graviton');
  });
});

describe('sugerirCarga: prancha, em segundos', () => {
  it('60 s em todas pede a menor anilha nas costas', () => {
    const historico = [criarSessaoAnterior('2026-12-15', [[0, 60], [0, 62], [0, 60]], 'prancha')];
    const s = sugerirCarga({ item: itemPrancha, exercicio: prancha, historico, incrementos: INC });
    expect(s.tipo).toBe('subir');
    expect(s.carga).toBe(1.25);
    expect(s.series).toEqual(Array.from({ length: 3 }, () => ({ carga: 1.25, reps: 30 })));
    expect(s.motivo).toContain('costas');
    expect(s.motivo).toContain('segundos');
    expect(s.motivo).not.toContain('repetições');
  });

  it('abaixo de 60 s mantém', () => {
    const historico = [criarSessaoAnterior('2026-12-15', [[0, 60], [0, 50], [0, 45]], 'prancha')];
    const s = sugerirCarga({ item: itemPrancha, exercicio: prancha, historico, incrementos: INC });
    expect(s.tipo).toBe('manter');
    expect(s.series.map((x) => x.reps)).toEqual([60, 50, 45]);
  });

  it('abaixo de 30 s duas vezes ensina a versão mais fácil, sem carga negativa', () => {
    const curta = (d: string) => criarSessaoAnterior(d, [[0, 25], [0, 20], [0, 18]], 'prancha');
    const s = sugerirCarga({
      item: itemPrancha,
      exercicio: prancha,
      historico: [curta('2026-12-15'), curta('2026-12-08')],
      incrementos: INC,
    });
    expect(s.tipo).toBe('manter');
    expect(s.carga).toBe(0);
    expect(s.motivo).toContain('joelhos');
  });
});

describe('sugerirCarga: manter', () => {
  it('dentro da faixa repete a carga e as repetições feitas', () => {
    const historico = [criarSessaoAnterior('2026-12-14', [[60, 8], [60, 7], [60, 7], [60, 6]])];
    const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC });
    expect(s.tipo).toBe('manter');
    expect(s.carga).toBe(60);
    expect(s.subida).toBe(0);
    expect(s.series.map((x) => x.reps)).toEqual([8, 7, 7, 6]);
    expect(s.motivo).toContain('4 repetições'); // 0 + 1 + 1 + 2 que faltaram
  });

  it('séries a menos que o plano não sobem, mesmo no teto', () => {
    const historico = [criarSessaoAnterior('2026-12-14', [[60, 8], [60, 8], [60, 8]])];
    const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC });
    expect(s.tipo).toBe('manter');
    expect(s.carga).toBe(60);
    expect(s.series).toHaveLength(4);
    expect(s.series[3]).toEqual({ carga: 60, reps: 6 });
    expect(s.motivo).toContain('3 das 4 séries');
  });

  it('cargas mistas usam a carga da maioria e explicam', () => {
    const historico = [criarSessaoAnterior('2026-12-14', [[60, 8], [60, 8], [60, 8], [55, 8]])];
    const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC });
    expect(s.tipo).toBe('manter');
    expect(s.carga).toBe(60);
    expect(s.series.every((x) => x.carga === 60)).toBe(true);
    expect(s.motivo).toContain('cargas diferentes');
    expect(s.motivo).toContain('maioria');
  });

  it('no empate fica a carga usada por último', () => {
    const caiu = [criarSessaoAnterior('2026-12-14', [[62.5, 6], [62.5, 5], [60, 7], [60, 6]])];
    expect(sugerirCarga({ item: itemSupino, exercicio: supino, historico: caiu, incrementos: INC }).carga).toBe(60);
    const subiu = [criarSessaoAnterior('2026-12-14', [[60, 8], [60, 8], [62.5, 7], [62.5, 6]])];
    const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico: subiu, incrementos: INC });
    expect(s.carga).toBe(62.5);
    expect(s.motivo).toContain('última carga');
  });

  it('um treino ruim só avisa', () => {
    const historico = [
      criarSessaoAnterior('2026-12-14', [[60, 6], [60, 5], [60, 5], [60, 4]]),
      criarSessaoAnterior('2026-12-07', [[60, 7], [60, 6], [60, 6], [60, 6]]),
    ];
    const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC });
    expect(s.tipo).toBe('manter');
    expect(s.carga).toBe(60);
    expect(s.series.map((x) => x.reps)).toEqual([6, 6, 6, 6]); // a meta é voltar ao piso
  });

  it('dois treinos ruins separados por um bom não baixam', () => {
    const historico = [
      criarSessaoAnterior('2026-12-14', [[60, 5], [60, 5], [60, 5], [60, 4]]),
      criarSessaoAnterior('2026-12-07', [[60, 7], [60, 6], [60, 6], [60, 6]]),
      criarSessaoAnterior('2026-11-30', [[60, 5], [60, 5], [60, 5], [60, 4]]),
    ];
    expect(sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC }).tipo).toBe('manter');
  });
});

describe('sugerirCarga: baixar', () => {
  const ruim = (data: string, carga: number) =>
    criarSessaoAnterior(data, [[carga, 6], [carga, 6], [carga, 5], [carga, 4]]);

  it('metade das séries abaixo do piso em dois treinos seguidos tira de 5 a 10%', () => {
    for (const carga of [50, 60, 80, 100, 140]) {
      const historico = [ruim('2026-12-14', carga), ruim('2026-12-07', carga)];
      const s = sugerirCarga({ item: itemSupino, exercicio: supino, historico, incrementos: INC });
      expect(s.tipo).toBe('baixar');
      const queda = 1 - s.carga! / carga;
      expect(queda).toBeGreaterThanOrEqual(0.05);
      expect(queda).toBeLessThanOrEqual(0.1);
      expect(((carga - s.carga!) / 2.5) % 1).toBe(0); // peso que dá para montar
      expect(s.subida).toBe(0);
      expect(s.series.every((x) => x.carga === s.carga && x.reps === 6)).toBe(true);
    }
  });

  it('com passo grande tira pelo menos um passo', () => {
    const fraco = (d: string) => criarSessaoAnterior(d, [[10, 9], [10, 8], [10, 8], [10, 7]], 'elevacao-lateral');
    const s = sugerirCarga({
      item: itemLateral,
      exercicio: lateral,
      historico: [fraco('2026-12-17'), fraco('2026-12-14')],
      incrementos: INC,
    });
    expect(s.tipo).toBe('baixar');
    expect(s.carga).toBe(8);
  });

  it('no menor peso que existe mantém em vez de sugerir zero', () => {
    const fraco = (d: string) => criarSessaoAnterior(d, [[2, 9], [2, 8], [2, 8], [2, 7]], 'elevacao-lateral');
    const s = sugerirCarga({
      item: itemLateral,
      exercicio: lateral,
      historico: [fraco('2026-12-17'), fraco('2026-12-14')],
      incrementos: INC,
    });
    expect(s.tipo).toBe('manter');
    expect(s.carga).toBe(2);
    expect(s.motivo).toContain('menor peso');
  });

  it('terra: 5 na primeira e menos nas outras, duas vezes, baixa', () => {
    const fraco = (d: string) => criarSessaoAnterior(d, [[100, 5], [100, 4], [100, 3]], 'levantamento-terra');
    const s = sugerirCarga({
      item: itemTerra,
      exercicio: terra,
      historico: [fraco('2026-12-18'), fraco('2026-12-11')],
      incrementos: INC,
    });
    expect(s.tipo).toBe('baixar');
    expect(s.carga).toBe(92.5);
  });
});

describe('graviton: anota-se o peso do corpo menos a ajuda', () => {
  const item = itemBarraFixa;

  it('subir a carga é tirar uma placa de ajuda', () => {
    const historico = [criarSessaoAnterior('2026-12-17', [[38, 12], [38, 11], [38, 10], [38, 10]], 'graviton')];
    const s = sugerirCarga({ item, exercicio: graviton, historico, incrementos: INC });
    expect(s.tipo).toBe('subir');
    expect(s.carga).toBe(43);
    expect(s.subida).toBe(5);
    expect(s.motivo).toContain('5 kg a menos de ajuda');
  });

  it('baixar a carga é pôr mais ajuda', () => {
    const faixa = criarItem('puxada-aberta', 3, 8, 12);
    const fraco = (d: string) => criarSessaoAnterior(d, [[38, 6], [38, 5], [38, 5]], 'graviton');
    const s = sugerirCarga({
      item: faixa,
      exercicio: graviton,
      historico: [fraco('2026-12-14'), fraco('2026-12-07')],
      incrementos: INC,
    });
    expect(s.tipo).toBe('baixar');
    expect(s.carga).toBe(33);
    expect(s.motivo).toContain('5 kg a mais de ajuda');
  });
});

describe('faixaPara', () => {
  it('troca de segundos por repetições quando a alternativa conta repetições', () => {
    const maquina = criarExercicio({ id: 'abdominal-maquina', tipoCarga: 'maquina' });
    expect(faixaPara(itemPrancha, maquina)).toEqual({ min: 10, max: 15, unidade: 'reps' });
    const s = sugerirCarga({ item: itemPrancha, exercicio: maquina, historico: [], incrementos: INC });
    expect(s.series[0]).toEqual({ carga: null, reps: 10 });
    expect(s.motivo).not.toContain('segundos');
  });

  it('marca por lado quando a alternativa é unilateral', () => {
    const serrote = criarExercicio({ id: 'remada-unilateral', tipoCarga: 'halter', unilateral: true });
    expect(faixaPara(criarItem('remada-curvada', 4, 6, 8), serrote)).toEqual({ min: 6, max: 8, unidade: 'reps', porLado: true });
    expect(faixaPara(itemSupino, supino)).toEqual({ min: 6, max: 8, unidade: 'reps' });
  });
});

describe('sem carga', () => {
  it('não escreve "0 kg" quando dá para fazer sem peso', () => {
    const romano = criarExercicio({ id: 'banco-romano', tipoCarga: 'maquina', pesado: false });
    const item = criarItem('stiff', 3, 8, 10);
    const motivo = (reps: number) =>
      sugerirCarga({
        item,
        exercicio: romano,
        historico: [criarSessaoAnterior('2026-12-15', [[0, reps], [0, reps], [0, reps]], 'banco-romano')],
        incrementos: INC,
      }).motivo;
    expect(motivo(10)).toBe('Você fez 10 repetições nas 3 séries sem carga. Suba para 5 kg e volte a 8 repetições.');
    expect(motivo(9)).toContain('Repita sem carga e busque 10 repetições');
  });
});

describe('aquecimento', () => {
  const aquecer = (exercicio: Exercicio, carga: number) => aquecimento({ exercicio, carga, barraKg: 20, incrementos: INC });
  const halter = criarExercicio({ id: 'supino-inclinado-halteres', tipoCarga: 'halter' });
  const maquina = criarExercicio({ id: 'leg-press', tipoCarga: 'maquina' });

  it('na barra: vazia, metade e três quartos da carga', () => {
    expect(aquecer(supino, 80)).toEqual([
      { carga: 20, reps: 10 },
      { carga: 40, reps: 6 },
      { carga: 60, reps: 3 },
    ]);
  });

  it('com pouca carga na barra são duas séries, repetindo a barra vazia se preciso', () => {
    expect(aquecer(supino, 40)).toEqual([
      { carga: 20, reps: 10 },
      { carga: 30, reps: 3 },
    ]);
    expect(aquecer(supino, 22.5)).toEqual([
      { carga: 20, reps: 10 },
      { carga: 20, reps: 5 },
    ]);
  });

  it('quando a carga já é a barra vazia, faz poucas repetições com ela', () => {
    expect(aquecer(supino, 20)).toEqual([
      { carga: 20, reps: 5 },
      { carga: 20, reps: 3 },
    ]);
  });

  it('halter, máquina e polia pesados: metade e três quartos', () => {
    expect(aquecer(halter, 20)).toEqual([
      { carga: 10, reps: 10 },
      { carga: 14, reps: 5 },
    ]);
    expect(aquecer(maquina, 100)).toEqual([
      { carga: 50, reps: 10 },
      { carga: 75, reps: 5 },
    ]);
    expect(aquecer(halter, 4)).toEqual([
      { carga: 2, reps: 10 },
      { carga: 2, reps: 5 },
    ]);
  });

  it('no pesado são sempre 2 ou 3 séries, com peso que existe, sem diminuir a carga nem aumentar as repetições', () => {
    for (const exercicio of [supino, halter, maquina]) {
      const passo = menorSubida(exercicio, INC);
      const base = exercicio === supino ? 20 : 0;
      for (let carga = base + passo; carga <= 200; carga += passo) {
        const s = aquecer(exercicio, carga);
        expect([2, 3], `${exercicio.id} ${carga}`).toContain(s.length);
        s.forEach((x, i) => {
          expect(((x.carga - base) / passo) % 1).toBe(0);
          expect(x.carga).toBeGreaterThan(0);
          expect(x.carga).toBeLessThanOrEqual(carga);
          if (carga > base + passo) expect(x.carga).toBeLessThan(carga);
          if (i > 0) {
            expect(x.carga).toBeGreaterThanOrEqual(s[i - 1]!.carga);
            expect(x.reps).toBeLessThan(s[i - 1]!.reps);
          }
        });
      }
    }
  });

  it('barra fixa: poucas repetições só com o peso do corpo', () => {
    expect(aquecer(barraFixa, 10)).toEqual([
      { carga: 0, reps: 5 },
      { carga: 0, reps: 3 },
    ]);
    expect(aquecer(barraFixa, 0)).toEqual([
      { carga: 0, reps: 3 },
      { carga: 0, reps: 2 },
    ]);
  });

  it('isolado, prancha e carga desconhecida não têm séries leves', () => {
    expect(aquecer(lateral, 8)).toEqual([]);
    expect(aquecer(prancha, 5)).toEqual([]);
    expect(aquecer(supino, 0)).toEqual([]);
    expect(aquecer(supino, Number.NaN)).toEqual([]);
    expect(aquecer(barraFixa, Number.NaN)).toEqual([]);
  });
});

describe('primeiroPesado', () => {
  const doPlano = (item: ItemTreino): Exercicio => EXERCICIOS[item.exercicio];

  it('nos quatro treinos do plano é o primeiro da lista', () => {
    for (const t of TREINOS) expect(primeiroPesado(t, doPlano), t.id).toBe(0);
  });

  it('segue a troca que você fez', () => {
    const superiorA = TREINOS[0]!;
    const comCrossover = (i: ItemTreino) => (i.exercicio === 'supino-reto' ? EXERCICIOS.crossover : doPlano(i));
    expect(primeiroPesado(superiorA, comCrossover)).toBe(2); // pula o crucifixo e cai na remada curvada
  });

  it('sem nenhum pesado devolve null', () => {
    expect(primeiroPesado(TREINOS[0]!, () => EXERCICIOS['rosca-direta'])).toBeNull();
    expect(primeiroPesado({ ...TREINOS[0]!, itens: [] }, doPlano)).toBeNull();
  });
});

describe('sugerirTroca', () => {
  const naBarra = (data: string, reps: number[], carga = 0) =>
    criarSessaoAnterior(data, reps.map((r) => [carga, r]), 'barra-fixa');
  const noGraviton = (data: string, reps: number[], carga: number) =>
    criarSessaoAnterior(data, reps.map((r) => [carga, r]), 'graviton');
  const base = { item: itemBarraFixa, pesoCorporal: 68 };

  it('menos de 5 na primeira série da barra sugere o graviton', () => {
    expect(sugerirTroca({ ...base, exercicio: barraFixa, historico: [naBarra('2026-12-17', [3, 6, 6, 6])] })).toEqual({
      para: 'graviton',
      motivo: 'Você fez 3 repetições na barra fixa. Abaixo de 5, use o graviton até ganhar força.',
    });
    expect(sugerirTroca({ ...base, exercicio: barraFixa, historico: [naBarra('2026-12-17', [1, 0])] })!.motivo).toContain('Você fez 1 repetição na');
    expect(sugerirTroca({ ...base, exercicio: barraFixa, historico: [naBarra('2026-12-17', [0])] })!.motivo).toContain('não completou nenhuma repetição');
  });

  it('só a primeira série de trabalho do último treino conta', () => {
    const troca = (historico: ReturnType<typeof naBarra>[]) => sugerirTroca({ ...base, exercicio: barraFixa, historico });
    expect(troca([naBarra('2026-12-17', [5, 4, 3, 2])])).toBeNull();
    expect(troca([naBarra('2026-12-17', [6, 5, 5, 4]), naBarra('2026-12-10', [3, 2, 2, 1])])).toBeNull();
    expect(troca([])).toBeNull();
    const comAquecimento = naBarra('2026-12-17', [2, 6, 6, 5]);
    comAquecimento.series[0]!.aquecimento = true;
    expect(troca([comAquecimento])).toBeNull();
  });

  it('com carga extra o problema é a carga, não a barra', () => {
    expect(sugerirTroca({ ...base, exercicio: barraFixa, historico: [naBarra('2026-12-17', [4, 3, 3, 3], 10)] })).toBeNull();
  });

  it('no graviton, 8 ou mais em todas com até 10 kg de ajuda manda voltar à barra', () => {
    const volta = sugerirTroca({ ...base, exercicio: graviton, historico: [noGraviton('2026-12-17', [9, 8, 8, 8], 58)] });
    expect(volta!.para).toBe('barra-fixa');
    expect(volta!.motivo).toContain('10 kg de ajuda');
    expect(volta!.motivo).toContain('barra fixa');
  });

  it('no graviton ainda não é hora de voltar', () => {
    const volta = (reps: number[], carga: number, pesoCorporal: number | null = 68) =>
      sugerirTroca({ item: itemBarraFixa, exercicio: graviton, pesoCorporal, historico: [noGraviton('2026-12-17', reps, carga)] });
    expect(volta([10, 10, 10, 10], 57.5)).toBeNull(); // 10,5 kg de ajuda
    expect(volta([9, 8, 8, 7], 60)).toBeNull();
    expect(volta([9, 9, 9], 60)).toBeNull(); // faltou uma série do plano
    expect(volta([9, 9, 9, 9], 60, null)).toBeNull(); // sem peso não há como saber a ajuda
  });

  it('não fica mandando ir e voltar', () => {
    const pronto = noGraviton('2026-12-10', [9, 8, 8, 8], 60);
    const fraco = naBarra('2026-12-17', [3, 3, 2, 2]);
    // Voltou para a barra, não deu 5: o graviton antigo não vale mais.
    expect(sugerirTroca({ ...base, exercicio: graviton, historico: [pronto], historicoDoOutro: [fraco] })).toBeNull();
    // Ganhou força no graviton depois da barra fraca: pode tentar a barra em paz.
    const depois = noGraviton('2026-12-24', [9, 8, 8, 8], 60);
    expect(sugerirTroca({ ...base, exercicio: barraFixa, historico: [fraco], historicoDoOutro: [depois] })).toBeNull();
    // Treinou no graviton, mas ainda não está pronto: continua valendo a sugestão.
    const ainda = noGraviton('2026-12-24', [9, 8, 8, 8], 40);
    expect(sugerirTroca({ ...base, exercicio: barraFixa, historico: [fraco], historicoDoOutro: [ainda] })!.para).toBe('graviton');
  });

  it('variação sem regra de repetições, ou troca fora do plano, não gera sugestão', () => {
    const itemCrucifixo = TREINOS[0]!.itens[1]!;
    const fraco = criarSessaoAnterior('2026-12-14', [[20, 3], [20, 3], [20, 2]], 'crucifixo-maquina');
    expect(sugerirTroca({ item: itemCrucifixo, exercicio: EXERCICIOS['crucifixo-maquina'], historico: [fraco], pesoCorporal: 68 })).toBeNull();
    expect(sugerirTroca({ item: itemCrucifixo, exercicio: EXERCICIOS.crossover, historico: [fraco], pesoCorporal: 68 })).toBeNull();
    expect(sugerirTroca({ ...base, exercicio: EXERCICIOS['puxada-aberta'], historico: [noGraviton('2026-12-17', [9, 9, 9, 9], 60)] })).toBeNull();
  });
});
