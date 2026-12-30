/** Alternativas de um exercício do plano: máquina, halter e polia, com o que existe na unidade primeiro. */
import { useState, type ReactNode } from 'react';
import '../estilos/trocas.css';
import { EQUIPAMENTOS } from '../dados/equipamentos.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { ALTERNATIVAS } from '../dados/treinos.ts';
import type { Exercicio, ExercicioId, ItemTreino, Preferencias, TipoAlternativa } from '../dominio/tipos.ts';
import { emLista, minuscula } from '../logica/texto.ts';
import { disponivel } from '../nucleo/plano.ts';
import { Icone } from './Icone.tsx';
import { MiniExercicio } from './pecas.tsx';

const GRUPOS: { id: TipoAlternativa; nome: string }[] = [
  { id: 'maquina', nome: 'Com máquina' },
  { id: 'halter', nome: 'Com halteres' },
  { id: 'polia', nome: 'Na polia' },
];
const ORDEM = { sim: 0, talvez: 1, nao: 2 } as const;

/** "Tem na sua unidade", "Sua unidade não tem hack" ou o que precisa. */
export function Situacao({ exercicio, marcados }: { exercicio: Exercicio; marcados: Preferencias['equipamentos'] }) {
  const s = disponivel(exercicio, marcados);
  const nomes = (l: Exercicio['equipamentos']): string => emLista(l.map((e) => minuscula(EQUIPAMENTOS[e].nome)));
  if (s === 'sim')
    return (
      <span className="troca-situacao sim">
        <Icone nome="certo" tamanho={16} /> Tem na sua unidade
      </span>
    );
  if (s === 'nao') return <span className="troca-situacao nao">Sua unidade não tem {nomes(exercicio.equipamentos.filter((e) => marcados[e] === false))}</span>;
  return <span className="troca-situacao">Usa {nomes(exercicio.equipamentos)}</span>;
}

/** `acoes` desenha os botões da linha aberta. */
export function ListaTrocas({ item, emUso, marcados, acoes }: { item: ItemTreino; emUso: ExercicioId; marcados: Preferencias['equipamentos']; acoes: (ex: Exercicio) => ReactNode }) {
  const [aberto, setAberto] = useState<ExercicioId | null>(null);
  const alternativas = ALTERNATIVAS[item.exercicio];
  const doPlano: ExercicioId[] = [item.exercicio, ...(item.opcoes ?? []).map((o) => o.exercicio)].filter((e) => e !== emUso);
  const linha = (id: ExercicioId, nota?: string) => {
    const ex = EXERCICIOS[id];
    const eEste = id === emUso;
    return (
      <li key={id} className={aberto === id ? 'aberta' : undefined}>
        <button type="button" className="item" aria-expanded={aberto === id} disabled={eEste} onClick={() => setAberto(aberto === id ? null : id)} style={disponivel(ex, marcados) === 'nao' && aberto !== id ? { opacity: 0.55 } : undefined}>
          <MiniExercicio id={id} tamanho={64} />
          <span className="cresce">
            <span className="forte">{ex.nomeCurto}</span>
            {eEste ? <span className="troca-situacao sim">É o que você está fazendo</span> : <Situacao exercicio={ex} marcados={marcados} />}
          </span>
          {!eEste && <Icone nome="descer" tamanho={18} className="fraco" />}
        </button>
        {aberto === id && (
          <div className="troca-acoes">
            <p className="apoio">{nota ?? ex.dica}</p>
            <div>{acoes(ex)}</div>
          </div>
        )}
      </li>
    );
  };
  return (
    <div className="trocas">
      {doPlano.length > 0 && (
        <section>
          <h3 className="forte">Do seu plano</h3>
          <ul className="lista">{doPlano.map((id) => linha(id, item.opcoes?.find((o) => o.exercicio === id)?.quando))}</ul>
        </section>
      )}
      {alternativas &&
        GRUPOS.map((g) => {
          const lista = alternativas[g.id].filter((e) => !doPlano.includes(e)).sort((a, b) => ORDEM[disponivel(EXERCICIOS[a], marcados)] - ORDEM[disponivel(EXERCICIOS[b], marcados)]);
          return (
            lista.length > 0 && (
              <section key={g.id}>
                <h3 className="forte">{g.nome}</h3>
                <ul className="lista">{lista.map((id) => linha(id))}</ul>
              </section>
            )
          );
        })}
    </div>
  );
}
