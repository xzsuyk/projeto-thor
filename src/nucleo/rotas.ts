/** Navegação por endereço (#/tela/parte?busca). Funciona offline e com o gesto de voltar do Android. */
import { useSyncExternalStore } from 'react';

export interface Rota {
  /** Texto inteiro depois de "#/". */
  endereco: string;
  tela: string;
  partes: string[];
  busca: URLSearchParams;
}

const ler = (): string => location.hash.replace(/^#\/?/, '') || 'hoje';
function interpretar(endereco: string): Rota {
  const [caminho, busca = ''] = endereco.split('?');
  const [tela = 'hoje', ...partes] = caminho.split('/').filter(Boolean).map(decodeURIComponent);
  return { endereco, tela, partes, busca: new URLSearchParams(busca) };
}

let rota = interpretar(ler());
let indice = Number((history.state as { n?: number } | null)?.n ?? 0);
const rolagens = new Map<number, number>();
const ouvintes = new Set<() => void>();
const avisar = (): void => {
  rota = interpretar(ler());
  ouvintes.forEach((f) => f());
};

addEventListener('popstate', () => {
  rolagens.set(indice, scrollY);
  indice = Number((history.state as { n?: number } | null)?.n ?? 0);
  avisar();
});

/** Abre uma tela. Ex.: ir('exercicio/supino-reto') */
export function ir(endereco: string, o: { substituir?: boolean } = {}): void {
  const alvo = endereco.replace(/^#?\/?/, '');
  if (alvo === rota.endereco) {
    scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  rolagens.set(indice, scrollY);
  if (o.substituir) history.replaceState({ n: indice }, '', `#/${alvo}`);
  else {
    history.pushState({ n: ++indice }, '', `#/${alvo}`);
    rolagens.delete(indice);
  }
  avisar();
}

/** Volta uma tela. Se o app abriu direto nela, vai para `padrao`. */
export function voltar(padrao = 'hoje'): void {
  if (indice > 0) history.back();
  else ir(padrao, { substituir: true });
}

/** Onde a rolagem da tela atual estava da última vez (0 em tela nova). */
export const rolagemGuardada = (): number => rolagens.get(indice) ?? 0;

const assinar = (f: () => void): (() => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
export const useRota = (): Rota => useSyncExternalStore(assinar, () => rota);
