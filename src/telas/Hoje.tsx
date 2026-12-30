import { useMemo, useState } from 'react';
import '../estilos/hoje.css';
import { iniciarSessao, marcarCreatina, marcarRefeicao } from '../banco/consultas.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import type { DiaAlimentar, Treino } from '../dominio/tipos.ts';
import { NOMES_DIA_CURTO, diaSemana, diasEntre, formatarData } from '../logica/datas.ts';
import { estimarDuracao, indiceThor } from '../logica/desempenho.ts';
import { somar, totaisDoDia } from '../logica/nutricao.ts';
import { avaliarPeso, mediasSemanais } from '../logica/peso.ts';
import { formatarKg, formatarNumero, maiuscula } from '../logica/texto.ts';
import { prepararSom } from '../nucleo/aparelho.ts';
import { useDia, useDias, useHoje, usePesos, usePreferencias, useSeries, useSessaoAberta, useSessoes } from '../nucleo/ganchos.ts';
import { DIAS_LEMBRETE, diasSemBackup } from '../nucleo/backup.ts';
import { capaDe, musculosDoTreino, proximoTreino, semanaDe, treinoAtrasado, treinoCom, treinoDoDia } from '../nucleo/plano.ts';
import { ir } from '../nucleo/rotas.ts';
import { treinoPorId } from '../dados/treinos.ts';
import { Cena } from '../ui/Cena.tsx';
import { FolhaPeso } from '../ui/FolhaPeso.tsx';
import { Icone } from '../ui/Icone.tsx';
import { SugestaoCaloria } from '../ui/SugestaoCaloria.tsx';
import { Botao, BotaoIcone, Esqueleto, Link, Marcavel, Medidor, Secao, avisarErro } from '../ui/componentes.tsx';

const CURTO = { 'superior-a': 'Sup A', 'inferior-a': 'Inf A', 'superior-b': 'Sup B', 'inferior-b': 'Inf B' } as const;

/** Primeira refeição ainda não marcada, na ordem do dia. */
const proximaRefeicao = (dia: DiaAlimentar) => dia.refeicoes.find((r) => r.itens.some((i) => !i.feito));

export default function Hoje() {
  const hoje = useHoje();
  const prefs = usePreferencias();
  const aberta = useSessaoAberta();
  const sessoes = useSessoes();
  const series = useSeries();
  const pesos = usePesos();
  const dias = useDias();
  const dia = useDia(hoje);
  const [pesando, setPesando] = useState(false);

  const indice = useMemo(() => prefs && sessoes && series && pesos && dias && indiceThor({ hoje, sessoes, series, pesos, dias, prefs }), [hoje, prefs, sessoes, series, pesos, dias]);
  const avaliacao = useMemo(() => prefs && pesos && avaliarPeso({ pesos, ajustes: prefs.ajustes, perfil: prefs.perfil, hoje }), [prefs, pesos, hoje]);

  if (!prefs || !sessoes || !pesos || !dia || aberta === undefined)
    return (
      <main className="tela pilha" style={{ paddingTop: 20 }}>
        <Esqueleto altura={460} />
        <Esqueleto altura={62} />
        <Esqueleto altura={90} />
      </main>
    );

  const semana = semanaDe(hoje, sessoes, prefs.perfil.dataInicio);
  const planejado = treinoDoDia(hoje);
  const feitoHoje = semana.find((d) => d.sessao?.data === hoje)?.sessao;
  const proximo = proximoTreino(hoje);
  const atrasado = planejado ? undefined : treinoAtrasado(hoje, sessoes, prefs.perfil.dataInicio);
  const descanso = !aberta && !feitoHoje && !planejado;
  const destaque: Treino = aberta ? treinoPorId(aberta.treino) : feitoHoje ? treinoPorId(feitoHoje.treino) : (planejado ?? proximo.treino);
  const jaFez = !!planejado && !feitoHoje && semana.some((d) => d.treino?.id === planejado.id && d.estado === 'feito');
  const cores = musculosDoTreino(destaque, prefs.trocas);

  const comecar = (treino: Treino): void => {
    prepararSom();
    iniciarSessao(treino.id, hoje).then(() => ir('sessao'), avisarErro);
  };

  const faltam = diasEntre(hoje, proximo.data);
  const quando = faltam === 1 ? 'amanhã' : `na ${formatarData(proximo.data, 'longa').split(',')[0].toLowerCase()}`;
  const titulo = descanso || jaFez ? 'Descanso' : feitoHoje && !aberta ? 'Treino feito' : destaque.nome;
  const frase =
    descanso || jaFez
      ? `${proximo.treino.nome} ${quando}. Músculo cresce no descanso.`
      : feitoHoje && !aberta
        ? `${destaque.nome} concluído. Agora é comer e dormir bem.`
        : `${destaque.foco}. ${destaque.itens.length} exercícios, cerca de ${estimarDuracao(treinoCom(destaque.id, prefs.series), EXERCICIOS, prefs.descansos)} min.`;

  const semBackup = diasSemBackup(hoje, sessoes.length ? prefs.perfil.dataInicio : undefined);
  const { feito } = totaisDoDia(dia);
  const refeicao = proximaRefeicao(dia);
  const falta = refeicao && somar(refeicao.itens.filter((i) => !i.feito));
  const media = mediasSemanais(pesos).at(-1);
  const pesou = pesos.at(-1);
  const { pesoInicial, metaMin, metaMax } = prefs.perfil;
  const lugar = (kg: number): number => Math.min(1, Math.max(0, (kg - pesoInicial) / (metaMax - pesoInicial)));

  return (
    <main className="tela">
      <section className="heroi sangra">
        <Cena id={null} altura="100%" capa={capaDe('atleta')} gira={7} enquadre={{ centro: [0, 1.06, 0], altura: 1.92, azimute: 28 }} {...cores} rotulo={`Atleta com os músculos de ${destaque.nome} em destaque`} />
        <div className="heroi-topo">
          <p className="forte" style={{ color: 'var(--texto-2)' }}>
            {maiuscula(formatarData(hoje, 'longa'))}
          </p>
          <BotaoIcone icone="ajustes" rotulo="Ajustes" onClick={() => ir('ajustes')} />
        </div>
        <div className="heroi-texto">
          <h1 className="titulao">{titulo}</h1>
          <p className="apoio">{frase}</p>
        </div>
      </section>

      <div className="pilha">
        {aberta ? (
          <Botao variante="raio" tamanho="grande" largo onClick={() => ir('sessao')}>
            Continuar treino
          </Botao>
        ) : feitoHoje ? (
          <Botao variante="placa" tamanho="grande" largo onClick={() => ir(`resumo/${feitoHoje.id}`)}>
            Ver resumo do treino
          </Botao>
        ) : planejado && !jaFez ? (
          <Botao variante="raio" tamanho="grande" largo icone="hoje" onClick={() => comecar(planejado)}>
            Começar treino
          </Botao>
        ) : atrasado ? (
          <Botao variante="raio" tamanho="grande" largo onClick={() => comecar(atrasado)}>
            Fazer {atrasado.nome}, que ficou para trás
          </Botao>
        ) : (
          <Botao variante="placa" tamanho="grande" largo onClick={() => ir(`treino/${proximo.treino.id}`)}>
            Ver o próximo treino
          </Botao>
        )}
        <ol className="semana" aria-label="Semana">
          {semana.map((d) => {
            const nome = NOMES_DIA_CURTO[diaSemana(d.data)];
            const classe = `${d.estado}${d.data === hoje ? ' atual' : ''}`;
            const dentro = (
              <>
                <span>{nome}</span>
                <span className="bola">{d.treino && <Icone nome={d.estado === 'feito' ? 'certo' : 'treino'} tamanho={19} />}</span>
                <span>{d.treino ? CURTO[d.treino.id] : 'Folga'}</span>
              </>
            );
            return (
              <li key={d.data}>
                {d.treino ? (
                  <Link para={d.sessao ? `resumo/${d.sessao.id}` : `treino/${d.treino.id}`} className={classe} rotulo={`${nome}, ${d.treino.nome}, ${{ feito: 'feito', hoje: 'é hoje', perdido: 'não feito', antes: 'antes de você começar', futuro: 'ainda vem', descanso: '' }[d.estado]}`}>
                    {dentro}
                  </Link>
                ) : (
                  <div className={classe}>{dentro}</div>
                )}
              </li>
            );
          })}
        </ol>
        {avaliacao && <SugestaoCaloria avaliacao={avaliacao} prefs={prefs} hoje={hoje} />}
        {Object.keys(prefs.equipamentos).length === 0 && (
          <Link para="maquinas" className="cartao raio">
            <span className="linha">
              <Icone nome="maquina" tamanho={28} />
              <span className="cresce">
                <span className="forte">Marque o que existe na sua academia</span>
                <span className="miudo" style={{ display: 'block', color: 'var(--texto-2)' }}>
                  Com isso, o app só sugere trocas que você consegue fazer.
                </span>
              </span>
              <Icone nome="avancar" tamanho={20} />
            </span>
          </Link>
        )}
        {semBackup >= DIAS_LEMBRETE && (
          <Link para="ajustes" className="cartao">
            <span className="linha">
              <span className="cresce">
                <span className="forte">Faça uma cópia dos seus dados</span>
                <span className="miudo" style={{ display: 'block', color: 'var(--texto-2)' }}>
                  São {semBackup} dias de treino guardados só neste celular.
                </span>
              </span>
              <Icone nome="avancar" tamanho={20} />
            </span>
          </Link>
        )}
      </div>

      <Secao titulo="Comida de hoje" acao={<Link para="comida" className="forte" style={{ color: 'var(--raio)' }}>Abrir</Link>}>
        <div className="cartao">
          <div className="placar">
            <div>
              <p className="numero">{formatarNumero(feito.kcal, 0)}</p>
              <p className="miudo">de {formatarNumero(dia.metaKcal, 0)} kcal</p>
              <Medidor fracao={feito.kcal / dia.metaKcal} rotulo="Calorias de hoje" />
            </div>
            <div>
              <p className="numero">{formatarNumero(feito.proteina, 0)}<small>g</small></p>
              <p className="miudo">de {formatarNumero(dia.metaProteina, 0)} g de proteína</p>
              <Medidor fracao={feito.proteina / dia.metaProteina} rotulo="Proteína de hoje" />
            </div>
          </div>
          <div className="lista" style={{ marginTop: 12 }}>
            {refeicao && falta && (
              <Marcavel feito={false} aoMudar={() => void marcarRefeicao(hoje, refeicao.id, true).catch(avisarErro)}>
                <span className="forte">{refeicao.nome}</span>
                <span className="miudo" style={{ display: 'block' }}>
                  {refeicao.horario}, {formatarNumero(falta.kcal, 0)} kcal e {formatarNumero(falta.proteina, 0)} g de proteína
                </span>
              </Marcavel>
            )}
            <Marcavel feito={dia.creatina > 0} aoMudar={(v) => void marcarCreatina(hoje, v ? prefs.creatinaG : 0).catch(avisarErro)}>
              <span className="forte">Creatina</span>
              <span className="miudo" style={{ display: 'block' }}>
                {formatarNumero(prefs.creatinaG)} g, em qualquer horário
              </span>
            </Marcavel>
          </div>
        </div>
      </Secao>

      <Secao titulo="Peso" acao={<Link para="progresso" className="forte" style={{ color: 'var(--raio)' }}>Gráfico</Link>}>
        <div className="cartao">
          <div className="trilha">
            <span className="meta" style={{ left: `${lugar(metaMin) * 100}%` }} />
            <span className="andado" style={{ width: `${lugar(media?.media ?? pesoInicial) * 100}%` }} />
            <span className="aqui forte" style={{ left: `${Math.max(0.13, Math.min(0.87, lugar(media?.media ?? pesoInicial))) * 100}%` }}>
              {formatarKg(Number((media?.media ?? pesoInicial).toFixed(1)))}
            </span>
          </div>
          <div className="linha entre miudo">
            <span>{formatarKg(pesoInicial)} no começo</span>
            <span>
              Meta: {formatarNumero(metaMin)} a {formatarKg(metaMax)}
            </span>
          </div>
          <Botao variante="placa" largo icone="balanca" style={{ marginTop: 16 }} onClick={() => setPesando(true)}>
            {pesou?.data === hoje ? `Hoje: ${formatarKg(pesou.kg)}` : 'Registrar peso de hoje'}
          </Botao>
        </div>
      </Secao>

      {indice && indice.total !== null && (
        <Secao titulo="Índice Thor" acao={<Link para="progresso/desempenho" className="forte" style={{ color: 'var(--raio)' }}>Entender</Link>}>
          <Link para="progresso/desempenho" className="cartao">
            <div className="linha" style={{ alignItems: 'flex-end' }}>
              <span className="numero" style={{ fontSize: 72 }}>
                {Math.round(indice.total)}
              </span>
              <span className="apoio" style={{ paddingBottom: 4 }}>
                de 100, somando treino, força, peso e comida das últimas semanas
              </span>
            </div>
            <div className="pilha" style={{ marginTop: 16 }}>
              {indice.partes.map((p) => (
                <div key={p.id} className="linha">
                  <span style={{ width: 108 }} className="miudo">
                    {p.nome}
                  </span>
                  <span className="cresce">{p.valor === null ? <span className="miudo">Sem dados ainda</span> : <Medidor fracao={p.valor / 100} rotulo={p.nome} />}</span>
                </div>
              ))}
            </div>
          </Link>
        </Secao>
      )}
      <FolhaPeso aberta={pesando} aoFechar={() => setPesando(false)} hoje={hoje} pesos={pesos} pesoInicial={pesoInicial} />
    </main>
  );
}
