import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/game.css';
import { GameView } from './ui/GameView';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameView />
  </StrictMode>,
);
