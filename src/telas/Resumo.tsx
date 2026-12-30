import { useEffect, useRef, useState, type CSSProperties } from 'react';
import '../estilos/resumo.css';
import { concluirSessao, descartarSessao } from '../banco/consultas.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { treinoPorId } from '../dados/treinos.ts';
import type { DataISO, ItemTreino, MusculoId, Preferencias, Serie, Sessao } from '../dominio/tipos.ts';
import { formatarData } from '../logica/datas.ts';
import { cargasPorDia, recordes, volumeSemanal, type Recorde } from '../logica/desempenho.ts';
import { sugerirCarga } from '../logica/progressao.ts';
import { emLista, formatarKg, formatarNumero, maiuscula } from '../logica/texto.ts';
import { useHistorico, useHoje, usePreferencias, useSeries, useSessoes } from '../nucleo/ganchos.ts';
import { capaDe, treinoCom } from '../nucleo/plano.ts';
import { ir, type Rota } from '../nucleo/rotas.ts';
import { Cena } from '../ui/Cena.tsx';
import { Icone } from '../ui/Icone.tsx';
import { Botao, Cabecalho, Confirmar, Esqueleto, Link, Secao, Vazio, avisar, avisarErro } from '../ui/componentes.tsx';
import { MiniExercicio } from '../ui/pecas.tsx';

const ORDEM: Recorde['tipo'][] = ['carga', 'reps', '1rm'];
const unidade = (r: Recorde): string => (r.tipo !== 'reps' ? 'kg' : EXERCICIOS[r.exercicio].medida === 'segundos' ? 's' : 'reps');
/** "Maior carga, antes 45 kg" */
function descrever(r: Recorde): string {
  const antes = `antes ${formatarNumero(r.antes)} ${unidade(r)}`;
  if (r.tipo === '1rm') return `Força estimada de ${formatarKg(r.valor)} em uma repetição, ${antes}`;
  if (r.tipo === 'carga') return `Maior carga, ${antes}`;
  return `${unidade(r) === 's' ? 'Mais tempo' : 'Mais repetições nesse peso'}, ${antes}`;
}
const volumeDe = (series: Serie[]): number => cargasPorDia(series).reduce((n, d) => n + d.volume, 0);
const antesDe = (a: Sessao, b: Sessao): boolean => a.data < b.data || (a.data === b.data && a.inicio < b.inicio);

export default function Resumo({ rota }: { rota: Rota }) {
  const hoje = useHoje();
  const prefs = usePreferencias();
  const sessoes = useSessoes();
  const series = useSeries();
  const [apagando, setApagando] = useState(false);

  if (!prefs || !sessoes || !series)
    return (
      <main className="tela pilha">
        <Cabecalho padrao="treino" />
        <Esqueleto altura={380} />
        <Esqueleto altura={90} />
        <Esqueleto altura={160} />
      </main>
    );

  const sessao = sessoes.find((s) => s.id === rota.partes[0]);
  if (!sessao)
    return (
      <main className="tela">
        <Cabecalho titulo="Resumo do treino" padrao="treino" />
        <Vazio icone="treino" titulo="Este treino não existe mais">
          <Botao style={{ marginTop: 14 }} onClick={() => ir('treino', { substituir: true })}>
            Ver os treinos
          </Botao>
        </Vazio>
      </main>
    );

  const treino = treinoCom(sessao.treino, prefs.series);
  const feitas = series.filter((s) => s.sessao === sessao.id && !s.aquecimento);
  const anteriores = sessoes.filter((s) => s.fim !== null && antesDe(s, sessao));
  const idsAntes = new Set(anteriores.map((s) => s.id));
  const batidos = recordes(feitas, series.filter((s) => idsAntes.has(s.sessao)));
  // O maior destaque é a carga nova, depois os exercícios pesados, depois o maior salto.
  const batidosEmOrdem = [...batidos].sort(
    (a, b) => ORDEM.indexOf(a.tipo) - ORDEM.indexOf(b.tipo) || Number(EXERCICIOS[b.exercicio].pesado) - Number(EXERCICIOS[a.exercicio].pesado) || b.valor / b.antes - a.valor / a.antes,
  );
  const porExercicio = [...new Set(batidosEmOrdem.map((r) => r.exercicio))].map((id) => batidosEmOrdem.filter((r) => r.exercicio === id));
  const grupos = [...new Set(feitas.map((s) => `${s.exercicioPlano} ${s.exercicio}`))].map((chave) => feitas.filter((s) => `${s.exercicioPlano} ${s.exercicio}` === chave));
  const fora = treino.itens.filter((i) => !feitas.some((s) => s.exercicioPlano === i.exercicio));
  const volume = volumeDe(feitas);
  const igual = anteriores.filter((s) => s.treino === sessao.treino).at(-1);
  const diferenca = igual ? Math.round(volume - volumeDe(series.filter((s) => s.sessao === igual.id))) : 0;
  const minutos = sessao.fim === null ? null : Math.round((sessao.fim - sessao.inicio) / 60_000);

  const apagar = (): void => {
    descartarSessao(sessao.id).then(() => (ir('treino', { substituir: true }), avisar('Treino apagado')), avisarErro);
  };

  return (
    <main className="tela">
      {batidos.length ? <Recordes total={batidos.length} porExercicio={porExercicio} /> : <Corpo titulo={sessao.fim === null ? 'Em andamento' : 'Treino feito'} series={feitas} data={sessao.data} />}

      <section className="resumo-placar">
        <h1 className="titulo">
          {treino.nome}
          <span className="apoio">{sessao.data === hoje ? 'Hoje' : maiuscula(formatarData(sessao.data, 'longa'))}</span>
        </h1>
        <div className="resumo-numeros">
          {minutos !== null && (
            <p className="numero">
              {minutos}
              <small>min</small>
            </p>
          )}
          <p className="numero">
            {feitas.length}
            <small>{feitas.length === 1 ? 'série' : 'séries'}</small>
          </p>
          <p className="numero">
            {formatarNumero(volume, 0)}
            <small>kg</small>
          </p>
        </div>
        {igual && feitas.length > 0 && (
          <p className="apoio">
            {diferenca === 0
              ? `O mesmo peso somado de ${formatarData(igual.data, 'dia-mes')}.`
              : `${formatarNumero(Math.abs(diferenca), 0)} kg a ${diferenca > 0 ? 'mais' : 'menos'} que em ${formatarData(igual.data, 'dia-mes')}, somando todas as repetições.`}
          </p>
        )}
      </section>

      <Secao titulo="Exercícios">
        {grupos.length === 0 ? (
          <Vazio icone="treino" titulo="Nenhuma série anotada">
            As séries que você anota durante o treino aparecem aqui, ao lado das do treino anterior.
          </Vazio>
        ) : (
          <ol className="lista">
            {grupos.map((g) => (
              <Feito key={`${g[0].exercicioPlano} ${g[0].exercicio}`} series={g} sessao={sessao} hoje={hoje} prefs={prefs} item={treino.itens.find((i) => i.exercicio === g[0].exercicioPlano)} />
            ))}
          </ol>
        )}
        {fora.length > 0 && grupos.length > 0 && <p className="apoio resumo-fora">Ficou de fora: {emLista(fora.map((i) => EXERCICIOS[prefs.trocas[i.exercicio] ?? i.exercicio].nomeCurto))}.</p>}
      </Secao>

      {sessao.fim !== null && <Notas key={sessao.id} sessao={sessao} />}

      <Botao variante="perigo" largo icone="lixeira" className="resumo-apagar" onClick={() => setApagando(true)}>
        Apagar treino
      </Botao>
      <Confirmar
        aberta={apagando}
        aoFechar={() => setApagando(false)}
        titulo="Apagar este treino?"
        texto={`${feitas.length === 0 ? 'O treino some' : feitas.length === 1 ? 'A série anotada some' : `As ${feitas.length} séries anotadas somem`} do histórico, dos gráficos e das próximas sugestões de carga. Não dá para desfazer.`}
        acao="Apagar treino"
        aoConfirmar={apagar}
      />
    </main>
  );
}

/* ---------- recompensa ---------- */

/** Conta do valor antigo até o novo, uma vez. */
function useSubida(de: number, ate: number): number {
  const [fracao, setFracao] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0));
  useEffect(() => {
    let quadro = 0;
    const inicio = performance.now() + 250;
    const passo = (t: number): void => {
      const f = Math.min(1, Math.max(0, (t - inicio) / 600));
      setFracao(1 - (1 - f) ** 3);
      if (f < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, []);
  return fracao === 1 ? ate : Math.round((de + (ate - de) * fracao) * 2) / 2;
}

function Recordes({ total, porExercicio: [[principal, ...extras], ...outros] }: { total: number; porExercicio: Recorde[][] }) {
  const valor = useSubida(principal.antes, principal.valor);
  return (
    <>
      <section className="resumo-recorde sangra">
        <img src={capaDe(principal.exercicio)} alt="" />
        <Cabecalho solto padrao="treino" />
        <div className="resumo-recorde-texto">
          <p className="resumo-selo">
            <Icone nome="trofeu" tamanho={22} />
            {total === 1 ? 'Recorde batido' : `${total} recordes batidos`}
          </p>
          <p className="numero" aria-label={`${formatarNumero(principal.valor)} ${unidade(principal)}`}>
            {formatarNumero(principal.tipo === 'reps' ? Math.round(valor) : valor)}
            <small>{unidade(principal)}</small>
          </p>
          <p className="subtitulo">{EXERCICIOS[principal.exercicio].nomeCurto}</p>
          {[principal, ...extras].map((r) => (
            <p key={r.tipo} className="apoio">
              {descrever(r)}
            </p>
          ))}
        </div>
      </section>
      {outros.length > 0 && (
        <ul className="lista resumo-outros" aria-label="Outros recordes">
          {outros.map((lista) => (
            <li key={lista[0].exercicio} className="item">
              <p className="numero">
                {formatarNumero(lista[0].valor)}
                <small>{unidade(lista[0])}</small>
              </p>
              <div className="cresce">
                <p className="forte">{EXERCICIOS[lista[0].exercicio].nomeCurto}</p>
                {lista.map((r) => (
                  <p key={r.tipo} className="miudo">
                    {descrever(r)}
                  </p>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Sem recorde, o destaque é o corpo: quanto mais séries, mais aceso o músculo. */
function Corpo({ titulo, series, data }: { titulo: string; series: Serie[]; data: DataISO }) {
  const volume = volumeSemanal(series, EXERCICIOS, data);
  const maior = Math.max(1, ...Object.values(volume));
  const musculos = Object.keys(volume) as MusculoId[];
  const primarios = musculos.filter((m) => series.some((s) => EXERCICIOS[s.exercicio].musculos.primarios.includes(m)));
  return (
    <section className="resumo-corpo sangra">
      <Cena
        id={null}
        altura="100%"
        capa={capaDe('atleta')}
        gira={14}
        enquadre={{ centro: [0, 0.98, 0], altura: 2.02, azimute: 28 }}
        primarios={primarios}
        secundarios={musculos.filter((m) => !primarios.includes(m))}
        forca={Object.fromEntries(musculos.map((m) => [m, 0.35 + (0.65 * volume[m]!) / maior]))}
        rotulo="Atleta com os músculos trabalhados neste treino em destaque"
      />
      <Cabecalho solto padrao="treino" />
      <p className="titulao">{titulo}</p>
    </section>
  );
}

/* ---------- exercício por exercício ---------- */

function Feito({ series, sessao, hoje, prefs, item }: { series: Serie[]; sessao: Sessao; hoje: DataISO; prefs: Preferencias; item?: ItemTreino }) {
  const exercicio = EXERCICIOS[series[0].exercicio];
  const historico = useHistorico(exercicio.id, sessao.id);
  const antes = historico?.[0];
  const proxima = item && historico && sugerirCarga({ item, exercicio, historico: [{ data: sessao.data, series }, ...historico], incrementos: prefs.incrementos });
  const colunas = Math.max(series.length, antes?.series.length ?? 0, 4);
  // Mesma carga em todas as séries: ela aparece uma vez só e ficam as repetições.
  const linha = (data: DataISO, lista: Serie[], classe?: string) => {
    const carga = lista.every((s) => s.carga === lista[0].carga) ? lista[0].carga : null;
    return (
      <li className={classe}>
        <span className="miudo">{data === hoje ? 'Hoje' : formatarData(data, 'dia-mes')}</span>
        <span className="resumo-peso">{carga ? `${formatarKg(carga)} ×` : ''}</span>
        {lista.map((s) => (
          <span key={s.id} className="numero">
            {carga === null && s.carga > 0 && (
              <small className="resumo-mista">{formatarNumero(s.carga)} ×</small>
            )}
            {s.reps}
            {exercicio.medida === 'segundos' && <small>s</small>}
          </span>
        ))}
      </li>
    );
  };
  const kg = proxima?.carga;
  const quandoVolta = `No próximo ${treinoPorId(sessao.treino).nome}`;
  const semForca = exercicio.id === 'barra-fixa' && !kg && series[0].reps < (item?.faixa.min ?? 0);
  return (
    <li className="resumo-feito">
      <Link para={`exercicio/${exercicio.id}`} className="linha">
        <MiniExercicio id={exercicio.id} tamanho={52} />
        <span className="cresce">
          <span className="forte">{exercicio.nomeCurto}</span>
          {proxima && (
            <span className={`apoio ${proxima.tipo}`}>
              {proxima.tipo === 'subir' && <Icone nome="subir" tamanho={16} />}
              {semForca ? `${quandoVolta}, use o graviton` : !kg ? `${quandoVolta}, sem carga extra` : `${quandoVolta}, ${{ subir: 'suba para', baixar: 'baixe para', manter: 'repita', 'primeira-vez': 'use' }[proxima.tipo]} ${formatarKg(kg)}`}
            </span>
          )}
        </span>
        <Icone nome="avancar" tamanho={18} className="fraco" />
      </Link>
      <ol className="resumo-series" style={{ '--n': colunas } as CSSProperties} data-rola>
        {linha(sessao.data, series, 'agora')}
        {antes && linha(antes.data, antes.series)}
      </ol>
      {historico && !antes && <p className="miudo">Primeira vez neste exercício. No próximo treino, a comparação aparece aqui.</p>}
    </li>
  );
}

/* ---------- anotação ---------- */

function Notas({ sessao }: { sessao: Sessao }) {
  const [texto, setTexto] = useState(sessao.notas);
  const salvo = useRef(sessao.notas);
  const atual = useRef(texto);
  atual.current = texto;
  const [estado, setEstado] = useState<'parado' | 'mexendo' | 'salvo'>('parado');
  const gravar = useRef((): void => {
    const nota = atual.current.trim();
    if (nota === salvo.current) return;
    salvo.current = nota;
    concluirSessao(sessao.id, nota).then(
      () => setEstado('salvo'),
      (e: unknown) => ((salvo.current = '\0'), setEstado('mexendo'), avisarErro(e)),
    );
  }).current;
  useEffect(() => {
    if (estado !== 'mexendo') return;
    const t = setTimeout(gravar, 700);
    return () => clearTimeout(t);
  }, [texto, estado, gravar]);
  useEffect(() => gravar, [gravar]);
  return (
    <Secao titulo="Anotação" acao={estado === 'salvo' && <span className="miudo" role="status">Anotação salva</span>}>
      <textarea className="campo resumo-notas" rows={3} maxLength={2000} aria-label="Anotação do treino" placeholder="Como foi o treino? Dor, sono, ajuste da máquina" value={texto} onChange={(e) => (setTexto(e.target.value), setEstado('mexendo'))} onBlur={gravar} />
    </Secao>
  );
}
