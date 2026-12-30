import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos/base.css';
import { App } from './App.tsx';

const comecar = (): void =>
  createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

// Uma atualização recarrega também as abas escondidas. O Android pode congelar uma delas no meio de uma gravação,
// e o banco fica preso para o app aberto. Por isso, página escondida só começa quando aparecer.
if (document.visibilityState === 'visible') comecar();
else {
  const aoAparecer = (): void => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', aoAparecer);
    comecar();
  };
  document.addEventListener('visibilitychange', aoAparecer);
}
