import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { PencilDefs } from '@/components/Pencil';
import '@/assets/style.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PencilDefs />
    <App />
  </React.StrictMode>,
);
