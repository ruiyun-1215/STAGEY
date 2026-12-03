import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './App';
import './shell.css';

const root = document.getElementById('stagey-root');
if (!root) throw new Error('STAGEY root not found');
createRoot(root).render(<StrictMode><HashRouter><App /></HashRouter></StrictMode>);
