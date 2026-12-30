import { useMemo, useState, type CSSProperties } from 'react';
import { EXERCICIOS } from '../../dados/exercicios/index.ts';
import { MUSCULOS, NOME_GRUPO } from '../../dados/musculos.ts';
import { TREINOS } from '../../dados/treinos.ts';
import type { DataISO, DiaAlimentar, ExercicioId, GrupoMuscular, MusculoId, Preferencias, RegistroPeso, Serie, Sessao } from '../../dominio/tipos.ts';
import { diasEntre, formatarData, inicioSemana, somarDias } from '../../logica/datas.ts';
import { FAIXA_VOLUME, NOMES_NIVEL, indiceThor, nivelDeForca, pontosDoExercicio, volumePorGrupo, volumeSemanal } from '../../logica/desempenho.ts';
import { pesoEm } from '../../logica/peso.ts';
import { arredondar, formatarNumero } from '../../logica/texto.ts';
import { capaDe, semanaDe } from '../../nucleo/plano.ts';
import { ir } from '../../nucleo/rotas.ts';
import { Cena } from '../../ui/Cena.tsx';
import { Icone } from '../../ui/Icone.tsx';
import { Botao, BotaoIcone, Secao } from '../../ui/componentes.tsx';
import { melhorRecente } from './Cargas.tsx';

interface Props {
  hoje: DataISO;
  prefs: Preferencias;
  pesos: RegistroPeso[];
  series: Serie[];
  sessoes: Sessao[];
  dias: DiaAlimentar[];
  aoAbrirExercicio: (id: ExercicioId) => void;
}

export function Desempenho(p: Props) {
  return (
    <>
      <Indice {...p} />
      <Corpo {...p} />
      <Constancia {...p} />
      <Niveis {...p} />
    </>
  );
}

/* ---------- Índice Thor ---------- */

function Indice({ hoje, sessoes, series, pesos, dias, prefs }: Props) {
  const { total, partes } = useMemo(() => indiceThor({ hoje, sessoes, series, pesos, dias, prefs }), [hoje, sessoes, series, pesos, dias, prefs]);
  const medidas = partes.filter((x) => x.valor !== null);
  return (
    <section className="progresso-indice">
      <div className="linha" style={{ alignItems: 'flex-end' }}>
        {total !== null && <p className="numero">{total}</p>}
        <div className="cresce">
          <h2 className="subtitulo">Índice Thor</h2>
          <p className="miudo">{total === null ? 'A nota de 0 a 100 aparece quando uma destas partes puder ser medida.' : 'De 0 a 100. Mostra se você está fazendo o que faz o plano funcionar.'}</p>
        </div>
      </div>
      {medidas.length > 0 && (
        <div className="progresso-barra" role="img" aria-label={medidas.map((x) => `${x.nome}: ${x.valor} de 100, vale ${x.peso}%`).join('. ')}>
          {medidas.map((x) => (
            <i key={x.id} style={{ flexGrow: x.peso, '--p': x.valor! / 100 } as CSSProperties} />
          ))}
        </div>
      )}
      <ul className="lista">
        {partes.map((x) => (
          <li key={x.id} className="progresso-parte">
            <span className={`numero${x.valor === null ? ' fraco' : ''}`}>{x.valor ?? '–'}</span>
            <div className="cresce">
              <p className="linha entre">
                <span className="forte">{x.nome}</span>
                {x.peso > 0 && <span className="miudo">vale {x.peso}%</span>}
              </p>
              <p className="apoio">{x.detalhe}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- volume da semana ---------- */

/** Séries que acendem o músculo por inteiro. */
const CHEIO = 16;
const ESCALA = 24;
/** O atleta acende por smoothstep de 0,16 a 0,6. A conta inversa deixa a cor proporcional às séries. */
const brilho = (n: number): number => 0.16 + 0.44 * (0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, 0.06 + (0.94 * n) / CHEIO)) / 3));

function Corpo({ hoje, series }: Props) {
  const estaSemana = inicioSemana(hoje);
  const primeira = series.length ? inicioSemana(series.reduce((a, s) => (s.data < a ? s.data : a), hoje)) : estaSemana;
  const [semana, setSemana] = useState(() => {
    const ultima = series.reduce((a, s) => (s.data > a ? s.data : a), '');
    return ultima && ultima < estaSemana ? inicioSemana(ultima) : estaSemana;
  });
  const volume = useMemo(() => volumeSemanal(series, EXERCICIOS, semana), [series, semana]);
  const grupos = volumePorGrupo(volume);
  const andando = semana === estaSemana;
  const forca = Object.fromEntries(Object.entries(volume).map(([m, n]) => [m, brilho(n)])) as Partial<Record<MusculoId, number>>;
  const vazio = Object.keys(volume).length === 0;
  const naFaixa = (Object.keys(FAIXA_VOLUME) as GrupoMuscular[]).filter((g) => grupos[g] >= FAIXA_VOLUME[g].min && grupos[g] <= FAIXA_VOLUME[g].max).length;

  return (
    <Secao titulo="Séries por músculo">
      <div className="progresso-corpo sangra">
        <Cena id={null} altura={430} capa={capaDe('atleta')} controles enquadre={{ centro: [0, 0.98, 0], altura: 2.06, azimute: 20 }} primarios={Object.keys(volume) as MusculoId[]} secundarios={[]} forca={forca} rotulo="Atleta com os músculos treinados na semana: quanto mais séries, mais forte o vermelho" />
        <div className="progresso-escala miudo">
          <span>0</span>
          <i />
          <span>{CHEIO} séries ou mais</span>
        </div>
      </div>
      {series.length === 0 ? (
        <p className="apoio" style={{ marginTop: 14 }}>
          Cada série anotada acende os músculos que ela trabalha. Aqui também aparece quanto falta para cada grupo chegar à faixa que costuma dar resultado.
        </p>
      ) : (
        <>
          <div className="progresso-semanas">
            <BotaoIcone icone="voltar" cheio rotulo="Semana anterior" disabled={semana <= primeira} onClick={() => setSemana(somarDias(semana, -7))} />
            <p aria-live="polite">
              <span className="forte">{andando ? 'Esta semana' : diasEntre(semana, estaSemana) === 7 ? 'Semana passada' : `${formatarData(semana, 'dia-mes')} a ${formatarData(somarDias(semana, 6), 'dia-mes')}`}</span>
              <span className="miudo">{vazio ? 'Nenhuma série anotada' : `${naFaixa} de 11 grupos na faixa`}</span>
            </p>
            <BotaoIcone icone="avancar" cheio rotulo="Semana seguinte" disabled={andando} onClick={() => setSemana(somarDias(semana, 7))} />
          </div>
          <div className="lista">
            {(Object.keys(FAIXA_VOLUME) as GrupoMuscular[]).map((g) => (
              <Grupo key={g} grupo={g} series={grupos[g]} volume={volume} andando={andando} />
            ))}
          </div>
          <p className="miudo" style={{ marginTop: 12 }}>
            O trecho claro da barra é quanto costuma dar resultado por semana. Série que só ajuda o músculo conta meia. Toque no grupo para ver cada músculo.
          </p>
        </>
      )}
    </Secao>
  );
}

function Grupo({ grupo, series, volume, andando }: { grupo: GrupoMuscular; series: number; volume: Partial<Record<MusculoId, number>>; andando: boolean }) {
  const { min, max } = FAIXA_VOLUME[grupo];
  const lugar = (n: number): string => `${(Math.min(n, ESCALA) / ESCALA) * 100}%`;
  const falta = formatarNumero(min - series, 1);
  const estado =
    series > max
      ? { icone: 'alerta' as const, cor: 'var(--alerta)', texto: `${formatarNumero(series - max, 1)} acima` }
      : series >= min
        ? { icone: 'certo' as const, cor: 'var(--bom)', texto: 'Na faixa' }
        : { icone: andando ? undefined : ('alerta' as const), cor: andando ? 'var(--texto-3)' : 'var(--alerta)', texto: `${min - series === 1 ? 'Falta' : 'Faltam'} ${falta}` };
  return (
    <details className="progresso-grupo">
      <summary>
        <span className="nome">{NOME_GRUPO[grupo]}</span>
        <span className="estado miudo">
          {estado.icone && (
            <span style={{ color: estado.cor }}>
              <Icone nome={estado.icone} tamanho={16} />
            </span>
          )}
          {estado.texto}
        </span>
        <span className="numero">{formatarNumero(series, 1)}</span>
        <span className="regua" role="img" aria-label={`Faixa de ${min} a ${max} séries`}>
          <i className="ideal" style={{ left: lugar(min), right: `calc(100% - ${lugar(max)})` }} />
          <i className="feito" style={{ width: lugar(series) }} />
        </span>
      </summary>
      <ul className="miudo">
        <li>
          <span>Faixa que costuma dar resultado</span>
          <span>
            {min} a {max}
          </span>
        </li>
        {Object.values(MUSCULOS)
          .filter((m) => m.grupo === grupo && volume[m.id])
          .map((m) => (
            <li key={m.id}>
              <span>{m.nome}</span>
              <span>{formatarNumero(volume[m.id]!, 1)}</span>
            </li>
          ))}
      </ul>
    </details>
  );
}

/* ---------- constância ---------- */

const SEMANAS = 12;
const CURTO = { 'superior-a': 'Sup A', 'inferior-a': 'Inf A', 'superior-b': 'Sup B', 'inferior-b': 'Inf B' } as const;

function Constancia({ hoje, sessoes, prefs }: Props) {
  const colunas = useMemo(() => {
    const atual = inicioSemana(hoje);
    const comeco = [prefs.perfil.dataInicio, ...sessoes.map((s) => s.data)].reduce((a, b) => (b < a ? b : a));
    return Array.from({ length: SEMANAS }, (_, i) => {
      const inicio = somarDias(atual, (i - SEMANAS + 1) * 7);
      const semana = semanaDe(inicio === atual ? hoje : somarDias(inicio, 6), sessoes);
      const estados = TREINOS.map((t) => {
        const d = semana.find((x) => x.treino?.id === t.id)!;
        return d.estado === 'perdido' && d.data < comeco ? 'antes' : d.estado;
      });
      return { inicio, estados };
    });
  }, [hoje, sessoes, prefs]);
  const todos = colunas.flatMap((c) => c.estados);
  const feitos = todos.filter((e) => e === 'feito').length;
  const devidos = feitos + todos.filter((e) => e === 'perdido').length;
  const mes = (d: DataISO): string => formatarData(d, 'curta').split(' ')[1];
  return (
    <Secao titulo="Constância em 12 semanas">
      {devidos === 0 ? (
        <p className="apoio">Cada treino concluído acende um quadro aqui. São 4 por semana.</p>
      ) : (
        <p className="apoio">
          <span className="forte" style={{ color: 'var(--texto)' }}>
            {feitos} de {devidos}
          </span>{' '}
          treinos do plano feitos.
        </p>
      )}
      <div className="progresso-grade" role="img" aria-label={`${feitos} de ${devidos} treinos feitos em 12 semanas`}>
        <div className="nomes miudo">
          {TREINOS.map((t) => (
            <span key={t.id}>{CURTO[t.id]}</span>
          ))}
        </div>
        {colunas.map((c, i) => (
          <div key={c.inicio}>
            {c.estados.map((e, k) => (
              <i key={k} className={e} />
            ))}
            <span className="miudo">{i === 0 || mes(c.inicio) !== mes(colunas[i - 1].inicio) ? mes(c.inicio) : ''}</span>
          </div>
        ))}
      </div>
      <div className="progresso-chave miudo">
        <span>
          <i className="quadro feito" />
          Feito
        </span>
        <span>
          <i className="quadro perdido" />
          Não feito
        </span>
        <span>
          <i className="quadro futuro" />
          Ainda vem
        </span>
      </div>
    </Secao>
  );
}

/* ---------- níveis ---------- */

const COM_REFERENCIA = (Object.keys(EXERCICIOS) as ExercicioId[]).filter((id) => nivelDeForca(id, 1, 70));

function Niveis({ hoje, series, pesos, prefs, aoAbrirExercicio }: Props) {
  const { pesoInicial } = prefs.perfil;
  const linhas = useMemo(
    () =>
      COM_REFERENCIA.map((id) => {
        const pontos = pontosDoExercicio(id, series, pesos, pesoInicial);
        const rm = melhorRecente(pontos);
        return { id, rm, nivel: pontos.length ? nivelDeForca(id, rm, pesoEm(pesos, hoje, pesoInicial)) : null };
      }),
    [series, pesos, pesoInicial, hoje],
  );
  return (
    <Secao titulo="Níveis de força">
      <p className="apoio">São seis, de {NOMES_NIVEL[0]} a {NOMES_NIVEL[5]}. Comparam o seu 1RM, o peso que você levantaria uma única vez, com o de homens do seu peso que treinam.</p>
      <div className="lista" style={{ marginTop: 8 }}>
        {linhas.map(({ id, rm, nivel }) => (
          <button key={id} type="button" className="item progresso-linha-nivel" onClick={() => aoAbrirExercicio(id)}>
            <span className="cresce">
              <span className="forte">{EXERCICIOS[id].nomeCurto}</span>
              <span className="miudo">
                {nivel ? `${nivel.nome}${nivel.proximo ? `, faltam ${formatarNumero(Math.max(0.1, arredondar(nivel.proximo.kg - rm, 1)))} kg para ${nivel.proximo.nome}` : ''}` : 'Sem registro ainda'}
              </span>
              <span className="progresso-degraus fino" aria-hidden="true">
                {NOMES_NIVEL.map((n, i) => (
                  <i key={n} style={{ '--p': !nivel ? 0 : i < nivel.indice ? 1 : i === nivel.indice ? nivel.fracao : 0 } as CSSProperties} />
                ))}
              </span>
            </span>
            <span className="numero">
              {nivel ? formatarNumero(rm, 0) : '–'}
              {nivel && <small>kg</small>}
            </span>
          </button>
        ))}
      </div>
      {linhas.every((l) => !l.nivel) && (
        <Botao variante="placa" largo style={{ marginTop: 12 }} onClick={() => ir('treino')}>
          Abrir os treinos
        </Botao>
      )}
    </Secao>
  );
}
