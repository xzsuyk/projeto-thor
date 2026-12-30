/** Como ajustar, executar e o que evitar. Usado na tela do exercício e no treino em andamento. */
import '../estilos/como.css';
import { EQUIPAMENTOS } from '../dados/equipamentos.ts';
import { FOTOS_EQUIPAMENTOS } from '../dados/fotos.ts';
import { MUSCULOS } from '../dados/musculos.ts';
import type { Exercicio, Preferencias } from '../dominio/tipos.ts';
import { emLista, minuscula } from '../logica/texto.ts';
import { capaDoEquipamento } from '../nucleo/plano.ts';
import { Icone } from './Icone.tsx';
import { Link } from './componentes.tsx';
import { TemNaUnidade } from './pecas.tsx';

/** Nome que já traz "e" no meio pede só vírgulas na lista. */
const nomes = (l: Exercicio['musculos']['primarios']): string => {
  const n = l.map((m, i) => (i ? minuscula(MUSCULOS[m].nome) : MUSCULOS[m].nome));
  return n.length > 1 && n.some((x) => x.includes(' e ')) ? n.join(', ') : emLista(n);
};

/** Principal em vermelho e ajudantes em laranja, com o papel escrito. */
export const Musculos = ({ exercicio }: { exercicio: Exercicio }) => (
  <dl className="como-musculos">
    <div className="principal">
      <dt>Principal</dt>
      <dd>{nomes(exercicio.musculos.primarios)}</dd>
    </div>
    {exercicio.musculos.secundarios.length > 0 && (
      <div>
        <dt>Ajudam</dt>
        <dd>{nomes(exercicio.musculos.secundarios)}</dd>
      </div>
    )}
  </dl>
);

export const Erros = ({ exercicio }: { exercicio: Exercicio }) => (
  <ul className="lista como-erros">
    {exercicio.erros.map((e) => (
      <li key={e.erro}>
        <p className="forte erro">
          <Icone nome="fechar" tamanho={20} />
          {e.erro}
        </p>
        <p className="certo">
          <Icone nome="certo" tamanho={20} />
          {e.correcao}
        </p>
      </li>
    ))}
  </ul>
);

/** Foto de cada coisa que o exercício usa, para achar no salão, com a marcação de tem ou não tem. */
export const OQueUsa = ({ exercicio, marcados }: { exercicio: Exercicio; marcados: Preferencias['equipamentos'] }) => (
  <div className="rolo como-usa">
    {exercicio.equipamentos.map((id) => {
      const e = EQUIPAMENTOS[id];
      const foto = FOTOS_EQUIPAMENTOS[id]?.[0];
      return (
        <article key={id} className={exercicio.equipamentos.length === 1 ? 'so' : undefined}>
          <Link para={`maquina/${id}`}>
            <img src={foto ? `./${foto.arquivo}` : capaDoEquipamento(id)} alt={foto?.legenda ?? `${e.nome} em 3D`} loading="lazy" decoding="async" />
            <span className="credito corta">{foto ? `Foto: ${foto.autor}, ${foto.licenca}` : 'Desenho do app'}</span>
            <span className="forte">{e.nome}</span>
            <span className="miudo">{e.comoReconhecer[0]}</span>
          </Link>
          <TemNaUnidade id={id} marcados={marcados} />
        </article>
      );
    })}
  </div>
);
