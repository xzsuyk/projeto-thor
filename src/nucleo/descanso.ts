/** Cronômetro de descanso. Guarda o horário do fim, então continua certo com a tela apagada ou o app recarregado. */
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { bipar, vibrar } from './aparelho.ts';

interface Descanso {
  /** Instante em que acaba. null = parado. */
  fim: number | null;
  total: number;
  som: boolean;
  vibracao: boolean;
  iniciar(o: { segundos: number; som: boolean; vibracao: boolean }): void;
  somar(segundos: number): void;
  parar(): void;
}

const CHAVE = 'thor.descanso';
let relogio: ReturnType<typeof setTimeout> | undefined;

export const useDescanso = create<Descanso>((set, get) => {
  const guardar = (): void => {
    const { fim, total, som, vibracao } = get();
    try {
      if (fim) localStorage.setItem(CHAVE, JSON.stringify({ fim, total, som, vibracao }));
      else localStorage.removeItem(CHAVE);
    } catch {
      /* armazenamento cheio: o cronômetro segue só na memória */
    }
  };
  const agendar = (): void => {
    clearTimeout(relogio);
    const { fim, som, vibracao } = get();
    if (!fim) return;
    relogio = setTimeout(
      () => {
        // Acabou há muito tempo (app estava fechado): só limpa, sem tocar.
        if (Date.now() - fim < 4000) {
          if (som) bipar();
          if (vibracao) vibrar([180, 90, 180, 90, 320]);
        }
        set({ fim: null });
        guardar();
      },
      Math.max(0, fim - Date.now()),
    );
  };
  let inicial = { fim: null as number | null, total: 0, som: true, vibracao: true };
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as typeof inicial | null;
    if (v?.fim && v.fim > Date.now()) inicial = v;
  } catch {
    /* registro velho ou inválido */
  }
  queueMicrotask(agendar);
  return {
    ...inicial,
    iniciar({ segundos, som, vibracao }) {
      set({ fim: Date.now() + segundos * 1000, total: segundos, som, vibracao });
      guardar();
      agendar();
    },
    somar(segundos) {
      const { fim, total } = get();
      if (!fim) return;
      const novo = Math.max(Date.now(), fim + segundos * 1000);
      set({ fim: novo, total: Math.max(total + segundos, 1) });
      guardar();
      agendar();
    },
    parar() {
      set({ fim: null });
      guardar();
      clearTimeout(relogio);
    },
  };
});

/** Segundos que faltam, contando sozinho. null quando não há descanso correndo. */
export function useRestante(): number | null {
  const fim = useDescanso((s) => s.fim);
  const [, bater] = useState(0);
  useEffect(() => {
    if (!fim) return;
    const t = setInterval(() => bater((n) => n + 1), 200);
    return () => clearInterval(t);
  }, [fim]);
  return fim === null ? null : Math.max(0, Math.ceil((fim - Date.now()) / 1000));
}
