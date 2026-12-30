/** Visor 3D carregado só quando a tela precisa. Até lá mostra a capa no mesmo lugar. */
import { Suspense, lazy } from 'react';
import type { PropsVisor } from '../tres/Visor.tsx';

const Visor = lazy(() => import('../tres/Visor.tsx').then((m) => ({ default: m.Visor })));

export function Cena(p: PropsVisor) {
  return (
    <Suspense
      fallback={
        <div className="visor" style={{ height: p.altura }} data-pronto="0">
          {p.capa && <img className="capa" src={p.capa} alt="" />}
          {p.children}
        </div>
      }
    >
      <Visor {...p} />
    </Suspense>
  );
}
