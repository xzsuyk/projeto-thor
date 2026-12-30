import { describe, expect, it } from 'vitest';
import { EXERCICIOS_ALTERNATIVOS, EXERCICIOS_PRINCIPAIS } from '../../dominio/ids.ts';
import type { ExercicioId, ItemTreino, TipoAlternativa, TipoCarga, TreinoId } from '../../dominio/tipos.ts';
import { TREINOS } from '../treinos.ts';
import { ALTERNATIVAS, EXERCICIOS } from './index.ts';

const IDS: ExercicioId[] = [...EXERCICIOS_PRINCIPAIS, ...EXERCICIOS_ALTERNATIVOS];
const NO_SMITH = (id: ExercicioId): boolean => EXERCICIOS[id].equipamentos.includes('smith');

describe('fichas dos exercícios', () => {
  it('são 23 do plano e 56 alternativas, sem sobra nem falta', () => {
    expect(EXERCICIOS_PRINCIPAIS).toHaveLength(23);
    expect(EXERCICIOS_ALTERNATIVOS).toHaveLength(56);
    expect(Object.keys(EXERCICIOS).sort()).toEqual([...IDS].sort());
  });

  it.each(IDS)('%s está completo', (id) => {
    const ex = EXERCICIOS[id];
    expect(ex.id).toBe(id);
    expect(ex.erros).toHaveLength(3);
    expect(ex.passos.length).toBeGreaterThan(0);
    expect(ex.ajuste.length).toBeGreaterThan(0);
    expect(ex.equipamentos.length).toBeGreaterThan(0);
    expect(ex.musculos.primarios.length).toBeGreaterThan(0);
    const textos = [
      ex.nome,
      ex.nomeCurto,
      ...ex.outrosNomes,
      ...ex.ajuste,
      ...ex.passos,
      ex.respiracao,
      ...ex.erros.flatMap((e) => [e.erro, e.correcao]),
      ex.dica,
      ex.comoAnotarCarga,
    ];
    for (const t of textos) {
      expect(t.trim()).not.toBe('');
      expect(t).not.toMatch(/[—–]|TODO|undefined/);
    }
  });

  it.each(IDS)('%s descansa dentro da regra', (id) => {
    const { pesado, descanso } = EXERCICIOS[id];
    expect([descanso.min, descanso.max]).toEqual(pesado ? [120, 180] : [60, 90]);
    expect(descanso.padrao).toBeGreaterThanOrEqual(descanso.min);
    expect(descanso.padrao).toBeLessThanOrEqual(descanso.max);
  });

  it.each(IDS)('%s não repete músculo nem equipamento', (id) => {
    const { musculos, equipamentos } = EXERCICIOS[id];
    const todos = [...musculos.primarios, ...musculos.secundarios];
    expect(new Set(todos).size).toBe(todos.length);
    expect(new Set(equipamentos).size).toBe(equipamentos.length);
  });

  it('nome não se repete, para a busca não confundir', () => {
    const nomes = IDS.map((id) => EXERCICIOS[id].nome);
    expect(new Set(nomes).size).toBe(nomes.length);
  });
});

describe('alternativas', () => {
  const ACEITA: Record<TipoAlternativa, TipoCarga> = { maquina: 'maquina', halter: 'halter', polia: 'polia' };

  it.each([...EXERCICIOS_PRINCIPAIS])('%s tem máquina, halter e polia, cada uma no grupo certo', (id) => {
    const alternativas = ALTERNATIVAS[id];
    expect(alternativas).toBeDefined();
    for (const tipo of ['maquina', 'halter', 'polia'] as const) {
      expect(alternativas![tipo].length).toBeGreaterThan(0);
      for (const outra of alternativas![tipo]) {
        expect(outra).not.toBe(id);
        const ex = EXERCICIOS[outra];
        expect(ex, outra).toBeDefined();
        if (tipo === 'maquina' && ex.tipoCarga === 'barra') expect(NO_SMITH(outra), outra).toBe(true);
        else expect(ex.tipoCarga, outra).toBe(ACEITA[tipo]);
      }
    }
  });

  it('toda alternativa serve para algum exercício do plano', () => {
    const usadas = new Set(Object.values(ALTERNATIVAS).flatMap((a) => [...a.maquina, ...a.halter, ...a.polia]));
    expect(EXERCICIOS_ALTERNATIVOS.filter((id) => !usadas.has(id))).toEqual([]);
  });
});

describe('plano de treino', () => {
  type Linha = [exercicio: ExercicioId, series: number, min: number, max: number | null, extra?: 'segundos' | 'por lado'];
  const PLANO: Record<TreinoId, { nome: string; diaSemana: number; itens: Linha[] }> = {
    'superior-a': {
      nome: 'Superior A',
      diaSemana: 1,
      itens: [
        ['supino-reto', 4, 6, 8],
        ['crucifixo-maquina', 3, 10, 15],
        ['remada-curvada', 4, 6, 8],
        ['puxada-aberta', 3, 8, 12],
        ['desenvolvimento-halteres', 3, 8, 10],
        ['elevacao-lateral', 4, 12, 15],
        ['rosca-direta', 3, 8, 12],
      ],
    },
    'inferior-a': {
      nome: 'Inferior A',
      diaSemana: 2,
      itens: [
        ['agachamento', 4, 6, 8],
        ['stiff', 3, 8, 10],
        ['leg-press', 3, 10, 12],
        ['panturrilha-em-pe', 4, 10, 15],
        ['prancha', 3, 30, 60, 'segundos'],
      ],
    },
    'superior-b': {
      nome: 'Superior B',
      diaSemana: 4,
      itens: [
        ['supino-inclinado-halteres', 4, 8, 10],
        ['barra-fixa', 4, 5, null],
        ['remada-baixa', 3, 8, 12],
        ['elevacao-lateral', 4, 12, 20],
        ['crucifixo-inverso', 3, 12, 15],
        ['encolhimento', 3, 10, 12],
        ['triceps-corda', 3, 10, 12],
        ['rosca-martelo', 3, 8, 12],
      ],
    },
    'inferior-b': {
      nome: 'Inferior B',
      diaSemana: 5,
      itens: [
        ['levantamento-terra', 3, 5, 5],
        ['bulgaro', 3, 8, 10, 'por lado'],
        ['mesa-flexora', 3, 10, 12],
        ['panturrilha-em-pe', 4, 10, 15],
        ['abdominal-polia', 3, 10, 15],
      ],
    },
  };

  const linha = ({ exercicio, series, faixa }: ItemTreino): Linha => {
    const extra = faixa.unidade === 'segundos' ? 'segundos' : faixa.porLado ? 'por lado' : undefined;
    return [exercicio, series, faixa.min, faixa.max, ...(extra ? ([extra] as const) : [])] as Linha;
  };

  it('é exatamente o plano pedido, na mesma ordem', () => {
    const atual = Object.fromEntries(
      TREINOS.map((t) => [t.id, { nome: t.nome, diaSemana: t.diaSemana, itens: t.itens.map(linha) }]),
    );
    expect(TREINOS).toHaveLength(4);
    expect(atual).toEqual(PLANO);
  });

  it('todo exercício do plano aparece em algum treino', () => {
    const usados = new Set(TREINOS.flatMap((t) => t.itens.map((i) => i.exercicio)));
    expect([...usados].sort()).toEqual([...EXERCICIOS_PRINCIPAIS].sort());
  });

  it('as variações escritas no plano existem e mudam de aparelho', () => {
    const opcoes = TREINOS.flatMap((t) => t.itens.flatMap((i) => (i.opcoes ?? []).map((o) => ({ item: i, ...o }))));
    expect(opcoes.map((o) => [o.item.exercicio, o.exercicio, o.seMenosDe])).toEqual([
      ['crucifixo-maquina', 'crossover', undefined],
      ['barra-fixa', 'graviton', 5],
    ]);
    for (const o of opcoes) expect(EXERCICIOS[o.exercicio]).toBeDefined();
  });

  it('a unidade da faixa é a do exercício, e "por lado" só vale para quem é de um lado por vez', () => {
    for (const { exercicio, faixa } of TREINOS.flatMap((t) => t.itens)) {
      expect(faixa.unidade).toBe(EXERCICIOS[exercicio].medida);
      expect(faixa.porLado ?? false).toBe(EXERCICIOS[exercicio].unilateral);
    }
  });
});
