import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted fonts (latin subset only) keep the CSP strict and the payload small.
import '@fontsource/plus-jakarta-sans/latin-400';
import '@fontsource/plus-jakarta-sans/latin-600';
import '@fontsource/plus-jakarta-sans/latin-800';
import '@fontsource/ibm-plex-mono/latin-400';
import App from './App.js';
import './styles/index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
