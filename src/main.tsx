import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './style.css';
import { localeOf } from './text/index.ts';
import { App } from './ui/App.tsx';

const root = document.getElementById('root');
if (root) {
  const app = (
    <StrictMode>
      <App locale={localeOf(location.pathname)} />
    </StrictMode>
  );
  // the build fills the page in, the development server does not
  if (root.hasChildNodes()) hydrateRoot(root, app);
  else createRoot(root).render(app);
}
