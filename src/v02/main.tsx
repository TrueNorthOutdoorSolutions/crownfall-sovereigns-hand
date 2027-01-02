import {inCourt} from './ui/courtRoster';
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

const practice=location.search==='?varr'?'varr':new URLSearchParams(location.search).get('practice');
createRoot(document.getElementById('root')!).render(<React.StrictMode>{practice && (practice==='all' || inCourt(practice)) ? <VarrPractice startArt={new URLSearchParams(location.search).get('view')==='art'} startBrowsing={practice==='all'} initial={practice==='all'?'varr':practice} onExit={() => location.assign(import.meta.env.BASE_URL)} /> : <App />}</React.StrictMode>);
