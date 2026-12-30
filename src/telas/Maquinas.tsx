import { useEffect, useRef } from 'react';
import '../estilos/maquinas.css';
import { salvarPreferencias } from '../banco/consultas.ts';
import { EQUIPAMENTOS } from '../dados/equipamentos.ts';
import { FOTOS_EQUIPAMENTOS } from '../dados/fotos.ts';
import { EQUIPAMENTOS_IDS } from '../dominio/ids.ts';
import type { CategoriaEquipamento, EquipamentoId, MarcacaoEquipamentos } from '../dominio/tipos.ts';
import { vibrar } from '../nucleo/aparelho.ts';
import { usePreferencias } from '../nucleo/ganchos.ts';
import { capaDoEquipamento } from '../nucleo/plano.ts';
import { ir, type Rota } from '../nucleo/rotas.ts';
import { Icone } from '../ui/Icone.tsx';
import { Botao, BotaoIcone, Esqueleto, Link, Vazio, avisar, avisarErro } from '../ui/componentes.tsx';
import { TemNaUnidade } from '../ui/pecas.tsx';

export const CATEGORIAS: Record<CategoriaEquipamento, string> = { maquina: 'Máquinas', polia: 'Polias', 'peso-livre': 'Pesos livres', banco: 'Bancos', acessorio: 'Acessórios' };
const ORDEM = Object.keys(CATEGORIAS) as CategoriaEquipamento[];
/** Mesma ordem das seções, para a régua do alto acompanhar a lista. */
const TODOS: EquipamentoId[] = ORDEM.flatMap((c) => EQUIPAMENTOS_IDS.filter((id) => EQUIPAMENTOS[id].categoria === c));

const simples = (t: string): string => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const combina = (id: EquipamentoId, busca: string): boolean => {
  const { nome, outrosNomes } = EQUIPAMENTOS[id];
  return simples([nome, ...outrosNomes].join(' | ')).includes(busca);
};

const emPe = (id: EquipamentoId): boolean => {
  const f = FOTOS_EQUIPAMENTOS[id]?.[0];
  return !!f && f.altura > f.largura;
};
/** Foto em pé anda em dupla, foto deitada ocupa a linha inteira. Assim nenhuma perde o aparelho no corte. */
function arrumar(ids: EquipamentoId[]): { id: EquipamentoId; larga: boolean }[] {
  const fila = [...ids];
  const saida: { id: EquipamentoId; larga: boolean }[] = [];
  for (let id = fila.shift(); id; id = fila.shift()) {
    const par = emPe(id) ? fila.findIndex(emPe) : -1;
    saida.push({ id, larga: par < 0 });
    if (par >= 0) saida.push({ id: fila.splice(par, 1)[0], larga: false });
  }
  return saida;
}

function Aparelho({ id, larga, marcados, busca }: { id: EquipamentoId; larga: boolean; marcados: MarcacaoEquipamentos; busca: string }) {
  const { nome, outrosNomes } = EQUIPAMENTOS[id];
  const foto = FOTOS_EQUIPAMENTOS[id]?.[0];
  const achado = busca && !simples(nome).includes(busca) ? outrosNomes.find((n) => simples(n).includes(busca)) : undefined;
  return (
    <li className={`maquinas-item${larga ? ' larga' : ''}${larga && emPe(id) ? ' alta' : ''}${marcados[id] === false ? ' falta' : ''}`}>
      <Link para={`maquina/${id}`} className="maquinas-foto" rotulo={`${nome}: ver como é e como ajustar`}>
        <img src={foto ? `./${foto.arquivo}` : capaDoEquipamento(id)} alt="" loading="lazy" decoding="async" className={foto ? undefined : 'desenho'} />
        {!foto && <span className="miudo">Desenho em 3D</span>}
      </Link>
      <div className="maquinas-pe">
        <Link para={`maquina/${id}`} className="cresce">
          <span className="maquinas-nome">{nome}</span>
          <span className="miudo corta">{achado ?? outrosNomes[0]}</span>
        </Link>
        <TemNaUnidade id={id} marcados={marcados} />
      </div>
    </li>
  );
}

export default function Maquinas({ rota }: { rota: Rota }) {
  const prefs = usePreferencias();
  const topo = useRef<HTMLDivElement>(null);
  const filtros = useRef<HTMLDivElement>(null);
  const q = rota.busca.get('q') ?? '';
  const cat = ORDEM.find((c) => c === rota.busca.get('cat'));
  const soFalta = rota.busca.get('falta') === '1';
  const busca = simples(q);

  // Quem volta para a tela vê qual categoria está ligada, mesmo que o botão tenha ficado fora da rolagem.
  useEffect(() => {
    const f = filtros.current;
    const ligado = cat && f?.querySelector<HTMLElement>(`[data-cat='${cat}']`);
    if (f && ligado) f.scrollTo({ left: ligado.offsetLeft - (f.clientWidth - ligado.offsetWidth) / 2, behavior: 'smooth' });
  }, [cat, !prefs]);

  // A lista fica parada enquanto a pessoa marca: em "falta marcar", o item marcado só sai quando o filtro muda.
  const chave = `${busca}|${cat}|${soFalta}`;
  const lista = useRef<{ chave: string; ids: EquipamentoId[] }>(undefined);
  if (prefs && lista.current?.chave !== chave)
    lista.current = { chave, ids: TODOS.filter((id) => (!cat || EQUIPAMENTOS[id].categoria === cat) && (!soFalta || prefs.equipamentos[id] === undefined) && (!busca || combina(id, busca))) };

  if (!prefs || !lista.current)
    return (
      <main className="tela pilha" style={{ paddingTop: 20 }}>
        <Esqueleto altura={170} />
        <Esqueleto altura={50} />
        <Esqueleto altura={300} />
      </main>
    );

  const { ids } = lista.current;
  const marcados = prefs.equipamentos;
  const faltam = TODOS.filter((id) => marcados[id] === undefined);
  const tem = TODOS.filter((id) => marcados[id] === true).length;
  const nao = TODOS.length - faltam.length - tem;
  const academia = prefs.perfil.academia.trim();

  const filtrar = (m: { q?: string; cat?: CategoriaEquipamento | null; falta?: boolean }): void => {
    const b = new URLSearchParams();
    const novo = { q, cat, falta: soFalta, ...m };
    if (novo.cat) b.set('cat', novo.cat);
    if (novo.falta) b.set('falta', '1');
    if (novo.q) b.set('q', novo.q);
    const inicio = topo.current?.offsetTop ?? 0;
    if (scrollY > inicio) scrollTo(0, inicio);
    const endereco = b.size ? `maquinas?${b}` : 'maquinas';
    if (endereco !== rota.endereco) ir(endereco, { substituir: true });
  };

  const restoNaoTem = (): void => {
    const alvo = faltam;
    const mudar = (v?: false) =>
      salvarPreferencias((p) => {
        const equipamentos = { ...p.equipamentos };
        for (const id of alvo) {
          if (v === false) equipamentos[id] ??= false;
          else if (equipamentos[id] === false) delete equipamentos[id];
        }
        return { equipamentos };
      });
    vibrar([8, 30, 12]);
    mudar(false).then(() => avisar(alvo.length === 1 ? '1 marcado como não tem.' : `${alvo.length} marcados como não tem.`, { segundos: 8, acao: { nome: 'Desfazer', fazer: () => void mudar().catch(avisarErro) } }), avisarErro);
  };

  return (
    <main className="tela maquinas">
      <header className="maquinas-topo">
        <h1 className="titulao">Máquinas</h1>
        <p className="apoio">
          {faltam.length
            ? `Ande pela ${academia || 'academia'} e marque o que encontrar. Só você sabe o que existe na sua unidade.`
            : 'Tudo marcado. Se a academia mudar algum aparelho, corrija aqui.'}
        </p>
        <div className="maquinas-regua" aria-hidden="true">
          {TODOS.map((id) => (
            <i key={id} className={marcados[id] === true ? 'tem' : marcados[id] === false ? 'nao' : undefined} />
          ))}
        </div>
        <div className="linha entre">
          <p className="numero">
            {TODOS.length - faltam.length}
            <small>de {TODOS.length} marcados</small>
          </p>
          {faltam.length < TODOS.length && (
            <p className="miudo">
              {tem} {tem === 1 ? 'existe' : 'existem'}, {nao} não
            </p>
          )}
        </div>
      </header>

      <div ref={topo} />
      <div className="maquinas-filtro sangra">
        <div className="maquinas-busca">
          <Icone nome="buscar" tamanho={20} />
          <input className="campo" type="text" inputMode="search" enterKeyHint="search" placeholder="Nome do aparelho" aria-label="Buscar aparelho pelo nome" autoComplete="off" value={q} onChange={(e) => filtrar({ q: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          {q && <BotaoIcone icone="fechar" rotulo="Limpar busca" onClick={() => filtrar({ q: '' })} />}
        </div>
        <div ref={filtros} className="rolo" role="group" aria-label="Filtros">
          <button type="button" className="chip" aria-pressed={soFalta} onClick={() => filtrar({ falta: !soFalta })}>
            Falta marcar <span className="forte">{faltam.length}</span>
          </button>
          <span className="maquinas-risco" />
          {ORDEM.map((c) => (
            <button key={c} data-cat={c} type="button" className="chip" aria-pressed={c === cat} onClick={() => filtrar({ cat: c === cat ? null : c })}>
              {CATEGORIAS[c]}
            </button>
          ))}
        </div>
      </div>

      {ids.length === 0 &&
        (busca ? (
          <Vazio icone="buscar" titulo={`Nada com "${q.trim()}"`}>
            <p>Tente outro nome ou procure pela foto.</p>
            <Botao variante="fantasma" onClick={() => filtrar({ q: '', cat: null, falta: false })}>
              Ver todos os aparelhos
            </Botao>
          </Vazio>
        ) : (
          <Vazio icone="certo" titulo={cat ? `${CATEGORIAS[cat]}: tudo marcado` : 'Tudo marcado'}>
            <Botao variante="fantasma" onClick={() => filtrar({ cat: null, falta: faltam.length > 0 })}>
              {faltam.length ? 'Ver o que falta nas outras' : 'Ver todos os aparelhos'}
            </Botao>
          </Vazio>
        ))}

      {ORDEM.map((c) => {
        const daqui = ids.filter((id) => EQUIPAMENTOS[id].categoria === c);
        if (!daqui.length) return null;
        return (
          <section key={c} className="maquinas-secao">
            <h2 className="subtitulo">{CATEGORIAS[c]}</h2>
            <ul className="maquinas-parede">
              {arrumar(daqui).map((x) => (
                <Aparelho key={x.id} {...x} marcados={marcados} busca={busca} />
              ))}
            </ul>
          </section>
        );
      })}

      {!cat && !busca && faltam.length > 0 && faltam.length < TODOS.length && (
        <div className="maquinas-fim">
          <p className="apoio">Já deu a volta no salão inteiro?</p>
          <Botao largo onClick={restoNaoTem}>
            {faltam.length === 1 ? 'Marcar o que falta como não tem' : `Marcar os ${faltam.length} que faltam como não tem`}
          </Botao>
        </div>
      )}
      {ids.length > 0 && (
        <p className="maquinas-credito miudo">
          As fotos são exemplos, não são da sua academia.{' '}
          <Link para="creditos" className="sublinha">
            Autores e licenças
          </Link>
        </p>
      )}
    </main>
  );
}
