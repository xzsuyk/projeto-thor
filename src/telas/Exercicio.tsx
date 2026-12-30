import { useState } from 'react';
import '../estilos/exercicio.css';
import { salvarPreferencias } from '../banco/consultas.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { FOTOS_EXERCICIOS } from '../dados/fotos.ts';
import { ALTERNATIVAS, REGRAS, TREINOS } from '../dados/treinos.ts';
import type { Exercicio, ExercicioId, ItemTreino, Preferencias, TreinoId } from '../dominio/tipos.ts';
import { NOMES_DIA } from '../logica/datas.ts';
import { pontosDoExercicio } from '../logica/desempenho.ts';
import { faixaPara, menorSubida, sugerirCarga } from '../logica/progressao.ts';
import { formatarKg, formatarNumero, minuscula } from '../logica/texto.ts';
import { mudarAndamento } from '../nucleo/andamento.ts';
import { useHistorico, useHoje, usePesos, usePreferencias, useSessaoAberta } from '../nucleo/ganchos.ts';
import { acharNoPlano, capaDe, descreverFeitas, descreverSeries, exercicioDoItem, quando, treinoCom, unidadeDaCarga } from '../nucleo/plano.ts';
import { ir, voltar, type Rota } from '../nucleo/rotas.ts';
import { Cena } from '../ui/Cena.tsx';
import { Erros, Musculos, OQueUsa } from '../ui/ComoFazer.tsx';
import { FolhaSeries } from '../ui/Series.tsx';
import { Situacao, ListaTrocas } from '../ui/Trocas.tsx';
import { Icone } from '../ui/Icone.tsx';
import { Abas, Botao, BotaoIcone, Cabecalho, Esqueleto, Secao, Vazio, avisar, avisarErro } from '../ui/componentes.tsx';
import { Fotos, LinhaExercicio, Passos, Topicos } from '../ui/pecas.tsx';

const ABAS = [
  { id: 'fazer', nome: 'Como fazer' },
  { id: 'ajustar', nome: 'Aparelho' },
  { id: 'trocar', nome: 'Trocar' },
  { id: 'cargas', nome: 'Cargas' },
] as const;
type Aba = (typeof ABAS)[number]['id'];

/** Itens do plano em que este exercício pode entrar no lugar do original. */
const podeSubstituir = (id: ExercicioId, trocas: Preferencias['trocas']): ItemTreino[] => {
  const vistos = new Set<ExercicioId>();
  return TREINOS.flatMap((t) => t.itens).filter((i) => {
    const a = ALTERNATIVAS[i.exercicio];
    const serve = i.opcoes?.some((o) => o.exercicio === id) || (a && [...a.maquina, ...a.halter, ...a.polia].includes(id));
    if (!serve || vistos.has(i.exercicio) || exercicioDoItem(i, trocas).id === id) return false;
    vistos.add(i.exercicio);
    return true;
  });
};

/** Troca que vale daqui em diante, com desfazer. */
function trocarNoPlano(item: ItemTreino, para: ExercicioId, antes: ExercicioId): void {
  const gravar = (id: ExercicioId): Promise<void> =>
    salvarPreferencias((p) => {
      const { [item.exercicio]: _, ...trocas } = p.trocas;
      return { trocas: id === item.exercicio ? trocas : { ...trocas, [item.exercicio]: id } };
    });
  gravar(para).then(() => avisar(`${EXERCICIOS[para].nomeCurto} no lugar de ${EXERCICIOS[antes].nomeCurto}`, { acao: { nome: 'Desfazer', fazer: () => void gravar(antes).catch(avisarErro) } }), avisarErro);
}

/** "supino livre, supino com barra ou supino horizontal" */
const outros = (ex: Exercicio): string => {
  const n = ex.outrosNomes.slice(0, 3).map(minuscula);
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} ou ${n.at(-1)}`;
};

export default function TelaExercicio({ rota }: { rota: Rota }) {
  const id = rota.partes[0] ?? '';
  if (!Object.hasOwn(EXERCICIOS, id))
    return (
      <main className="tela">
        <Cabecalho titulo="Exercício" padrao="biblioteca" />
        <Vazio icone="treino" titulo="Este exercício não está no guia">
          <Botao variante="fantasma" onClick={() => ir('biblioteca', { substituir: true })}>
            Ver todos os exercícios
          </Botao>
        </Vazio>
      </main>
    );
  return <Conteudo exercicio={EXERCICIOS[id as ExercicioId]} rota={rota} />;
}

function Conteudo({ exercicio, rota }: { exercicio: Exercicio; rota: Rota }) {
  const prefs = usePreferencias();
  const aberta = useSessaoAberta();
  const [mudando, setMudando] = useState<TreinoId | null>(null);
  const [aba, setAba] = useState<Aba>(() => ABAS.find((a) => a.id === rota.busca.get('aba'))?.id ?? 'fazer');
  const mudar = (a: Aba): void => {
    setAba(a);
    history.replaceState(history.state, '', `#/exercicio/${exercicio.id}${a === 'fazer' ? '' : `?aba=${a}`}`);
  };

  const lugares = prefs ? acharNoPlano(exercicio.id, prefs.trocas, prefs.series) : [];
  const noTreinoAberto = aberta && prefs ? treinoCom(aberta.treino, prefs.series).itens.findIndex((i) => lugares.some((l) => l.item === i)) : -1;

  return (
    <main className="tela exercicio">
      <div className={`exercicio-palco sangra${aba === 'fazer' ? ' fixo' : ''}`}>
        <Cena id={exercicio.id} altura="100%" capa={capaDe(exercicio.id)} controles pausaApos={150} primarios={exercicio.musculos.primarios} secundarios={exercicio.musculos.secundarios} rotulo={`${exercicio.nome} em 3D`} />
        <BotaoIcone icone="voltar" rotulo="Voltar" className="exercicio-voltar" onClick={() => voltar('treino')} />
      </div>

      <header className="exercicio-nome">
        <h1 className="titulao">{exercicio.nomeCurto}</h1>
        {lugares.map(({ treino, item }) => (
          <div key={treino.id} className="exercicio-lugar">
            <p className="apoio">
              {treino.nome}, {NOMES_DIA[treino.diaSemana].toLowerCase()}: {descreverSeries({ ...item, faixa: faixaPara(item, exercicio) })}
            </p>
            <Botao variante="fantasma" tamanho="pequeno" aria-label={`Mudar séries de ${treino.nome}`} onClick={() => setMudando(treino.id)}>
              Mudar séries
            </Botao>
            <FolhaSeries aberta={mudando === treino.id} aoFechar={() => setMudando(null)} treino={treino.id} item={item} exercicio={exercicio.id} />
          </div>
        ))}
        {exercicio.outrosNomes.length > 0 && <p className="miudo">Também chamado de {outros(exercicio)}</p>}
        <Musculos exercicio={exercicio} />
        {noTreinoAberto >= 0 && (
          <Botao variante="raio" largo onClick={() => (mudarAndamento(aberta!.id, { item: noTreinoAberto }), ir('sessao'))}>
            Anotar séries deste exercício
          </Botao>
        )}
      </header>

      <Abas itens={ABAS} valor={aba} aoMudar={mudar} rotulo="Parte do exercício" />
      {!prefs ? (
        <Esqueleto altura={240} />
      ) : aba === 'fazer' ? (
        <Fazer exercicio={exercicio} />
      ) : aba === 'ajustar' ? (
        <Ajustar exercicio={exercicio} prefs={prefs} />
      ) : aba === 'trocar' ? (
        <Trocar exercicio={exercicio} prefs={prefs} />
      ) : (
        <Cargas exercicio={exercicio} prefs={prefs} item={lugares[0]?.item} />
      )}
    </main>
  );
}

function Fazer({ exercicio }: { exercicio: Exercicio }) {
  const fotos = FOTOS_EXERCICIOS[exercicio.id] ?? [];
  return (
    <>
      <p className="exercicio-dica subtitulo">{exercicio.dica}</p>
      <Secao titulo="Passo a passo">
        <Passos itens={exercicio.passos} />
      </Secao>
      <Secao titulo="Respiração">
        <p>{exercicio.respiracao}</p>
      </Secao>
      <Secao titulo="Três erros comuns">
        <Erros exercicio={exercicio} />
      </Secao>
      <Secao titulo="Até onde ir">
        <p>{REGRAS.find((r) => r.id === 'esforco')!.texto}</p>
      </Secao>
      {fotos.length > 0 && (
        <Secao titulo="Em foto">
          <Fotos fotos={fotos} />
        </Secao>
      )}
    </>
  );
}

function Ajustar({ exercicio, prefs }: { exercicio: Exercicio; prefs: Preferencias }) {
  return (
    <>
      <Secao titulo={exercicio.equipamentos.length > 1 ? 'O que você vai usar' : 'O aparelho'}>
        <OQueUsa exercicio={exercicio} marcados={prefs.equipamentos} />
      </Secao>
      <Secao titulo="Como ajustar">
        <Topicos itens={exercicio.ajuste} />
      </Secao>
      <Secao titulo="Que carga anotar">
        <p>{exercicio.comoAnotarCarga}</p>
      </Secao>
    </>
  );
}

function Trocar({ exercicio, prefs }: { exercicio: Exercicio; prefs: Preferencias }) {
  const [lugar] = acharNoPlano(exercicio.id, prefs.trocas);
  const substitui = podeSubstituir(exercicio.id, prefs.trocas);
  return (
    <>
      {substitui.length > 0 && (
        <Secao titulo="Pode entrar no lugar de">
          <div className="lista">
            {substitui.map((item) => {
              const atual = exercicioDoItem(item, prefs.trocas);
              return (
                <div key={item.exercicio} className="exercicio-lugar">
                  <LinhaExercicio exercicio={atual} para={`exercicio/${atual.id}`} sub={descreverSeries({ ...item, faixa: faixaPara(item, atual) })} />
                  <Botao tamanho="pequeno" icone="trocar" onClick={() => trocarNoPlano(item, exercicio.id, atual.id)}>
                    Usar este no lugar
                  </Botao>
                </div>
              );
            })}
          </div>
        </Secao>
      )}
      {lugar && (
        <Secao titulo={`No lugar de ${exercicio.nomeCurto}`}>
          <ListaTrocas
            item={lugar.item}
            emUso={exercicio.id}
            marcados={prefs.equipamentos}
            acoes={(ex) => (
              <>
                <Botao tamanho="pequeno" onClick={() => ir(`exercicio/${ex.id}`)}>
                  Ver em 3D
                </Botao>
                <Botao tamanho="pequeno" icone="trocar" onClick={() => (trocarNoPlano(lugar.item, ex.id, exercicio.id), ir(`exercicio/${ex.id}?aba=trocar`, { substituir: true }))}>
                  Usar no treino
                </Botao>
              </>
            )}
          />
        </Secao>
      )}
      {!lugar && substitui.length === 0 && <Situacao exercicio={exercicio} marcados={prefs.equipamentos} />}
    </>
  );
}

const SUBIDAS = { barra: [1, 2, 2.5, 4, 5, 10], halter: [1, 2, 2.5, 4, 5], maquina: [1, 1.25, 2.5, 5, 7, 10], polia: [1, 1.25, 2.5, 5, 7, 10], 'peso-corporal': [1, 1.25, 2, 2.5, 5] } as const;

/** Cada aparelho sobe de um jeito. Aqui a pessoa diz qual é o passo deste. */
function MenorSubida({ exercicio, incrementos }: { exercicio: Exercicio; incrementos: Preferencias['incrementos'] }) {
  const atual = menorSubida(exercicio, incrementos);
  const opcoes = [...new Set<number>([...SUBIDAS[exercicio.tipoCarga], atual])].sort((a, b) => a - b);
  return (
    <Secao titulo="Menor subida de carga">
      <p className="apoio">{exercicio.tipoCarga === 'maquina' || exercicio.tipoCarga === 'polia' ? 'Quanto pesa cada placa a mais neste aparelho.' : 'De quanto em quanto dá para subir neste exercício.'}</p>
      <div className="exercicio-subidas">
        {opcoes.map((kg) => (
          <button key={kg} type="button" className="chip" aria-pressed={kg === atual} onClick={() => void salvarPreferencias((p) => ({ incrementos: { ...p.incrementos, porExercicio: { ...p.incrementos.porExercicio, [exercicio.id]: kg } } })).catch(avisarErro)}>
            {formatarKg(kg)}
          </button>
        ))}
      </div>
    </Secao>
  );
}

function Cargas({ exercicio, prefs, item }: { exercicio: Exercicio; prefs: Preferencias; item?: ItemTreino }) {
  const hoje = useHoje();
  const historico = useHistorico(exercicio.id);
  const pesos = usePesos();
  if (!historico || !pesos) return <Esqueleto altura={220} />;
  if (!historico.length)
    return (
      <>
        <div style={{ marginTop: 24 }}>
          <Vazio icone="treino" titulo="Nenhuma série anotada ainda">
            Depois do primeiro treino, aqui ficam suas cargas e a próxima subida.
          </Vazio>
        </div>
        {exercicio.medida === 'reps' && <MenorSubida exercicio={exercicio} incrementos={prefs.incrementos} />}
      </>
    );
  const sugestao = item && sugerirCarga({ item, exercicio, historico, incrementos: prefs.incrementos });
  const pontos = pontosDoExercicio(exercicio.id, historico.flatMap((h) => h.series), pesos, prefs.perfil.pesoInicial);
  const melhor = pontos.reduce<(typeof pontos)[number] | null>((a, b) => (!a || b.e1rm > a.e1rm ? b : a), null);
  return (
    <>
      {sugestao && sugestao.carga !== null && (
        <Secao titulo="Próximo treino">
          <div className="exercicio-proxima">
            <p className="numero">
              {formatarNumero(sugestao.carga)}
              <small>{unidadeDaCarga(exercicio)}</small>
            </p>
            <p className="apoio">{sugestao.motivo}</p>
          </div>
        </Secao>
      )}
      <Secao titulo="Últimos treinos" acao={<Botao variante="fantasma" tamanho="pequeno" onClick={() => ir(`progresso/cargas?ex=${exercicio.id}`)}>Ver gráfico</Botao>}>
        <ul className="lista">
          {historico.slice(0, 8).map((h) => (
            <li key={h.data + h.series[0]?.id} className="exercicio-dia">
              <span className="miudo">{quando(h.data, hoje)}</span>
              <span className="forte">{descreverFeitas(exercicio, h.series)}</span>
            </li>
          ))}
        </ul>
      </Secao>
      {melhor && (
        <Secao titulo="Melhor marca">
          <div className="linha">
            <Icone nome="trofeu" tamanho={30} className="exercicio-trofeu" />
            <p>
              {descreverFeitas(exercicio, [melhor])}, {quando(melhor.data, hoje)}. Pela conta, você levantaria cerca de {formatarNumero(melhor.e1rm, 0)} kg uma única vez{exercicio.id === 'barra-fixa' ? ', somando o peso do corpo' : ''}.
            </p>
          </div>
        </Secao>
      )}
      {exercicio.medida === 'reps' && <MenorSubida exercicio={exercicio} incrementos={prefs.incrementos} />}
    </>
  );
}
