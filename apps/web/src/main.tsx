import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { resumeSession } from '@/shared/session';
import '@/shared/styles/global.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Elemento #root não encontrado no index.html');

// Criada aqui, fora do React: o StrictMode executa efeitos duas vezes e abriria duas conexões.
const initialSession = resumeSession();

createRoot(rootElement).render(
  <StrictMode>
    <App initialSession={initialSession} />
  </StrictMode>,
);
