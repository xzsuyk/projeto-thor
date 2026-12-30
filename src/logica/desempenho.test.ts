import { describe, expect, it } from 'vitest';
import type { ExercicioId, Exercicio, Serie, Treino } from '../dominio/tipos.ts';
import { somarDias } from './datas.ts';
import {
  FAIXA_VOLUME,
  cargasPorDia,
  estimar1RM,
  estimarDuracao,
  nivelDeForca,
  pontosDeForca,
  pontosDoExercicio,
  projetarForca,
  recordes,
  tendenciaForca,
  volumePorGrupo,
  volumeSemanal,
  type PontoForca,
} from './desempenho.ts';
import { criarExercicio, criarItem, criarSerie } from './fabricaDeTeste.ts';

const ponto = (data: string, e1rm: number): PontoForca => ({ data, e1rm, carga: e1rm / 1.2, reps: 6, volume: 1000 });
/** Um ponto por semana, a partir de 05/10/2026 (segunda-feira). */
const semanais = (valores: number[], de = '2026-10-05'): PontoForca[] =>
  valores.map((v, i) => ponto(somarDias(de, i * 7), v));

describe('estimar1RM', () => {
  it('usa Epley', () => {
    expect(estimar1RM(100, 5)).toBeCloseTo(116.67, 2);
    expect(estimar1RM(60, 15)).toBeCloseTo(90, 5);
  });

  it('soma as repetições que sobraram', () => {
    expect(estimar1RM(100, 5, 2)).toBeCloseTo(123.33, 2);
    expect(estimar1RM(100, 5, null)).toBe(estimar1RM(100, 5));
    expect(estimar1RM(100, 5, 0)).toBe(estimar1RM(100, 5));
  });

  it('uma repetição máxima já é o 1RM', () => {
    expect(estimar1RM(100, 1)).toBe(100);
    expect(estimar1RM(100, 1, 1)).toBeCloseTo(106.67, 2);
  });

  it('fica sem resposta quando a conta não vale', () => {
    expect(estimar1RM(60, 16)).toBeNull();
    expect(estimar1RM(60, 14, 2)).toBeNull(); // 16 repetições efetivas
    expect(estimar1RM(0, 10)).toBeNull();
    expect(estimar1RM(-5, 5)).toBeNull();
    expect(estimar1RM(60, 0)).toBeNull();
    expect(estimar1RM(Number.NaN, 5)).toBeNull();
    expect(estimar1RM(60, Number.NaN)).toBeNull();
  });
});

describe('pontosDeForca', () => {
  it('guarda a melhor série de cada dia, em ordem de data, e soma o volume', () => {
    const series = [
      criarSerie({ data: '2026-12-14', carga: 62.5, reps: 6 }),
      criarSerie({ data: '2026-12-07', carga: 60, reps: 8 }),
      criarSerie({ data: '2026-12-07', carga: 60, reps: 7 }),
      criarSerie({ data: '2026-12-14', carga: 60, reps: 10 }),
      criarSerie({ data: '2026-12-07', carga: 20, reps: 10, aquecimento: true }),
    ];
    const pontos = pontosDeForca(series);
    expect(pontos.map((p) => p.data)).toEqual(['2026-12-07', '2026-12-14']);
    expect(pontos[0]).toMatchObject({ carga: 60, reps: 8, volume: 60 * 8 + 60 * 7 });
    expect(pontos[0]!.e1rm).toBeCloseTo(76, 5);
    expect(pontos[1]).toMatchObject({ carga: 60, reps: 10, volume: 62.5 * 6 + 600 });
  });

  it('dia sem série que permita a conta fica de fora', () => {
    expect(pontosDeForca([criarSerie({ carga: 0, reps: 10 }), criarSerie({ carga: 8, reps: 20 })])).toEqual([]);
    expect(pontosDeForca([])).toEqual([]);
  });
});

describe('pontosDoExercicio', () => {
  it('na barra fixa soma o peso do corpo do dia', () => {
    const series = [
      criarSerie({ exercicio: 'barra-fixa', data: '2026-12-10', carga: 0, reps: 6 }),
      criarSerie({ exercicio: 'barra-fixa', data: '2026-12-17', carga: 2.5, reps: 6 }),
      criarSerie({ exercicio: 'supino-reto', data: '2026-12-17', carga: 60, reps: 6 }),
    ];
    const pesos = [
      { data: '2026-12-09', kg: 68 },
      { data: '2026-12-16', kg: 69 },
      { data: '2026-12-17', kg: 70 },
    ];
    const pontos = pontosDoExercicio('barra-fixa', series, pesos, 67.6);
    expect(pontos.map((p) => p.e1rm)).toEqual([expect.closeTo(68 * 1.2, 5), expect.closeTo((69.5 + 2.5) * 1.2, 5)]);
    // A carga mostrada continua sendo a anotada, sem o corpo.
    expect(pontos.map((p) => p.carga)).toEqual([0, 2.5]);
    expect(pontosDoExercicio('barra-fixa', series, [], 67.6)[0]!.e1rm).toBeCloseTo(67.6 * 1.2, 5);
  });

  it('nos outros usa a carga como está', () => {
    const series = [criarSerie({ carga: 60, reps: 6 }), criarSerie({ exercicio: 'stiff', carga: 90, reps: 8 })];
    expect(pontosDoExercicio('supino-reto', series, [], 67.6)).toEqual(pontosDeForca([series[0]!]));
  });
});

describe('cargasPorDia', () => {
  it('mostra a maior carga do dia mesmo com repetições altas', () => {
    const series = [
      criarSerie({ data: '2026-12-17', carga: 8, reps: 20 }),
      criarSerie({ data: '2026-12-17', carga: 10, reps: 12 }),
      criarSerie({ data: '2026-12-17', carga: 10, reps: 14 }),
      criarSerie({ data: '2026-12-14', carga: 8, reps: 18 }),
      criarSerie({ data: '2026-12-14', carga: 4, reps: 12, aquecimento: true }),
    ];
    expect(cargasPorDia(series)).toEqual([
      { data: '2026-12-14', carga: 8, reps: 18, volume: 144 },
      { data: '2026-12-17', carga: 10, reps: 14, volume: 160 + 120 + 140 },
    ]);
  });
});

describe('tendenciaForca', () => {
  it('precisa de 3 dias de treino e 2 semanas', () => {
    expect(tendenciaForca([])).toBeNull();
    expect(tendenciaForca(semanais([60, 61]))).toBeNull();
    expect(tendenciaForca([ponto('2026-12-01', 60), ponto('2026-12-04', 61), ponto('2026-12-08', 62)])).toBeNull();
    expect(tendenciaForca(semanais([60, 61, 62]))).not.toBeNull();
  });

  it('mede quilos e percentual por semana', () => {
    const t = tendenciaForca(semanais([60, 60.5, 61, 61.5, 62]))!;
    expect(t.kgPorSemana).toBeCloseTo(0.5, 5);
    expect(t.percentualPorSemana).toBeCloseTo((0.5 / 62) * 100, 5);
  });

  it('um erro de digitação não estraga a linha', () => {
    const t = tendenciaForca(semanais([60, 60.5, 61, 615, 62, 62.5, 63]))!;
    expect(t.kgPorSemana).toBeCloseTo(0.5, 1);
  });

  it('mede queda também', () => {
    expect(tendenciaForca(semanais([70, 69, 68, 67]))!.kgPorSemana).toBeCloseTo(-1, 5);
  });

  it('olha só as últimas 12 semanas', () => {
    // 10 semanas subindo rápido no começo do ano, depois 12 parado.
    const antigos = semanais([40, 44, 48, 52, 56, 60, 64, 68, 72, 76], '2026-01-05');
    const recentes = semanais(Array.from({ length: 12 }, () => 76), '2026-09-07');
    expect(tendenciaForca([...antigos, ...recentes])!.kgPorSemana).toBeCloseTo(0, 5);
  });

  it('a confiança cresce com o número de treinos e cai com o ruído', () => {
    expect(tendenciaForca(semanais([60, 61, 62]))!.confianca).toBe('baixa');
    expect(tendenciaForca(semanais([60, 60.5, 61, 61.5]))!.confianca).toBe('media');
    expect(tendenciaForca(semanais([60, 60.5, 61, 61.5, 62, 62.5, 63]))!.confianca).toBe('boa');
    expect(tendenciaForca(semanais([60, 75, 55, 78, 52, 80, 60]))!.confianca).toBe('baixa');
  });
});

describe('projetarForca', () => {
  it('sem tendência não projeta', () => {
    expect(projetarForca(semanais([60, 61]), 12)).toEqual([]);
  });

  it('começa no nível de hoje e vai até a semana pedida', () => {
    const p = projetarForca(semanais([60, 60.5, 61, 61.5, 62]), 12);
    expect(p).toHaveLength(13);
    expect(p[0]).toEqual({ semana: 0, valor: expect.closeTo(62, 5), min: expect.closeTo(62, 5), max: expect.closeTo(62, 5) });
    expect(p.at(-1)!.semana).toBe(12);
  });

  it('o ganho desacelera', () => {
    const v = projetarForca(semanais([60, 60.5, 61, 61.5, 62]), 24).map((x) => x.valor);
    const ganhos = v.slice(1).map((x, i) => x - v[i]!);
    for (let i = 1; i < ganhos.length; i += 1) {
      expect(ganhos[i]!).toBeGreaterThan(0);
      expect(ganhos[i]! / v[i]!).toBeLessThan(ganhos[i - 1]! / v[i - 1]!);
    }
  });

  it('nunca passa de 2,5% por semana, nem no melhor caso', () => {
    const p = projetarForca(semanais([40, 46, 52, 58, 64]), 12);
    for (let i = 1; i < p.length; i += 1) {
      expect(p[i]!.valor / p[i - 1]!.valor).toBeLessThanOrEqual(1.025 + 1e-9);
      expect(p[i]!.max / p[0]!.valor).toBeLessThanOrEqual(1.025 ** i + 1e-9);
    }
  });

  it('o valor fica entre o mínimo e o máximo, e a faixa abre com o tempo', () => {
    const p = projetarForca(semanais([60, 60.2, 60.4, 60.6, 60.8, 61, 61.2]), 12);
    for (const x of p) {
      expect(x.min).toBeLessThanOrEqual(x.valor);
      expect(x.max).toBeGreaterThanOrEqual(x.valor);
    }
    expect(p[12]!.max - p[12]!.min).toBeGreaterThan(p[4]!.max - p[4]!.min);
  });

  it('com menos confiança a faixa é mais larga', () => {
    const largura = (n: number) => {
      const p = projetarForca(semanais(Array.from({ length: n }, () => 60)), 8).at(-1)!;
      return p.max - p.min;
    };
    expect(largura(3)).toBeGreaterThan(largura(8));
  });

  it('queda também perde força e nunca vira negativa', () => {
    const p = projetarForca(semanais([90, 70, 50, 30]), 52);
    expect(p.at(-1)!.valor).toBeLessThan(p[0]!.valor);
    expect(p.every((x) => x.min > 0)).toBe(true);
  });
});

const exercicios = {
  'supino-reto': criarExercicio(),
  'puxada-aberta': criarExercicio({
    id: 'puxada-aberta',
    tipoCarga: 'polia',
    musculos: { primarios: ['dorsal', 'redondo'], secundarios: ['biceps', 'trapezio-medio'] },
  }),
} as Record<ExercicioId, Exercicio>;

describe('volumeSemanal', () => {
  const series: Serie[] = [
    criarSerie({ data: '2026-12-21' }),
    criarSerie({ data: '2026-12-27' }), // domingo, ainda é a mesma semana
    criarSerie({ data: '2026-12-28' }), // segunda seguinte
    criarSerie({ data: '2026-12-20' }), // domingo anterior
    criarSerie({ data: '2026-12-21', aquecimento: true }),
    criarSerie({ data: '2026-12-21', exercicio: 'puxada-aberta' }),
  ];

  it('conta 1 para o principal e 0,5 para o secundário, de segunda a domingo', () => {
    const v = volumeSemanal(series, exercicios, '2026-12-21');
    expect(v).toEqual({
      peitoral: 2,
      triceps: 1,
      'deltoide-anterior': 1,
      dorsal: 1,
      redondo: 1,
      biceps: 0.5,
      'trapezio-medio': 0.5,
    });
  });

  it('aceita qualquer dia da semana', () => {
    expect(volumeSemanal(series, exercicios, '2026-12-24')).toEqual(volumeSemanal(series, exercicios, '2026-12-21'));
  });

  it('ignora exercício que não conhece', () => {
    expect(volumeSemanal([criarSerie({ data: '2026-12-21', exercicio: 'stiff' })], exercicios, '2026-12-21')).toEqual({});
  });
});

describe('volumePorGrupo', () => {
  it('uma série que pega dois músculos do mesmo grupo conta uma vez', () => {
    const grupos = volumePorGrupo({ dorsal: 14, redondo: 7, 'trapezio-medio': 9, biceps: 3, braquial: 1.5 });
    expect(grupos.costas).toBe(14);
    expect(grupos.biceps).toBe(3);
  });

  it('devolve todos os grupos, com zero onde não houve treino', () => {
    const grupos = volumePorGrupo({});
    expect(Object.keys(grupos).sort()).toEqual(Object.keys(FAIXA_VOLUME).sort());
    expect(Object.values(grupos).every((v) => v === 0)).toBe(true);
  });

  it('as faixas fazem sentido', () => {
    for (const { min, max } of Object.values(FAIXA_VOLUME)) {
      expect(min).toBeGreaterThan(0);
      expect(max).toBeGreaterThan(min);
    }
  });
});

describe('nivelDeForca', () => {
  it('sobe de nome conforme a proporção do peso do corpo', () => {
    const nome = (e1rm: number) => nivelDeForca('supino-reto', e1rm, 70)?.nome;
    expect(nome(40)).toBe('Recruta');
    expect(nome(48)).toBe('Aprendiz');
    expect(nome(65)).toBe('Guerreiro');
    expect(nome(86)).toBe('Berserker');
    expect(nome(111)).toBe('Einherjar');
    expect(nome(137)).toBe('Digno do Mjölnir');
  });

  it('diz o próximo nível em quilos e quanto do caminho já foi', () => {
    const n = nivelDeForca('supino-reto', 55, 70)!;
    expect(n.indice).toBe(1);
    expect(n.proximo!.nome).toBe('Guerreiro');
    expect(n.proximo!.kg).toBeGreaterThan(60);
    expect(n.proximo!.kg).toBeLessThan(66);
    expect(n.fracao).toBeGreaterThan(0.4);
    expect(n.fracao).toBeLessThan(0.6);
    // Chegar exatamente no alvo troca de nível.
    expect(nivelDeForca('supino-reto', n.proximo!.kg, 70)!.indice).toBe(2);
  });

  it('no topo não há próximo', () => {
    expect(nivelDeForca('agachamento', 300, 70)).toEqual({ indice: 5, nome: 'Digno do Mjölnir', proximo: null, fracao: 1 });
  });

  it('na barra fixa o 1RM já vem com o corpo somado', () => {
    // 6 repetições só com o corpo, 70 kg: 84 kg no total.
    expect(nivelDeForca('barra-fixa', 84, 70)!.nome).toBe('Guerreiro');
  });

  it('só responde para os seis exercícios com referência', () => {
    for (const id of ['supino-reto', 'agachamento', 'levantamento-terra', 'desenvolvimento-halteres', 'remada-curvada', 'barra-fixa'] as const) {
      expect(nivelDeForca(id, 60, 70)).not.toBeNull();
    }
    expect(nivelDeForca('elevacao-lateral', 20, 70)).toBeNull();
    expect(nivelDeForca('leg-press', 200, 70)).toBeNull();
  });

  it('sem número válido não responde', () => {
    expect(nivelDeForca('supino-reto', 0, 70)).toBeNull();
    expect(nivelDeForca('supino-reto', 60, 0)).toBeNull();
    expect(nivelDeForca('supino-reto', Number.NaN, 70)).toBeNull();
  });
});

describe('recordes', () => {
  const antes = [
    criarSerie({ data: '2026-12-07', carga: 60, reps: 7 }),
    criarSerie({ data: '2026-12-14', carga: 60, reps: 8 }),
    criarSerie({ data: '2026-12-14', carga: 50, reps: 12 }),
  ];

  it('primeira vez não é recorde', () => {
    expect(recordes([criarSerie({ carga: 100, reps: 5 })], [])).toEqual([]);
    expect(recordes([criarSerie({ exercicio: 'stiff', carga: 100, reps: 5 })], antes)).toEqual([]);
  });

  it('acha recorde de carga e de 1RM', () => {
    const r = recordes([criarSerie({ carga: 65, reps: 7 })], antes);
    expect(r).toContainEqual({ exercicio: 'supino-reto', tipo: 'carga', valor: 65, antes: 60 });
    expect(r).toContainEqual({ exercicio: 'supino-reto', tipo: '1rm', valor: expect.closeTo(80.2, 1), antes: expect.closeTo(76, 1) });
  });

  it('acha recorde de repetições com a mesma carga', () => {
    const r = recordes([criarSerie({ carga: 60, reps: 9 })], antes);
    expect(r).toContainEqual({ exercicio: 'supino-reto', tipo: 'reps', valor: 9, antes: 8 });
    expect(r.some((x) => x.tipo === 'carga')).toBe(false);
  });

  it('mais repetições com carga menor que a já feita não engana', () => {
    // 50 kg por 8 não é recorde: ele já fez 60 por 8.
    expect(recordes([criarSerie({ carga: 50, reps: 8 })], antes)).toEqual([]);
    // 55 kg é carga nova, mas 60 por 8 já é melhor.
    expect(recordes([criarSerie({ carga: 55, reps: 8 })], antes)).toEqual([]);
  });

  it('igualar não é bater, e aquecimento não conta', () => {
    expect(recordes([criarSerie({ carga: 60, reps: 8 })], antes)).toEqual([]);
    expect(recordes([criarSerie({ carga: 100, reps: 8, aquecimento: true })], antes)).toEqual([]);
  });

  it('com o peso do corpo vale o recorde de repetições', () => {
    const r = recordes(
      [criarSerie({ exercicio: 'barra-fixa', carga: 0, reps: 8 })],
      [criarSerie({ exercicio: 'barra-fixa', carga: 0, reps: 6 })],
    );
    expect(r).toEqual([{ exercicio: 'barra-fixa', tipo: 'reps', valor: 8, antes: 6 }]);
  });

  it('um recorde por tipo, mesmo com várias séries', () => {
    const r = recordes([criarSerie({ carga: 62.5, reps: 8 }), criarSerie({ carga: 65, reps: 8 })], antes);
    expect(r.filter((x) => x.tipo === 'carga')).toEqual([{ exercicio: 'supino-reto', tipo: 'carga', valor: 65, antes: 60 }]);
    expect(r.filter((x) => x.tipo === '1rm')).toHaveLength(1);
  });
});

describe('estimarDuracao', () => {
  const treino: Treino = {
    id: 'superior-a',
    nome: 'Superior A',
    diaSemana: 1,
    foco: '',
    itens: [criarItem('supino-reto', 4, 6, 8), criarItem('puxada-aberta', 3, 8, 12)],
  };

  it('dá minutos inteiros e plausíveis', () => {
    const min = estimarDuracao(treino, exercicios, {});
    expect(Number.isInteger(min)).toBe(true);
    expect(min).toBeGreaterThan(20);
    expect(min).toBeLessThan(45);
  });

  it('conta séries leves só no primeiro exercício pesado', () => {
    const tudoPesado = { 'supino-reto': criarExercicio(), 'puxada-aberta': criarExercicio({ id: 'puxada-aberta' }) };
    const soOPrimeiro = { ...tudoPesado, 'puxada-aberta': criarExercicio({ id: 'puxada-aberta', pesado: false }) };
    const nenhum = { ...soOPrimeiro, 'supino-reto': criarExercicio({ pesado: false }) };
    expect(estimarDuracao(treino, tudoPesado, {})).toBe(estimarDuracao(treino, soOPrimeiro, {}));
    expect(estimarDuracao(treino, tudoPesado, {})).toBeGreaterThan(estimarDuracao(treino, nenhum, {}));
  });

  it('descanso maior alonga o treino', () => {
    const curto = estimarDuracao(treino, exercicios, { 'supino-reto': 60 });
    const longo = estimarDuracao(treino, exercicios, { 'supino-reto': 240 });
    expect(longo - curto).toBe(12); // 4 séries × 3 minutos
  });

  it('exercício de um lado por vez dobra o tempo da série', () => {
    const umLado = { ...exercicios, 'supino-reto': criarExercicio({ unilateral: true }) };
    expect(estimarDuracao(treino, umLado, {})).toBeGreaterThan(estimarDuracao(treino, exercicios, {}));
  });

  it('não quebra com exercício sem ficha nem com treino vazio', () => {
    expect(estimarDuracao({ ...treino, itens: [criarItem('prancha', 3, 30, 60, 'segundos')] }, {}, {})).toBeGreaterThan(0);
    expect(estimarDuracao({ ...treino, itens: [] }, exercicios, {})).toBe(0);
  });
});
