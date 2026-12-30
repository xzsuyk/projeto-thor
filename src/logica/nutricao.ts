import { ALIMENTOS, alimentoPorId, FAMILIAS_DE_TROCA } from '../dados/alimentos.ts';
import { AJUSTES_PRONTOS, type AjustePronto, type MudancaCardapio } from '../dados/cardapio.ts';
import type { Alimento, DataISO, DiaAlimentar, ItemRefeicao, Preferencias, Refeicao, Totais } from '../dominio/tipos.ts';
import { arredondar, formatarNumero } from './texto.ts';

export { ALIMENTOS, alimentoPorId } from '../dados/alimentos.ts';
export { AJUSTES_PRONTOS, CARDAPIO_PADRAO } from '../dados/cardapio.ts';
export type { AjustePronto, MudancaCardapio } from '../dados/cardapio.ts';

/** Falta de proteína a partir da qual vale lembrar do whey. */
const FALTA_QUE_PEDE_WHEY = 10;
/** Gramas de pó em uma vez: pouco mais de um medidor. */
const DOSE_MAXIMA = 40;

const NUTRIENTES = ['kcal', 'proteina', 'carbo', 'gordura'] as const;

/** Nutrientes de uma quantidade em g ou ml. */
export function valores(a: Alimento, quantidade: number): Totais {
  return somarPartes([[a, quantidade]]);
}

export function somar(itens: ItemRefeicao[]): Totais {
  return somarPartes(itens.map((i) => [alimentoPorId(i.alimento), i.quantidade]));
}

function somarPartes(partes: [Alimento, number][]): Totais {
  const total: Totais = { kcal: 0, proteina: 0, carbo: 0, gordura: 0 };
  for (const n of NUTRIENTES) total[n] = arredondar(partes.reduce((s, [a, q]) => s + (a.por100[n] * q) / 100, 0), 2);
  return total;
}

/** `feito` = o que já foi marcado. `previsto` = isso mais o que falta marcar. */
export function totaisDoDia(dia: DiaAlimentar): { feito: Totais; previsto: Totais } {
  const itens = dia.refeicoes.flatMap((r) => r.itens);
  return { feito: somar(itens.filter((i) => i.feito)), previsto: somar(itens) };
}

/* ------------------------------------------------------------------ *
 * Trocas
 * ------------------------------------------------------------------ */

/** Quem mede em unidade aceita metade, menos ovo: ninguém guarda meio ovo. */
const passoDaMedida = (a: Alimento): number => (a.grupo === 'ovos' ? 1 : 0.5);

/** Quantidade que dá para servir: unidade inteira ou meia; sem medida, de 5 em 5 g até 100 e depois de 10 em 10. */
function medidaPratica(a: Alimento, quantidade: number): number {
  if (a.medida) {
    const passo = passoDaMedida(a);
    return Math.max(passo, Math.round(quantidade / a.medida.gramas / passo) * passo) * a.medida.gramas;
  }
  const passo = quantidade < 100 ? 5 : 10;
  return Math.max(passo, Math.round(quantidade / passo) * passo);
}

/**
 * Quanto servir de `para` no lugar de `quantidade` de `de`. Mantém as calorias, ou a proteína quando
 * `de` é fonte de proteína (e `para` também tem o bastante para a conta fazer sentido).
 */
export function equivalente(de: Alimento, quantidade: number, para: Alimento): number {
  if (de.id === para.id) return quantidade;
  const base = de.equivalePor === 'proteina' && para.por100.proteina >= 5 ? 'proteina' : 'kcal';
  if (!(para.por100[base] > 0)) return quantidade;
  return medidaPratica(para, (de.por100[base] * quantidade) / para.por100[base]);
}

/** Alimentos que ocupam o mesmo lugar na refeição, na ordem das famílias. */
export function opcoesDeTroca(a: Alimento): Alimento[] {
  const ids = new Set(FAMILIAS_DE_TROCA.filter((f) => f.includes(a.id)).flat());
  ids.delete(a.id);
  return [...ids].map(alimentoPorId);
}

const MASCULINOS = new Set(['pote']);

/** '2 unidades (100 g)', '1 unidade e meia (75 g)', '200 ml', '1 colher de sopa'. */
export function descreverQuantidade(a: Alimento, quantidade: number): string {
  const peso = `${formatarNumero(quantidade, 1)} ${a.unidadeBase}`;
  if (!a.medida) return peso;
  const { nome, plural, gramas } = a.medida;
  const n = quantidade / gramas;
  const meios = Math.round(n * 2);
  if (meios === 0 || Math.abs(n * 2 - meios) > 0.04) return peso;

  const inteiros = Math.floor(meios / 2);
  const meia = MASCULINOS.has(nome) ? 'meio' : 'meia';
  const cheias = `${inteiros} ${inteiros === 1 ? nome : plural}`;
  const medida = meios % 2 === 0 ? cheias : inteiros === 0 ? `${meia} ${nome}` : `${cheias} e ${meia}`;
  return a.grupo === 'gorduras' ? medida : `${medida} (${peso})`;
}

/* ------------------------------------------------------------------ *
 * Dia e cardápio
 * ------------------------------------------------------------------ */

/** Dia novo a partir do cardápio e das metas atuais. As chaves dependem só da refeição e da posição. */
export function criarDia(data: DataISO, prefs: Pick<Preferencias, 'cardapio' | 'metaKcal' | 'metaProteina'>): DiaAlimentar {
  return {
    data,
    refeicoes: prefs.cardapio.map(({ id, nome, horario, itens }) => ({
      id,
      nome,
      horario,
      itens: itens.map((i, n) => ({ alimento: i.alimento, quantidade: i.quantidade, chave: `${id}-${n}`, feito: false })),
    })),
    creatina: 0,
    metaKcal: prefs.metaKcal,
    metaProteina: prefs.metaProteina,
  };
}

/** Whey só entra quando a comida prevista para o dia fica 10 g ou mais abaixo da meta. */
export function avaliarWhey(dia: DiaAlimentar): { precisa: boolean; falta: number; gramas: number; ajuda: string; mensagem: string } {
  const previsto = totaisDoDia(dia).previsto.proteina;
  const falta = Math.max(0, arredondar(dia.metaProteina - previsto, 1));
  if (falta < FALTA_QUE_PEDE_WHEY) {
    const mensagem =
      falta === 0
        ? `O cardápio de hoje soma ${formatarNumero(previsto, 0)} g de proteína. Não precisa de whey.`
        : `Faltam só ${formatarNumero(falta, 0)} g de proteína para a meta. Não precisa de whey.`;
    return { precisa: false, falta, gramas: 0, ajuda: '', mensagem };
  }
  const whey = alimentoPorId('whey');
  const inteira = Math.ceil((falta / whey.por100.proteina) * 20) * 5;
  const gramas = Math.min(inteira, DOSE_MAXIMA);
  const ajuda =
    inteira <= DOSE_MAXIMA
      ? `${gramas} g de whey resolvem`
      : `${gramas} g de whey dão ${formatarNumero(valores(whey, gramas).proteina, 0)} g, e o resto fica para a comida`;
  return {
    precisa: true,
    falta,
    gramas,
    ajuda,
    mensagem: `Faltam ${formatarNumero(falta, 0)} g de proteína para a meta. Se não der para completar com comida, ${ajuda}.`,
  };
}

/** Cardápio novo com as mudanças aplicadas. Item que chega a zero sai; item que não existia entra. */
export function aplicarMudancas(cardapio: Refeicao[], mudancas: MudancaCardapio[]): Refeicao[] {
  return cardapio.map((r) => {
    const itens = r.itens.map((i) => ({ ...i }));
    for (const m of mudancas.filter((x) => x.refeicao === r.id)) {
      const atual = itens.find((i) => i.alimento === m.alimento);
      if (atual) atual.quantidade = arredondar(Math.max(0, atual.quantidade + m.delta), 1);
      else if (m.delta > 0) itens.push({ alimento: m.alimento, quantidade: m.delta });
    }
    return { ...r, itens: itens.filter((i) => i.quantidade > 0) };
  });
}

/** Ajustes prontos que cabem no cardápio de agora, que pode já ter trocas permanentes. */
export function ajustesPara(delta: 200 | -150, cardapio: Refeicao[]): AjustePronto[] {
  return AJUSTES_PRONTOS.filter(
    (a) =>
      a.delta === delta &&
      a.mudancas.every((m) => {
        const item = cardapio.find((r) => r.id === m.refeicao)?.itens.find((i) => i.alimento === m.alimento);
        return item !== undefined && item.quantidade + m.delta > 0;
      }),
  );
}

export interface ItemDeCompra {
  alimento: string;
  nome: string;
  quantidade: number;
  unidade: 'g' | 'ml' | 'un';
  texto: string;
}

const naCompra = (a: Alimento): string => a.compra?.nome ?? a.nome;

/** Medidas que se contam na compra. As outras vão por peso. */
const CONTA_NA_COMPRA = new Set(['unidade', 'pote']);

/** O que comprar para `dias` dias, com arroz, feijão e carnes convertidos para o peso cru. Arredonda para cima. */
export function listaDeCompras(cardapio: Refeicao[], dias: number): ItemDeCompra[] {
  if (!(dias > 0)) return [];
  // Soma pelo que se compra: frango grelhado e desfiado saem do mesmo pacote de frango cru.
  const total = new Map<string, number>();
  for (const { alimento, quantidade } of cardapio.flatMap((r) => r.itens)) {
    const a = alimentoPorId(alimento);
    total.set(naCompra(a), (total.get(naCompra(a)) ?? 0) + quantidade * dias * (a.compra?.fator ?? 1));
  }
  return [...total].map(([nome, somado]) => {
    const a = ALIMENTOS.find((x) => naCompra(x) === nome)!;
    const id = a.id;
    const quantidade = arredondar(somado, 3);
    if (a.medida && CONTA_NA_COMPRA.has(a.medida.nome)) {
      const n = Math.ceil(arredondar(quantidade / a.medida.gramas, 3));
      const contagem = `${n} ${n === 1 ? a.medida.nome : a.medida.plural}`;
      const tamanho = a.medida.nome === 'unidade' ? '' : ` de ${a.medida.gramas} ${a.unidadeBase}`;
      return { alimento: id, nome, quantidade: n, unidade: 'un', texto: contagem + tamanho };
    }
    const passo = quantidade < 500 ? 10 : 50;
    const compra = Math.ceil(arredondar(quantidade / passo, 6)) * passo;
    return { alimento: id, nome, quantidade: compra, unidade: a.unidadeBase, texto: escreverCompra(compra, a.unidadeBase) };
  });
}

function escreverCompra(quantidade: number, unidade: 'g' | 'ml'): string {
  if (quantidade < 1000) return `${formatarNumero(quantidade)} ${unidade}`;
  const milhar = quantidade / 1000;
  return `${formatarNumero(milhar)} ${unidade === 'g' ? 'kg' : milhar < 2 ? 'litro' : 'litros'}`;
}
