import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { localeOf } from './text/index.ts';
import { App } from './ui/App.tsx';

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App locale={localeOf(location.pathname)} />
    </StrictMode>,
  );
}
