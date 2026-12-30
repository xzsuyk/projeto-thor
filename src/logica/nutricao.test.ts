import { describe, expect, it } from 'vitest';
import type { DiaAlimentar, Preferencias, Refeicao } from '../dominio/tipos.ts';
import {
  AJUSTES_PRONTOS,
  ALIMENTOS,
  CARDAPIO_PADRAO,
  ajustesPara,
  alimentoPorId,
  aplicarMudancas,
  avaliarWhey,
  criarDia,
  descreverQuantidade,
  equivalente,
  listaDeCompras,
  opcoesDeTroca,
  somar,
  totaisDoDia,
  valores,
} from './nutricao.ts';

const a = alimentoPorId;
const prefs = { cardapio: CARDAPIO_PADRAO, metaKcal: 2900, metaProteina: 145 } as Preferencias;
const diaNovo = (): DiaAlimentar => criarDia('2026-12-23', prefs);

describe('valores e somar', () => {
  it('escala os valores de 100 g', () => {
    expect(valores(a('arroz-branco'), 250)).toEqual({ kcal: 320, proteina: 6.25, carbo: 70.25, gordura: 0.5 });
    expect(valores(a('arroz-branco'), 0)).toEqual({ kcal: 0, proteina: 0, carbo: 0, gordura: 0 });
  });

  it('soma vários itens sem ruído de ponto flutuante', () => {
    const t = somar([
      { alimento: 'arroz-branco', quantidade: 100 },
      { alimento: 'feijao-carioca', quantidade: 100 },
      { alimento: 'amendoim', quantidade: 15 },
    ]);
    expect(t).toEqual({ kcal: 294.9, proteina: 10.68, carbo: 44.51, gordura: 8.8 });
    expect(somar([])).toEqual({ kcal: 0, proteina: 0, carbo: 0, gordura: 0 });
  });
});

describe('criarDia', () => {
  it('copia o cardápio e as metas do momento, com nada marcado', () => {
    const dia = criarDia('2026-12-23', { ...prefs, metaKcal: 3100, metaProteina: 150 });
    expect(dia.data).toBe('2026-12-23');
    expect(dia.metaKcal).toBe(3100);
    expect(dia.metaProteina).toBe(150);
    expect(dia.creatina).toBe(0);
    expect(dia.refeicoes.map((r) => r.id)).toEqual(['cafe', 'almoco', 'lanche', 'jantar', 'ceia']);
    expect(dia.refeicoes.flatMap((r) => r.itens).every((i) => !i.feito)).toBe(true);
  });

  it('as chaves são únicas no dia e iguais a cada chamada', () => {
    const chaves = diaNovo().refeicoes.flatMap((r) => r.itens.map((i) => i.chave));
    expect(new Set(chaves).size).toBe(chaves.length);
    expect(diaNovo().refeicoes.flatMap((r) => r.itens.map((i) => i.chave))).toEqual(chaves);
  });

  it('mexer no dia não mexe no cardápio', () => {
    const dia = diaNovo();
    dia.refeicoes[0]!.itens[0]!.quantidade = 999;
    expect(CARDAPIO_PADRAO[0]!.itens[0]!.quantidade).toBe(100);
  });
});

describe('totaisDoDia', () => {
  it('separa o que foi comido do previsto', () => {
    const dia = diaNovo();
    expect(totaisDoDia(dia).feito.kcal).toBe(0);
    const previsto = totaisDoDia(dia).previsto;
    dia.refeicoes[0]!.itens.forEach((i) => (i.feito = true));
    const t = totaisDoDia(dia);
    expect(t.feito).toEqual(somar(CARDAPIO_PADRAO[0]!.itens));
    expect(t.previsto).toEqual(previsto); // marcar não muda o total do dia
  });

  it('item extra entra nos dois quando foi comido', () => {
    const dia = diaNovo();
    const antes = totaisDoDia(dia);
    dia.refeicoes[2]!.itens.push({ chave: 'extra-1', alimento: 'whey', quantidade: 30, feito: true, extra: true });
    const depois = totaisDoDia(dia);
    expect(depois.feito.proteina - antes.feito.proteina).toBeCloseTo(23.43, 2);
    expect(depois.previsto.proteina - antes.previsto.proteina).toBeCloseTo(23.43, 2);
  });
});

describe('equivalente', () => {
  it('mantém as calorias', () => {
    // 250 g de arroz = 320 kcal
    expect(equivalente(a('arroz-branco'), 250, a('macarrao'))).toBe(200); // 316 kcal
    expect(equivalente(a('arroz-branco'), 250, a('batata-doce'))).toBe(420);
    expect(equivalente(a('feijao-carioca'), 150, a('lentilha'))).toBe(120);
  });

  it('mantém a proteína quando o alimento é fonte de proteína', () => {
    // 90 g de frango = 28,8 g de proteína
    expect(equivalente(a('frango-grelhado'), 90, a('tilapia'))).toBe(110);
    expect(equivalente(a('patinho'), 90, a('frango-grelhado'))).toBe(100);
  });

  it('ovo sai inteiro; pão e fruta podem ser pela metade', () => {
    expect(equivalente(a('frango-grelhado'), 90, a('ovo'))).toBe(200); // 4 ovos
    expect(equivalente(a('pao-frances'), 100, a('pao-de-forma'))).toBe(112.5); // 4 fatias e meia
    expect(equivalente(a('banana'), 75, a('maca'))).toBe(150); // 1 maçã
  });

  it('abaixo de 100 g arredonda de 5 em 5', () => {
    expect(equivalente(a('castanha-caju'), 20, a('amendoim'))).toBe(20);
    expect(equivalente(a('aveia'), 40, a('flocos-de-milho'))).toBe(45);
  });

  it('nunca devolve zero', () => {
    expect(equivalente(a('tomate'), 10, a('pasta-amendoim'))).toBeGreaterThan(0);
    expect(equivalente(a('alface'), 5, a('ovo'))).toBe(50);
  });

  it('trocar por ele mesmo não muda nada', () => {
    expect(equivalente(a('arroz-branco'), 233, a('arroz-branco'))).toBe(233);
  });

  it('alimento quase sem proteína cai para a conta de calorias', () => {
    const q = equivalente(a('ovo'), 100, a('banana'));
    expect(q).toBeLessThan(300);
  });

  it('todas as trocas oferecidas dão porção que cabe num prato e calorias ou proteína parecidas', () => {
    for (const item of CARDAPIO_PADRAO.flatMap((r) => r.itens)) {
      const de = a(item.alimento);
      for (const para of opcoesDeTroca(de)) {
        const q = equivalente(de, item.quantidade, para);
        const nome = `${item.quantidade} de ${de.id} → ${q} de ${para.id}`;
        expect(q, nome).toBeGreaterThan(0);
        expect(q, nome).toBeLessThanOrEqual(650);
        const base = de.equivalePor;
        const antes = (de.por100[base] * item.quantidade) / 100;
        const depois = (para.por100[base] * q) / 100;
        const folga = base === 'kcal' ? 40 : 4.5;
        expect(Math.abs(antes - depois), nome).toBeLessThanOrEqual(folga);
      }
    }
  });
});

describe('opcoesDeTroca', () => {
  it('todo alimento do cardápio tem pelo menos 3 trocas', () => {
    for (const id of new Set(CARDAPIO_PADRAO.flatMap((r) => r.itens.map((i) => i.alimento)))) {
      expect(opcoesDeTroca(a(id)).length, id).toBeGreaterThanOrEqual(3);
    }
  });

  it('não oferece o próprio alimento nem repete', () => {
    for (const alimento of ALIMENTOS) {
      const ids = opcoesDeTroca(alimento).map((o) => o.id);
      expect(ids).not.toContain(alimento.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('faz sentido para cada refeição', () => {
    const ids = (id: string) => opcoesDeTroca(a(id)).map((o) => o.id);
    expect(ids('arroz-branco')).toEqual(expect.arrayContaining(['arroz-integral', 'macarrao', 'batata', 'batata-doce', 'mandioca', 'cuscuz']));
    expect(ids('arroz-branco')).not.toContain('aveia');
    expect(ids('pao-frances')).toEqual(expect.arrayContaining(['pao-de-forma', 'pao-integral', 'tapioca', 'cuscuz']));
    expect(ids('frango-grelhado')).toEqual(expect.arrayContaining(['patinho', 'tilapia', 'atum', 'sardinha', 'lombo-suino', 'ovo']));
    expect(ids('ovo').slice(0, 4)).toEqual(['clara', 'queijo-minas', 'mucarela', 'ricota']); // o do café vem antes do prato principal
    expect(ids('leite-integral')).toEqual(expect.arrayContaining(['leite-desnatado', 'iogurte-natural']));
    expect(ids('salada')).toEqual(expect.arrayContaining(['brocolis', 'cenoura']));
  });
});

describe('descreverQuantidade', () => {
  it('escreve a medida caseira com o peso', () => {
    expect(descreverQuantidade(a('ovo'), 100)).toBe('2 unidades (100 g)');
    expect(descreverQuantidade(a('ovo'), 50)).toBe('1 unidade (50 g)');
    expect(descreverQuantidade(a('pasta-amendoim'), 30)).toBe('2 colheres de sopa (30 g)');
    expect(descreverQuantidade(a('iogurte-natural'), 170)).toBe('1 pote (170 g)');
  });

  it('óleo e azeite só com a colher', () => {
    expect(descreverQuantidade(a('azeite'), 13)).toBe('1 colher de sopa');
    expect(descreverQuantidade(a('azeite'), 26)).toBe('2 colheres de sopa');
  });

  it('metades no gênero certo', () => {
    expect(descreverQuantidade(a('pao-frances'), 25)).toBe('meia unidade (25 g)');
    expect(descreverQuantidade(a('pao-frances'), 75)).toBe('1 unidade e meia (75 g)');
    expect(descreverQuantidade(a('pao-de-forma'), 112.5)).toBe('4 fatias e meia (112,5 g)');
    expect(descreverQuantidade(a('iogurte-natural'), 85)).toBe('meio pote (85 g)');
    expect(descreverQuantidade(a('iogurte-natural'), 255)).toBe('1 pote e meio (255 g)');
  });

  it('líquido em ml e o resto em gramas', () => {
    expect(descreverQuantidade(a('leite-integral'), 200)).toBe('200 ml');
    expect(descreverQuantidade(a('arroz-branco'), 250)).toBe('250 g');
    expect(descreverQuantidade(a('pao-frances'), 80)).toBe('80 g'); // não fecha meia unidade
  });
});

describe('avaliarWhey', () => {
  it('o cardápio padrão dispensa whey', () => {
    const w = avaliarWhey(diaNovo());
    expect(w).toMatchObject({ precisa: false, falta: 0, gramas: 0 });
    expect(w.mensagem).toContain('153 g');
  });

  it('avisa quando faltam 10 g ou mais, com a dose que cobre', () => {
    const dia = diaNovo();
    dia.refeicoes[1]!.itens = dia.refeicoes[1]!.itens.filter((i) => i.alimento !== 'frango-grelhado'); // −28,8 g
    const w = avaliarWhey(dia);
    expect(w.precisa).toBe(true);
    expect(w.falta).toBeCloseTo(20.5, 1);
    expect(w.gramas).toBe(30);
    expect(valores(a('whey'), w.gramas).proteina).toBeGreaterThanOrEqual(w.falta);
    expect(w.mensagem).toContain('30 g de whey');
  });

  it('menos de 10 g de falta não é motivo para suplemento', () => {
    const dia = { ...diaNovo(), metaProteina: 160 };
    const w = avaliarWhey(dia);
    expect(w.precisa).toBe(false);
    expect(w.falta).toBeCloseTo(6.7, 1);
    expect(w.gramas).toBe(0);
  });

  it('10 g exatos já avisam', () => {
    const dia = diaNovo();
    const previsto = totaisDoDia(dia).previsto.proteina;
    expect(avaliarWhey({ ...dia, metaProteina: previsto + 10 }).precisa).toBe(true);
    expect(avaliarWhey({ ...dia, metaProteina: previsto + 9.9 }).precisa).toBe(false);
  });
});

describe('aplicarMudancas', () => {
  it('soma e tira gramas sem mexer no cardápio original', () => {
    const novo = aplicarMudancas(CARDAPIO_PADRAO, [
      { refeicao: 'almoco', alimento: 'arroz-branco', delta: 80 },
      { refeicao: 'jantar', alimento: 'arroz-branco', delta: -60 },
    ]);
    const arroz = (c: Refeicao[], r: string) => c.find((x) => x.id === r)!.itens.find((i) => i.alimento === 'arroz-branco')!.quantidade;
    expect(arroz(novo, 'almoco')).toBe(330);
    expect(arroz(novo, 'jantar')).toBe(140);
    expect(arroz(CARDAPIO_PADRAO, 'almoco')).toBe(250);
  });

  it('tirar tudo remove o item; somar o que não existe acrescenta', () => {
    const novo = aplicarMudancas(CARDAPIO_PADRAO, [
      { refeicao: 'ceia', alimento: 'castanha-caju', delta: -20 },
      { refeicao: 'ceia', alimento: 'banana', delta: 75 },
      { refeicao: 'ceia', alimento: 'patinho', delta: -50 },
    ]);
    expect(novo.find((r) => r.id === 'ceia')!.itens).toEqual([
      { alimento: 'iogurte-natural', quantidade: 170 },
      { alimento: 'aveia', quantidade: 30 },
      { alimento: 'banana', quantidade: 75 },
    ]);
  });
});

describe('ajustesPara', () => {
  it('no cardápio padrão todas as opções servem', () => {
    expect(ajustesPara(200, CARDAPIO_PADRAO)).toEqual(AJUSTES_PRONTOS.filter((x) => x.delta === 200));
    expect(ajustesPara(-150, CARDAPIO_PADRAO)).toEqual(AJUSTES_PRONTOS.filter((x) => x.delta === -150));
  });

  it('esconde a opção que depende de um alimento já trocado', () => {
    const semArroz = CARDAPIO_PADRAO.map((r) => ({ ...r, itens: r.itens.filter((i) => i.alimento !== 'arroz-branco') }));
    const nomes = ajustesPara(200, semArroz);
    expect(nomes.length).toBeGreaterThan(0);
    expect(nomes.every((x) => x.mudancas.every((m) => m.alimento !== 'arroz-branco'))).toBe(true);
  });
});

describe('listaDeCompras', () => {
  const lista = listaDeCompras(CARDAPIO_PADRAO, 7);
  const item = (alimento: string) => lista.find((x) => x.alimento === alimento)!;

  it('junta o mesmo alimento de refeições diferentes', () => {
    expect(new Set(lista.map((x) => x.alimento)).size).toBe(lista.length);
    expect(item('leite-integral')).toMatchObject({ quantidade: 3500, unidade: 'ml', texto: '3,5 litros' });
    expect(item('aveia')).toMatchObject({ quantidade: 490, unidade: 'g', texto: '490 g' });
  });

  it('converte cozido em cru', () => {
    // 450 g de arroz cozido por dia × 7 × 0,36 = 1.134 g, arredondado para cima
    expect(item('arroz-branco')).toMatchObject({ nome: 'Arroz branco cru', quantidade: 1150, texto: '1,15 kg' });
    expect(item('frango-grelhado').quantidade).toBeGreaterThan(90 * 7);
  });

  it('conta em unidades o que se compra por unidade', () => {
    expect(item('ovo')).toMatchObject({ quantidade: 14, unidade: 'un', texto: '14 unidades' });
    expect(item('pao-frances')).toMatchObject({ quantidade: 14, unidade: 'un' });
    expect(item('banana')).toMatchObject({ quantidade: 14, unidade: 'un' });
    expect(listaDeCompras([{ ...CARDAPIO_PADRAO[0]!, itens: [{ alimento: 'ovo', quantidade: 50 }] }], 1)[0]!.texto).toBe('1 unidade');
  });

  it('soma em uma linha só o que sai do mesmo produto', () => {
    const itens = [
      { alimento: 'frango-grelhado', quantidade: 100 },
      { alimento: 'frango-desfiado', quantidade: 100 },
      { alimento: 'ovo', quantidade: 100 },
      { alimento: 'clara', quantidade: 66 },
    ];
    const juntos = listaDeCompras([{ ...CARDAPIO_PADRAO[0]!, itens }], 1);
    expect(juntos.map((x) => [x.nome, x.quantidade])).toEqual([
      ['Peito de frango cru, sem pele', 300],
      ['Ovos', 4],
    ]);
  });

  it('iogurte em potes e azeite em ml, como na embalagem', () => {
    expect(item('iogurte-natural')).toMatchObject({ quantidade: 7, unidade: 'un', texto: '7 potes de 170 g' });
    expect(item('azeite')).toMatchObject({ quantidade: 190, unidade: 'ml', texto: '190 ml' });
  });

  it('nunca falta comida: arredonda para cima', () => {
    for (const dias of [1, 3, 7, 30]) {
      for (const x of listaDeCompras(CARDAPIO_PADRAO, dias)) {
        const alimento = a(x.alimento);
        const servido = CARDAPIO_PADRAO.flatMap((r) => r.itens).filter((i) => i.alimento === x.alimento).reduce((s, i) => s + i.quantidade, 0) * dias;
        const comprado = x.unidade === 'un' ? x.quantidade * alimento.medida!.gramas : x.quantidade / (alimento.compra?.fator ?? 1);
        expect(comprado + 1e-6, x.alimento).toBeGreaterThanOrEqual(servido);
      }
    }
  });

  it('zero dias ou cardápio vazio não listam nada', () => {
    expect(listaDeCompras(CARDAPIO_PADRAO, 0)).toEqual([]);
    expect(listaDeCompras([], 7)).toEqual([]);
  });
});
