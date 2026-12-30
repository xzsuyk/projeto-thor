import { useState } from 'react';
import { responderAjuste, salvarPreferencias } from '../banco/consultas.ts';
import type { DataISO, Preferencias } from '../dominio/tipos.ts';
import { ajustesPara } from '../logica/nutricao.ts';
import type { AvaliacaoPeso } from '../logica/peso.ts';
import { formatarNumero } from '../logica/texto.ts';
import { Botao, Folha, avisar, avisarErro } from './componentes.tsx';

/** Cartão que aparece quando o peso pede mais ou menos comida. Não mostra nada se não há sugestão. */
export function SugestaoCaloria({ avaliacao, prefs, hoje }: { avaliacao: AvaliacaoPeso; prefs: Preferencias; hoje: DataISO }) {
  const [aberta, setAberta] = useState(false);
  const delta = avaliacao.sugestao;
  if (!delta) return null;
  const { metaKcal, cardapio, ajustes } = prefs;
  const desfazer = (volta: Partial<Preferencias>) => ({ acao: { nome: 'Desfazer', fazer: () => void salvarPreferencias(volta).catch(avisarErro) } });
  const aceitar = (nome: string, mudancas: Parameters<typeof responderAjuste>[3]): void => {
    responderAjuste(delta, 'aceito', hoje, mudancas).then(() => {
      setAberta(false);
      avisar(`Meta nova: ${formatarNumero(prefs.metaKcal + delta, 0)} kcal por dia. ${nome}.`, desfazer({ metaKcal, cardapio, ajustes }));
    }, avisarErro);
  };
  return (
    <div className="cartao raio pilha">
      <h2 className="subtitulo">{avaliacao.titulo}</h2>
      <p className="apoio">{avaliacao.mensagem}</p>
      <div className="linha">
        <Botao variante="raio" className="cresce" onClick={() => setAberta(true)}>
          {delta > 0 ? 'Somar 200 kcal' : 'Tirar 150 kcal'}
        </Botao>
        <Botao variante="placa" onClick={() => void responderAjuste(delta, 'dispensado', hoje).then(() => avisar(`Volto a olhar em ${delta > 0 ? 2 : 3} semanas.`, desfazer({ ajustes })), avisarErro)}>
          Agora não
        </Botao>
      </div>
      <Folha aberta={aberta} aoFechar={() => setAberta(false)} titulo={delta > 0 ? 'Onde colocar as 200 kcal' : 'De onde tirar as 150 kcal'}>
        <div className="lista">
          {ajustesPara(delta, prefs.cardapio).map((a) => (
            <button key={a.nome} className="item" onClick={() => aceitar(a.nome, a.mudancas)}>
              <span className="cresce forte">{a.nome}</span>
            </button>
          ))}
          <button className="item" onClick={() => aceitar('O cardápio ficou como estava', [])}>
            <span className="cresce">
              <span className="forte">Só mudar a meta</span>
              <span className="miudo" style={{ display: 'block' }}>
                Você ajusta o cardápio depois, do seu jeito.
              </span>
            </span>
          </button>
        </div>
      </Folha>
    </div>
  );
}
