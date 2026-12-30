import { describe, expect, it } from 'vitest';
import type { DiaAlimentar, Preferencias, RegistroPeso, Serie, Sessao } from '../dominio/tipos.ts';
import { diaSemana, somarDias } from './datas.ts';
import { indiceThor } from './desempenho.ts';
import { criarSerie } from './fabricaDeTeste.ts';
import { CARDAPIO_PADRAO, criarDia } from './nutricao.ts';

const HOJE = '2026-12-23'; // quarta-feira, dia de descanso

const prefs = {
  perfil: {
    alturaCm: 181,
    pesoInicial: 67.6,
    dataInicio: '2026-10-05',
    metaMin: 73,
    metaMax: 76,
    prazoMeses: 12,
    ganhoSemanalMin: 0.2,
    ganhoSemanalMax: 0.35,
    academia: '',
  },
  metaKcal: 2900,
  metaProteina: 145,
  cardapio: CARDAPIO_PADRAO,
  ajustes: [],
} as unknown as Preferencias;

const vazio = { hoje: HOJE, sessoes: [], series: [], pesos: [], dias: [], prefs };
const parte = (r: ReturnType<typeof indiceThor>, id: string) => r.partes.find((p) => p.id === id)!;

/** Sessão terminada com uma série de trabalho. */
function treinar(datas: string[], carga: (i: number) => number = () => 60): { sessoes: Sessao[]; series: Serie[] } {
  return {
    sessoes: datas.map((data, i) => ({ id: `s${i}`, treino: 'superior-a', data, inicio: 1, fim: 2, notas: '' })),
    series: datas.map((data, i) => criarSerie({ sessao: `s${i}`, data, carga: carga(i), reps: 8 })),
  };
}

/** Dias de treino do plano (segunda, terça, quinta e sexta) entre duas datas. */
function diasDoPlano(de: string, ate: string): string[] {
  const saida: string[] = [];
  for (let d = de; d <= ate; d = somarDias(d, 1)) if ([1, 2, 4, 5].includes(diaSemana(d))) saida.push(d);
  return saida;
}

const pesando = (kgHoje: number, porSemana: number): RegistroPeso[] =>
  Array.from({ length: 21 }, (_, i) => ({ data: somarDias(HOJE, -i), kg: kgHoje - (i * porSemana) / 7 }));

function comer(data: string, quais: (refeicao: string) => boolean): DiaAlimentar {
  const dia = criarDia(data, prefs);
  for (const r of dia.refeicoes) for (const i of r.itens) i.feito = quais(r.id);
  return dia;
}

describe('indiceThor', () => {
  it('sem nenhum dado não inventa nota', () => {
    const r = indiceThor(vazio);
    expect(r.total).toBeNull();
    expect(r.partes.map((p) => [p.id, p.valor, p.peso])).toEqual([
      ['constancia', null, 35],
      ['forca', null, 30],
      ['peso', null, 20],
      ['alimentacao', null, 15],
    ]);
  });

  it('cada parte explica a conta em uma frase', () => {
    const cheio = indiceThor({ ...vazio, ...treinar(diasDoPlano('2026-11-02', HOJE), (i) => 60 + i / 4), pesos: pesando(70, 0.3), dias: [comer('2026-12-22', () => true)] });
    for (const r of [indiceThor(vazio), cheio]) {
      for (const p of r.partes) {
        expect(p.nome.length).toBeGreaterThan(3);
        expect(p.detalhe, p.id).toMatch(/^[A-ZÀ-Ú].*\.$/);
        expect(p.detalhe.match(/\.(\s|$)/g), p.detalhe).toHaveLength(1);
      }
    }
  });

  it('com tudo em dia chega a 100', () => {
    const r = indiceThor({
      ...vazio,
      ...treinar(diasDoPlano('2026-11-02', HOJE), (i) => 60 + i / 4),
      pesos: pesando(70, 0.3),
      dias: [1, 2, 3].map((n) => comer(somarDias(HOJE, -n), () => true)),
    });
    expect(r.partes.map((p) => p.valor)).toEqual([100, 100, 100, 100]);
    expect(r.total).toBe(100);
    expect(r.partes.map((p) => p.peso)).toEqual([35, 30, 20, 15]);
  });

  describe('peso das partes', () => {
    it('parte sem dado fica fora e o peso dela vai para as outras', () => {
      const r = indiceThor({ ...vazio, pesos: pesando(70, 0.3) });
      expect(parte(r, 'peso')).toMatchObject({ valor: 100, peso: 100 });
      expect(parte(r, 'forca')).toMatchObject({ valor: null, peso: 0 });
      expect(r.total).toBe(100);
    });

    it('a soma dos pesos dá sempre 100', () => {
      const treino = treinar(diasDoPlano('2026-12-01', HOJE));
      const casos = [
        { ...vazio, ...treino },
        { ...vazio, ...treino, pesos: pesando(70, 0.3) },
        { ...vazio, ...treino, dias: [comer('2026-12-22', () => true)] },
        { ...vazio, pesos: pesando(70, 0.3), dias: [comer('2026-12-22', () => true)] },
      ];
      for (const caso of casos) expect(indiceThor(caso).partes.reduce((s, p) => s + p.peso, 0)).toBe(100);
    });

    it('o total é a média ponderada', () => {
      // peso no ritmo (100, vale 20) e alimentação pela metade (vale 15)
      const r = indiceThor({ ...vazio, pesos: pesando(70, 0.3), dias: [comer('2026-12-22', (x) => x === 'almoco' || x === 'jantar')] });
      const comida = parte(r, 'alimentacao').valor!;
      expect(comida).toBeGreaterThan(45);
      expect(comida).toBeLessThan(60);
      expect(r.total).toBe(Math.round((100 * 20 + comida * 15) / 35));
    });
  });

  describe('constância', () => {
    it('compara os treinos feitos com os do plano nas últimas 4 semanas', () => {
      const plano = diasDoPlano('2026-10-05', HOJE);
      const r = indiceThor({ ...vazio, ...treinar(plano.filter((_, i) => i % 2 === 0)) });
      expect(parte(r, 'constancia').valor).toBe(50);
      expect(parte(r, 'constancia').detalhe).toContain('8 dos 16 treinos');
    });

    it('quem começou há pouco não perde ponto pelas semanas de antes', () => {
      const r = indiceThor({ ...vazio, ...treinar(['2026-12-21', '2026-12-22']) });
      expect(parte(r, 'constancia').valor).toBe(100);
      expect(parte(r, 'constancia').detalhe).toContain('2 dos 2 treinos');
    });

    it('o treino de hoje só conta depois de feito', () => {
      const terca = '2026-12-22';
      const antes = indiceThor({ ...vazio, hoje: terca, ...treinar(['2026-12-21']) });
      expect(parte(antes, 'constancia').valor).toBe(100);
      const depois = indiceThor({ ...vazio, hoje: terca, ...treinar(['2026-12-21', terca]) });
      expect(parte(depois, 'constancia').detalhe).toContain('2 dos 2');
    });

    it('treino feito em outro dia da semana também conta, sem passar de 100', () => {
      const r = indiceThor({ ...vazio, ...treinar(['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23']) });
      expect(parte(r, 'constancia').valor).toBe(100);
    });

    it('ignora treino aberto e treino sem nenhuma série', () => {
      const { sessoes, series } = treinar(['2026-12-21', '2026-12-22']);
      const aberta = indiceThor({ ...vazio, sessoes: sessoes.map((s) => ({ ...s, fim: null })), series });
      expect(parte(aberta, 'constancia').valor).toBeNull();
      expect(parte(indiceThor({ ...vazio, sessoes, series: [] }), 'constancia').valor).toBeNull();
      const soAquecimento = series.map((s) => ({ ...s, aquecimento: true }));
      expect(parte(indiceThor({ ...vazio, sessoes, series: soAquecimento }), 'constancia').valor).toBeNull();
    });

    it('parar de treinar leva a zero, não some da conta', () => {
      const r = indiceThor({ ...vazio, ...treinar(['2026-10-05', '2026-10-06']) });
      expect(parte(r, 'constancia').valor).toBe(0);
    });
  });

  describe('força', () => {
    const semanas = Array.from({ length: 8 }, (_, i) => somarDias('2026-11-02', i * 7));

    it('manter a carga vale 50; subir vale mais; cair vale menos', () => {
      const nota = (carga: (i: number) => number) => parte(indiceThor({ ...vazio, ...treinar(semanas, carga) }), 'forca').valor!;
      expect(nota(() => 60)).toBe(50);
      expect(nota((i) => 60 + i * 0.15)).toBeGreaterThan(65);
      expect(nota((i) => 60 + i)).toBe(100);
      expect(nota((i) => 60 - i)).toBe(0);
    });

    it('faz a média entre os exercícios', () => {
      const a = treinar(semanas, () => 60);
      const b = treinar(semanas, (i) => 40 + i).series.map((s) => ({ ...s, exercicio: 'remada-curvada' as const, exercicioPlano: 'remada-curvada' as const }));
      const r = indiceThor({ ...vazio, sessoes: a.sessoes, series: [...a.series, ...b] });
      expect(parte(r, 'forca').valor).toBe(75);
      expect(parte(r, 'forca').detalhe).toContain('2 exercícios');
    });

    it('exercício parado há mais de 4 semanas não entra', () => {
      const antigas = Array.from({ length: 6 }, (_, i) => somarDias('2026-10-05', i * 7)); // último em 09/11
      expect(parte(indiceThor({ ...vazio, ...treinar(antigas) }), 'forca').valor).toBeNull();
    });

    it('barra fixa usa o peso do corpo de cada dia', () => {
      const { sessoes, series } = treinar(semanas, () => 0);
      const barra = series.map((s) => ({ ...s, exercicio: 'barra-fixa' as const, exercicioPlano: 'barra-fixa' as const }));
      const r = indiceThor({ ...vazio, sessoes, series: barra, pesos: semanas.map((data, i) => ({ data, kg: 67 + i })) });
      expect(parte(r, 'forca').valor).toBe(100);
    });
  });

  describe('peso no ritmo', () => {
    const nota = (kg: number, porSemana: number) => parte(indiceThor({ ...vazio, pesos: pesando(kg, porSemana) }), 'peso').valor!;

    it('100 dentro da faixa ideal, menos quanto mais longe dela', () => {
      expect(nota(70, 0.2)).toBe(100);
      expect(nota(70, 0.35)).toBe(100);
      expect(nota(70, 0.1)).toBe(50);
      expect(nota(70, 0)).toBe(0);
      expect(nota(70, -0.3)).toBe(0);
      expect(nota(70, 0.5)).toBeGreaterThan(40);
      expect(nota(70, 0.5)).toBeLessThan(70);
      expect(nota(70, 1)).toBe(0);
    });

    it('na meta vale 100 mesmo com o peso parado', () => {
      expect(nota(74.5, 0)).toBe(100);
      expect(nota(76, 0)).toBe(100);
    });

    it('acima da meta desce aos poucos', () => {
      expect(nota(77, 0)).toBeLessThan(100);
      expect(nota(77, 0)).toBeGreaterThan(nota(78, 0));
      expect(nota(90, 0)).toBe(0);
    });
  });

  describe('alimentação', () => {
    it('olha os 7 dias antes de hoje e só os que têm registro', () => {
      const dias = [
        comer(HOJE, (x) => x === 'cafe'), // o dia de hoje ainda não acabou
        comer('2026-12-22', () => true),
        comer('2026-12-21', () => false), // aberto, mas nada marcado
        comer('2026-12-10', () => false),
      ];
      const r = indiceThor({ ...vazio, dias });
      expect(parte(r, 'alimentacao').valor).toBe(100);
      expect(parte(r, 'alimentacao').detalhe).toContain('1 dia');
    });

    it('comer demais também tira ponto das calorias', () => {
      const dia = comer('2026-12-22', () => true);
      const dobro = { ...dia, refeicoes: dia.refeicoes.map((r) => ({ ...r, itens: r.itens.map((i) => ({ ...i, quantidade: i.quantidade * 2 })) })) };
      expect(parte(indiceThor({ ...vazio, dias: [dobro] }), 'alimentacao').valor).toBe(50); // proteína cheia, calorias zeradas
    });

    it('sem registro na semana fica sem nota', () => {
      expect(parte(indiceThor({ ...vazio, dias: [comer('2026-12-15', () => true)] }), 'alimentacao').valor).toBeNull();
      expect(parte(indiceThor({ ...vazio, dias: [comer('2026-12-16', () => true)] }), 'alimentacao').valor).toBe(100);
    });
  });
});
