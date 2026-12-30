import { arredondar } from './texto.ts';

/**
 * Anilhas de cada lado para chegar ao peso pedido. Conta em gramas inteiros e testa todas as
 * combinações, porque pegar sempre a maior anilha pode falhar (14 kg com anilhas de 10 e 7).
 *
 * - `porLado`: da maior para a menor, com o menor número de anilhas.
 * - `montado`: peso que dá para montar, igual ou logo abaixo do pedido.
 * - `sobra`: pedido − montado. Negativa quando a barra vazia já pesa mais que o pedido.
 */
export function montarBarra(p: { total: number; barra: number; anilhas: number[] }): {
  porLado: number[];
  montado: number;
  sobra: number;
} {
  const { total, barra } = p;
  const pesos = [...new Set(p.anilhas.filter((a) => Number.isFinite(a) && a > 0).map((a) => Math.round(a * 1000)))]
    .filter((g) => g > 0)
    .sort((a, b) => b - a);
  const alvo = Math.floor(arredondar(((total - barra) * 1000) / 2, 3));

  // melhor[g] = menor número de anilhas que soma g gramas; ultima[g] = a anilha que fechou a conta.
  const passo = pesos.reduce(mdc, 0);
  const casas = passo > 0 && alvo > 0 ? Math.floor(alvo / passo) : 0;
  const melhor = new Array<number>(casas + 1).fill(Infinity);
  const ultima = new Array<number>(casas + 1).fill(0);
  melhor[0] = 0;
  for (let i = 1; i <= casas; i += 1) {
    for (const g of pesos) {
      const antes = i - g / passo;
      if (antes >= 0 && melhor[antes]! + 1 < melhor[i]!) {
        melhor[i] = melhor[antes]! + 1;
        ultima[i] = g;
      }
    }
  }

  let i = casas;
  while (melhor[i] === Infinity) i -= 1;
  const porLado: number[] = [];
  for (let resto = i; resto > 0; resto -= ultima[resto]! / passo) porLado.push(ultima[resto]! / 1000);
  porLado.sort((a, b) => b - a);

  const montado = arredondar(barra + (2 * i * passo) / 1000, 3);
  return { porLado, montado, sobra: arredondar(total - montado, 3) };
}

function mdc(a: number, b: number): number {
  return b === 0 ? a : mdc(b, a % b);
}
