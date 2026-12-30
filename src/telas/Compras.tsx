import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import '../estilos/compras.css';
import { alimentoPorId, listaDeCompras, type ItemDeCompra } from '../logica/nutricao.ts';
import { vibrar } from '../nucleo/aparelho.ts';
import { usePreferencias } from '../nucleo/ganchos.ts';
import { Icone } from '../ui/Icone.tsx';
import { Abas, Botao, BotaoIcone, Cabecalho, Esqueleto, avisar } from '../ui/componentes.tsx';

const PERIODOS = [
  { id: '7', nome: '7 dias' },
  { id: '14', nome: '14 dias' },
  { id: '30', nome: '30 dias' },
] as const;
type Periodo = (typeof PERIODOS)[number]['id'];

const SECOES = ['Hortifrúti', 'Açougue', 'Padaria', 'Laticínios e ovos', 'Mercearia', 'Suplementos'] as const;
type SecaoMercado = (typeof SECOES)[number];
const RAIZES = new Set(['batata', 'batata-doce', 'mandioca']);
const ENLATADOS = new Set(['atum', 'sardinha']);

function secaoDe(id: string): SecaoMercado {
  if (RAIZES.has(id)) return 'Hortifrúti';
  if (ENLATADOS.has(id)) return 'Mercearia';
  switch (alimentoPorId(id).grupo) {
    case 'frutas':
    case 'verduras':
      return 'Hortifrúti';
    case 'carnes':
      return 'Açougue';
    case 'paes':
      return 'Padaria';
    case 'laticinios':
    case 'ovos':
      return 'Laticínios e ovos';
    case 'suplementos':
      return 'Suplementos';
    default:
      return 'Mercearia';
  }
}

/** O que estraga antes do fim do período, com o conselho de compra. */
const CONSELHO: Partial<Record<SecaoMercado, string>> = {
  Hortifrúti: 'Compre aos poucos, uma parte por semana, para não estragar.',
  Açougue: 'Separe em porções e congele o que for usar depois de dois dias.',
  Padaria: 'Compre aos poucos, ou congele o pão no dia da compra.',
};

const CHAVE_PERIODO = 'thor.compras.periodo';
const chaveDe = (p: Periodo): string => `thor.compras.${p}`;

/** O armazenamento pode estar cheio ou bloqueado: a lista continua funcionando, só não lembra depois. */
function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}
function gravar(chave: string, valor: string): void {
  try {
    localStorage.setItem(chave, valor);
  } catch {
    /* segue sem lembrar */
  }
}
/** A quantidade entra na marca: se ela muda, o item volta para a lista. Os outros continuam marcados. */
const marcaDe = (i: ItemDeCompra): string => `${i.alimento}:${i.quantidade}`;
function lerPegos(periodo: Periodo): string[] {
  try {
    const v = JSON.parse(ler(chaveDe(periodo)) ?? 'null') as { pegos: string[] } | null;
    return Array.isArray(v?.pegos) ? v.pegos : [];
  } catch {
    return [];
  }
}

/** Sem o painel de compartilhar do celular, o botão copia o texto. */
const podeEnviar = 'share' in navigator;
const ENVIAR = podeEnviar ? ({ acao: 'Enviar', icone: 'enviar' } as const) : ({ acao: 'Copiar', icone: 'copiar' } as const);

async function copiar(texto: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto);
    avisar('Lista copiada. Cole onde quiser.');
  } catch {
    avisar('O celular não deixou copiar a lista. Tente de novo.', { tipo: 'erro' });
  }
}
async function enviar(texto: string): Promise<void> {
  if (!podeEnviar) return copiar(texto);
  try {
    await navigator.share({ title: 'Lista de compras', text: texto });
  } catch (e) {
    if (!(e instanceof Error && e.name === 'AbortError')) await copiar(texto);
  }
}

export default function Compras() {
  const prefs = usePreferencias();
  const [periodo, setPeriodo] = useState<Periodo>(() => PERIODOS.find((p) => p.id === ler(CHAVE_PERIODO))?.id ?? '7');
  const lista = useMemo(() => prefs && listaDeCompras(prefs.cardapio, Number(periodo)), [prefs, periodo]);
  if (!lista)
    return (
      <main className="tela">
        <Cabecalho titulo="Compras" padrao="comida" />
        <div className="pilha">
          <Esqueleto altura={50} />
          <Esqueleto altura={90} />
          <Esqueleto altura={420} />
        </div>
      </main>
    );
  const mudarPeriodo = (p: Periodo): void => {
    gravar(CHAVE_PERIODO, p);
    setPeriodo(p);
  };
  return <Lista key={periodo} lista={lista} periodo={periodo} aoMudarPeriodo={mudarPeriodo} />;
}

function Lista({ lista, periodo, aoMudarPeriodo }: { lista: ItemDeCompra[]; periodo: Periodo; aoMudarPeriodo: (p: Periodo) => void }) {
  const [pegos, setPegos] = useState(() => lerPegos(periodo));
  useEffect(() => gravar(chaveDe(periodo), JSON.stringify({ pegos })), [periodo, pegos]);
  const pegou = (i: ItemDeCompra): boolean => pegos.includes(marcaDe(i));
  const alternar = (i: ItemDeCompra): void => {
    vibrar(pegou(i) ? 6 : [8, 30, 12]);
    const marca = marcaDe(i);
    setPegos((antes) => (antes.includes(marca) ? antes.filter((p) => p !== marca) : [...antes, marca]));
  };
  const recomecar = (): void => {
    setPegos([]);
    avisar('Marcas tiradas.', { acao: { nome: 'Desfazer', fazer: () => setPegos(pegos) } });
  };

  const secoes = SECOES.map((nome) => ({ nome, itens: lista.filter((i) => secaoDe(i.alimento) === nome) })).filter((s) => s.itens.length > 0);
  const faltam = lista.length - lista.filter(pegou).length;
  const enviarLista = (): void => {
    const partes = secoes
      .map((s) => ({ nome: s.nome, itens: s.itens.filter((i) => !faltam || !pegou(i)) }))
      .filter((s) => s.itens.length > 0)
      .map((s) => [s.nome, ...s.itens.map((i) => `- ${i.nome}: ${i.texto}`)].join('\n'));
    void enviar([`Compras para ${periodo} dias`, ...partes].join('\n\n'));
  };

  return (
    <main className="tela">
      <Cabecalho titulo="Compras" padrao="comida">
        <BotaoIcone icone={ENVIAR.icone} rotulo={`${ENVIAR.acao} lista`} onClick={enviarLista} />
      </Cabecalho>
      <Abas rotulo="Comprar para quantos dias" itens={PERIODOS} valor={periodo} aoMudar={aoMudarPeriodo} />

      <section className="compras-resumo">
        <p className={faltam ? 'numero' : 'numero pronto'}>{faltam || <Icone nome="certo" tamanho={58} />}</p>
        <div className="cresce">
          <p className="subtitulo">{faltam === 0 ? 'Tudo no carrinho' : faltam === 1 ? 'item falta pegar' : 'itens faltam pegar'}</p>
          <div className="compras-corredores" role="img" aria-label={`${lista.length - faltam} de ${lista.length} itens no carrinho`}>
            {secoes.map((s) => (
              <span key={s.nome} style={{ flexGrow: s.itens.length, '--p': s.itens.filter(pegou).length / s.itens.length } as CSSProperties}>
                <i />
              </span>
            ))}
          </div>
        </div>
      </section>
      <p className="apoio">Arroz, feijão e carnes já estão convertidos: o peso aqui é o cru, do jeito que você compra.</p>

      {secoes.map((s) => {
        const resta = s.itens.filter((i) => !pegou(i)).length;
        return (
          <section key={s.nome} className="secao">
            <div className="cab">
              <h2 className="subtitulo">{s.nome}</h2>
              <span className={resta ? 'miudo' : 'miudo compras-fim'}>{resta ? (resta === 1 ? 'Falta 1' : `Faltam ${resta}`) : 'Tudo certo'}</span>
            </div>
            {periodo !== '7' && CONSELHO[s.nome] && <p className="miudo compras-conselho">{CONSELHO[s.nome]}</p>}
            {s.itens.map((i) => {
              const [numero, ...resto] = i.texto.split(' ');
              const [unidade, ...detalhe] = resto;
              return (
                <button key={i.alimento} type="button" role="checkbox" aria-checked={pegou(i)} aria-label={`${i.nome}, ${i.texto}`} className="compras-item" onClick={() => alternar(i)}>
                  <span className="compras-etiqueta">
                    <span className="numero">{numero}</span>
                    <span>{unidade}</span>
                  </span>
                  <span className="cresce">
                    <span className="compras-nome">{i.nome}</span>
                    {detalhe.length > 0 && <span className="miudo">{detalhe.join(' ')}</span>}
                  </span>
                  <span className="marca">
                    <Icone nome="certo" tamanho={19} />
                  </span>
                </button>
              );
            })}
          </section>
        );
      })}

      <div className="pilha" style={{ marginTop: 30 }}>
        <Botao variante="placa" largo icone={ENVIAR.icone} onClick={enviarLista}>
          {ENVIAR.acao} {faltam && faltam < lista.length ? 'o que falta' : 'lista'}
        </Botao>
        {pegos.length > 0 && (
          <Botao variante="fantasma" largo onClick={recomecar}>
            Tirar todas as marcas
          </Botao>
        )}
        <p className="miudo">A lista segue o seu cardápio, com as trocas que você fez para sempre. Troca de um dia só não entra.</p>
      </div>
    </main>
  );
}
