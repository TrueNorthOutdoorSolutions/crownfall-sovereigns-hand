import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/v02.css';
import './ui/royal.css';
import './ui/hall.css';
import './ui/reader.css';
import './ui/mobile.css';
import './ui/collect/opening.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
