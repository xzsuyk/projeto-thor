/** Peças da interface. As telas são montadas com elas; o visual vem de src/estilos/base.css. */
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { create } from 'zustand';
import { formatarNumero } from '../logica/texto.ts';
import { vibrar } from '../nucleo/aparelho.ts';
import { ir, voltar } from '../nucleo/rotas.ts';
import { Icone, type NomeIcone } from './Icone.tsx';

const juntar = (...c: (string | false | undefined)[]): string => c.filter(Boolean).join(' ');

/** Link interno. Ex.: <Link para="exercicio/supino-reto" className="cartao"> */
export function Link({ para, children, className, rotulo, style }: { para: string; children: ReactNode; className?: string; rotulo?: string; style?: CSSProperties }) {
  const abrir = (e: MouseEvent): void => {
    if (e.metaKey || e.ctrlKey || e.button !== 0) return;
    e.preventDefault();
    ir(para);
  };
  return (
    <a href={`#/${para}`} onClick={abrir} className={className} aria-label={rotulo} style={style}>
      {children}
    </a>
  );
}

interface PropsBotao extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'raio' | 'placa' | 'fantasma' | 'perigo';
  tamanho?: 'pequeno' | 'normal' | 'grande';
  icone?: NomeIcone;
  largo?: boolean;
}
export function Botao({ variante = 'placa', tamanho = 'normal', icone, largo, className, children, ...resto }: PropsBotao) {
  return (
    <button type="button" className={juntar('botao', variante, tamanho !== 'normal' && tamanho, largo && 'largo', className)} {...resto}>
      {icone && <Icone nome={icone} tamanho={tamanho === 'pequeno' ? 19 : 22} />}
      {children}
    </button>
  );
}
export function BotaoIcone({ icone, rotulo, cheio, className, ...resto }: { icone: NomeIcone; rotulo: string; cheio?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={rotulo} className={juntar('botao-icone', cheio && 'cheio', className)} {...resto}>
      <Icone nome={icone} />
    </button>
  );
}

/** Barra de cima das telas internas, com voltar. */
export function Cabecalho({ titulo, padrao, solto, children }: { titulo?: string; padrao?: string; solto?: boolean; children?: ReactNode }) {
  return (
    <header className={juntar('cabecalho', solto && 'solto')}>
      <BotaoIcone icone="voltar" rotulo="Voltar" onClick={() => voltar(padrao)} />
      <h1 className="nome cresce corta">{titulo}</h1>
      {children}
    </header>
  );
}

export function Secao({ titulo, acao, children, id }: { titulo?: string; acao?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="secao" id={id}>
      {titulo && (
        <div className="cab">
          <h2 className="subtitulo">{titulo}</h2>
          {acao}
        </div>
      )}
      {children}
    </section>
  );
}

/** Escolha entre poucas opções, com guia que desliza. */
export function Abas<T extends string>({ itens, valor, aoMudar, rotulo }: { itens: readonly { id: T; nome: string }[]; valor: T; aoMudar: (v: T) => void; rotulo: string }) {
  const i = Math.max(0, itens.findIndex((x) => x.id === valor));
  return (
    <div className="abas" role="tablist" aria-label={rotulo} style={{ '--n': itens.length, '--i': i } as CSSProperties}>
      <span className="guia" />
      {itens.map((x) => (
        <button key={x.id} type="button" role="tab" aria-selected={x.id === valor} onClick={() => (vibrar(6), aoMudar(x.id))}>
          {x.nome}
        </button>
      ))}
    </div>
  );
}

/** Barra de quanto falta. `fracao` de 0 a 1. */
export const Medidor = ({ fracao, cor, rotulo }: { fracao: number; cor?: string; rotulo?: string }) => (
  <div className="medidor" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, fracao) * 100)} style={{ '--p': Math.min(1, Math.max(0, fracao)), ...(cor ? { '--cor': cor } : {}) } as CSSProperties}>
    <i />
  </div>
);

/** Um traço por série: feitas acesas. */
export const Segmentos = ({ total, feitos, agora }: { total: number; feitos: number; agora?: boolean }) => (
  <div className="segmentos" role="img" aria-label={`${feitos} de ${total} séries feitas`}>
    {Array.from({ length: Math.max(total, feitos) }, (_, i) => (
      <i key={i} className={i < feitos ? 'feito' : agora && i === feitos ? 'agora' : undefined} />
    ))}
  </div>
);

/** Linha com marca de feito. */
export function Marcavel({ feito, aoMudar, children, className }: { feito: boolean; aoMudar: (v: boolean) => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={feito} className={juntar('item', className)} onClick={() => (vibrar(feito ? 6 : [8, 30, 12]), aoMudar(!feito))}>
      <span className="marca">
        <Icone nome="certo" tamanho={19} />
      </span>
      <span className="cresce">{children}</span>
    </button>
  );
}
export const Interruptor = ({ ligado, aoMudar, rotulo }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string }) => (
  <button type="button" role="switch" aria-checked={ligado} aria-label={rotulo} className="interruptor" onClick={() => (vibrar(8), aoMudar(!ligado))} />
);

/** Número grande com mais e menos. Segurar o botão repete; tocar no número abre o teclado. */
export function Passo({ valor, aoMudar, passo, min = 0, max = 999, rotulo, unidade, casas = 2, vazio = '0', partida }: { valor: number | null; aoMudar: (v: number) => void; passo: number; min?: number; max?: number; rotulo: string; unidade?: string; casas?: number; vazio?: string; /** Número do primeiro toque quando ainda não há valor. */ partida?: number }) {
  const [texto, setTexto] = useState<string | null>(null);
  const atual = useRef(valor);
  atual.current = valor;
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const limitar = (v: number): number => Math.min(max, Math.max(min, Math.round(v * 1000) / 1000));
  const mudar = (d: number): void => {
    const v = limitar(atual.current === null && partida !== undefined ? partida : (atual.current ?? 0) + d);
    if (v === atual.current) return;
    atual.current = v;
    vibrar(6);
    aoMudar(v);
  };
  const segurar = (d: number): void => {
    mudar(d);
    let espera = 380;
    const repetir = (): void => {
      relogio.current = setTimeout(() => {
        mudar(d);
        espera = Math.max(55, espera * 0.78);
        repetir();
      }, espera);
    };
    repetir();
  };
  const soltar = (): void => clearTimeout(relogio.current);
  useEffect(() => soltar, []);
  const botao = (d: number, icone: NomeIcone, nome: string) => (
    <button
      type="button"
      aria-label={`${nome} ${rotulo}`}
      onPointerDown={(e) => (e.preventDefault(), segurar(d))}
      onPointerUp={soltar}
      onPointerLeave={soltar}
      onPointerCancel={soltar}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), mudar(d))}
    >
      <Icone nome={icone} tamanho={26} />
    </button>
  );
  return (
    <div className="passo">
      {botao(-passo, 'menos', 'Diminuir')}
      <label className="valor">
        <input
          className="numero"
          inputMode="decimal"
          enterKeyHint="done"
          aria-label={rotulo}
          value={texto ?? (valor === null ? '' : formatarNumero(valor, casas))}
          placeholder={vazio}
          onFocus={(e) => (setTexto(valor === null ? '' : formatarNumero(valor, casas).replace(/\./g, '')), requestAnimationFrame(() => e.target.select()))}
          onChange={(e) => setTexto(e.target.value.replace(/[^\d.,]/g, ''))}
          onBlur={() => {
            const v = Number((texto ?? '').replace(',', '.'));
            if (texto && Number.isFinite(v)) aoMudar(limitar(v));
            setTexto(null);
          }}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <small>{unidade}</small>
      </label>
      {botao(passo, 'mais', 'Aumentar')}
    </div>
  );
}

/** Folha que sobe de baixo. Fecha com voltar, toque fora ou puxando para baixo. */
export function Folha({ aberta, aoFechar, titulo, children }: { aberta: boolean; aoFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const idT = useId();
  const inicio = useRef<number | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta && !d.open) {
      d.showModal();
      // Sem isto o navegador foca o botão Fechar e desenha o contorno nele.
      d.focus({ preventScroll: true });
      document.documentElement.style.overflow = 'hidden';
    } else if (!aberta && d.open) d.close();
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [aberta]);
  if (!aberta) return null;
  const puxar = (y: number): void => {
    if (ref.current) ref.current.style.transform = y > 0 ? `translateY(${y}px)` : '';
  };
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className="folha"
      aria-labelledby={idT}
      onCancel={(e) => (e.preventDefault(), aoFechar())}
      onClick={(e) => e.target === ref.current && aoFechar()}
      onClose={() => aberta && aoFechar()}
    >
      <div
        className="puxador"
        onPointerDown={(e) => ((inicio.current = e.clientY), e.currentTarget.setPointerCapture(e.pointerId))}
        onPointerMove={(e) => inicio.current !== null && puxar(e.clientY - inicio.current)}
        onPointerUp={(e) => {
          const d = e.clientY - (inicio.current ?? e.clientY);
          inicio.current = null;
          puxar(0);
          if (d > 90) aoFechar();
        }}
        onPointerCancel={() => ((inicio.current = null), puxar(0))}
      />
      <div className="topo">
        <h2 className="subtitulo" id={idT}>
          {titulo}
        </h2>
        <BotaoIcone icone="fechar" rotulo="Fechar" onClick={aoFechar} />
      </div>
      <div className="miolo">{children}</div>
    </dialog>
  );
}

/** Pergunta antes de apagar algo. */
export function Confirmar({ aberta, aoFechar, titulo, texto, acao, aoConfirmar }: { aberta: boolean; aoFechar: () => void; titulo: string; texto: string; acao: string; aoConfirmar: () => void }) {
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo={titulo}>
      <p className="apoio">{texto}</p>
      <div className="pilha" style={{ marginTop: 20 }}>
        <Botao variante="perigo" largo onClick={() => (aoFechar(), aoConfirmar())}>
          {acao}
        </Botao>
        <Botao variante="placa" largo onClick={aoFechar}>
          Cancelar
        </Botao>
      </div>
    </Folha>
  );
}

export const Vazio = ({ icone, titulo, children }: { icone: NomeIcone; titulo: string; children?: ReactNode }) => (
  <div className="cartao pilha" style={{ alignItems: 'center', textAlign: 'center', padding: '28px 20px' }}>
    <Icone nome={icone} tamanho={30} />
    <p className="forte">{titulo}</p>
    {children && <div className="apoio">{children}</div>}
  </div>
);
export const Esqueleto = ({ altura = 80 }: { altura?: number }) => <div className="esqueleto" style={{ height: altura }} aria-hidden="true" />;

/* ---------- avisos ---------- */

interface Aviso {
  id: number;
  texto: string;
  tipo: 'normal' | 'erro';
  acao?: { nome: string; fazer: () => void };
}
const useAvisos = create<{ lista: Aviso[] }>(() => ({ lista: [] }));
let proximo = 1;
const tirar = (id: number): void => useAvisos.setState((s) => ({ lista: s.lista.filter((a) => a.id !== id) }));

/** Mostra uma mensagem curta no alto da tela. `acao` vira um botão (desfazer, por exemplo). */
export function avisar(texto: string, o: { tipo?: Aviso['tipo']; acao?: Aviso['acao']; segundos?: number } = {}): void {
  const id = proximo++;
  useAvisos.setState((s) => ({ lista: [...s.lista.slice(-1), { id, texto, tipo: o.tipo ?? 'normal', acao: o.acao }] }));
  if (o.segundos !== 0) setTimeout(() => tirar(id), (o.segundos ?? (o.acao ? 6 : 3.5)) * 1000);
}
/** Mostra o erro na tela com a mensagem que ele traz. Ex.: registrarSerie(...).catch(avisarErro) */
export const avisarErro = (e: unknown): void => avisar(e instanceof Error && e.message ? e.message : 'Algo deu errado. Tente de novo.', { tipo: 'erro', segundos: 5 });

export function Avisos() {
  const lista = useAvisos((s) => s.lista);
  const ref = useRef<HTMLDivElement>(null);
  const ultimo = lista.at(-1)?.id;
  // Folha aberta fica na camada de cima do navegador. Reabrir o aviso a cada mensagem põe ele por cima dela.
  useEffect(() => {
    const e = ref.current;
    if (!e || !('showPopover' in e)) return;
    if (e.matches(':popover-open')) e.hidePopover();
    if (ultimo !== undefined) e.showPopover();
  }, [ultimo]);
  return (
    <div ref={ref} popover="manual" className="avisos" role="status" aria-live="polite">
      {lista.map((a) => (
        <div key={a.id} className={juntar('aviso', a.tipo === 'erro' && 'erro')}>
          <span className="cresce">{a.texto}</span>
          {a.acao && (
            <button className="forte" style={{ color: 'var(--raio)', padding: '0 8px', minWidth: 44, minHeight: 44, marginBlock: -8 }} onClick={() => (tirar(a.id), a.acao!.fazer())}>
              {a.acao.nome}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
