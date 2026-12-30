import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import '../estilos/comida.css';
import type { PropsTela } from '../App.tsx';
import { adicionarExtra, marcarCreatina, marcarItem, marcarRefeicao, mudarQuantidade, removerExtra, trocarItem } from '../banco/consultas.ts';
import type { Alimento, DataISO, DiaAlimentar, GrupoAlimento, ItemDia, ItemRefeicao, Preferencias, RefeicaoId } from '../dominio/tipos.ts';
import { diasEntre, diaSemana, ehDataISO, formatarData, NOMES_DIA, somarDias } from '../logica/datas.ts';
import { ALIMENTOS, alimentoPorId, avaliarWhey, CARDAPIO_PADRAO, descreverQuantidade, equivalente, opcoesDeTroca, somar, totaisDoDia, valores } from '../logica/nutricao.ts';
import { emLista, formatarNumero, maiuscula } from '../logica/texto.ts';
import { vibrar } from '../nucleo/aparelho.ts';
import { useDia, useHoje, usePreferencias } from '../nucleo/ganchos.ts';
import { ir } from '../nucleo/rotas.ts';
import { Icone } from '../ui/Icone.tsx';
import { Abas, Botao, BotaoIcone, Esqueleto, Folha, Link, Passo, Secao, avisar, avisarErro } from '../ui/componentes.tsx';

type RefeicaoDia = DiaAlimentar['refeicoes'][number];
type Medida = 'kcal' | 'proteina';

/** Minutos depois do horário em que a refeição ainda é a da vez. */
const TOLERANCIA = 120;
const COZIDOS: readonly GrupoAlimento[] = ['cereais', 'leguminosas', 'carnes'];
const GRUPOS: [GrupoAlimento, string][] = [
  ['frutas', 'Frutas'],
  ['laticinios', 'Leite e queijos'],
  ['paes', 'Pães'],
  ['carnes', 'Carnes'],
  ['ovos', 'Ovos'],
  ['cereais', 'Arroz e cereais'],
  ['leguminosas', 'Feijões'],
  ['oleaginosas', 'Castanhas'],
  ['gorduras', 'Gorduras'],
  ['verduras', 'Verduras'],
  ['suplementos', 'Whey'],
];

const n0 = (n: number): string => formatarNumero(n, 0);
const comSinal = (n: number): string => (Math.round(n) === 0 ? '0' : `${n > 0 ? '+' : '−'}${n0(Math.abs(n))}`);
const nomeCurto = (a: Alimento): string => a.nome.replace(/, já pronto$/, '');
const refeicaoCurta = (r: RefeicaoDia): string => r.nome.split(':')[0];
const semAcento = (t: string): string => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const cozido = (a: Alimento): boolean => COZIDOS.includes(a.grupo) && !!a.compra && a.compra.fator !== 1;
const minutos = (horario: string): number => {
  const [h, m] = horario.split(':').map(Number);
  return h * 60 + m;
};
const lerMinutos = (): number => new Date().getHours() * 60 + new Date().getMinutes();

/** Minutos desde a meia-noite, atualizado sozinho e quando o app volta à tela. */
function useAgora(): number {
  const [agora, setAgora] = useState(lerMinutos);
  useEffect(() => {
    const ler = (): void => setAgora(lerMinutos());
    const relogio = setInterval(ler, 20_000);
    document.addEventListener('visibilitychange', ler);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', ler);
    };
  }, []);
  return agora;
}

/** A refeição da hora: a primeira incompleta que ainda não passou muito do horário, ou a última que ficou para trás. */
function refeicaoDaVez(refeicoes: RefeicaoDia[], agora: number): RefeicaoDia | undefined {
  const abertas = refeicoes.filter((r) => r.itens.some((i) => !i.feito));
  return abertas.find((r) => minutos(r.horario) + TOLERANCIA >= agora) ?? abertas.at(-1);
}

function quando(horario: string, agora: number): string {
  const falta = minutos(horario) - agora;
  if (Math.abs(falta) <= 5) return 'É agora.';
  const [h, m] = [Math.floor(Math.abs(falta) / 60), Math.abs(falta) % 60];
  const tempo = h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h e ${m} min`;
  return falta > 0 ? `Daqui a ${tempo}.` : `Passou ${tempo} do horário.`;
}

/** O item do cardápio que ocupa o mesmo lugar deste item do dia. A chave guarda a posição. */
const itemDoCardapio = (cardapio: Preferencias['cardapio'], refeicao: RefeicaoId, item: ItemDia): ItemRefeicao | undefined =>
  item.extra ? undefined : cardapio.find((r) => r.id === refeicao)?.itens[Number(item.chave.split('-').at(-1))];

function marcarTudo(data: DataISO, r: RefeicaoDia, feito: boolean): void {
  const mudam = r.itens.filter((i) => i.feito !== feito).map((i) => i.chave);
  const desfazer = async (): Promise<void> => {
    for (const chave of mudam) await marcarItem(data, chave, !feito);
  };
  marcarRefeicao(data, r.id, feito).then(
    () => avisar(`${feito ? 'Refeição marcada' : 'Marca tirada'}: ${refeicaoCurta(r).toLowerCase()}.`, { acao: { nome: 'Desfazer', fazer: () => void desfazer().catch(avisarErro) } }),
    avisarErro,
  );
}

export default function Comida({ rota }: PropsTela) {
  const hoje = useHoje();
  const agora = useAgora();
  const prefs = usePreferencias();
  const amanha = somarDias(hoje, 1);
  const pedida = ehDataISO(rota.partes[0]) ? rota.partes[0] : hoje;
  const data = pedida > amanha ? amanha : pedida;
  const dia = useDia(data);
  const [medida, setMedida] = useState<Medida>('kcal');
  const [aberta, setAberta] = useState<RefeicaoId | null>(null);
  const [item, setItem] = useState<{ refeicao: RefeicaoDia; chave: string } | null>(null);
  const [somando, setSomando] = useState<RefeicaoDia | null>(null);
  // Meia-noite com a folha aberta: salvar mudaria o dia errado.
  useEffect(() => {
    setItem(null);
    setSomando(null);
  }, [data]);

  const distancia = diasEntre(hoje, data);
  const futuro = distancia > 0;
  const nomeDia = { '-1': 'Ontem', '0': 'Hoje', '1': 'Amanhã' }[String(distancia)] ?? NOMES_DIA[diaSemana(data)];
  const irPara = (d: DataISO): void => ir(d === hoje ? 'comida' : `comida/${d}`, { substituir: true });
  const primeiro = prefs && prefs.perfil.dataInicio < hoje ? prefs.perfil.dataInicio : hoje;

  const topo = (
    <header className="comida-topo">
      <div className="linha entre">
        <p className="forte" style={{ color: 'var(--texto-2)' }}>
          {maiuscula(formatarData(data, 'longa').replace('-feira', ''))}
        </p>
        <Link para="compras" className="botao placa pequeno">
          <Icone nome="lista" tamanho={19} />
          Compras
        </Link>
      </div>
      <div className="linha" style={{ '--g': '8px' } as CSSProperties}>
        <h1 className="titulao cresce">{nomeDia}</h1>
        <BotaoIcone icone="voltar" rotulo="Dia anterior" cheio disabled={data <= primeiro} onClick={() => irPara(somarDias(data, -1))} />
        <BotaoIcone icone="avancar" rotulo="Dia seguinte" cheio disabled={futuro} onClick={() => irPara(somarDias(data, 1))} />
      </div>
    </header>
  );

  if (!prefs || !dia)
    return (
      <main className="tela">
        {topo}
        <div className="pilha" style={{ marginTop: 18 }}>
          <Esqueleto altura={50} />
          <Esqueleto altura={240} />
          <Esqueleto altura={300} />
        </div>
      </main>
    );

  const { feito, previsto } = totaisDoDia(dia);
  const noDia = futuro ? previsto : feito;
  const daVez = distancia === 0 ? refeicaoDaVez(dia.refeicoes, agora) : undefined;
  const faltaNaVez = somar(daVez?.itens.filter((i) => !i.feito) ?? []);
  const outras = dia.refeicoes.filter((r) => r !== daVez);
  const completo = dia.refeicoes.every((r) => r.itens.every((i) => i.feito));
  // Refeição que passou da hora sem marcar pode ter sido pulada: a proteína dela não é certa.
  const passaram = distancia === 0 ? dia.refeicoes.filter((r) => minutos(r.horario) + TOLERANCIA < agora && r.itens.some((i) => !i.feito)) : [];
  const wheyDoPlano = avaliarWhey(dia);
  const whey = avaliarWhey({ ...dia, refeicoes: dia.refeicoes.map((r) => (passaram.includes(r) ? { ...r, itens: r.itens.filter((i) => i.feito) } : r)) });

  const fraseWhey = whey.precisa && !wheyDoPlano.precisa ? `Sem o que ficou sem marcar em ${emLista(passaram.map((r) => refeicaoCurta(r).toLowerCase()))}, faltam ${n0(whey.falta)} g de proteína. Se você pulou mesmo e não der para comer, ${whey.ajuda}.` : !whey.precisa && dia.refeicoes.some((r) => r.itens.some((i) => i.alimento === 'whey')) ? `Com o whey, o dia soma ${n0(previsto.proteina)} g de proteína. Não precisa de mais.` : whey.mensagem;

  const abrir = (id: RefeicaoId): void => {
    setAberta(id);
    requestAnimationFrame(() => document.getElementById(`refeicao-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const marcar = (r: RefeicaoDia, i: ItemDia): void => {
    vibrar(i.feito ? 6 : [8, 30, 12]);
    const fecha = !i.feito && r.itens.every((x) => x.feito || x.chave === i.chave);
    marcarItem(data, i.chave, !i.feito).then(() => {
      if (fecha) avisar(`Refeição marcada: ${refeicaoCurta(r).toLowerCase()}.`, { acao: { nome: 'Desfazer', fazer: () => void marcarItem(data, i.chave, false).catch(avisarErro) } });
    }, avisarErro);
  };
  const somarExtra = async (r: RefeicaoDia, novo: ItemRefeicao): Promise<void> => {
    const chave = await adicionarExtra(data, r.id, novo);
    if (futuro) await marcarItem(data, chave, false);
    avisar(`Somado em ${refeicaoCurta(r).toLowerCase()}: ${nomeCurto(alimentoPorId(novo.alimento)).toLowerCase()}.`, { acao: { nome: 'Desfazer', fazer: () => void removerExtra(data, chave).catch(avisarErro) } });
  };
  const itens = (r: RefeicaoDia): ReactNode => (
    <>
      <ul className="comida-itens">
        {r.itens.map((i) => (
          <LinhaItem key={i.chave} item={i} semMarca={futuro} aoMarcar={() => marcar(r, i)} aoAbrir={() => setItem({ refeicao: r, chave: i.chave })} />
        ))}
      </ul>
      <Botao variante="fantasma" tamanho="pequeno" icone="mais" className="comida-somar" onClick={() => setSomando(r)}>
        Somar alimento
      </Botao>
    </>
  );

  const refeicaoAberta = item && dia.refeicoes.find((r) => r.id === item.refeicao.id);
  const itemAberto = refeicaoAberta?.itens.find((i) => i.chave === item?.chave);
  const refeicaoDoWhey = daVez ?? dia.refeicoes.at(-1)!;

  return (
    <main className="tela">
      {topo}
      <Abas
        rotulo="O que o gráfico mostra"
        valor={medida}
        aoMudar={setMedida}
        itens={[
          { id: 'kcal', nome: `${n0(noDia.kcal)} de ${n0(dia.metaKcal)} kcal` },
          { id: 'proteina', nome: `${n0(noDia.proteina)} de ${n0(dia.metaProteina)} g proteína` },
        ]}
      />
      <Escada dia={dia} medida={medida} feito={feito[medida]} previsto={previsto[medida]} distancia={distancia} daVez={daVez?.id} aoTocar={abrir} />

      <Secao titulo="Refeições">
        <div className="comida-legenda miudo">
          <p className="cresce">Arroz, feijão e carnes: pese depois de prontos.</p>
          <span>kcal</span>
          <span>proteína</span>
        </div>

        {daVez && (
          <article className="cartao raio comida-vez" id={`refeicao-${daVez.id}`}>
            <div className="linha entre" style={{ alignItems: 'flex-start' }}>
              <h3 className="titulo">{daVez.nome}</h3>
              <p className="numero comida-hora">{daVez.horario}</p>
            </div>
            <div className="comida-falta">
              <p className="apoio cresce">{quando(daVez.horario, agora)}</p>
              <Colunas kcal={n0(faltaNaVez.kcal)} proteina={`${n0(faltaNaVez.proteina)} g`} />
            </div>
            <Botao variante="raio" largo icone="certo" onClick={() => (vibrar([8, 30, 12]), marcarTudo(data, daVez, true))}>
              {daVez.itens.some((i) => i.feito) ? 'Marcar o que falta' : 'Marcar refeição'}
            </Botao>
            {itens(daVez)}
          </article>
        )}
        {completo && (
          <div className="comida-completo">
            <Icone nome="certo" tamanho={28} />
            <p className="cresce">
              <span className="forte">Dia completo.</span> {distancia === 0 ? 'Comeu algo a mais? Abra a refeição e some.' : 'As cinco refeições foram marcadas.'}
            </p>
          </div>
        )}

        <div className="lista">
          {outras.map((r) => {
            const total = somar(r.itens);
            const feitos = r.itens.filter((i) => i.feito).length;
            const tudo = feitos === r.itens.length;
            const expandida = aberta === r.id;
            const estado = tudo ? 'Tudo marcado' : feitos ? `${feitos} de ${r.itens.length} itens` : distancia < 0 || (!futuro && minutos(r.horario) + TOLERANCIA < agora) ? 'Não marcada' : null;
            return (
              <article key={r.id} id={`refeicao-${r.id}`} className={expandida ? 'comida-refeicao aberta' : 'comida-refeicao'}>
                <div className="comida-linha">
                  {!futuro && (
                    <button type="button" role="checkbox" aria-checked={tudo ? true : feitos ? 'mixed' : false} aria-label={`${r.nome}, refeição inteira`} className="comida-marcar" onClick={() => (vibrar(tudo ? 6 : [8, 30, 12]), marcarTudo(data, r, !tudo))}>
                      <span className="marca">
                        <Icone nome={feitos && !tudo ? 'menos' : 'certo'} tamanho={19} />
                      </span>
                    </button>
                  )}
                  <button type="button" className="comida-corpo" aria-expanded={expandida} onClick={() => setAberta(expandida ? null : r.id)}>
                    <span className="cresce">
                      <span className="subtitulo comida-nome">
                        {r.nome}
                        <Icone nome="descer" tamanho={16} className="fraco" />
                      </span>
                      <span className="miudo">
                        {r.horario}
                        {estado && `, ${estado.toLowerCase()}`}
                      </span>
                    </span>
                    <Colunas kcal={n0(total.kcal)} proteina={`${n0(total.proteina)} g`} />
                  </button>
                </div>
                {expandida && itens(r)}
              </article>
            );
          })}
        </div>
      </Secao>

      {!futuro && (
        <Secao titulo="Creatina">
          <div className="comida-doses" role="group" aria-label="Creatina tomada no dia">
            {[3, 4, 5].map((g) => (
              <button key={g} type="button" aria-pressed={dia.creatina === g} onClick={() => (vibrar(dia.creatina === g ? 6 : [8, 30, 12]), void marcarCreatina(data, dia.creatina === g ? 0 : g).catch(avisarErro))}>
                <span className="numero">
                  {g}
                  <small>g</small>
                </span>
                {dia.creatina === g && <Icone nome="certo" tamanho={20} />}
              </button>
            ))}
          </div>
          <p className="miudo" style={{ marginTop: 10 }}>
            {dia.creatina > 0 ? `${formatarNumero(dia.creatina)} g marcados. Toque de novo para tirar.` : 'Toque na dose que você tomou. Qualquer horário serve, todos os dias.'}
          </p>
        </Secao>
      )}

      {distancia >= 0 && (
        <Secao titulo="Whey">
          <p className="apoio">{futuro ? fraseWhey.replace('O cardápio de hoje', 'O cardápio de amanhã') : fraseWhey}</p>
          {whey.precisa && (
            <Botao variante="placa" largo icone="mais" style={{ marginTop: 14 }} onClick={() => void somarExtra(refeicaoDoWhey, { alimento: 'whey', quantidade: whey.gramas }).catch(avisarErro)}>
              Somar {whey.gramas} g de whey
            </Botao>
          )}
        </Secao>
      )}

      {refeicaoAberta && itemAberto && <FolhaItem key={itemAberto.chave} data={data} distancia={distancia} refeicao={refeicaoAberta} item={itemAberto} cardapio={prefs.cardapio} aoFechar={() => setItem(null)} />}
      {somando && <FolhaExtra refeicoes={dia.refeicoes} inicial={somando} aoFechar={() => setSomando(null)} aoSomar={somarExtra} />}
    </main>
  );
}

const Colunas = ({ kcal, proteina }: { kcal: string; proteina: string }) => (
  <>
    <span className="numero comida-col">{kcal}</span>
    <span className="numero comida-col fraca">{proteina}</span>
  </>
);

/** O dia como escada: cada degrau é uma refeição, a altura é o que ela soma e o topo é a meta. */
function Escada({ dia, medida, feito, previsto, distancia, daVez, aoTocar }: { dia: DiaAlimentar; medida: Medida; feito: number; previsto: number; distancia: number; daVez?: RefeicaoId; aoTocar: (id: RefeicaoId) => void }) {
  const kcal = medida === 'kcal';
  const meta = kcal ? dia.metaKcal : dia.metaProteina;
  const unidade = kcal ? 'kcal' : 'g';
  const escala = Math.max(meta, previsto);
  const falta = meta - (distancia > 0 ? previsto : feito);
  const batida = falta < meta * 0.01;
  const [titulo, numero, frase] =
    distancia > 0
      ? ['Planejado', previsto, kcal ? 'kcal no dia' : 'g de proteína no dia']
      : batida
        ? ['Meta batida', feito, kcal ? 'kcal no dia' : 'g de proteína no dia']
        : [distancia < 0 ? 'Faltaram' : 'Faltam', falta, kcal ? 'kcal para a meta' : 'g para a meta'];
  let base = 0;
  return (
    <div className="comida-escada" style={{ '--n': dia.refeicoes.length, '--meta': meta / escala } as CSSProperties}>
      <div className="ceu">
        <p className="forte linha" style={{ '--g': '6px', color: batida && distancia <= 0 ? 'var(--bom)' : 'var(--texto-2)' } as CSSProperties}>
          {batida && distancia <= 0 && <Icone nome="certo" tamanho={18} />}
          {titulo}
        </p>
        <p className="numero">{n0(numero)}</p>
        <p className="apoio">{frase}</p>
      </div>
      <span className="linha-meta">
        <span className="miudo">
          Meta {n0(meta)} {unidade}
        </span>
      </span>
      {dia.refeicoes.map((r) => {
        const total = somar(r.itens)[medida];
        const comido = somar(r.itens.filter((i) => i.feito))[medida];
        const estilo = { '--base': base / escala, '--alto': total / escala, '--p': total > 0 ? comido / total : 0 } as CSSProperties;
        base += total;
        return (
          <button key={r.id} type="button" className={r.id === daVez ? 'vez' : undefined} style={estilo} onClick={() => aoTocar(r.id)} aria-label={`${r.nome}, ${r.horario}: ${n0(comido)} de ${n0(total)} ${unidade}. Ver itens`}>
            <span className="coluna">
              <i className="degrau">
                <i />
              </i>
            </span>
            <span className="hora">{r.horario}</span>
          </button>
        );
      })}
    </div>
  );
}

function LinhaItem({ item, semMarca, aoMarcar, aoAbrir }: { item: ItemDia; semMarca: boolean; aoMarcar: () => void; aoAbrir: () => void }) {
  const a = alimentoPorId(item.alimento);
  const v = valores(a, item.quantidade);
  return (
    <li className="comida-linha">
      {!semMarca && (
        <button type="button" role="checkbox" aria-checked={item.feito} aria-label={nomeCurto(a)} className="comida-marcar" onClick={aoMarcar}>
          <span className="marca">
            <Icone nome="certo" tamanho={19} />
          </span>
        </button>
      )}
      <button type="button" className="comida-corpo" onClick={aoAbrir}>
        <span className="cresce">
          <span className="comida-alimento">{nomeCurto(a)}</span>
          <span className="miudo">
            {descreverQuantidade(a, item.quantidade)}
            {item.extra && ', a mais'}
          </span>
          {item.trocadoDe && (
            <span className="miudo comida-troca">
              <Icone nome="trocar" tamanho={14} />
              No lugar de {nomeCurto(alimentoPorId(item.trocadoDe.alimento)).toLowerCase()}
            </span>
          )}
        </span>
        <Colunas kcal={n0(v.kcal)} proteina={`${n0(v.proteina)} g`} />
      </button>
    </li>
  );
}

/** Número com mais e menos na medida caseira ou no peso. `valor` sempre em g ou ml. */
function Quantidade({ alimento: a, valor, aoMudar }: { alimento: Alimento; valor: number; aoMudar: (v: number) => void }) {
  const m = a.medida;
  const [caseira, setCaseira] = useState(() => !!m && descreverQuantidade(a, valor) !== `${formatarNumero(valor, 1)} ${a.unidadeBase}`);
  const peso = a.unidadeBase === 'ml' ? 'ml' : 'gramas';
  const n = m ? valor / m.gramas : 0;
  return (
    <div className="pilha comida-medir">
      {m && (
        <Abas
          rotulo="Medir em"
          valor={caseira ? 'caseira' : 'peso'}
          aoMudar={(v) => setCaseira(v === 'caseira')}
          itens={[
            { id: 'caseira', nome: maiuscula(m.plural) },
            { id: 'peso', nome: maiuscula(peso) },
          ]}
        />
      )}
      {caseira && m ? (
        <Passo rotulo="Quantidade" valor={n} aoMudar={(v) => aoMudar(Math.round(v * m.gramas * 10) / 10)} passo={a.grupo === 'ovos' ? 1 : 0.5} min={a.grupo === 'ovos' ? 1 : 0.5} max={30} unidade={`${n > 1 ? m.plural : m.nome} (${formatarNumero(valor, 1)} ${a.unidadeBase})`} />
      ) : (
        <Passo rotulo="Quantidade" valor={valor} aoMudar={(v) => aoMudar(Math.round(v * 10) / 10)} passo={valor < 100 ? 5 : 10} min={1} max={2000} casas={1} unidade={peso} />
      )}
    </div>
  );
}

const Leitura = ({ de, para }: { de?: { kcal: number; proteina: number }; para: { kcal: number; proteina: number } }) => (
  <div className="placar comida-leitura">
    {(['kcal', 'proteina'] as const).map((k) => (
      <div key={k}>
        <p className="numero">
          {n0(para[k])}
          <small>{k === 'kcal' ? 'kcal' : 'g'}</small>
        </p>
        <p className="miudo">
          {k === 'kcal' ? 'Calorias' : 'Proteína'}
          {de && `: ${Math.round(para[k] - de[k]) === 0 ? 'igual' : `${comSinal(para[k] - de[k])} ${k === 'kcal' ? 'kcal' : 'g'}`}`}
        </p>
      </div>
    ))}
  </div>
);

/** Muda a quantidade, troca por equivalente, volta ao original ou remove o que foi somado. */
function FolhaItem({ data, distancia, refeicao, item, cardapio, aoFechar }: { data: DataISO; distancia: number; refeicao: RefeicaoDia; item: ItemDia; cardapio: Preferencias['cardapio']; aoFechar: () => void }) {
  const a = alimentoPorId(item.alimento);
  const [quantidade, setQuantidade] = useState(item.quantidade);
  const [novo, setNovo] = useState<{ alimento: Alimento; quantidade: number } | null>(null);
  const soHoje = distancia === 0 ? 'só hoje' : distancia === 1 ? 'só amanhã' : 'só neste dia';
  const lugar = refeicaoCurta(refeicao).toLowerCase();

  // Troca de item já trocado parte do original: a conta não acumula arredondamento.
  const base = item.trocadoDe ?? item;
  const deBase = alimentoPorId(base.alimento);
  const vBase = valores(deBase, base.quantidade);
  const doPlano = itemDoCardapio(cardapio, refeicao.id, item);
  const deFabrica = itemDoCardapio(CARDAPIO_PADRAO, refeicao.id, item)?.alimento;
  const opcoes = item.extra ? [] : opcoesDeTroca(deBase).filter((o) => o.id !== item.alimento).sort((x, y) => Number(y.id === deFabrica) - Number(x.id === deFabrica));

  const gravar = (fazer: Promise<void>, texto: string, desfazer: () => Promise<void>): void => {
    fazer.then(() => {
      aoFechar();
      avisar(texto, { acao: { nome: 'Desfazer', fazer: () => void desfazer().catch(avisarErro) } });
    }, avisarErro);
  };
  const { alimento, quantidade: antes } = item;
  const devolver = (sempre: boolean) => async (): Promise<void> => {
    if (sempre && doPlano) await trocarItem(data, item.chave, doPlano, true);
    await trocarItem(data, item.chave, { alimento, quantidade: antes }, false);
  };
  const trocar = (para: ItemRefeicao, sempre: boolean, texto: string): void => gravar(trocarItem(data, item.chave, para, sempre), texto, devolver(sempre));
  const salvar = (sempre: boolean): void => gravar(mudarQuantidade(data, item.chave, quantidade, sempre), `${nomeCurto(a)}: ${descreverQuantidade(a, quantidade)}, ${sempre ? `sempre no cardápio` : soHoje}.`, devolver(sempre));

  if (novo) {
    const v = valores(novo.alimento, novo.quantidade);
    const nome = nomeCurto(novo.alimento);
    const para = { alimento: novo.alimento.id, quantidade: novo.quantidade };
    return (
      <Folha aberta aoFechar={aoFechar} titulo={nome}>
        <div className="pilha" style={{ '--g': '18px' } as CSSProperties}>
          <p className="apoio">
            No lugar de {nomeCurto(deBase).toLowerCase()}, {descreverQuantidade(deBase, base.quantidade)}.
          </p>
          <Quantidade alimento={novo.alimento} valor={novo.quantidade} aoMudar={(q) => setNovo({ ...novo, quantidade: q })} />
          <Leitura de={vBase} para={v} />
          <div className="pilha" style={{ '--g': '10px' } as CSSProperties}>
            <Botao variante="raio" largo onClick={() => trocar(para, false, `${nome}, ${soHoje}.`)}>
              Trocar {soHoje}
            </Botao>
            <Botao variante="placa" largo onClick={() => trocar(para, true, `${nome}, sempre no cardápio.`)}>
              Trocar sempre
            </Botao>
            <p className="miudo">Trocar sempre muda o cardápio: {lugar} dos próximos dias e lista de compras.</p>
            <Botao variante="fantasma" largo onClick={() => setNovo(null)}>
              Ver as outras opções
            </Botao>
          </div>
        </div>
      </Folha>
    );
  }

  const mudou = quantidade !== item.quantidade;
  const foraDoPlano = distancia >= 0 && !item.trocadoDe && doPlano?.alimento === item.alimento && doPlano.quantidade !== item.quantidade;
  return (
    <Folha aberta aoFechar={aoFechar} titulo={nomeCurto(a)}>
      <div className="pilha" style={{ '--g': '18px' } as CSSProperties}>
        <Quantidade alimento={a} valor={quantidade} aoMudar={setQuantidade} />
        <Leitura de={mudou ? valores(a, item.quantidade) : undefined} para={valores(a, quantidade)} />
        {mudou && (
          <div className="linha" style={{ '--g': '10px' } as CSSProperties}>
            <Botao variante="raio" className="cresce" onClick={() => salvar(false)}>
              {item.extra ? 'Salvar' : `Salvar ${soHoje}`}
            </Botao>
            {!item.extra && !item.trocadoDe && (
              <Botao variante="placa" className="cresce" onClick={() => salvar(true)}>
                Salvar sempre
              </Botao>
            )}
          </div>
        )}
        {item.trocadoDe && (
          <Botao variante="placa" largo icone="trocar" onClick={() => trocar(item.trocadoDe!, false, `${nomeCurto(deBase)} de volta.`)}>
            Voltar para {nomeCurto(deBase).toLowerCase()}
          </Botao>
        )}
        {foraDoPlano && !mudou && (
          <Botao variante="placa" largo onClick={() => gravar(mudarQuantidade(data, item.chave, doPlano.quantidade), `${nomeCurto(a)}: ${descreverQuantidade(a, doPlano.quantidade)} de volta.`, devolver(false))}>
            Voltar para {descreverQuantidade(a, doPlano.quantidade)}
          </Botao>
        )}
        {item.extra && (
          <Botao
            variante="perigo"
            largo
            icone="lixeira"
            onClick={() =>
              gravar(removerExtra(data, item.chave), `${nomeCurto(a)}: removido.`, async () => {
                const chave = await adicionarExtra(data, refeicao.id, { alimento, quantidade: antes });
                if (!item.feito) await marcarItem(data, chave, false);
              })
            }
          >
            Remover
          </Botao>
        )}
        <p className="miudo">
          {cozido(a) && 'Peso já cozido, como vai para o prato. '}Valores: {a.fonte}.
        </p>
      </div>
      {opcoes.length > 0 && (
        <section className="secao">
          <h3 className="subtitulo">Trocar por</h3>
          <div className="comida-legenda miudo">
            <p className="cresce">
              Diferença para {descreverQuantidade(deBase, base.quantidade)} de {nomeCurto(deBase).toLowerCase()}.
            </p>
            <span>kcal</span>
            <span>proteína</span>
          </div>
          <div className="lista">
            {opcoes.map((o) => {
              const q = o.id === deFabrica ? itemDoCardapio(CARDAPIO_PADRAO, refeicao.id, item)!.quantidade : equivalente(deBase, base.quantidade, o);
              const v = valores(o, q);
              return (
                <button key={o.id} type="button" className="comida-corpo" onClick={() => setNovo({ alimento: o, quantidade: q })}>
                  <span className="cresce">
                    <span className="comida-alimento">{nomeCurto(o)}</span>
                    <span className="miudo">
                      {descreverQuantidade(o, q)}
                      {o.id === deFabrica && ', do plano original'}
                    </span>
                  </span>
                  <Colunas kcal={comSinal(v.kcal - vBase.kcal)} proteina={`${comSinal(v.proteina - vBase.proteina)} g`} />
                </button>
              );
            })}
          </div>
        </section>
      )}
    </Folha>
  );
}

/** Procura um alimento, escolhe a quantidade e soma na refeição. */
function FolhaExtra({ refeicoes, inicial, aoFechar, aoSomar }: { refeicoes: RefeicaoDia[]; inicial: RefeicaoDia; aoFechar: () => void; aoSomar: (r: RefeicaoDia, i: ItemRefeicao) => Promise<void> }) {
  const [refeicao, setRefeicao] = useState(inicial);
  const [busca, setBusca] = useState('');
  const [grupo, setGrupo] = useState<GrupoAlimento | null>(null);
  const [novo, setNovo] = useState<{ alimento: Alimento; quantidade: number } | null>(null);

  if (novo)
    return (
      <Folha aberta aoFechar={aoFechar} titulo={nomeCurto(novo.alimento)}>
        <div className="pilha" style={{ '--g': '18px' } as CSSProperties}>
          <Quantidade alimento={novo.alimento} valor={novo.quantidade} aoMudar={(q) => setNovo({ ...novo, quantidade: q })} />
          <Leitura para={valores(novo.alimento, novo.quantidade)} />
          {cozido(novo.alimento) && <p className="miudo">Peso já cozido, como vai para o prato.</p>}
          <div className="comida-onde" role="group" aria-label="Somar em qual refeição">
            {refeicoes.map((r) => (
              <button key={r.id} type="button" className="chip" aria-pressed={r.id === refeicao.id} onClick={() => setRefeicao(r)}>
                {refeicaoCurta(r)}
              </button>
            ))}
          </div>
          <div className="pilha" style={{ '--g': '6px' } as CSSProperties}>
            <Botao variante="raio" largo icone="mais" onClick={() => aoSomar(refeicao, { alimento: novo.alimento.id, quantidade: novo.quantidade }).then(aoFechar, avisarErro)}>
              Somar
            </Botao>
            <Botao variante="fantasma" largo onClick={() => setNovo(null)}>
              Escolher outro alimento
            </Botao>
          </div>
        </div>
      </Folha>
    );

  const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
  const inteira = (a: Alimento): number => Number(semAcento(a.nome).split(/[\s,()-]+/).includes(palavras[0]));
  const achados = palavras.length ? ALIMENTOS.filter((a) => palavras.every((p) => semAcento(a.nome).includes(p))).sort((a, b) => inteira(b) - inteira(a)) : ALIMENTOS.filter((a) => !grupo || a.grupo === grupo);
  return (
    <Folha aberta aoFechar={aoFechar} titulo="Somar alimento">
      <div className="comida-busca">
        <input className="campo" type="search" enterKeyHint="search" placeholder="Procurar alimento" aria-label="Procurar alimento" value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        {!palavras.length && (
          <div className="rolo">
            {GRUPOS.map(([id, nome]) => (
              <button key={id} type="button" className="chip" aria-pressed={grupo === id} onClick={() => setGrupo(grupo === id ? null : id)}>
                {nome}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="comida-achados">
        {achados.length === 0 && (
          <p className="apoio" style={{ paddingTop: 20 }}>
            Nada com esse nome. Procure por um alimento parecido: o que importa é chegar perto nas calorias.
          </p>
        )}
        {achados.length > 0 && (
          <div className="comida-legenda miudo">
            <p className="cresce">Porção comum</p>
            <span>kcal</span>
            <span>proteína</span>
          </div>
        )}
        <div className="lista">
          {achados.map((a) => {
            const quantidade = a.medida?.gramas ?? (a.por100.kcal > 350 ? 30 : a.unidadeBase === 'ml' ? 200 : 100);
            const v = valores(a, quantidade);
            return (
              <button key={a.id} type="button" className="comida-corpo" onClick={() => setNovo({ alimento: a, quantidade })}>
                <span className="cresce">
                  <span className="comida-alimento">{nomeCurto(a)}</span>
                  <span className="miudo">{descreverQuantidade(a, quantidade)}</span>
                </span>
                <Colunas kcal={n0(v.kcal)} proteina={`${n0(v.proteina)} g`} />
              </button>
            );
          })}
        </div>
      </div>
    </Folha>
  );
}
