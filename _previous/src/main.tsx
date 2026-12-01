import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/michroma/400.css';
import '@fontsource-variable/inter-tight/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import './styles/globals.css';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
