/** Treino em andamento: um exercício por vez, um toque por série. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import '../estilos/sessao.css';
import { apagarSerie, atualizarSerie, concluirSessao, descartarSessao, registrarSerie, salvarPreferencias } from '../banco/consultas.ts';
import { EQUIPAMENTOS } from '../dados/equipamentos.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import type { Exercicio, ExercicioId, ItemTreino, Preferencias, Serie, Sessao } from '../dominio/tipos.ts';
import { recordes, type Recorde } from '../logica/desempenho.ts';
import { aquecimento, faixaPara, menorSubida, primeiroPesado, sugerirCarga, sugerirTroca } from '../logica/progressao.ts';
import { emLista, formatarKg, formatarNumero, formatarTempo, minuscula } from '../logica/texto.ts';
import { mudarAndamento, useAndamento } from '../nucleo/andamento.ts';
import { bipar, manterTelaLigada, prepararSom, vibrar } from '../nucleo/aparelho.ts';
import { useDescanso, useRestante } from '../nucleo/descanso.ts';
import { useHistorico, useHoje, usePesos, usePreferencias, useSeriesDaSessao, useSessaoAberta } from '../nucleo/ganchos.ts';
import { capaDe, descreverFeitas, descreverSeries, disponivel, quando, serieCurta, treinoCom, unidadeDaCarga } from '../nucleo/plano.ts';
import { ir, voltar } from '../nucleo/rotas.ts';
import { DesenhoBarra, textoDaBarra } from '../ui/Anilhas.tsx';
import { Cena } from '../ui/Cena.tsx';
import { Erros, Musculos, OQueUsa } from '../ui/ComoFazer.tsx';
import { Icone } from '../ui/Icone.tsx';
import { FolhaSeries, contarSeries } from '../ui/Series.tsx';
import { ListaTrocas } from '../ui/Trocas.tsx';
import { Botao, BotaoIcone, Cabecalho, Confirmar, Esqueleto, Folha, Passo, Secao, Segmentos, Vazio, avisar, avisarErro } from '../ui/componentes.tsx';
import { MiniExercicio, Passos, Topicos } from '../ui/pecas.tsx';

const DESCANSO_LEVE = 60;
const TEMPOS = [45, 60, 75, 90, 120, 150, 180, 240];
const RESERVAS = [0, 1, 2, 3, 4];
/**
 * Depois de registrar, ignora outro toque por este tempo: suor e pressa dão toque duplo.
 * Fica fora do componente porque a última série já abre o exercício seguinte, com o botão no mesmo lugar.
 */
const TRAVA_TOQUE = 900;
let travado = 0;

const minutosDesde = (t: number): number => Math.max(0, Math.round((Date.now() - t) / 60_000));
const descansoDe = (ex: Exercicio, prefs: Preferencias): number => prefs.descansos[ex.id] ?? ex.descanso.padrao;
const descreverItem = (item: ItemTreino, ex: Exercicio): string => descreverSeries({ ...item, faixa: faixaPara(item, ex) });

export default function TelaSessao() {
  const prefs = usePreferencias();
  const aberta = useSessaoAberta();
  const [saindo, setSaindo] = useState(false);
  const acesa = prefs?.telaLigada && !!aberta;
  useEffect(() => (acesa ? manterTelaLigada() : undefined), [acesa]);

  if (saindo || !prefs || aberta === undefined)
    return (
      <main className="tela pilha" style={{ paddingTop: 60 }}>
        <Esqueleto altura={250} />
        <Esqueleto altura={90} />
        <Esqueleto altura={90} />
      </main>
    );
  if (!aberta)
    return (
      <main className="tela">
        <Cabecalho titulo="Treino" padrao="hoje" />
        <Vazio icone="treino" titulo="Nenhum treino em andamento">
          <p>Comece por um dos treinos da semana.</p>
          <Botao variante="placa" style={{ marginTop: 16 }} onClick={() => ir('treino', { substituir: true })}>
            Ver treinos da semana
          </Botao>
        </Vazio>
      </main>
    );
  return <EmAndamento key={aberta.id} sessao={aberta} prefs={prefs} aoSair={() => setSaindo(true)} />;
}

function EmAndamento({ sessao, prefs, aoSair }: { sessao: Sessao; prefs: Preferencias; aoSair: () => void }) {
  const treino = treinoCom(sessao.treino, prefs.series);
  const series = useSeriesDaSessao(sessao.id);
  const andamento = useAndamento(sessao.id);
  const [folha, setFolha] = useState<'lista' | 'terminar' | 'apagar' | null>(null);
  const [recorde, setRecorde] = useState<{ serie: string; texto: string } | null>(null);
  const [, bater] = useState(0);
  useEffect(() => {
    const t = setInterval(() => bater((n) => n + 1), 20_000);
    return () => clearInterval(t);
  }, []);
  if (!series)
    return (
      <main className="tela pilha" style={{ paddingTop: 60 }}>
        <Esqueleto altura={250} />
        <Esqueleto altura={90} />
      </main>
    );

  const exercicioDe = (item: ItemTreino): Exercicio => EXERCICIOS[andamento.trocas[item.exercicio] ?? prefs.trocas[item.exercicio] ?? item.exercicio];
  const feitasDe = (item: ItemTreino): Serie[] => series.filter((s) => s.exercicioPlano === item.exercicio && !s.aquecimento).sort((a, b) => a.ordem - b.ordem);
  const quantas = treino.itens.map((i) => feitasDe(i).length);
  const falta = (i: number): boolean => quantas[i] < treino.itens[i].series;
  const indice = Math.min(andamento.item ?? Math.max(0, treino.itens.findIndex((_, i) => falta(i))), treino.itens.length - 1);
  const item = treino.itens[indice];
  const exercicio = exercicioDe(item);
  /** Próximo que ainda falta, contando \`feitas\` séries a mais no atual. Dá a volta: o que foi pulado reaparece no fim. */
  const proximo = (aMais = 0): number | null => {
    for (let d = 1; d <= treino.itens.length; d++) {
      const i = (indice + d) % treino.itens.length;
      if (i === indice ? quantas[i] + aMais < item.series : falta(i)) return i;
    }
    return null;
  };
  const irPara = (i: number): void => {
    mudarAndamento(sessao.id, { item: i });
    setFolha(null);
    scrollTo({ top: 0, behavior: 'smooth' });
  };
  const total = treino.itens.reduce((n, i) => n + i.series, 0);
  const feitas = quantas.reduce((a, b) => a + b, 0);

  const terminar = (notas: string): void => {
    aoSair();
    useDescanso.getState().parar();
    concluirSessao(sessao.id, notas.trim()).then(() => ir(`resumo/${sessao.id}`, { substituir: true }), avisarErro);
  };
  const apagar = (): void => {
    aoSair();
    useDescanso.getState().parar();
    descartarSessao(sessao.id).then(() => {
      ir('hoje', { substituir: true });
      avisar('Treino apagado.');
    }, avisarErro);
  };

  return (
    <main className="tela sessao">
      <header className="sessao-topo">
        <BotaoIcone icone="descer" rotulo="Sair desta tela sem terminar o treino" onClick={() => voltar('hoje')} />
        <nav aria-label="Exercícios do treino">
          {treino.itens.map((it, i) => (
            <button key={it.exercicio} type="button" aria-label={`${exercicioDe(it).nomeCurto}: ${quantas[i]} de ${it.series} séries`} aria-current={i === indice ? 'step' : undefined} onClick={() => irPara(i)}>
              <i style={{ '--p': Math.min(1, quantas[i] / it.series) } as CSSProperties} />
            </button>
          ))}
        </nav>
        <span className="miudo sessao-tempo">{minutosDesde(sessao.inicio)} min</span>
        <BotaoIcone icone="lista" rotulo="Lista de exercícios e terminar treino" onClick={() => setFolha('lista')} />
      </header>

      <section className="sessao-heroi sangra">
        <Cena id={exercicio.id} altura="100%" capa={capaDe(exercicio.id)} controles="poucos" pausaApos={45} primarios={exercicio.musculos.primarios} secundarios={exercicio.musculos.secundarios} rotulo={`${exercicio.nome} em 3D`} />
        <div className="sessao-nome">
          <h1 className="titulo">{exercicio.nomeCurto}</h1>
          <p className="apoio">{descreverItem(item, exercicio)}</p>
        </div>
      </section>

      <Atual
        key={`${item.exercicio}/${exercicio.id}`}
        sessao={sessao}
        prefs={prefs}
        item={item}
        exercicio={exercicio}
        minhas={series.filter((s) => s.exercicioPlano === item.exercicio)}
        ultimaSerie={series.at(-1)}
        abreTreino={primeiroPesado(treino, exercicioDe) === indice}
        recorde={recorde}
        proximo={proximo}
        nomeDe={(i) => exercicioDe(treino.itens[i]).nomeCurto}
        irPara={irPara}
        aoRegistrar={(nova, novos) => setRecorde(novos.length ? { serie: nova.id, texto: textoRecorde(novos, EXERCICIOS[nova.exercicio]) } : null)}
        aoTerminar={() => setFolha('terminar')}
      />

      <Folha aberta={folha === 'lista'} aoFechar={() => setFolha(null)} titulo={treino.nome}>
        <ol className="lista sessao-lista">
          {treino.itens.map((it, i) => {
            const ex = exercicioDe(it);
            return (
              <li key={it.exercicio}>
                <button type="button" className={`item${i === indice ? ' atual' : ''}`} onClick={() => irPara(i)}>
                  <MiniExercicio id={ex.id} tamanho={58} />
                  <span className="cresce">
                    <span className="forte">{ex.nomeCurto}</span>
                    <span className="miudo">{quantas[i] >= it.series ? 'Feito' : `${quantas[i]} de ${it.series} séries`}</span>
                    <Segmentos total={it.series} feitos={quantas[i]} />
                  </span>
                  {!falta(i) && (
                    <span className="marca feita">
                      <Icone nome="certo" tamanho={19} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="pilha" style={{ marginTop: 18 }}>
          <Botao variante={feitas >= total ? 'raio' : 'placa'} largo onClick={() => setFolha('terminar')}>
            Terminar treino
          </Botao>
          <Botao variante="fantasma" className="sessao-apagar" onClick={() => setFolha('apagar')}>
            Apagar este treino
          </Botao>
        </div>
      </Folha>
      <Folha aberta={folha === 'terminar'} aoFechar={() => setFolha(null)} titulo={feitas ? 'Terminar treino' : 'Nenhuma série anotada'}>
        <Terminar
          minutos={minutosDesde(sessao.inicio)}
          feitas={feitas}
          total={total}
          faltam={treino.itens.flatMap((it, i) => (falta(i) ? [exercicioDe(it).nomeCurto] : []))}
          notas={sessao.notas}
          aoTerminar={terminar}
          aoApagar={apagar}
        />
      </Folha>
      <Confirmar
        aberta={folha === 'apagar'}
        aoFechar={() => setFolha(null)}
        titulo="Apagar este treino?"
        texto={feitas ? `${feitas === 1 ? 'A série anotada hoje some' : `As ${feitas} séries anotadas hoje somem`} e não dá para desfazer. Para guardar o que já fez, termine o treino.` : 'Ainda não há série anotada.'}
        acao="Apagar treino"
        aoConfirmar={apagar}
      />
    </main>
  );
}

function textoRecorde(novos: Recorde[], ex: Exercicio): string {
  const r = novos.find((x) => x.tipo === 'carga') ?? novos.find((x) => x.tipo === 'reps') ?? novos[0];
  if (r.tipo === 'carga') return `Recorde de carga: ${formatarKg(r.valor)}. Antes era ${formatarKg(r.antes)}.`;
  if (r.tipo === 'reps') return `Recorde: ${r.valor} ${ex.medida === 'segundos' ? 'segundos' : 'repetições'} com essa carga. Antes eram ${r.antes}.`;
  return `Sua melhor série até hoje em ${ex.nomeCurto}.`;
}

/* ---------- o exercício na tela ---------- */

interface PropsAtual {
  sessao: Sessao;
  prefs: Preferencias;
  item: ItemTreino;
  exercicio: Exercicio;
  /** Séries deste item hoje, com o aquecimento. */
  minhas: Serie[];
  ultimaSerie?: Serie;
  /** É o primeiro exercício pesado do treino: pede séries leves. */
  abreTreino: boolean;
  recorde: { serie: string; texto: string } | null;
  proximo: (aMais?: number) => number | null;
  nomeDe: (i: number) => string;
  irPara: (i: number) => void;
  aoRegistrar: (nova: Serie, recordes: Recorde[]) => void;
  aoTerminar: () => void;
}

function Atual({ sessao, prefs, item, exercicio, minhas, ultimaSerie, abreTreino, recorde, proximo, nomeDe, irPara, aoRegistrar, aoTerminar }: PropsAtual) {
  const hoje = useHoje();
  const andamento = useAndamento(sessao.id);
  const historico = useHistorico(exercicio.id, sessao.id);
  const outroLado = exercicio.id === item.exercicio ? (item.opcoes?.[0]?.exercicio ?? exercicio.id) : item.exercicio;
  const historicoDoOutro = useHistorico(outroLado, sessao.id);
  const pesos = usePesos();
  const descansando = useDescanso((s) => s.fim !== null);
  const [rascunho, setRascunho] = useState<{ carga?: number; reps?: number }>({});
  const [folha, setFolha] = useState<'trocar' | 'series' | 'descanso' | 'barra' | null>(null);
  const [editando, setEditando] = useState<Serie | null>(null);
  const [extra, setExtra] = useState(false);
  const [contando, setContando] = useState<number | null>(null);

  if (!historico || !historicoDoOutro || !pesos)
    return (
      <div className="pilha" style={{ marginTop: 12 }}>
        <Esqueleto altura={44} />
        <Esqueleto altura={90} />
        <Esqueleto altura={90} />
      </div>
    );

  const { incrementos, barraKg } = prefs;
  const faixa = faixaPara(item, exercicio);
  const tempo = faixa.unidade === 'segundos';
  const feitas = minhas.filter((s) => !s.aquecimento).sort((a, b) => a.ordem - b.ordem);
  const levesFeitas = minhas.filter((s) => s.aquecimento).sort((a, b) => a.ordem - b.ordem);
  const sugestao = sugerirCarga({ item, exercicio, historico, incrementos });
  const pesoCorporal = pesos.at(-1)?.kg ?? prefs.perfil.pesoInicial;

  // Séries leves antes do primeiro pesado. Sem carga conhecida, só a barra vazia faz sentido.
  const leves =
    !abreTreino || feitas.length || andamento.semAquecer
      ? []
      : sugestao.carga !== null
        ? aquecimento({ exercicio, carga: sugestao.carga, barraKg, incrementos })
        : exercicio.tipoCarga === 'barra'
          ? [10, 5].map((r) => ({ carga: barraKg, reps: r }))
          : [];
  /** Sem carga conhecida não há peso leve para calcular: o recado diz como fazer. */
  const aquecerSemNumero = abreTreino && exercicio.pesado && !leves.length && !feitas.length && sugestao.carga === null;
  const aquecendo = levesFeitas.length < leves.length;
  const n = aquecendo ? levesFeitas.length : feitas.length;
  const acabou = !aquecendo && feitas.length >= item.series && !extra;

  const casas = Math.max(item.series, feitas.length + (extra ? 1 : 0));
  /** Até cinco cabem lado a lado. Mais que isso vira duas linhas. */
  const colunas = casas > 5 ? Math.ceil(casas / 2) : casas;

  const ultima = feitas.filter((s) => s.exercicio === exercicio.id).at(-1);
  const plano = sugestao.series[n];
  const base = aquecendo
    ? leves[n]
    : { carga: ultima?.carga ?? plano?.carga ?? sugestao.carga, reps: plano?.reps ?? ultima?.reps ?? (faixa.max === null ? null : faixa.min) };
  const carga = rascunho.carga ?? base.carga;
  const reps = rascunho.reps ?? base.reps;
  const passo = menorSubida(exercicio, incrementos);
  const comAnilhas = exercicio.tipoCarga === 'barra' && exercicio.equipamentos.includes('anilhas');
  const barra = comAnilhas && carga !== null ? textoDaBarra(carga, barraKg, incrementos.menorAnilha) : null;
  const anterior = historico[0];
  const segue = proximo();

  const registrar = (repsFeitas = reps): void => {
    if (Date.now() - travado < TRAVA_TOQUE) return;
    if (carga === null) return avisar('Anote a carga antes de registrar. Se não usou peso, digite 0.');
    if (!repsFeitas) return avisar(tempo ? 'Anote quantos segundos você segurou.' : 'Anote quantas repetições você fez.');
    travado = Date.now();
    prepararSom();
    const passadas = [...historico.flatMap((h) => h.series), ...feitas];
    registrarSerie({ sessao: sessao.id, data: sessao.data, exercicioPlano: item.exercicio, exercicio: exercicio.id, ordem: n + 1, carga, reps: repsFeitas, reserva: null, aquecimento: aquecendo }).then((nova) => {
      vibrar([12, 40, 20]);
      setRascunho({});
      setExtra(false);
      if (!aquecendo) aoRegistrar(nova, recordes([nova], passadas));
      const fecha = !aquecendo && nova.ordem >= item.series;
      const depois = fecha ? proximo(1) : null;
      if (fecha && depois === null) return useDescanso.getState().parar();
      useDescanso.getState().iniciar({ segundos: aquecendo ? DESCANSO_LEVE : descansoDe(exercicio, prefs), som: prefs.som, vibracao: prefs.vibracao });
      if (depois !== null) irPara(depois);
    }, avisarErro);
  };

  const trocar = (para: ExercicioId, sempre: boolean): void => {
    setFolha(null);
    useDescanso.getState().parar();
    if (!sempre) mudarAndamento(sessao.id, { trocas: { ...andamento.trocas, [item.exercicio]: para } });
    else {
      const { [item.exercicio]: _, ...deHoje } = andamento.trocas;
      salvarPreferencias((p) => {
        const { [item.exercicio]: __, ...trocas } = p.trocas;
        return { trocas: para === item.exercicio ? trocas : { ...trocas, [item.exercicio]: para } };
      }).then(() => mudarAndamento(sessao.id, { trocas: deHoje }), avisarErro);
    }
    avisar(`${EXERCICIOS[para].nomeCurto} ${sempre ? 'daqui em diante' : 'só hoje'}`);
  };

  const cronometrar = (): void => {
    prepararSom();
    vibrar(20);
    useDescanso.getState().parar();
    setContando(Date.now());
  };
  /** O painel de descanso cobre os campos: diz nele o que vem a seguir. */
  const aSeguir = acabou || carga === null ? null : tempo ? `segure até ${formatarTempo(faixa.max ?? 60)}` : [carga || exercicio.tipoCarga !== 'peso-corporal' ? formatarKg(carga) : null, reps].filter(Boolean).join(' × ') || null;

  const principal: { nome: ReactNode; fazer: () => void } = acabou
    ? segue === null
      ? { nome: 'Terminar treino', fazer: aoTerminar }
      : { nome: `Ir para ${nomeDe(segue)}`, fazer: () => irPara(segue) }
    : tempo && contando === null && rascunho.reps === undefined
      ? { nome: `Começar a série ${n + 1}`, fazer: cronometrar }
      : { nome: aquecendo ? `Registrar aquecimento ${n + 1} de ${leves.length}` : n < item.series ? `Registrar série ${n + 1} de ${item.series}` : 'Registrar série extra', fazer: () => registrar() };

  return (
    <>
      <div className="rolo sessao-atalhos">
        <button type="button" className="chip" onClick={() => document.getElementById('como')?.scrollIntoView({ behavior: 'smooth' })}>
          <Icone nome="info" tamanho={18} /> Como fazer
        </button>
        <button type="button" className="chip" onClick={() => setFolha('trocar')}>
          <Icone nome="trocar" tamanho={18} /> Trocar
        </button>
        <button type="button" className="chip" onClick={() => setFolha('series')} aria-label={`${contarSeries(item.series)}. Mudar`}>
          <Icone nome="treino" tamanho={18} /> {contarSeries(item.series)}
        </button>
        <button type="button" className="chip" onClick={() => setFolha('descanso')} aria-label={`Descanso de ${formatarTempo(descansoDe(exercicio, prefs))}. Mudar`}>
          <Icone nome="relogio" tamanho={18} /> {formatarTempo(descansoDe(exercicio, prefs))}
        </button>
        {exercicio.id === item.exercicio
          ? item.opcoes?.map((o) => (
              <button key={o.exercicio} type="button" className="chip" onClick={() => trocar(o.exercicio, false)}>
                {o.rotulo}
              </button>
            ))
          : (
              <button type="button" className="chip" onClick={() => trocar(item.exercicio, false)}>
                Voltar para {EXERCICIOS[item.exercicio].nomeCurto}
              </button>
            )}
      </div>

      {n === 0 && !levesFeitas.length && <Recado item={item} exercicio={exercicio} prefs={prefs} sugestao={sugestao} aquecer={aquecerSemNumero} troca={sugerirTroca({ item, exercicio, historico, historicoDoOutro, pesoCorporal })} aoTrocar={(id) => (id ? trocar(id, true) : setFolha('trocar'))} />}

      <section className="sessao-placar" aria-label={aquecendo ? 'Aquecimento' : 'Séries'}>
        <div className="linha entre">
          {aquecendo ? (
            <>
              <h2 className="forte">Aquecimento com pouco peso</h2>
              <Botao variante="fantasma" tamanho="pequeno" onClick={() => (mudarAndamento(sessao.id, { semAquecer: true }), setRascunho({}))}>
                Pular
              </Botao>
            </>
          ) : (
            <h2 className="miudo">{anterior ? `Último treino, ${quando(anterior.data, hoje)}` : 'Séries de hoje'}</h2>
          )}
        </div>
        <div className="sessao-celulas" style={{ '--n': aquecendo ? leves.length : colunas } as CSSProperties}>
          {aquecendo
            ? leves.map((l, i) => {
                const s = levesFeitas[i];
                return (
                  <button key={i} type="button" className={`celula${s ? ' feita' : i === n ? ' agora' : ''}`} disabled={!s} onClick={() => s && setEditando(s)}>
                    <span className="numero">
                      {formatarNumero((s ?? l).carga)}
                      <small>kg</small>
                    </span>
                    <span className="miudo">{(s ?? l).reps} repetições</span>
                  </button>
                );
              })
            : Array.from({ length: casas }, (_, i) => {
                const s = feitas[i];
                const antes = anterior?.series[i];
                return (
                  <div key={i}>
                    {anterior && <span className="antes">{antes ? serieCurta(exercicio, antes) : 'não fez'}</span>}
                    <button type="button" className={`celula${s ? ' feita' : i === n ? ' agora' : ''}`} disabled={!s} onClick={() => s && setEditando(s)} aria-label={s ? `Série ${i + 1}: ${descreverFeitas(EXERCICIOS[s.exercicio], [s])}. Corrigir` : `Série ${i + 1}, ainda não feita`}>
                      {s ? (
                        <>
                          <span className="numero">
                            {s.reps}
                            {tempo && <small>s</small>}
                          </span>
                          <span className="miudo">{s.carga || exercicio.tipoCarga !== 'peso-corporal' ? formatarKg(s.carga) : 'feita'}</span>
                        </>
                      ) : (
                        <span className="numero">{i + 1}ª</span>
                      )}
                    </button>
                  </div>
                );
              })}
        </div>
      </section>

      {acabou ? (
        <div className="linha entre sessao-feito">
          <p className="forte">
            <Icone nome="certo" tamanho={22} /> {EXERCICIOS[exercicio.id].nomeCurto} feito
          </p>
          <Botao variante="fantasma" tamanho="pequeno" onClick={() => setExtra(true)}>
            Fazer mais uma série
          </Botao>
        </div>
      ) : (
        <section className="sessao-passos" aria-label="Anotar a série">
          <Passo valor={carga} aoMudar={(v) => setRascunho((r) => ({ ...r, carga: v }))} passo={passo} max={600} partida={exercicio.tipoCarga === 'barra' ? barraKg : passo} vazio="kg?" rotulo="carga" unidade={unidadeDaCarga(exercicio)} />
          <Passo valor={reps} aoMudar={(v) => setRascunho((r) => ({ ...r, reps: v }))} passo={tempo ? 5 : 1} max={tempo ? 600 : 100} casas={0} partida={faixa.min} vazio="?" rotulo={tempo ? 'segundos' : 'repetições'} unidade={tempo ? 'segundos' : faixa.porLado ? 'reps por lado' : 'repetições'} />
          {barra && (
            <button type="button" className="sessao-barra" onClick={() => setFolha('barra')}>
              <DesenhoBarra porLado={barra.porLado} />
              <span className={barra.certo ? undefined : 'alerta'}>{barra.texto}</span>
            </button>
          )}
          {exercicio.id === 'graviton' && carga !== null && (
            <p className="sessao-barra">
              <Icone nome="info" tamanho={20} /> Com {formatarKg(pesoCorporal)} de corpo, ponha a placa de ajuda em {formatarKg(Math.max(0, pesoCorporal - carga))}
            </p>
          )}
          {tempo && rascunho.reps !== undefined && contando === null && (
            <Botao variante="fantasma" tamanho="pequeno" icone="relogio" onClick={cronometrar}>
              Cronometrar de novo
            </Botao>
          )}
          {extra && (
            <Botao variante="fantasma" tamanho="pequeno" onClick={() => (setExtra(false), setRascunho({}))}>
              Não fazer a série extra
            </Botao>
          )}
          {!aquecendo && <p className="miudo">{tempo ? 'Pare quando o quadril começar a cair.' : 'Pare 1 ou 2 repetições antes da falha.'}</p>}
          {!historico.length && !aquecendo && <p className="miudo">Que carga anotar: {minuscula(exercicio.comoAnotarCarga)}</p>}
        </section>
      )}

      <div id="como" className="sessao-como">
        <p className="exercicio-dica subtitulo">{exercicio.dica}</p>
        <Secao titulo="Ajuste antes de começar">
          <Topicos itens={exercicio.ajuste} />
        </Secao>
        <Secao titulo="Passo a passo">
          <Passos itens={exercicio.passos} />
          <p className="apoio" style={{ marginTop: 16 }}>
            {exercicio.respiracao}
          </p>
        </Secao>
        <Secao titulo="Três erros comuns">
          <Erros exercicio={exercicio} />
        </Secao>
        <Secao titulo="Músculos">
          <Musculos exercicio={exercicio} />
        </Secao>
        <Secao titulo="O que você usa">
          <OQueUsa exercicio={exercicio} marcados={prefs.equipamentos} />
        </Secao>
      </div>

      {/* Fora de .tela: a animação de entrada prenderia o "fixed" dentro dela. */}
      {createPortal(
        <div className="sessao-acao">
          {contando !== null ? (
            <Cronometro desde={contando} alvo={faixa.max ?? 60} aoParar={(s) => (setContando(null), setRascunho((r) => ({ ...r, reps: s })))} />
          ) : (
            <>
              {descansando && <Descansando ultima={ultimaSerie} recorde={recorde} aSeguir={aSeguir} />}
              <Botao variante={descansando && !acabou ? 'placa' : 'raio'} tamanho="grande" largo onClick={principal.fazer}>
                {principal.nome}
              </Botao>
            </>
          )}
        </div>,
        document.body,
      )}

      <Folha aberta={folha === 'trocar'} aoFechar={() => setFolha(null)} titulo="Trocar exercício">
        <ListaTrocas
          item={item}
          emUso={exercicio.id}
          marcados={prefs.equipamentos}
          acoes={(ex) => (
            <>
              <Botao tamanho="pequeno" onClick={() => trocar(ex.id, false)}>
                Só hoje
              </Botao>
              <Botao tamanho="pequeno" onClick={() => trocar(ex.id, true)}>
                Daqui em diante
              </Botao>
            </>
          )}
        />
      </Folha>
      <FolhaSeries aberta={folha === 'series'} aoFechar={() => setFolha(null)} treino={sessao.treino} item={item} exercicio={exercicio.id} />
      <Folha aberta={folha === 'descanso'} aoFechar={() => setFolha(null)} titulo="Descanso entre séries">
        <p className="apoio">
          Para {exercicio.nomeCurto}, o ideal é de {formatarTempo(exercicio.descanso.min)} a {formatarTempo(exercicio.descanso.max)}.
        </p>
        <div className="sessao-tempos">
          {[...new Set([...TEMPOS, descansoDe(exercicio, prefs)])]
            .sort((a, b) => a - b)
            .map((s) => (
              <button
                key={s}
                type="button"
                className="chip"
                aria-pressed={s === descansoDe(exercicio, prefs)}
                onClick={() => {
                  setFolha(null);
                  salvarPreferencias((p) => ({ descansos: { ...p.descansos, [exercicio.id]: s } })).then(() => avisar(`Descanso de ${formatarTempo(s)} em ${exercicio.nomeCurto}`), avisarErro);
                }}
              >
                {formatarTempo(s)}
              </button>
            ))}
        </div>
      </Folha>
      <Folha aberta={folha === 'barra'} aoFechar={() => setFolha(null)} titulo="Montar a barra">
        <MontarBarra total={carga ?? barraKg} prefs={prefs} />
      </Folha>
      <Folha aberta={editando !== null} aoFechar={() => setEditando(null)} titulo={editando?.aquecimento ? 'Corrigir aquecimento' : `Corrigir série ${editando?.ordem ?? ''}`}>
        {editando && <Corrigir serie={editando} passo={passo} tempo={tempo} aoFechar={() => setEditando(null)} />}
      </Folha>
    </>
  );
}

/** Um recado só, o mais importante: aparelho que falta, troca do plano ou a carga de hoje. */
function Recado({ item, exercicio, prefs, sugestao, aquecer, troca, aoTrocar }: { item: ItemTreino; exercicio: Exercicio; prefs: Preferencias; sugestao: ReturnType<typeof sugerirCarga>; aquecer: boolean; troca: ReturnType<typeof sugerirTroca>; aoTrocar: (id?: ExercicioId) => void }) {
  if (disponivel(exercicio, prefs.equipamentos) === 'nao') {
    const faltam = exercicio.equipamentos.filter((e) => prefs.equipamentos[e] === false).map((e) => minuscula(EQUIPAMENTOS[e].nome));
    return (
      <div className="sessao-recado alerta">
        <Icone nome="alerta" tamanho={22} />
        <p>Sua unidade não tem {emLista(faltam)}.</p>
        <Botao tamanho="pequeno" onClick={() => aoTrocar()}>
          Trocar
        </Botao>
      </div>
    );
  }
  if (troca)
    return (
      <div className="sessao-recado">
        <Icone nome="trocar" tamanho={22} />
        <p>{troca.motivo}</p>
        <Botao tamanho="pequeno" onClick={() => aoTrocar(troca.para)}>
          {troca.para === item.exercicio ? 'Voltar' : 'Trocar'}
        </Botao>
      </div>
    );
  return (
    <div className={`sessao-recado ${sugestao.tipo}`}>
      <Icone nome={sugestao.tipo === 'subir' ? 'subir' : 'info'} tamanho={22} />
      <p>
        {sugestao.motivo}
        {aquecer && ' Antes, aqueça com metade desse peso: uma série de 10 e outra de 5 repetições.'}
      </p>
    </div>
  );
}

/* ---------- embaixo da tela ---------- */

function Descansando({ ultima, recorde, aSeguir }: { ultima?: Serie; recorde: { serie: string; texto: string } | null; aSeguir: string | null }) {
  const resta = useRestante();
  const { total, fim, somar, parar } = useDescanso();
  if (resta === null || fim === null) return null;
  const pergunta = ultima && !ultima.aquecimento && EXERCICIOS[ultima.exercicio].medida === 'reps';
  return (
    <div className="sessao-descanso">
      {recorde && recorde.serie === ultima?.id && (
        <p className="sessao-recorde forte">
          <Icone nome="trofeu" tamanho={22} /> {recorde.texto}
        </p>
      )}
      {pergunta && (
        <div className="sessao-reserva">
          <p className="miudo" id="reserva">
            {ultima.reserva === null
              ? 'Quantas repetições ainda dava para fazer?'
              : ultima.reserva === 0
                ? 'Foi até a falha. Na próxima, pare 1 ou 2 antes.'
                : ultima.reserva <= 2
                  ? 'No ponto: 1 ou 2 antes da falha.'
                  : 'Sobrou bastante. Dá para fazer mais ou subir a carga.'}
          </p>
          <div role="group" aria-labelledby="reserva">
            {RESERVAS.map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={ultima.reserva === r} onClick={() => (vibrar(8), void atualizarSerie(ultima.id, { reserva: r }).catch(avisarErro))}>
                {r === 4 ? '4 ou mais' : r}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="sessao-relogio">
        <div>
          <p className="miudo sessao-seguir">
            Descanso{aSeguir && <b>Depois: {aSeguir}</b>}
          </p>
          <p className="numero" role="timer" aria-label={`Faltam ${resta} segundos de descanso`}>
            {formatarTempo(resta)}
          </p>
        </div>
        <button type="button" className="chip" onClick={() => somar(-15)} aria-label="Tirar 15 segundos">
          −15 s
        </button>
        <button type="button" className="chip" onClick={() => somar(15)} aria-label="Somar 15 segundos">
          +15 s
        </button>
        <button type="button" className="chip" onClick={parar}>
          Pular
        </button>
      </div>
      <span className="sessao-barra-tempo" key={fim} style={{ '--total': `${total}s`, '--passou': `${(fim - total * 1000 - Date.now()) / 1000}s` } as CSSProperties} />
    </div>
  );
}

/** Conta para cima nos exercícios de tempo. Avisa no alvo e continua até a pessoa parar. */
function Cronometro({ desde, alvo, aoParar }: { desde: number; alvo: number; aoParar: (segundos: number) => void }) {
  const [, bater] = useState(0);
  const avisou = useRef(false);
  const s = Math.floor((Date.now() - desde) / 1000);
  useEffect(() => {
    const t = setInterval(() => bater((n) => n + 1), 200);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (s < alvo || avisou.current) return;
    avisou.current = true;
    bipar();
    vibrar([180, 90, 320]);
  }, [s, alvo]);
  return (
    <div className="sessao-cronometro">
      <p className="numero" role="timer">
        {formatarTempo(s)}
      </p>
      <p className="apoio">{s < alvo ? `Segure até ${formatarTempo(alvo)} ou até o quadril cair` : 'Chegou no alvo. Pode parar.'}</p>
      {/* O botão fica no lugar do que começou a contagem: um toque duplo não pode encerrar a série. */}
      <Botao variante="raio" tamanho="grande" largo onClick={() => s >= 2 && aoParar(s)}>
        Parar
      </Botao>
    </div>
  );
}

/* ---------- folhas ---------- */

function Corrigir({ serie, passo, tempo, aoFechar }: { serie: Serie; passo: number; tempo: boolean; aoFechar: () => void }) {
  const [carga, setCarga] = useState(serie.carga);
  const [reps, setReps] = useState(serie.reps);
  const [reserva, setReserva] = useState(serie.reserva);
  const ex = EXERCICIOS[serie.exercicio];
  const apagar = (): void => {
    const { id: _, feitaEm: __, ...dados } = serie;
    aoFechar();
    apagarSerie(serie.id).then(() => avisar(`Série ${serie.ordem} apagada`, { acao: { nome: 'Desfazer', fazer: () => void registrarSerie(dados).catch(avisarErro) } }), avisarErro);
  };
  return (
    <div className="pilha" style={{ '--g': '16px' } as CSSProperties}>
      <div className="sessao-passos">
        <Passo valor={carga} aoMudar={setCarga} passo={passo} max={600} rotulo="carga" unidade={unidadeDaCarga(ex)} />
        <Passo valor={reps} aoMudar={setReps} passo={tempo ? 5 : 1} min={1} max={tempo ? 600 : 100} casas={0} rotulo={tempo ? 'segundos' : 'repetições'} unidade={tempo ? 'segundos' : 'repetições'} />
      </div>
      {!serie.aquecimento && !tempo && (
        <div className="sessao-reserva">
          <p className="miudo" id="reserva-editar">
            Quantas repetições ainda dava para fazer?
          </p>
          <div role="group" aria-labelledby="reserva-editar">
            {RESERVAS.map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={reserva === r} onClick={() => setReserva(reserva === r ? null : r)}>
                {r === 4 ? '4 ou mais' : r}
              </button>
            ))}
          </div>
        </div>
      )}
      <Botao variante="raio" tamanho="grande" largo onClick={() => atualizarSerie(serie.id, { carga, reps, reserva }).then(() => (vibrar(12), aoFechar()), avisarErro)}>
        Salvar
      </Botao>
      <Botao variante="fantasma" icone="lixeira" className="sessao-apagar" onClick={apagar}>
        Apagar série
      </Botao>
    </div>
  );
}

const BARRAS = [6, 8, 10, 12, 15, 20];
const MENORES = [0.5, 1, 1.25, 2, 2.5, 5];
function MontarBarra({ total, prefs }: { total: number; prefs: Preferencias }) {
  const { barraKg, incrementos } = prefs;
  const { texto, porLado, certo } = textoDaBarra(total, barraKg, incrementos.menorAnilha);
  return (
    <div className="pilha" style={{ '--g': '18px' } as CSSProperties}>
      <div className="linha entre">
        <p className="numero sessao-total">
          {formatarNumero(total)}
          <small>kg</small>
        </p>
        <p className={`forte${certo ? '' : ' alerta'}`} style={{ textAlign: 'right' }}>
          {texto}
        </p>
      </div>
      <div className="sessao-desenho">
        <DesenhoBarra porLado={porLado} grande />
      </div>
      <div className="pilha" style={{ '--g': '8px' } as CSSProperties}>
        <p className="miudo">Quanto pesa a barra vazia (a olímpica tem 20 kg)</p>
        <div className="sessao-tempos">
          {[...new Set([...BARRAS, barraKg])]
            .sort((a, b) => a - b)
            .map((kg) => (
              <button key={kg} type="button" className="chip" aria-pressed={kg === barraKg} onClick={() => void salvarPreferencias({ barraKg: kg }).catch(avisarErro)}>
                {formatarKg(kg)}
              </button>
            ))}
        </div>
      </div>
      <div className="pilha" style={{ '--g': '8px' } as CSSProperties}>
        <p className="miudo">Menor anilha da academia</p>
        <div className="sessao-tempos">
          {[...new Set([...MENORES, incrementos.menorAnilha])]
            .sort((a, b) => a - b)
            .map((kg) => (
              <button key={kg} type="button" className="chip" aria-pressed={kg === incrementos.menorAnilha} onClick={() => void salvarPreferencias((p) => ({ incrementos: { ...p.incrementos, menorAnilha: kg } })).catch(avisarErro)}>
                {formatarKg(kg)}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

function Terminar({ minutos, feitas, total, faltam, notas, aoTerminar, aoApagar }: { minutos: number; feitas: number; total: number; faltam: string[]; notas: string; aoTerminar: (notas: string) => void; aoApagar: () => void }) {
  const [texto, setTexto] = useState(notas);
  if (!feitas)
    return (
      <div className="pilha" style={{ '--g': '16px' } as CSSProperties}>
        <p className="apoio">Sem nenhuma série, este treino não entra no histórico.</p>
        <Botao variante="perigo" largo onClick={aoApagar}>
          Apagar treino
        </Botao>
      </div>
    );
  return (
    <div className="pilha" style={{ '--g': '16px' } as CSSProperties}>
      <div className="placar">
        <p className="numero">
          {minutos}
          <small>min</small>
        </p>
        <p className="numero">
          {feitas}
          <small>de {total} séries</small>
        </p>
      </div>
      {faltam.length > 0 && <p className="apoio">Ainda falta: {emLista(faltam)}.</p>}
      <label className="pilha" style={{ '--g': '6px' } as CSSProperties}>
        <span className="miudo">Anotação, se quiser</span>
        <textarea className="campo" rows={3} maxLength={600} placeholder="Dor, sono, aparelho ocupado" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <Botao variante="raio" tamanho="grande" largo onClick={() => aoTerminar(texto)}>
        Terminar treino
      </Botao>
    </div>
  );
}
