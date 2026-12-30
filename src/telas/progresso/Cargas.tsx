import { useMemo, useState } from 'react';
import { EXERCICIOS } from '../../dados/exercicios/index.ts';
import { TREINOS } from '../../dados/treinos.ts';
import type { DataISO, Exercicio, ExercicioId, Preferencias, RegistroPeso, Serie } from '../../dominio/tipos.ts';
import { NOMES_DIA, diaSemana, diasEntre, formatarData, somarDias } from '../../logica/datas.ts';
import { NOMES_NIVEL, cargasPorDia, nivelDeForca, pontosDoExercicio, projetarForca, tendenciaForca, type NivelForca, type PontoForca } from '../../logica/desempenho.ts';
import { pesoEm } from '../../logica/peso.ts';
import { arredondar, emLista, formatarKg, formatarNumero } from '../../logica/texto.ts';
import { acharNoPlano, capaDe, exercicioDoItem } from '../../nucleo/plano.ts';
import { ir } from '../../nucleo/rotas.ts';
import { Icone } from '../../ui/Icone.tsx';
import { Abas, Botao, Folha, Link, Secao } from '../../ui/componentes.tsx';
import { Fagulha, Grafico, faixa, linha, naLinha } from '../../ui/graficos.tsx';
import { MiniExercicio } from '../../ui/pecas.tsx';

const SEMANAS_PREVISTAS = 8;
const DIAS_PERTO = 84;
const DIAS_NA_LISTA = 5;
/** Janela do melhor 1RM usado para o nível: um dia ruim não rebaixa ninguém. */
const DIAS_DO_NIVEL = 28;

const PERIODOS = [
  { id: 'perto', nome: 'Últimos 3 meses' },
  { id: 'tudo', nome: 'Desde o começo' },
] as const;

/** Melhor 1RM das 4 semanas até o último treino do exercício. */
export const melhorRecente = (pontos: PontoForca[]): number => Math.max(0, ...pontos.filter((p) => diasEntre(p.data, pontos[pontos.length - 1].data) < DIAS_DO_NIVEL).map((p) => p.e1rm));

/** Exercícios do plano na ordem dos treinos, já com as trocas; depois, os outros que têm registro. */
function ordenar(prefs: Preferencias, feitos: Set<ExercicioId>): { com: ExercicioId[]; sem: ExercicioId[] } {
  const doPlano = new Set(TREINOS.flatMap((t) => t.itens.map((i) => exercicioDoItem(i, prefs.trocas).id)));
  return { com: [...[...doPlano].filter((e) => feitos.has(e)), ...[...feitos].filter((e) => !doPlano.has(e))], sem: [...doPlano].filter((e) => !feitos.has(e)) };
}

/** Séries de um dia, juntando as de mesma carga. Ex.: 40 kg × 8, 8 e 7. */
function descreverDia(ex: Exercicio, series: Serie[]): string[] {
  const grupos: { carga: number; reps: number[] }[] = [];
  for (const s of series) {
    const g = grupos.at(-1);
    if (g?.carga === s.carga) g.reps.push(s.reps);
    else grupos.push({ carga: s.carga, reps: [s.reps] });
  }
  const un = ex.medida === 'segundos' ? 's' : 'repetições';
  const mais = ex.tipoCarga === 'peso-corporal' ? '+' : '';
  return grupos.map((g) => (g.carga > 0 ? `${mais}${formatarKg(g.carga)} × ${emLista(g.reps)}${ex.medida === 'segundos' ? ' s' : ''}` : `${emLista(g.reps)} ${un}`));
}

interface Props {
  hoje: DataISO;
  prefs: Preferencias;
  pesos: RegistroPeso[];
  series: Serie[];
  escolhido: ExercicioId | null;
  aoEscolher: (id: ExercicioId) => void;
}

export function Cargas({ hoje, prefs, pesos, series, escolhido, aoEscolher }: Props) {
  const [trocando, setTrocando] = useState(false);
  const porExercicio = useMemo(() => {
    const mapa = new Map<ExercicioId, Serie[]>();
    for (const s of series) if (!s.aquecimento) mapa.set(s.exercicio, [...(mapa.get(s.exercicio) ?? []), s]);
    return mapa;
  }, [series]);
  const { com, sem } = useMemo(() => ordenar(prefs, new Set(porExercicio.keys())), [prefs, porExercicio]);
  const id = escolhido ?? com[0] ?? sem[0];
  const ex = EXERCICIOS[id];
  const suas = porExercicio.get(id) ?? [];

  const resumo = (e: ExercicioId): string => {
    const ultimo = cargasPorDia(porExercicio.get(e)!).at(-1)!;
    const x = EXERCICIOS[e];
    const feito = x.medida === 'segundos' ? `${ultimo.reps} s` : ultimo.carga > 0 ? `${formatarKg(ultimo.carga)} × ${ultimo.reps}` : `${ultimo.reps} repetições`;
    return `${feito} em ${formatarData(ultimo.data, 'dia-mes')}`;
  };
  const linhaDaLista = (e: ExercicioId, feito: boolean) => {
    const dias = feito ? cargasPorDia(porExercicio.get(e)!) : [];
    const semCarga = dias.every((d) => d.carga === 0);
    return (
      <button key={e} type="button" className="item" aria-current={e === id || undefined} onClick={() => (setTrocando(false), aoEscolher(e))} style={feito ? undefined : { opacity: 0.62 }}>
        <MiniExercicio id={e} tamanho={54} />
        <span className="cresce">
          <span className="forte">{EXERCICIOS[e].nomeCurto}</span>
          <span className="miudo" style={{ display: 'block' }}>
            {feito ? resumo(e) : 'Ainda sem registro'}
          </span>
        </span>
        {e === id ? <Icone nome="certo" className="progresso-escolhido" /> : <Fagulha valores={dias.map((d) => (semCarga ? d.reps : d.carga))} />}
      </button>
    );
  };

  return (
    <>
      <button type="button" className="progresso-seletor" aria-haspopup="dialog" onClick={() => setTrocando(true)}>
        <MiniExercicio id={id} tamanho={64} />
        <span className="cresce">
          <span className="subtitulo">{ex.nomeCurto}</span>
          <span className="miudo">{com.length > 1 ? `Ver outro, ${com.length} com registro` : 'Ver outro exercício'}</span>
        </span>
        <Icone nome="descer" />
      </button>
      {suas.length ? (
        <Detalhe key={id} ex={ex} series={suas} hoje={hoje} pesos={pesos} pesoInicial={prefs.perfil.pesoInicial} />
      ) : (
        <SemRegistro ex={ex} prefs={prefs} />
      )}
      <Folha aberta={trocando} aoFechar={() => setTrocando(false)} titulo="Escolher exercício">
        {com.length > 0 && <div className="lista">{com.map((e) => linhaDaLista(e, true))}</div>}
        {sem.length > 0 && (
          <>
            {com.length > 0 && (
              <h3 className="forte" style={{ margin: '22px 0 4px' }}>
                Ainda sem registro
              </h3>
            )}
            <div className="lista">{sem.map((e) => linhaDaLista(e, false))}</div>
          </>
        )}
      </Folha>
    </>
  );
}

function SemRegistro({ ex, prefs }: { ex: Exercicio; prefs: Preferencias }) {
  const onde = acharNoPlano(ex.id, prefs.trocas)[0]?.treino;
  return (
    <div className="progresso-vazio">
      <img src={capaDe(ex.id)} alt="" className="sangra" />
      <h2 className="subtitulo">Nenhuma série anotada</h2>
      <p className="apoio">
        Anote {ex.medida === 'segundos' ? 'o tempo' : 'a carga e as repetições'} durante o treino. No primeiro dia o ponto já aparece aqui; depois de 3 dias em 2 semanas, o app mostra a tendência.
      </p>
      <Botao variante="raio" largo onClick={() => ir(onde ? `treino/${onde.id}` : 'treino')} style={{ marginTop: 18 }}>
        {onde ? `Abrir ${onde.nome}` : 'Abrir os treinos'}
      </Botao>
    </div>
  );
}

function Detalhe({ ex, series, hoje, pesos, pesoInicial }: { ex: Exercicio; series: Serie[]; hoje: DataISO; pesos: RegistroPeso[]; pesoInicial: number }) {
  const [marcado, setMarcado] = useState<number | null>(null);
  const [periodo, setPeriodo] = useState<'perto' | 'tudo'>('perto');
  const [todos, setTodos] = useState(false);
  const tempo = ex.medida === 'segundos';
  const corpo = ex.tipoCarga === 'peso-corporal';
  const dias = useMemo(() => cargasPorDia(series).map((d) => ({ ...d, x: naLinha(d.data) })), [series]);
  const pontos = useMemo(() => (tempo ? [] : pontosDoExercicio(ex.id, series, pesos, pesoInicial)), [tempo, ex.id, series, pesos, pesoInicial]);
  const tendencia = useMemo(() => tendenciaForca(pontos), [pontos]);
  const previsao = useMemo(() => projetarForca(pontos, SEMANAS_PREVISTAS), [pontos]);

  const lido = dias.find((d) => d.x === marcado) ?? dias[dias.length - 1];
  const forca = pontos.find((p) => p.data === lido.data);
  const longo = dias[dias.length - 1].x - dias[0].x > DIAS_PERTO;
  const fimX = dias[dias.length - 1].x;
  const de = longo && periodo === 'perto' ? fimX - DIAS_PERTO : dias[0].x - 3;
  const ate = previsao.length ? fimX + SEMANAS_PREVISTAS * 7 : Math.max(fimX + 3, dias[0].x + 25);

  // Sem carga ou com o corpo somado ao 1RM, a carga fica só no número: na mesma escala ela achataria o gráfico.
  const cargas = tempo ? dias.map((d) => ({ x: d.x, y: d.reps })) : corpo ? [] : dias.map((d) => ({ x: d.x, y: d.carga }));
  const rms = pontos.map((p) => ({ x: naLinha(p.data), y: p.e1rm }));
  const soReps = !tempo && !cargas.some((c) => c.y > 0) && rms.length === 0;
  const base = soReps ? dias.map((d) => ({ x: d.x, y: d.reps })) : cargas;
  const leque = previsao.map((p) => ({ x: fimX + p.semana * 7, y: p.valor, min: p.min, max: p.max }));
  const vistos = [...base, ...rms].filter((p) => p.x >= de).map((p) => p.y).concat(leque.flatMap((l) => [l.min, l.max]));
  const folga = Math.max(tempo || soReps ? 4 : 2, (Math.max(...vistos) - Math.min(...vistos)) * 0.12);
  const [min, max] = [Math.max(0, Math.min(...vistos) - folga), Math.max(...vistos) + folga];
  const final = previsao.at(-1);
  const pontual = dias.filter((d) => d.x >= de).length <= 30;

  const nivel = pontos.length ? nivelDeForca(ex.id, melhorRecente(pontos), pesoEm(pesos, hoje, pesoInicial)) : null;
  const porDia = [...dias].reverse().map((d) => ({ data: d.data, linhas: descreverDia(ex, series.filter((s) => s.data === d.data)) }));
  const forte = tempo || soReps; // a linha azul é a própria medida, sem 1RM

  return (
    <>
      <div className="progresso-leitura dois" aria-live="polite">
        {forte ? (
          <div>
            <p className="numero">
              {formatarNumero(lido.reps, 0)}
              <small>{tempo ? 's' : 'reps'}</small>
            </p>
            <p className="miudo">{tempo ? 'Maior tempo do dia' : 'Mais repetições do dia'}</p>
          </div>
        ) : (
          <>
            <div>
              <p className="numero">
                {forca ? formatarNumero(forca.e1rm, 1) : '–'}
                {forca && <small>kg</small>}
              </p>
              <p className="miudo chave">
                <i className="traco" />
                1RM estimado
              </p>
            </div>
            <div>
              <p className="numero">
                {corpo && lido.carga > 0 && '+'}
                {corpo && lido.carga === 0 ? lido.reps : formatarNumero(lido.carga)}
                <small>{corpo && lido.carga === 0 ? 'reps' : `kg × ${lido.reps}`}</small>
              </p>
              <p className="miudo chave">
                {!corpo && <i className="traco segundo" />}
                {corpo ? 'Com o peso do corpo' : 'Maior carga'}
              </p>
            </div>
          </>
        )}
        <p className="miudo dia">{lido === dias[dias.length - 1] ? `Último treino, ${formatarData(lido.data, 'dia-mes')}` : `${NOMES_DIA[diaSemana(lido.data)]}, ${formatarData(lido.data, 'dia-mes')}`}</p>
      </div>

      <div className="sangra">
        <Grafico
          altura={272}
          de={de}
          ate={ate}
          min={min}
          max={max}
          unidade={tempo ? 's' : soReps ? 'rep' : 'kg'}
          paradas={dias.filter((d) => d.x >= de).map((d) => d.x)}
          marcado={marcado}
          aoMarcar={setMarcado}
          rotulo={`${ex.nomeCurto}: ${dias.length} ${dias.length === 1 ? 'dia' : 'dias'} com registro.${final ? ` Previsão para 8 semanas: ${formatarNumero(final.min, 0)} a ${formatarNumero(final.max, 0)} kg de 1RM.` : ''}`}
        >
          {(g) => (
            <>
              {final && (
                <>
                  <path d={faixa(g, leque)} className="leque" />
                  <path d={linha(g, leque)} className="previsao" />
                </>
              )}
              <g clipPath={g.recorte}>
                <path d={linha(g, base)} className={forte ? 'tinta' : 'tinta segunda'} />
                <path d={linha(g, rms)} className="tinta" />
                {base.filter((p) => p.x === lido.x || pontual).map((p) => (
                  <circle key={`c${p.x}`} cx={g.x(p.x)} cy={g.y(p.y)} r={p.x === lido.x ? 6 : 3} className={`ponto${forte ? '' : ' segundo'}${p.x === lido.x ? ' lido' : ''}`} />
                ))}
                {rms.filter((p) => p.x === lido.x || pontual).map((p) => (
                  <circle key={`r${p.x}`} cx={g.x(p.x)} cy={g.y(p.y)} r={p.x === lido.x ? 6.5 : 3.2} className={`ponto${p.x === lido.x ? ' lido' : ''}`} />
                ))}
              </g>
              {final && (
                <text className="nota" x={g.dir} y={g.y(final.max) - 9} textAnchor="end">
                  Previsão
                </text>
              )}
            </>
          )}
        </Grafico>
      </div>
      {longo && (
        <div style={{ marginTop: 12 }}>
          <Abas itens={PERIODOS} valor={periodo} aoMudar={(v) => (setMarcado(null), setPeriodo(v))} rotulo="Período do gráfico" />
        </div>
      )}

      {!forte && (
        <p className="apoio" style={{ marginTop: 14 }}>
          {pontos.length
            ? `1RM é o peso que você levantaria uma única vez. O app calcula pela melhor série de cada treino${corpo ? ', somando o peso do seu corpo' : ''}.`
            : 'Acima de 15 repetições não dá para estimar o 1RM, o peso que você levantaria uma única vez. Aqui vale acompanhar a carga.'}
        </p>
      )}

      {!forte && pontos.length > 0 && (
        <Secao titulo="Tendência">
          {tendencia && final ? (
            <Tendencia ritmo={tendencia.kgPorSemana} porCento={tendencia.percentualPorSemana} confianca={tendencia.confianca} final={final} fim={somarDias(dias[dias.length - 1].data, SEMANAS_PREVISTAS * 7)} />
          ) : (
            <p className="apoio">Falta treino para comparar. Com 3 dias deste exercício ao longo de 2 semanas, aparecem o ritmo e a previsão.</p>
          )}
        </Secao>
      )}

      {nivel && <Nivel nivel={nivel} rm={melhorRecente(pontos)} />}

      <Secao
        titulo="Séries por dia"
        acao={
          <Link para={`exercicio/${ex.id}`} className="forte progresso-atalho">
            Ver execução
          </Link>
        }
      >
        <ul className="lista">
          {(todos ? porDia : porDia.slice(0, DIAS_NA_LISTA)).map((d) => (
            <li key={d.data} className="progresso-dia">
              <span className="miudo">{formatarData(d.data, 'curta')}</span>
              <span>
                {d.linhas.map((l, i) => (
                  <span key={i} className="forte">
                    {l}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
        {porDia.length > DIAS_NA_LISTA && (
          <Botao variante="placa" largo style={{ marginTop: 8 }} onClick={() => setTodos(!todos)}>
            {todos ? 'Mostrar menos' : `Mostrar os ${porDia.length} dias`}
          </Botao>
        )}
      </Secao>
    </>
  );
}

function Tendencia({ ritmo, porCento, confianca, final, fim }: { ritmo: number; porCento: number; confianca: 'baixa' | 'media' | 'boa'; final: { min: number; max: number }; fim: DataISO }) {
  const parado = Math.abs(porCento) < 0.1;
  // Em carga leve, os dois lados da faixa arredondam para o mesmo número.
  const casas = Math.round(final.min) === Math.round(final.max) ? 1 : 0;
  return (
    <>
      <div className="placar progresso-chegada">
        <div>
          <p className="numero">
            {parado ? 'Estável' : `${ritmo > 0 ? '+' : ''}${formatarNumero(ritmo, 1)}`}
            {!parado && <small>kg</small>}
          </p>
          <p className="miudo">{parado ? 'nas últimas 12 semanas' : 'de 1RM por semana'}</p>
        </div>
        <div>
          <p className="numero">
            {formatarNumero(final.min, casas)} a {formatarNumero(final.max, casas)}
            <small>kg</small>
          </p>
          <p className="miudo">previsão para {formatarData(fim, 'dia-mes')}</p>
        </div>
      </div>
      {confianca === 'baixa' ? (
        <p className="apoio progresso-aviso">
          <Icone nome="alerta" tamanho={20} />
          <span>Previsão fraca: os treinos ainda são poucos ou variam muito. Use só como ideia.</span>
        </p>
      ) : (
        <p className="miudo" style={{ marginTop: 12 }}>
          {confianca === 'boa' ? 'Previsão com boa base nos seus treinos.' : 'Previsão razoável: mais treinos deixam a faixa mais certa.'} Ela conta que o ganho fica mais lento com o tempo.
        </p>
      )}
    </>
  );
}

function Nivel({ nivel, rm }: { nivel: NivelForca; rm: number }) {
  return (
    <Secao titulo="Nível de força">
      <p className="titulao progresso-nivel">{nivel.nome}</p>
      <div className="progresso-degraus" role="img" aria-label={`Nível ${nivel.indice + 1} de ${NOMES_NIVEL.length}`}>
        {NOMES_NIVEL.map((n, i) => (
          <i key={n} style={{ '--p': i < nivel.indice ? 1 : i === nivel.indice ? nivel.fracao : 0 } as React.CSSProperties} />
        ))}
      </div>
      <div className="linha entre miudo">
        <span>{NOMES_NIVEL[0]}</span>
        <span>{NOMES_NIVEL[5]}</span>
      </div>
      <p className="apoio" style={{ marginTop: 12 }}>
        {nivel.proximo
          ? `Faltam ${formatarKg(Math.max(0.1, arredondar(nivel.proximo.kg - rm, 1)))} de 1RM para ${nivel.proximo.nome}, que começa em ${formatarKg(nivel.proximo.kg)} no seu peso.`
          : 'É o nível mais alto da escala para o seu peso.'}{' '}
        A conta usa o seu melhor 1RM das últimas 4 semanas de treino, {formatarKg(arredondar(rm, 1))}.
      </p>
    </Secao>
  );
}
