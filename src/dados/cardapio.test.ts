import { describe, expect, it } from 'vitest';
import { somar, valores } from '../logica/nutricao.ts';
import { ALIMENTOS, FAMILIAS_DE_TROCA, alimentoPorId } from './alimentos.ts';
import { AJUSTES_PRONTOS, CARDAPIO_PADRAO } from './cardapio.ts';

const itensDoCardapio = CARDAPIO_PADRAO.flatMap((r) => r.itens);

describe('CARDAPIO_PADRAO', () => {
  it('soma perto de 2.900 kcal e passa de 145 g de proteína', () => {
    const t = somar(itensDoCardapio);
    expect(t.kcal).toBeGreaterThanOrEqual(2800);
    expect(t.kcal).toBeLessThanOrEqual(3050);
    expect(t.proteina).toBeGreaterThanOrEqual(145);
    expect(t.proteina).toBeLessThanOrEqual(160);
    // Valor exato com TACO e USDA, para avisar se alguém mexer num número.
    expect(Math.round(t.kcal)).toBe(2905);
    expect(t.proteina).toBeCloseTo(153.3, 1);
  });

  it('tem as cinco refeições, na ordem e no horário combinados', () => {
    expect(CARDAPIO_PADRAO.map((r) => [r.id, r.horario])).toEqual([
      ['cafe', '07:00'],
      ['almoco', '12:30'],
      ['lanche', '16:00'],
      ['jantar', '19:30'],
      ['ceia', '22:00'],
    ]);
  });

  it('tem exatamente o que foi pedido', () => {
    const de = (id: string) => Object.fromEntries(CARDAPIO_PADRAO.find((r) => r.id === id)!.itens.map((i) => [i.alimento, i.quantidade]));
    expect(de('cafe')).toEqual({ ovo: 100, 'pao-frances': 100, banana: 75, 'leite-integral': 200 });
    expect(de('almoco')).toEqual({ 'arroz-branco': 250, 'feijao-carioca': 150, 'frango-grelhado': 90, salada: 100, azeite: 13 });
    expect(de('lanche')).toEqual({ 'leite-integral': 300, banana: 75, aveia: 40, 'pasta-amendoim': 30 });
    expect(de('jantar')).toEqual({ 'arroz-branco': 200, 'feijao-carioca': 100, patinho: 90, salada: 100, azeite: 13 });
    expect(de('ceia')).toEqual({ 'iogurte-natural': 170, aveia: 30, 'castanha-caju': 20 });
  });
});

describe('ALIMENTOS', () => {
  it('tem de 55 a 70 itens, sem id repetido', () => {
    expect(ALIMENTOS.length).toBeGreaterThanOrEqual(55);
    expect(ALIMENTOS.length).toBeLessThanOrEqual(70);
    expect(new Set(ALIMENTOS.map((a) => a.id)).size).toBe(ALIMENTOS.length);
    expect(new Set(ALIMENTOS.map((a) => a.nome)).size).toBe(ALIMENTOS.length);
  });

  it('todo alimento diz de onde veio o número', () => {
    for (const a of ALIMENTOS) expect(a.fonte, a.id).toMatch(/^(TACO 4ª ed\., nº \d+|USDA FoodData Central, nº \d+)/);
  });

  it('as calorias batem com os nutrientes', () => {
    for (const a of ALIMENTOS) {
      const { kcal, proteina, carbo, gordura } = a.por100;
      const conta = proteina * 4 + carbo * 4 + gordura * 9;
      // Fibra pesa na diferença: verdura e leguminosa têm carboidrato que rende menos.
      expect(Math.abs(conta - kcal), `${a.id}: ${conta.toFixed(0)} x ${kcal}`).toBeLessThanOrEqual(Math.max(14, kcal * 0.16));
    }
  });

  it('nomes de arroz, feijão e carnes deixam claro que o peso é do alimento pronto', () => {
    for (const id of ['arroz-branco', 'arroz-integral', 'feijao-carioca', 'feijao-preto', 'frango-grelhado', 'patinho', 'coxao-mole', 'carne-moida', 'tilapia', 'lombo-suino']) {
      expect(alimentoPorId(id).nome, id).toMatch(/cozid|pront|grelhad|assad/);
    }
  });

  it('id desconhecido não derruba a tela', () => {
    const a = alimentoPorId('nao-existe');
    expect(a.id).toBe('nao-existe');
    expect(valores(a, 100)).toEqual({ kcal: 0, proteina: 0, carbo: 0, gordura: 0 });
  });

  it('as famílias de troca só citam alimentos que existem', () => {
    const ids = new Set(ALIMENTOS.map((a) => a.id));
    for (const id of FAMILIAS_DE_TROCA.flat()) expect(ids.has(id), id).toBe(true);
  });
});

describe('AJUSTES_PRONTOS', () => {
  it('tem pelo menos 3 opções para cada lado', () => {
    expect(AJUSTES_PRONTOS.filter((a) => a.delta === 200).length).toBeGreaterThanOrEqual(3);
    expect(AJUSTES_PRONTOS.filter((a) => a.delta === -150).length).toBeGreaterThanOrEqual(3);
    expect(new Set(AJUSTES_PRONTOS.map((a) => a.nome)).size).toBe(AJUSTES_PRONTOS.length);
  });

  it('cada opção soma perto do prometido', () => {
    for (const a of AJUSTES_PRONTOS) {
      const kcal = a.mudancas.reduce((s, m) => s + valores(alimentoPorId(m.alimento), m.delta).kcal, 0);
      expect(Math.abs(kcal - a.delta), `${a.nome}: ${kcal.toFixed(0)}`).toBeLessThanOrEqual(15);
    }
  });

  it('só mexe em alimentos que já estão naquela refeição, sem zerar nenhum', () => {
    for (const a of AJUSTES_PRONTOS) {
      for (const m of a.mudancas) {
        const item = CARDAPIO_PADRAO.find((r) => r.id === m.refeicao)!.itens.find((i) => i.alimento === m.alimento);
        expect(item, `${a.nome}: ${m.alimento}`).toBeDefined();
        expect(item!.quantidade + m.delta).toBeGreaterThan(0);
      }
    }
  });

  it('reduzir calorias não derruba a proteína abaixo da meta', () => {
    const base = somar(itensDoCardapio).proteina;
    for (const a of AJUSTES_PRONTOS.filter((x) => x.delta === -150)) {
      const proteina = a.mudancas.reduce((s, m) => s + valores(alimentoPorId(m.alimento), m.delta).proteina, 0);
      expect(base + proteina, a.nome).toBeGreaterThanOrEqual(145);
    }
  });
});
