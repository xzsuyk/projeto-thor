import { useId, useMemo, useState } from 'react';
import { apagarPeso, registrarPeso } from '../../banco/consultas.ts';
import type { DataISO, Preferencias, RegistroPeso } from '../../dominio/tipos.ts';
import { NOMES_DIA, diaSemana, diasEntre, formatarData, inicioSemana, somarDias } from '../../logica/datas.ts';
import { avaliarPeso, mediasSemanais, projetarMeta, type AvaliacaoPeso } from '../../logica/peso.ts';
import { arredondar, formatarKg, formatarNumero } from '../../logica/texto.ts';
import { FolhaPeso } from '../../ui/FolhaPeso.tsx';
import { Icone, type NomeIcone } from '../../ui/Icone.tsx';
import { SugestaoCaloria } from '../../ui/SugestaoCaloria.tsx';
import { Abas, Botao, BotaoIcone, Secao, avisar, avisarErro } from '../../ui/componentes.tsx';
import { Grafico, faixa, linha, naLinha, type Escala } from '../../ui/graficos.tsx';

const VISTAS = [
  { id: 'meta', nome: 'Até a meta' },
  { id: 'perto', nome: 'Últimas semanas' },
] as const;
const SEMANAS_PERTO = 10;
const SEMANAS_NA_LISTA = 3;

const ESTADO: Record<AvaliacaoPeso['situacao'], { icone: NomeIcone; cor: string }> = {
  'sem-dados': { icone: 'info', cor: 'var(--texto-2)' },
  parado: { icone: 'alerta', cor: 'var(--alerta)' },
  lento: { icone: 'alerta', cor: 'var(--alerta)' },
  'no-ritmo': { icone: 'certo', cor: 'var(--bom)' },
  rapido: { icone: 'alerta', cor: 'var(--alerta)' },
  'muito-rapido': { icone: 'alerta', cor: 'var(--ruim)' },
  'na-meta': { icone: 'certo', cor: 'var(--bom)' },
};

const periodo = (semana: DataISO): string => `${formatarData(semana, 'dia-mes')} a ${formatarData(somarDias(semana, 6), 'dia-mes')}`;
const mesCurto = (data: DataISO): string => formatarData(data, 'curta').split(' ').slice(1).join(' ');

export function Peso({ hoje, prefs, pesos, pesando, setPesando }: { hoje: DataISO; prefs: Preferencias; pesos: RegistroPeso[]; pesando: boolean; setPesando: (v: boolean) => void }) {
  const { perfil } = prefs;
  const [vista, setVista] = useState<'meta' | 'perto'>('meta');
  const [marcado, setMarcado] = useState<number | null>(null);
  const [todas, setTodas] = useState(false);
  const riscos = useId();
  const medias = useMemo(() => mediasSemanais(pesos).map((m) => ({ ...m, x: naLinha(somarDias(m.semana, 3)), y: m.media })), [pesos]);
  const avaliacao = useMemo(() => avaliarPeso({ pesos, ajustes: prefs.ajustes, perfil, hoje }), [pesos, prefs, perfil, hoje]);
  const meta = useMemo(() => projetarMeta({ pesos, perfil, hoje }), [pesos, perfil, hoje]);

  const h = naLinha(hoje);
  const atual = medias.at(-1);
  const lida = medias.find((m) => m.x === marcado) ?? atual;
  const desdeInicio = lida && arredondar(lida.media - perfil.pesoInicial, 1);
  const estado = ESTADO[avaliacao.situacao];

  const corredor = meta.faixa.map((f) => ({ x: naLinha(f.data), min: f.min, max: f.max }));
  const comeco = Math.min(corredor[0].x, medias[0]?.x ?? Infinity);
  const entrada = (corredor.find((c) => c.min >= perfil.metaMin) ?? corredor[corredor.length - 1]).x;
  const chegada = meta.chegadaMin && atual && atual.media < perfil.metaMin ? naLinha(meta.chegadaMin) : null;
  const fimDoPrazo = corredor[corredor.length - 1].x;
  const [de, ate] = vista === 'meta' ? [comeco, Math.max(entrada + 21, h + 28, chegada && chegada <= fimDoPrazo ? chegada + 14 : 0)] : [Math.max(comeco, h - SEMANAS_PERTO * 7), h + 5];
  const visiveis = pesos.filter((p) => naLinha(p.data) >= de && naLinha(p.data) <= ate);
  const linhaDaMedia = medias.filter((m) => m.x >= de - 4);
  const valores = [...visiveis.map((p) => p.kg), ...linhaDaMedia.map((m) => m.media)];
  const [min, max] =
    vista === 'meta'
      ? [Math.min(perfil.pesoInicial, ...valores) - 0.8, Math.max(perfil.metaMax, ...valores) + 0.6]
      : valores.length
        ? [Math.min(...valores) - 0.5, Math.max(...valores) + 0.5]
        : [perfil.pesoInicial - 2, perfil.pesoInicial + 2];
  const ritmo = meta.ritmoAtual ?? 0;
  const fimDaPrevisao = (g: Escala): number => Math.min(g.dir, g.x(chegada!));

  const apagar = (p: RegistroPeso): void => {
    apagarPeso(p.data).then(() => avisar(`Pesagem de ${formatarData(p.data, 'dia-mes')} apagada.`, { acao: { nome: 'Desfazer', fazer: () => void registrarPeso(p.data, p.kg).catch(avisarErro) } }), avisarErro);
  };
  const semanas = [...medias].reverse();
  const pesouHoje = pesos.at(-1)?.data === hoje;

  return (
    <>
      <div className="progresso-leitura">
        <div>
          <p className="numero">
            {formatarNumero(lida?.media ?? perfil.pesoInicial, 1)}
            <small>kg</small>
          </p>
          <p className="miudo" aria-live="polite">
            {!lida ? 'Peso no começo do plano' : lida === atual && lida.semana === inicioSemana(hoje) ? 'Média desta semana' : `Média de ${periodo(lida.semana)}`}
          </p>
        </div>
        {desdeInicio !== undefined && (
          <div className="fim">
            <p className="numero medio">
              {desdeInicio > 0 && '+'}
              {formatarNumero(desdeInicio, 1)}
              <small>kg</small>
            </p>
            <p className="miudo">desde o começo</p>
          </div>
        )}
      </div>

      <div className="sangra">
        <Grafico
          altura={286}
          de={de}
          ate={ate}
          min={min}
          max={max}
          unidade="kg"
          paradas={linhaDaMedia.filter((m) => m.x >= de).map((m) => m.x)}
          marcado={marcado}
          aoMarcar={setMarcado}
          rotulo={atual ? `Peso por semana: de ${formatarKg(arredondar(medias[0].media, 1))} a ${formatarKg(arredondar(atual.media, 1))}. Meta de ${formatarNumero(perfil.metaMin)} a ${formatarKg(perfil.metaMax)}.` : `Caminho de ${formatarKg(perfil.pesoInicial)} até a meta de ${formatarNumero(perfil.metaMin)} a ${formatarKg(perfil.metaMax)}.`}
        >
          {(g) => (
            <g clipPath={g.recorte}>
              <pattern id={riscos} width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
                <rect width={3.4} height={8} className="risco" />
              </pattern>
              {perfil.metaMin < max && (
                <>
                  <rect x={g.esq} width={g.larg - g.esq} y={g.y(perfil.metaMax)} height={g.y(perfil.metaMin) - g.y(perfil.metaMax)} {...(vista === 'meta' ? { fill: `url(#${riscos})` } : { className: 'alvo' })} />
                  <text className="nota" x={g.esq + 8} y={Math.max(g.topo - 6, g.y(perfil.metaMax)) + 19}>
                    Meta: {formatarNumero(perfil.metaMin)} a {formatarKg(perfil.metaMax)}
                  </text>
                </>
              )}
              <path d={faixa(g, corredor)} className="corredor" />
              {chegada !== null && ritmo > 0 && (
                <>
                  <path d={linha(g, [{ x: h, y: atual!.media }, { x: chegada, y: perfil.metaMin }])} className="previsao" />
                  {vista === 'meta' && (
                    <text x={fimDaPrevisao(g)} y={g.y(atual!.media) - ((fimDaPrevisao(g) - 84 - g.x(h)) / (g.x(chegada) - g.x(h))) * (g.y(atual!.media) - g.y(perfil.metaMin)) + 20} textAnchor="end">
                      No ritmo atual
                    </text>
                  )}
                </>
              )}
              {visiveis.map((p) => (
                <circle key={p.data} cx={g.x(naLinha(p.data))} cy={g.y(p.kg)} r={visiveis.length > 90 ? 1.5 : 2.4} className="solto" />
              ))}
              <path d={linha(g, linhaDaMedia)} className="tinta" />
              {linhaDaMedia.filter((m) => m === lida || linhaDaMedia.length <= 26).map((m) => (
                <circle key={m.x} cx={g.x(m.x)} cy={g.y(m.media)} r={m === lida ? 6.5 : 3.2} className={m === lida ? 'ponto lido' : 'ponto'} />
              ))}
            </g>
          )}
        </Grafico>
      </div>
      <div className="progresso-chave miudo">
        <span>
          <i className="traco" />
          Média da semana
        </span>
        <span>
          <i className="bolinha" />
          Pesagem
        </span>
        <span>
          <i className="mancha" />
          Ritmo ideal
        </span>
      </div>
      <div className="pilha" style={{ marginTop: 14 }}>
        <Abas itens={VISTAS} valor={vista} aoMudar={(v) => (setMarcado(null), setVista(v))} rotulo="Período do gráfico" />
        <Botao variante={pesouHoje || avaliacao.sugestao ? 'placa' : 'raio'} tamanho="grande" largo icone="balanca" onClick={() => setPesando(true)}>
          Registrar peso
        </Botao>
      </div>

      <section className="secao">
        {avaliacao.sugestao ? (
          <SugestaoCaloria avaliacao={avaliacao} prefs={prefs} hoje={hoje} />
        ) : (
          <div className="progresso-frase">
            <span style={{ color: estado.cor }}>
              <Icone nome={estado.icone} tamanho={26} />
            </span>
            <div>
              <h2 className="subtitulo">{avaliacao.titulo}</h2>
              <p className="apoio">{avaliacao.mensagem}</p>
            </div>
          </div>
        )}
      </section>

      {meta.ritmoAtual !== null && atual && atual.media < perfil.metaMax && (
        <Secao titulo="Quando você chega">
          {meta.chegadaMin && ritmo > 0 ? (
            <>
              <div className="placar progresso-chegada">
                {(
                  [
                    [meta.chegadaMin, perfil.metaMin, 'começo da meta'],
                    [meta.chegadaMax, perfil.metaMax, 'topo da meta'],
                  ] as const
                ).map(([data, kg, nome]) => (
                  <div key={nome}>
                    <p className="numero">{data === null ? 'Longe' : data === hoje ? 'Já chegou' : mesCurto(data)}</p>
                    <p className="miudo">
                      {formatarKg(kg)}, {nome}
                    </p>
                  </div>
                ))}
              </div>
              <p className="miudo" style={{ marginTop: 12 }}>
                Se você mantiver {formatarNumero(ritmo)} kg por semana. O ritmo muda, e a data muda junto.
              </p>
            </>
          ) : (
            <p className="apoio">Sem ganho de peso não dá para prever a data. Ela aparece quando a média voltar a subir.</p>
          )}
        </Secao>
      )}

      <Secao titulo="Pesagens">
        {semanas.length === 0 ? (
          <p className="apoio">Cada pesagem aparece aqui, separada por semana. A faixa azul do gráfico é o caminho ideal do seu peso até a meta.</p>
        ) : (
          <>
            {(todas ? semanas : semanas.slice(0, SEMANAS_NA_LISTA)).map((s) => (
              <div key={s.semana} className="progresso-semana">
                <div className="linha entre">
                  <h3 className="forte">
                    {periodo(s.semana)}
                    {s.semana.slice(0, 4) !== hoje.slice(0, 4) && ` de ${s.semana.slice(0, 4)}`}
                  </h3>
                  <span className="miudo">Média {formatarKg(arredondar(s.media, 1))}</span>
                </div>
                <ul className="lista">
                  {pesos
                    .filter((p) => diasEntre(s.semana, p.data) >= 0 && diasEntre(s.semana, p.data) < 7)
                    .reverse()
                    .map((p) => (
                      <li key={p.data} className="linha progresso-pesagem">
                        <span className="cresce apoio">
                          {p.data === hoje ? 'Hoje' : NOMES_DIA[diaSemana(p.data)]}, {formatarData(p.data, 'dia-mes')}
                        </span>
                        <span className="numero">
                          {formatarNumero(p.kg)}
                          <small>kg</small>
                        </span>
                        <BotaoIcone icone="lixeira" rotulo={`Apagar pesagem de ${formatarData(p.data, 'dia-mes')}`} className="fraco" onClick={() => apagar(p)} />
                      </li>
                    ))}
                </ul>
              </div>
            ))}
            {semanas.length > SEMANAS_NA_LISTA && (
              <Botao variante="placa" largo onClick={() => setTodas(!todas)}>
                {todas ? 'Mostrar menos' : `Mostrar as ${pesos.length} pesagens`}
              </Botao>
            )}
          </>
        )}
      </Secao>
      <FolhaPeso aberta={pesando} aoFechar={() => setPesando(false)} hoje={hoje} pesos={pesos} pesoInicial={perfil.pesoInicial} />
    </>
  );
}
