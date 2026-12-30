/** Casca do app: telas, barra de baixo, faixa do treino aberto e aviso de versão nova. */
import { Component, Suspense, lazy, useEffect, useLayoutEffect, type ComponentType, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { treinoPorId } from './dados/treinos.ts';
import { encerrarEsquecido, pedirArmazenamentoFixo } from './banco/consultas.ts';
import { hojeISO } from './logica/datas.ts';
import { formatarTempo } from './logica/texto.ts';
import { useRestante } from './nucleo/descanso.ts';
import { useSessaoAberta } from './nucleo/ganchos.ts';
import { ir, rolagemGuardada, useRota, type Rota } from './nucleo/rotas.ts';
import { Icone, type NomeIcone } from './ui/Icone.tsx';
import { Avisos, Botao, Link, avisar } from './ui/componentes.tsx';

export interface PropsTela {
  rota: Rota;
}
const TELAS: Record<string, ComponentType<PropsTela>> = {
  hoje: lazy(() => import('./telas/Hoje.tsx')),
  treino: lazy(() => import('./telas/Treino.tsx')),
  biblioteca: lazy(() => import('./telas/Biblioteca.tsx')),
  exercicio: lazy(() => import('./telas/Exercicio.tsx')),
  sessao: lazy(() => import('./telas/Sessao.tsx')),
  resumo: lazy(() => import('./telas/Resumo.tsx')),
  maquinas: lazy(() => import('./telas/Maquinas.tsx')),
  maquina: lazy(() => import('./telas/Maquina.tsx')),
  comida: lazy(() => import('./telas/Comida.tsx')),
  compras: lazy(() => import('./telas/Compras.tsx')),
  progresso: lazy(() => import('./telas/Progresso.tsx')),
  ajustes: lazy(() => import('./telas/Ajustes.tsx')),
  creditos: lazy(() => import('./telas/Creditos.tsx')),
};

const ABAS: { tela: string; nome: string; icone: NomeIcone; tambem?: string[] }[] = [
  { tela: 'hoje', nome: 'Hoje', icone: 'hoje', tambem: ['ajustes', 'creditos'] },
  { tela: 'treino', nome: 'Treino', icone: 'treino', tambem: ['exercicio', 'biblioteca', 'resumo'] },
  { tela: 'maquinas', nome: 'Máquinas', icone: 'maquina', tambem: ['maquina'] },
  { tela: 'comida', nome: 'Comida', icone: 'comida', tambem: ['compras'] },
  { tela: 'progresso', nome: 'Progresso', icone: 'progresso' },
];

/** Devolve a rolagem ao voltar para uma tela; tela nova começa no topo. */
function Rolagem({ endereco }: { endereco: string }) {
  useLayoutEffect(() => {
    const y = rolagemGuardada();
    scrollTo(0, y);
    if (!y) return;
    const t = [40, 140, 320].map((ms) => setTimeout(() => Math.abs(scrollY - y) > 4 && scrollTo(0, y), ms));
    return () => t.forEach(clearTimeout);
  }, [endereco]);
  return null;
}

class Rede extends Component<{ children: ReactNode; chave: string }, { erro: Error | null; chave: string }> {
  state = { erro: null as Error | null, chave: this.props.chave };
  static getDerivedStateFromError = (erro: Error) => ({ erro });
  static getDerivedStateFromProps = (p: { chave: string }, s: { chave: string }) => (p.chave === s.chave ? null : { erro: null, chave: p.chave });
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <main className="tela pilha" style={{ justifyContent: 'center', textAlign: 'center' }}>
        <h1 className="titulo">Esta tela travou</h1>
        <p className="apoio">Seus registros continuam salvos no aparelho.</p>
        <p className="miudo">{this.state.erro.message}</p>
        <Botao variante="raio" onClick={() => location.reload()}>
          Recarregar o app
        </Botao>
      </main>
    );
  }
}

/** Fora do componente principal: muda a cada segundo e não pode redesenhar a tela inteira. */
function Descanso() {
  const resta = useRestante();
  return resta === null ? 'Treino em andamento' : `Descanso, faltam ${formatarTempo(resta)}`;
}

export function App() {
  const rota = useRota();
  const aberta = useSessaoAberta();
  const {
    needRefresh: [nova],
    updateServiceWorker,
  } = useRegisterSW();
  useEffect(() => {
    if (nova) avisar('Há uma versão nova do app.', { segundos: 0, acao: { nome: 'Atualizar', fazer: () => void updateServiceWorker(true) } });
  }, [nova, updateServiceWorker]);

  useEffect(() => void pedirArmazenamentoFixo().catch(() => undefined), []);
  // Treino de ontem que ficou aberto não pode esconder o de hoje.
  useEffect(() => {
    const ver = (): void => {
      if (document.visibilityState !== 'visible') return;
      encerrarEsquecido(hojeISO()).then((s) => {
        if (s) avisar(`${treinoPorId(s.treino).nome} ficou aberto e foi salvo.`, { segundos: 10, acao: { nome: 'Ver resumo', fazer: () => ir(`resumo/${s.id}`) } });
      }, () => undefined);
    };
    ver();
    document.addEventListener('visibilitychange', ver);
    return () => document.removeEventListener('visibilitychange', ver);
  }, []);

  const Tela = TELAS[rota.tela] ?? TELAS.hoje;
  const naSessao = rota.tela === 'sessao';
  return (
    <>
      <Rede chave={rota.endereco}>
        <Suspense fallback={<main className="tela" />}>
          <div data-sessao={aberta && !naSessao && rota.tela !== 'hoje' ? '1' : '0'}>
            <Tela key={`${rota.tela}/${rota.partes.join('/')}`} rota={rota} />
          </div>
          <Rolagem endereco={rota.endereco} />
        </Suspense>
      </Rede>
      {aberta && !naSessao && rota.tela !== 'hoje' && (
        <Link para="sessao" className="faixa-sessao">
          <Icone nome="treino" />
          <span className="cresce">
            <span className="forte">{treinoPorId(aberta.treino).nome}</span>
            <span className="miudo" style={{ display: 'block', color: 'var(--texto-2)' }}>
              <Descanso />
            </span>
          </span>
          <span className="botao raio pequeno">Continuar</span>
        </Link>
      )}
      {!naSessao && (
        <nav className="barra-baixa" aria-label="Principal">
          {ABAS.map((a) => (
            <a
              key={a.tela}
              href={`#/${a.tela}`}
              aria-current={rota.tela === a.tela || a.tambem?.includes(rota.tela) ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                ir(a.tela);
              }}
            >
              <Icone nome={a.icone} />
              {a.nome}
            </a>
          ))}
        </nav>
      )}
      <Avisos />
    </>
  );
}
