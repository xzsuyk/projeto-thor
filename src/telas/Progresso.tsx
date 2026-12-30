import { useEffect, useState } from 'react';
import '../estilos/progresso.css';
import type { PropsTela } from '../App.tsx';
import type { ExercicioId } from '../dominio/tipos.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { useDias, useHoje, usePesos, usePreferencias, useSeries, useSessoes } from '../nucleo/ganchos.ts';
import { Abas, Esqueleto } from '../ui/componentes.tsx';
import { Cargas } from './progresso/Cargas.tsx';
import { Desempenho } from './progresso/Desempenho.tsx';
import { Fotos } from './progresso/Fotos.tsx';
import { Peso } from './progresso/Peso.tsx';

const ABAS = [
  { id: 'peso', nome: 'Peso' },
  { id: 'cargas', nome: 'Cargas' },
  { id: 'desempenho', nome: 'Desempenho' },
  { id: 'fotos', nome: 'Fotos' },
] as const;
type Aba = (typeof ABAS)[number]['id'];

/** Guarda a aba no endereço sem remontar a tela: o voltar do celular traz a mesma aba. */
const anotar = (endereco: string): void => history.replaceState(history.state, '', `#/${endereco}`);

export default function Progresso({ rota }: PropsTela) {
  const [aba, setAba] = useState<Aba>(() => ABAS.find((a) => a.id === rota.partes[0])?.id ?? 'peso');
  const [ex, setEx] = useState<ExercicioId | null>(() => {
    const id = rota.busca.get('ex');
    return id && id in EXERCICIOS ? (id as ExercicioId) : null;
  });
  const [pesando, setPesando] = useState(false);
  useEffect(() => {
    if (rota.busca.get('acao') !== 'peso') return;
    setAba('peso');
    setPesando(true);
    anotar('progresso');
  }, [rota]);

  const hoje = useHoje();
  const prefs = usePreferencias();
  const pesos = usePesos();
  const series = useSeries();
  const sessoes = useSessoes();
  const dias = useDias();

  const mudar = (a: Aba): void => {
    setAba(a);
    anotar(`progresso/${a}${a === 'cargas' && ex ? `?ex=${ex}` : ''}`);
    scrollTo(0, 0);
  };
  const escolher = (id: ExercicioId): void => {
    setEx(id);
    setAba('cargas');
    anotar(`progresso/cargas?ex=${id}`);
    scrollTo(0, 0);
  };

  return (
    <main className="tela progresso">
      <h1 className="titulo progresso-nome">Progresso</h1>
      <div className="progresso-topo sangra">
        <Abas itens={ABAS} valor={aba} aoMudar={mudar} rotulo="Parte do progresso" />
      </div>
      {!prefs || !pesos || !series || !sessoes || !dias ? (
        <div className="pilha" style={{ marginTop: 20 }}>
          <Esqueleto altura={90} />
          <Esqueleto altura={280} />
          <Esqueleto altura={62} />
        </div>
      ) : aba === 'peso' ? (
        <Peso hoje={hoje} prefs={prefs} pesos={pesos} pesando={pesando} setPesando={setPesando} />
      ) : aba === 'cargas' ? (
        <Cargas hoje={hoje} prefs={prefs} pesos={pesos} series={series} escolhido={ex} aoEscolher={escolher} />
      ) : aba === 'desempenho' ? (
        <Desempenho hoje={hoje} prefs={prefs} pesos={pesos} series={series} sessoes={sessoes} dias={dias} aoAbrirExercicio={escolher} />
      ) : (
        <Fotos hoje={hoje} />
      )}
    </main>
  );
}
