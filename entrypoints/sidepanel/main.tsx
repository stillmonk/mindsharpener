import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '../popup/App';
import { PencilDefs } from '@/components/Pencil';
import '@/assets/style.css';

// El panel lateral es el mismo popup, a lo ancho y siempre abierto.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PencilDefs />
    <App panel />
  </React.StrictMode>,
);
