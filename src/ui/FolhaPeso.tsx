import { useState } from 'react';
import { registrarPeso } from '../banco/consultas.ts';
import type { DataISO, RegistroPeso } from '../dominio/tipos.ts';
import { formatarData } from '../logica/datas.ts';
import { formatarKg } from '../logica/texto.ts';
import { vibrar } from '../nucleo/aparelho.ts';
import { Botao, Folha, Passo, avisar, avisarErro } from './componentes.tsx';

interface Props {
  aoFechar: () => void;
  hoje: DataISO;
  pesos: RegistroPeso[];
  pesoInicial: number;
  /** Dia que abre preenchido, para corrigir uma pesagem antiga. Sem ele, hoje. */
  dia?: DataISO;
}

/** Folha para anotar o peso do dia. */
export function FolhaPeso({ aberta, ...resto }: Props & { aberta: boolean }) {
  return (
    <Folha aberta={aberta} aoFechar={resto.aoFechar} titulo="Registrar peso">
      <Conteudo {...resto} />
    </Folha>
  );
}

function Conteudo({ aoFechar, hoje, pesos, pesoInicial, dia = hoje }: Props) {
  const [data, setData] = useState(dia);
  const doDia = pesos.find((p) => p.data === data);
  const [kg, setKg] = useState(doDia?.kg ?? pesos.at(-1)?.kg ?? pesoInicial);
  const mudarDia = (d: DataISO): void => {
    setData(d);
    const anotado = pesos.find((p) => p.data === d);
    if (anotado) setKg(anotado.kg);
  };
  const salvar = (): void => {
    registrarPeso(data, kg).then(() => {
      vibrar([8, 30, 12]);
      avisar(`${formatarKg(kg)} em ${formatarData(data, 'dia-mes')}. Anotado.`);
      aoFechar();
    }, avisarErro);
  };
  return (
    <div className="pilha" style={{ '--g': '16px' } as React.CSSProperties}>
      <Passo valor={kg} aoMudar={setKg} passo={0.1} max={9999} casas={1} rotulo="peso" unidade="kg" />
      <label className="pilha" style={{ '--g': '6px' } as React.CSSProperties}>
        <span className="miudo">Dia da pesagem</span>
        <input className="campo" type="date" value={data} max={hoje} onChange={(e) => e.target.value && mudarDia(e.target.value)} />
      </label>
      <p className="miudo">Pese-se de manhã, depois do banheiro e antes de comer. Três vezes por semana já dá uma média confiável.</p>
      <Botao variante="raio" tamanho="grande" largo onClick={salvar}>
        {doDia ? 'Corrigir peso' : 'Salvar peso'}
      </Botao>
    </div>
  );
}
