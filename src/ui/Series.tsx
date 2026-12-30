/** Escolha de quantas séries fazer de um exercício do plano. */
import '../estilos/sessao.css';
import { salvarPreferencias } from '../banco/consultas.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { treinoPorId } from '../dados/treinos.ts';
import { MAX_SERIES, type ExercicioId, type ItemTreino, type TreinoId } from '../dominio/tipos.ts';
import { chaveSeries } from '../nucleo/plano.ts';
import { Folha, avisar, avisarErro } from './componentes.tsx';

export const contarSeries = (n: number): string => `${n} ${n === 1 ? 'série' : 'séries'}`;

/** `item` é o do plano; `exercicio` é o que a pessoa faz no lugar dele. */
export function FolhaSeries({ aberta, aoFechar, treino, item, exercicio }: { aberta: boolean; aoFechar: () => void; treino: TreinoId; item: ItemTreino; exercicio: ExercicioId }) {
  const { nome, itens } = treinoPorId(treino);
  const doPlano = itens.find((i) => i.exercicio === item.exercicio)!.series;
  const escolher = (n: number): void => {
    aoFechar();
    salvarPreferencias((p) => {
      const series = { ...p.series };
      if (n === doPlano) delete series[chaveSeries(treino, item)];
      else series[chaveSeries(treino, item)] = n;
      return { series };
    }).then(() => avisar(`${contarSeries(n)} de ${EXERCICIOS[exercicio].nomeCurto}`), avisarErro);
  };
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo="Quantas séries">
      <p className="apoio">
        O plano pede {contarSeries(doPlano)} de {EXERCICIOS[exercicio].nomeCurto}. O que você escolher vale para este e os próximos treinos de {nome}.
      </p>
      <div className="sessao-tempos quantas">
        {Array.from({ length: MAX_SERIES }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className="chip" aria-label={contarSeries(n)} aria-pressed={n === item.series} onClick={() => escolher(n)}>
            {n}
          </button>
        ))}
      </div>
    </Folha>
  );
}
