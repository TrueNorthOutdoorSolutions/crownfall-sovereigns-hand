import { VarrPractice } from './ui/VarrFigure';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/v02.css';
import './ui/royal.css';
import './ui/hall.css';
import './ui/reader.css';
import './ui/mobile.css';
import './ui/collect/opening.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode>{location.search === "?varr" ? <VarrPractice onExit={() => location.assign(import.meta.env.BASE_URL)} /> : <App />}</React.StrictMode>);
