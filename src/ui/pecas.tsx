/** Peças que falam de exercício e equipamento, usadas em várias telas. */
import type { ReactNode } from 'react';
import { salvarPreferencias } from '../banco/consultas.ts';
import { EQUIPAMENTOS } from '../dados/equipamentos.ts';
import { FOTOS_EQUIPAMENTOS, NOTA_FOTOS } from '../dados/fotos.ts';
import { MUSCULOS } from '../dados/musculos.ts';
import type { EquipamentoId, Exercicio, ExercicioId, Foto, Preferencias } from '../dominio/tipos.ts';
import { vibrar } from '../nucleo/aparelho.ts';
import { capaDoEquipamento, miniaturaDe } from '../nucleo/plano.ts';
import { Icone } from './Icone.tsx';
import { Link, avisarErro } from './componentes.tsx';

/** Quadradinho com o atleta fazendo o exercício. */
export const MiniExercicio = ({ id, tamanho = 74 }: { id: ExercicioId; tamanho?: number }) => (
  <img className="mini" src={miniaturaDe(id)} alt="" width={tamanho} height={tamanho} style={{ width: tamanho, height: tamanho }} loading="lazy" decoding="async" />
);

/** Foto real do aparelho, ou o desenho 3D quando não há foto livre. */
export function MiniEquipamento({ id, tamanho = 74 }: { id: EquipamentoId; tamanho?: number }) {
  const foto = FOTOS_EQUIPAMENTOS[id]?.[0];
  return <img className="mini" src={foto ? `./${foto.arquivo}` : capaDoEquipamento(id)} alt="" width={tamanho} height={tamanho} style={{ width: tamanho, height: tamanho }} loading="lazy" decoding="async" />;
}

/** Linha de lista com miniatura 3D, nome e uma frase. Vira link com `para` ou botão com `aoTocar`. */
export function LinhaExercicio({ exercicio, sub, para, aoTocar, fim, apagado }: { exercicio: Exercicio; sub?: ReactNode; para?: string; aoTocar?: () => void; fim?: ReactNode; apagado?: boolean }) {
  const dentro = (
    <>
      <MiniExercicio id={exercicio.id} />
      <span className="cresce">
        <span className="forte">{exercicio.nomeCurto}</span>
        {sub && (
          <span className="miudo" style={{ display: 'block', marginTop: 2 }}>
            {sub}
          </span>
        )}
      </span>
      {fim ?? <Icone nome="avancar" tamanho={18} className="fraco" />}
    </>
  );
  const classe = apagado ? 'item apagado' : 'item';
  if (para)
    return (
      <Link para={para} className={classe}>
        {dentro}
      </Link>
    );
  return (
    <button type="button" className={classe} onClick={aoTocar}>
      {dentro}
    </button>
  );
}

/** Dois botões: tem ou não tem na unidade. Tocar no que já está aceso desmarca. */
export function TemNaUnidade({ id, marcados }: { id: EquipamentoId; marcados: Preferencias['equipamentos'] }) {
  const atual = marcados[id];
  const marcar = (v: boolean): void => {
    vibrar(8);
    salvarPreferencias((p) => {
      const equipamentos = { ...p.equipamentos };
      if (equipamentos[id] === v) delete equipamentos[id];
      else equipamentos[id] = v;
      return { equipamentos };
    }).catch(avisarErro);
  };
  return (
    <div className="linha tem-ou-nao" style={{ '--g': '8px' } as React.CSSProperties} role="group" aria-label={`${EQUIPAMENTOS[id].nome}: tem na sua unidade?`}>
      <button type="button" className="chip" aria-pressed={atual === true} onClick={() => marcar(true)}>
        Tem
      </button>
      <button type="button" className="chip nao" aria-pressed={atual === false} onClick={() => marcar(false)}>
        Não tem
      </button>
    </div>
  );
}

/** Músculos do exercício: principais em vermelho, os que ajudam em laranja. */
export const ChipsMusculos = ({ exercicio }: { exercicio: Exercicio }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
    {exercicio.musculos.primarios.map((m) => (
      <span key={m} className="chip musculo">
        {MUSCULOS[m].nome}
      </span>
    ))}
    {exercicio.musculos.secundarios.map((m) => (
      <span key={m} className="chip musculo2">
        {MUSCULOS[m].nome}
      </span>
    ))}
  </div>
);

/** Fotos lado a lado, cada uma com legenda e crédito. A licença pede autor, licença e origem à vista. */
export function Fotos({ fotos }: { fotos: readonly Foto[] }) {
  if (!fotos.length) return null;
  return (
    <div>
      <div className="rolo" style={{ gap: 12 }}>
        {fotos.map((f) => (
          <figure key={f.arquivo} style={{ width: fotos.length > 1 ? 'min(84%, 420px)' : '100%' }}>
            <img src={`./${f.arquivo}`} alt={f.legenda} width={f.largura} height={f.altura} loading="lazy" decoding="async" style={{ width: '100%', height: 'auto', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 'var(--canto)', background: 'var(--placa-2)' }} />
            <figcaption className="miudo" style={{ marginTop: 8 }}>
              <span style={{ color: 'var(--texto-2)' }}>{f.legenda}</span>
              <br />
              Foto: {f.autor}.{' '}
              {f.licencaUrl ? (
                <a href={f.licencaUrl} target="_blank" rel="noreferrer" className="sublinha">
                  {f.licenca}
                </a>
              ) : (
                f.licenca
              )}
              .{' '}
              <a href={f.origem} target="_blank" rel="noreferrer" className="sublinha">
                Ver a original
              </a>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="miudo" style={{ marginTop: 10 }}>
        {NOTA_FOTOS}
      </p>
    </div>
  );
}

/** Lista numerada de passos. */
export const Passos = ({ itens }: { itens: readonly string[] }) => (
  <ol className="passos">
    {itens.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ol>
);
export const Topicos = ({ itens }: { itens: readonly string[] }) => (
  <ul className="topicos">
    {itens.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);
