import type { ItemRefeicao, Refeicao, RefeicaoId } from '../dominio/tipos.ts';

const item = (alimento: string, quantidade: number): ItemRefeicao => ({ alimento, quantidade });

/** Cardápio pedido pelo usuário: 2.905 kcal e 153 g de proteína. Arroz, feijão e carnes já prontos. */
export const CARDAPIO_PADRAO: Refeicao[] = [
  {
    id: 'cafe',
    nome: 'Café da manhã',
    horario: '07:00',
    itens: [item('ovo', 100), item('pao-frances', 100), item('banana', 75), item('leite-integral', 200)],
  },
  {
    id: 'almoco',
    nome: 'Almoço',
    horario: '12:30',
    itens: [item('arroz-branco', 250), item('feijao-carioca', 150), item('frango-grelhado', 90), item('salada', 100), item('azeite', 13)],
  },
  {
    id: 'lanche',
    nome: 'Lanche: vitamina',
    horario: '16:00',
    itens: [item('leite-integral', 300), item('banana', 75), item('aveia', 40), item('pasta-amendoim', 30)],
  },
  {
    id: 'jantar',
    nome: 'Jantar',
    horario: '19:30',
    itens: [item('arroz-branco', 200), item('feijao-carioca', 100), item('patinho', 90), item('salada', 100), item('azeite', 13)],
  },
  {
    id: 'ceia',
    nome: 'Ceia',
    horario: '22:00',
    itens: [item('iogurte-natural', 170), item('aveia', 30), item('castanha-caju', 20)],
  },
];

export interface MudancaCardapio {
  refeicao: RefeicaoId;
  alimento: string;
  /** g ou ml somados. Negativo tira. */
  delta: number;
}

export interface AjustePronto {
  delta: 200 | -150;
  nome: string;
  mudancas: MudancaCardapio[];
}

const muda = (refeicao: RefeicaoId, alimento: string, delta: number): MudancaCardapio => ({ refeicao, alimento, delta });

/** Jeitos de somar ou tirar calorias usando só o que já está no cardápio. */
export const AJUSTES_PRONTOS: AjustePronto[] = [
  { delta: 200, nome: 'Mais arroz no almoço e no jantar', mudancas: [muda('almoco', 'arroz-branco', 80), muda('jantar', 'arroz-branco', 80)] },
  {
    delta: 200,
    nome: 'Vitamina mais forte',
    mudancas: [muda('lanche', 'leite-integral', 100), muda('lanche', 'aveia', 10), muda('lanche', 'pasta-amendoim', 15)],
  },
  { delta: 200, nome: 'Mais um pão e mais leite no café', mudancas: [muda('cafe', 'pao-frances', 50), muda('cafe', 'leite-integral', 100)] },
  { delta: 200, nome: 'Ceia maior', mudancas: [muda('ceia', 'aveia', 20), muda('ceia', 'castanha-caju', 20)] },
  { delta: -150, nome: 'Menos arroz no almoço e no jantar', mudancas: [muda('almoco', 'arroz-branco', -60), muda('jantar', 'arroz-branco', -60)] },
  { delta: -150, nome: 'Um pão a menos no café', mudancas: [muda('cafe', 'pao-frances', -50)] },
  { delta: -150, nome: 'Vitamina mais leve', mudancas: [muda('lanche', 'aveia', -15), muda('lanche', 'pasta-amendoim', -15)] },
];
