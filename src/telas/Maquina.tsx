import { useState, type CSSProperties } from 'react';
import '../estilos/maquinas.css';
import { EQUIPAMENTOS } from '../dados/equipamentos.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { FOTOS_EQUIPAMENTOS } from '../dados/fotos.ts';
import { TREINOS } from '../dados/treinos.ts';
import type { EquipamentoId, Exercicio, Foto, Preferencias } from '../dominio/tipos.ts';
import { faixaPara } from '../logica/progressao.ts';
import { emLista } from '../logica/texto.ts';
import { usePreferencias } from '../nucleo/ganchos.ts';
import { capaDoEquipamento, descreverSeries, disponivel, exercicioDoItem } from '../nucleo/plano.ts';
import { ir, type Rota } from '../nucleo/rotas.ts';
import { Cena } from '../ui/Cena.tsx';
import { Icone } from '../ui/Icone.tsx';
import { Abas, Botao, Cabecalho, Esqueleto, Secao, Vazio } from '../ui/componentes.tsx';
import { Fotos, LinhaExercicio, TemNaUnidade, Topicos } from '../ui/pecas.tsx';
import { CATEGORIAS } from './Maquinas.tsx';

const VISTAS = [
  { id: 'foto', nome: 'Foto' },
  { id: '3d', nome: 'Ver em 3D' },
] as const;
const CURTA = 6;

const minuscula = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
const nomeBaixo = (id: EquipamentoId): string => minuscula(EQUIPAMENTOS[id].nome);

function formatoDas(fotos: readonly Foto[]): CSSProperties {
  const proporcoes = fotos.map((f) => f.largura / f.altura);
  const comprida = proporcoes.some((p) => p > 2);
  const formato = proporcoes.every((p) => p < 1) ? 0.88 : proporcoes.some((p) => p < 1) ? 1 : 1.42;
  return { '--formato': formato, '--encaixe': comprida ? 'contain' : 'cover' } as CSSProperties;
}

/** Treinos em que o exercício está de verdade, contando as trocas permanentes. */
const noPlano = (ex: Exercicio, trocas: Preferencias['trocas']) =>
  TREINOS.flatMap((treino) => treino.itens.filter((item) => exercicioDoItem(item, trocas).id === ex.id).map((item) => `${treino.nome}, ${descreverSeries({ ...item, faixa: faixaPara(item, ex) })}`));

export default function Maquina({ rota }: { rota: Rota }) {
  const prefs = usePreferencias();
  const [todos, setTodos] = useState(false);
  const eq = Object.hasOwn(EQUIPAMENTOS, rota.partes[0] ?? '') ? EQUIPAMENTOS[rota.partes[0] as EquipamentoId] : undefined;

  if (!eq)
    return (
      <main className="tela maquinas">
        <Cabecalho titulo="Máquinas" padrao="maquinas" />
        <Vazio icone="maquina" titulo="Este aparelho não está no guia">
          <Botao variante="fantasma" onClick={() => ir('maquinas', { substituir: true })}>
            Ver todos os aparelhos
          </Botao>
        </Vazio>
      </main>
    );
  if (!prefs)
    return (
      <main className="tela pilha">
        <Cabecalho titulo={CATEGORIAS[eq.categoria]} padrao="maquinas" />
        <Esqueleto altura={300} />
        <Esqueleto altura={60} />
      </main>
    );

  const fotos = FOTOS_EQUIPAMENTOS[eq.id] ?? [];
  const em3d = !fotos.length || rota.busca.get('ver') === '3d';
  const usam = Object.values(EXERCICIOS).filter((x) => x.equipamentos.includes(eq.id));
  // No 3D vale o exercício com menos coisas em volta: o aparelho aparece mais.
  const exemplo = usam.reduce((a, b) => (b.equipamentos.length < a.equipamentos.length ? b : a));
  const juntos = exemplo.equipamentos.filter((id) => id !== eq.id);
  const marca = prefs.equipamentos[eq.id];

  const doPlano = usam.map((ex) => ({ ex, treinos: noPlano(ex, prefs.trocas) })).filter((x) => x.treinos.length);
  const outros = usam.filter((ex) => !doPlano.some((x) => x.ex === ex));
  const visiveis = todos || outros.length <= CURTA + 1 ? outros : outros.slice(0, CURTA);

  return (
    <main className="tela">
      <Cabecalho titulo={CATEGORIAS[eq.categoria]} padrao="maquinas" />
      <div className="maquina-ver">
        {fotos.length > 0 && <Abas itens={VISTAS} valor={em3d ? '3d' : 'foto'} rotulo="Foto ou 3D" aoMudar={(v) => (v === '3d') !== em3d && ir(`maquina/${eq.id}${v === '3d' ? '?ver=3d' : ''}`, { substituir: true })} />}
        {em3d ? (
          <div>
            <Cena id={exemplo.id} altura={400} capa={capaDoEquipamento(eq.id)} controles soEquipamento primarios={exemplo.musculos.primarios} secundarios={exemplo.musculos.secundarios} rotulo={`${eq.nome} em 3D`} />
            <p className="miudo" style={{ marginTop: 10 }}>
              {juntos.length > 0 && `Montado para ${minuscula(exemplo.nomeCurto)}, com ${emLista(juntos.map(nomeBaixo))}. `}
              Arraste para girar. O botão do alto mostra o atleta.
              {!fotos.length && ' Não achamos foto livre deste aparelho.'}
            </p>
          </div>
        ) : (
          <div className="maquina-fotos" style={formatoDas(fotos)}>
            <Fotos fotos={fotos} />
          </div>
        )}
      </div>

      <header className="maquina-nome">
        <h2 className="titulo">{eq.nome}</h2>
        <p className="apoio">{marca === undefined ? 'Tem na sua unidade?' : marca ? 'Você marcou que tem na sua unidade.' : 'Você marcou que não tem na sua unidade.'}</p>
        <TemNaUnidade id={eq.id} marcados={prefs.equipamentos} />
      </header>

      <Secao titulo="Para que serve">
        <p className="maquina-serve">{eq.paraQueServe}</p>
        <p className="miudo">Outros nomes: {emLista(eq.outrosNomes)}.</p>
      </Secao>

      <Secao titulo="Como reconhecer">
        <Topicos itens={eq.comoReconhecer} />
      </Secao>
      <Secao titulo="Como ajustar">
        <div className="cartao">
          <Topicos itens={eq.comoAjustar} />
        </div>
      </Secao>
      <Secao titulo="Cuidados">
        <ul className="maquina-cuidados">
          {eq.cuidados.map((t) => (
            <li key={t}>
              <Icone nome="alerta" tamanho={22} />
              {t}
            </li>
          ))}
        </ul>
      </Secao>

      {doPlano.length > 0 && (
        <Secao titulo="No seu plano">
          <div className="lista">
            {doPlano.map(({ ex, treinos }) => (
              <LinhaExercicio key={ex.id} exercicio={ex} para={`exercicio/${ex.id}`} sub={treinos.join('. ')} />
            ))}
          </div>
        </Secao>
      )}
      {outros.length > 0 && (
        <Secao titulo={doPlano.length ? 'Também dá para fazer' : 'Exercícios com este aparelho'}>
          <div className="lista">
            {visiveis.map((ex) => {
              const semEste = ex.equipamentos.filter((id) => prefs.equipamentos[id] === false);
              return <LinhaExercicio key={ex.id} exercicio={ex} para={`exercicio/${ex.id}`} apagado={disponivel(ex, prefs.equipamentos) === 'nao'} sub={semEste.length ? `Você marcou que não tem ${emLista(semEste.map(nomeBaixo))}` : ex.equipamentos.length > 1 ? `Usa também ${emLista(ex.equipamentos.filter((id) => id !== eq.id).map(nomeBaixo))}` : undefined} />;
            })}
          </div>
          {visiveis.length < outros.length && (
            <Botao largo style={{ marginTop: 12 }} onClick={() => setTodos(true)}>
              Mostrar os outros {outros.length - visiveis.length}
            </Botao>
          )}
        </Secao>
      )}
    </main>
  );
}
