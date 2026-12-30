import { useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import '../estilos/treino.css';
import { iniciarSessao, salvarPreferencias } from '../banco/consultas.ts';
import { EQUIPAMENTOS } from '../dados/equipamentos.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { REGRAS, TREINOS, treinoPorId } from '../dados/treinos.ts';
import type { DataISO, Exercicio, ExercicioId, ItemTreino, Preferencias, Sessao, Treino as Plano } from '../dominio/tipos.ts';
import { NOMES_DIA, NOMES_DIA_CURTO, diasEntre, formatarData } from '../logica/datas.ts';
import { estimarDuracao } from '../logica/desempenho.ts';
import { aquecimento, faixaPara, primeiroPesado, sugerirCarga, sugerirTroca, type Sugestao } from '../logica/progressao.ts';
import { emLista, formatarKg, formatarNumero, maiuscula } from '../logica/texto.ts';
import { prepararSom } from '../nucleo/aparelho.ts';
import { useHistorico, useHoje, usePesos, usePreferencias, useSeriesDaSessao, useSessaoAberta, useSessoes } from '../nucleo/ganchos.ts';
import { capaDe, descreverSeries, exercicioDoItem, miniaturaDe, musculosDoTreino, proximoTreino, semanaDe, treinoAtrasado, treinoCom, treinoDoDia, type EstadoDia, type TreinoId } from '../nucleo/plano.ts';
import { ir, type Rota } from '../nucleo/rotas.ts';
import { Cena } from '../ui/Cena.tsx';
import { Icone } from '../ui/Icone.tsx';
import { Abas, Botao, BotaoIcone, Cabecalho, Confirmar, Esqueleto, Link, Secao, avisar, avisarErro } from '../ui/componentes.tsx';
import { MiniExercicio } from '../ui/pecas.tsx';

/** "hoje", "ontem", "há 5 dias", "em 02/12" */
function quando(data: DataISO, hoje: DataISO): string {
  const dias = diasEntre(data, hoje);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias > 1 && dias <= 7) return `há ${dias} dias`;
  return `em ${formatarData(data, 'dia-mes')}`;
}

function comecar(treino: TreinoId, hoje: DataISO): void {
  prepararSom();
  iniciarSessao(treino, hoje).then(() => ir('sessao'), avisarErro);
}

const ultimaVez = (treino: TreinoId, sessoes: Sessao[]): Sessao | undefined => sessoes.filter((s) => s.treino === treino && s.fim !== null).at(-1);

export default function Treino({ rota }: { rota: Rota }) {
  const treino = TREINOS.find((t) => t.id === rota.partes[0]);
  return treino ? <Detalhe treino={treino} /> : <Semana />;
}

/* ---------- os quatro treinos ---------- */

/** Os exercícios do treino lado a lado, como quadros de um filme. */
const Fita = ({ treino, trocas, max }: { treino: Plano; trocas: Preferencias['trocas']; max?: number }) => (
  <span className="treino-fita" aria-hidden="true">
    {treino.itens.slice(0, max).map((i) => (
      <img key={i.exercicio} src={(max ? miniaturaDe : capaDe)(exercicioDoItem(i, trocas).id)} alt="" decoding="async" />
    ))}
  </span>
);

function Semana() {
  const hoje = useHoje();
  const prefs = usePreferencias();
  const sessoes = useSessoes();
  const aberta = useSessaoAberta();
  const [regra, setRegra] = useState(REGRAS[0].id);

  if (!prefs || !sessoes || aberta === undefined)
    return (
      <main className="tela pilha" style={{ paddingTop: 20 }}>
        <Esqueleto altura={110} />
        <Esqueleto altura={330} />
        <Esqueleto altura={110} />
      </main>
    );

  const dias = semanaDe(hoje, sessoes, prefs.perfil.dataInicio).filter((d) => d.treino);
  const estado = (id: TreinoId): EstadoDia => dias.find((d) => d.treino!.id === id)!.estado;
  /** Dia que passou antes de a pessoa começar a usar o app não conta como atraso. */
  const atrasou = (id: TreinoId): boolean => dias.some((d) => d.treino!.id === id && d.estado === 'perdido');
  const deHoje = treinoDoDia(hoje);
  const pendente = deHoje && estado(deHoje.id) !== 'feito' ? deHoje : deHoje ? undefined : treinoAtrasado(hoje, sessoes, prefs.perfil.dataInicio);
  const proximo = proximoTreino(hoje);
  const destaque = aberta ? treinoPorId(aberta.treino) : (pendente ?? proximo.treino);
  const faltam = diasEntre(hoje, proximo.data);

  const situacao = (t: Plano): ReactNode => {
    const ultima = ultimaVez(t.id, sessoes);
    const antes = ultima ? `Feito ${quando(ultima.data, hoje)}` : 'Ainda não feito';
    return atrasou(t.id) ? <span className="treino-atraso">Ficou para trás{ultima && `, último ${quando(ultima.data, hoje)}`}</span> : antes;
  };
  const resumo = (t: Plano): string => `${t.itens.length} exercícios, ${estimarDuracao(treinoCom(t.id, prefs.series), EXERCICIOS, prefs.descansos)} min`;

  return (
    <main className="tela">
      <header className="treino-topo">
        <h1 className="titulo">Treinos da semana</h1>
        <BotaoIcone icone="buscar" rotulo="Buscar exercício" onClick={() => ir('biblioteca')} />
      </header>

      <ol className="treino-semana">
        {TREINOS.map((t) => {
          const feito = estado(t.id) === 'feito';
          const dia = (
            <span className="treino-dia">
              <span className="numero">{NOMES_DIA_CURTO[t.diaSemana]}</span>
              {feito && (
                <span className="marca feita" role="img" aria-label="Feito nesta semana">
                  <Icone nome="certo" tamanho={17} />
                </span>
              )}
            </span>
          );
          if (t !== destaque)
            return (
              <li key={t.id}>
                <Link para={`treino/${t.id}`} className="treino-linha">
                  {dia}
                  <span className="cresce">
                    <span className="subtitulo">{t.nome}</span>
                    <span className="miudo treino-foco">{t.foco}</span>
                    <span className="miudo">{resumo(t)}</span>
                    <span className="miudo">{situacao(t)}</span>
                  </span>
                  <Fita treino={t} trocas={prefs.trocas} max={3} />
                </Link>
              </li>
            );
          const quandoE = aberta ? 'Em andamento' : t === pendente ? (t === deHoje ? 'Hoje' : 'Para fazer hoje') : faltam === 1 ? 'Amanhã' : `Próximo, ${NOMES_DIA[t.diaSemana].toLowerCase()}`;
          return (
            <li key={t.id} className="treino-destaque">
              <Link para={`treino/${t.id}`}>
                <Fita treino={t} trocas={prefs.trocas} />
                <span className="treino-destaque-titulo">
                  <span className="forte treino-quando">{quandoE}</span>
                  <span className="titulao">{t.nome}</span>
                </span>
                <span className="treino-destaque-texto">
                  <span className="apoio">{t.foco}</span>
                  <span className="apoio">{resumo(t)}</span>
                  <span className="miudo">{situacao(t)}</span>
                </span>
              </Link>
              {!aberta && (
                <Botao variante={t === pendente ? 'raio' : 'placa'} tamanho="grande" largo onClick={() => (t === pendente ? comecar(t.id, hoje) : ir(`treino/${t.id}`))}>
                  {t === pendente ? 'Começar treino' : 'Ver exercícios e cargas'}
                </Botao>
              )}
            </li>
          );
        })}
      </ol>

      <Secao titulo="As quatro regras">
        <div className="treino-regras">
          <Abas itens={REGRAS.map((r) => ({ id: r.id, nome: r.titulo }))} valor={regra} aoMudar={setRegra} rotulo="Regras do plano" />
          <p role="tabpanel">{REGRAS.find((r) => r.id === regra)!.texto}</p>
        </div>
      </Secao>

      <Link para="biblioteca" className="cartao linha treino-biblioteca">
        <span className="cresce">
          <span className="subtitulo">Biblioteca</span>
          <span className="miudo">Veja em 3D como se faz cada um dos {Object.keys(EXERCICIOS).length} exercícios</span>
        </span>
        <Icone nome="avancar" tamanho={20} className="fraco" />
      </Link>
    </main>
  );
}

/* ---------- um treino ---------- */

/** De onde a câmera olha: tronco nos treinos de cima, pernas nos de baixo, por trás quando o trabalho é das costas do corpo. */
const OLHAR: Record<TreinoId, { centro: [number, number, number]; altura: number; azimute: number }> = {
  'superior-a': { centro: [0, 1.24, 0], altura: 1.42, azimute: 24 },
  'inferior-a': { centro: [0, 0.5, 0], altura: 1.45, azimute: 28 },
  'superior-b': { centro: [0, 1.24, 0], altura: 1.42, azimute: 205 },
  'inferior-b': { centro: [0, 0.5, 0], altura: 1.45, azimute: 150 },
};

function Detalhe({ treino: original }: { treino: Plano }) {
  const hoje = useHoje();
  const prefs = usePreferencias();
  const sessoes = useSessoes();
  const pesos = usePesos();
  const aberta = useSessaoAberta();
  const seriesAbertas = useSeriesDaSessao(aberta?.id);
  const [encerrar, setEncerrar] = useState(false);

  if (!prefs || !sessoes || !pesos || aberta === undefined)
    return (
      <main className="tela pilha">
        <Cabecalho padrao="treino" />
        <Esqueleto altura={360} />
        <Esqueleto altura={74} />
        <Esqueleto altura={74} />
      </main>
    );

  const treino = treinoCom(original.id, prefs.series);
  const ultima = ultimaVez(treino.id, sessoes);
  const outro = aberta && aberta.treino !== treino.id ? treinoPorId(aberta.treino) : null;
  const feitas = seriesAbertas?.filter((s) => !s.aquecimento).length ?? 0;
  const pesado = primeiroPesado(treino, (i) => exercicioDoItem(i, prefs.trocas));

  return (
    <main className="tela treino-tela">
      <section className="treino-heroi sangra">
        <Cena id={null} altura="100%" capa={capaDe('atleta')} gira={7} enquadre={OLHAR[treino.id]} {...musculosDoTreino(treino, prefs.trocas)} rotulo={`Atleta com os músculos de ${treino.nome} em destaque`} />
        <Cabecalho solto padrao="treino" />
        <div className="treino-heroi-texto">
          <h1 className="titulao">{treino.nome}</h1>
          <p className="apoio">{treino.foco}</p>
          <div className="treino-numeros">
            <p className="numero">
              {estimarDuracao(treino, EXERCICIOS, prefs.descansos)}
              <small>min</small>
            </p>
            <p className="numero">
              {treino.itens.length}
              <small>exercícios</small>
            </p>
            <p className="numero">
              {treino.itens.reduce((n, i) => n + i.series, 0)}
              <small>séries</small>
            </p>
          </div>
        </div>
      </section>

      {ultima && (
        <Link para={`resumo/${ultima.id}`} className="item treino-ultima">
          <Icone nome="relogio" tamanho={20} className="fraco" />
          <span className="cresce">Feito {quando(ultima.data, hoje)}</span>
          <span className="forte">Ver resumo</span>
        </Link>
      )}

      <Secao titulo="Exercícios" acao={<span className="miudo">Carga sugerida</span>}>
        <ol className="lista">
          {treino.itens.map((item, i) => (
            <Item key={item.exercicio} item={item} exercicio={exercicioDoItem(item, prefs.trocas)} prefs={prefs} pesoCorporal={pesos.at(-1)?.kg} aquece={i === pesado} />
          ))}
        </ol>
      </Secao>

      {/* Fora de .tela: a animação de entrada prenderia o "fixed" dentro dela. */}
      {createPortal(
        <div className="treino-acao">
          {outro ? (
            <>
              <p className="miudo">
                {outro.nome} está aberto{feitas > 0 && `, com ${feitas} ${feitas === 1 ? 'série feita' : 'séries feitas'}`}
              </p>
              <div className="linha" style={{ '--g': '8px' } as CSSProperties}>
                <Botao variante="raio" className="cresce" onClick={() => ir('sessao')}>
                  Continuar {outro.nome}
                </Botao>
                <Botao onClick={() => setEncerrar(true)}>Começar este</Botao>
              </div>
            </>
          ) : (
            <Botao variante="raio" tamanho="grande" largo onClick={() => (aberta ? ir('sessao') : comecar(treino.id, hoje))}>
              {aberta ? 'Continuar treino' : ultima?.data === hoje ? 'Começar de novo' : 'Começar treino'}
            </Botao>
          )}
        </div>,
        document.body,
      )}
      {outro && (
        <Confirmar
          aberta={encerrar}
          aoFechar={() => setEncerrar(false)}
          titulo={`Encerrar o ${outro.nome}?`}
          texto={feitas > 0 ? `O app só acompanha um treino por vez. As séries que você já anotou no ${outro.nome} ficam guardadas.` : `O app só acompanha um treino por vez. O ${outro.nome} ainda não tem série anotada e será apagado.`}
          acao={`Encerrar e começar ${treino.nome}`}
          aoConfirmar={() => comecar(treino.id, hoje)}
        />
      )}
    </main>
  );
}

function Carga({ exercicio, sugestao }: { exercicio: Exercicio; sugestao?: Sugestao }) {
  if (!sugestao) return <span className="treino-carga" />;
  const { carga, tipo, subida } = sugestao;
  const cada = /Com dois/.test(exercicio.comoAnotarCarga) ? 'cada halter' : /de um lado/.test(exercicio.comoAnotarCarga) ? 'cada lado' : null;
  if (!carga) return <span className="treino-carga miudo">{carga === 0 ? (exercicio.tipoCarga === 'peso-corporal' ? 'Peso do corpo' : 'Sem carga') : 'Você escolhe'}</span>;
  return (
    <span className="treino-carga">
      <span className="numero">
        {formatarNumero(carga)}
        <small>kg</small>
      </span>
      {cada && <span className="miudo">{cada}</span>}
      {tipo !== 'manter' && (
        <span className={`miudo ${tipo}`}>
          {tipo === 'subir' && <Icone nome="subir" tamanho={14} />}
          {tipo === 'subir' ? `mais ${formatarKg(subida)}` : 'mais leve'}
        </span>
      )}
    </span>
  );
}

function Item({ item, exercicio, prefs, pesoCorporal, aquece }: { item: ItemTreino; exercicio: Exercicio; prefs: Preferencias; pesoCorporal?: number; aquece: boolean }) {
  const original = EXERCICIOS[item.exercicio];
  const trocado = exercicio.id !== original.id;
  const historico = useHistorico(exercicio.id);
  const outroLado = trocado ? original.id : (item.opcoes?.[0]?.exercicio ?? exercicio.id);
  const historicoDoOutro = useHistorico(outroLado);
  const sugestao = historico && sugerirCarga({ item, exercicio, historico, incrementos: prefs.incrementos });
  const aviso = historico && historicoDoOutro && sugerirTroca({ item, exercicio, historico, historicoDoOutro, pesoCorporal });
  const leves = aquece && sugestao?.carga ? aquecimento({ exercicio, carga: sugestao.carga, barraKg: prefs.barraKg, incrementos: prefs.incrementos }) : [];
  const faltam = exercicio.equipamentos.filter((e) => prefs.equipamentos[e] === false);
  const opcoes = trocado ? [] : (item.opcoes ?? []);

  const gravar = (para: ExercicioId): Promise<void> =>
    salvarPreferencias((p) => {
      const { [item.exercicio]: _, ...trocas } = p.trocas;
      return { trocas: para === item.exercicio ? trocas : { ...trocas, [item.exercicio]: para } };
    });
  const trocar = (para: ExercicioId): void => {
    gravar(para).then(
      () => avisar(para === original.id ? `${original.nomeCurto} de volta ao treino` : `${EXERCICIOS[para].nomeCurto} no lugar de ${original.nomeCurto}`, { acao: { nome: 'Desfazer', fazer: () => void gravar(exercicio.id).catch(avisarErro) } }),
      avisarErro,
    );
  };

  return (
    <li className="treino-item">
      <Link para={`exercicio/${exercicio.id}`} className="item">
        <MiniExercicio id={exercicio.id} />
        <span className="cresce">
          <span className="forte">{exercicio.nomeCurto}</span>
          {trocado && <span className="miudo">no lugar de {original.nomeCurto}</span>}
          <span className="apoio">{descreverSeries({ ...item, faixa: faixaPara(item, exercicio) }, true).replace(/\b(\d+)–\1\b/, '$1')}</span>
          <span className="miudo">{maiuscula(emLista(exercicio.equipamentos.map((e) => EQUIPAMENTOS[e].nome.toLowerCase())).replace(/\b(smith|scott)\b/g, maiuscula))}</span>
        </span>
        <Carga exercicio={exercicio} sugestao={sugestao} />
      </Link>
      {aquece && exercicio.pesado && sugestao?.carga === null && (
        <p className="miudo treino-nota">
          <Icone nome="fogo" tamanho={18} />
          <span>Antes, 2 séries leves: 10 e 5 repetições com metade do peso</span>
        </p>
      )}
      {leves.length > 0 && (
        <p className="miudo treino-nota">
          <Icone nome="fogo" tamanho={18} />
          <span>Antes, séries leves: {emLista(leves.map((l) => (l.carga ? `${formatarKg(l.carga)} × ${l.reps}`.replace(/ /g, '\u00a0') : `${l.reps} sem carga`)))}</span>
        </p>
      )}
      {faltam.length > 0 && (
        <p className="miudo treino-nota alerta">
          <Icone nome="alerta" tamanho={18} />
          <span>Sua unidade não tem {emLista(faltam.map((e) => EQUIPAMENTOS[e].nome.toLowerCase()))}. Toque no exercício para trocar.</span>
        </p>
      )}
      {aviso ? (
        <div className="cartao raio treino-aviso">
          <p>{aviso.motivo}</p>
          <Botao tamanho="pequeno" icone="trocar" onClick={() => trocar(aviso.para)}>
            {aviso.para === original.id ? `Voltar para ${original.nomeCurto}` : (item.opcoes?.find((o) => o.exercicio === aviso.para)?.rotulo ?? 'Trocar')}
          </Botao>
        </div>
      ) : trocado ? (
        <Botao variante="fantasma" tamanho="pequeno" icone="trocar" className="treino-opcao" onClick={() => trocar(original.id)}>
          Voltar para {original.nomeCurto}
        </Botao>
      ) : (
        opcoes.map((o) => (
          <Botao key={o.exercicio} variante="fantasma" tamanho="pequeno" icone="trocar" className="treino-opcao" onClick={() => trocar(o.exercicio)}>
            {o.rotulo}
          </Botao>
        ))
      )}
    </li>
  );
}
