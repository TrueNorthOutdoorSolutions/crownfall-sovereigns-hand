import React from 'react';

export function Crest() {
  return <svg viewBox="0 0 120 86" aria-hidden="true" className="regal-crest">
    <path fill="#ce9042" stroke="#ffdf91" strokeWidth="2" d="M13 66 4 24 29 47 35 16 48 41 60 2 72 41 85 16 91 47 116 24 107 66 60 59Z"/>
    <path fill="#fff2bd" d="M5 26 23 59 14 65ZM35 16 38 57 29 47ZM60 2 60 56 48 41ZM85 16 82 56 72 41ZM115 26 96 59 91 47Z"/>
    <path fill="#845123" d="M60 2 72 41 60 54ZM35 16 48 41 38 57ZM85 16 91 47 82 56ZM115 26 106 65 96 59ZM5 26 29 47 23 59Z"/>
    <path d="M13 67Q60 54 107 67L104 77Q60 68 16 77Z" fill="#64391b" stroke="#f4ce76" strokeWidth="2"/>
    <path d="M16 72Q60 61 104 72" fill="none" stroke="#fff3c5" strokeWidth="3"/>
    <path d="M60 34 76 57 60 82 44 57Z" fill="#12383d" stroke="#ffe3a0" strokeWidth="3"/>
    <path d="M60 43 70 57 60 73 50 57Z" fill="#35bab9"/><path d="M60 43 60 58 50 57Z" fill="#edffea"/><path d="M60 58 70 57 60 73Z" fill="#116079"/>
  </svg>;
}

export function Wordmark() {
  return <span className="regal-mark" role="img" aria-label="Crownfall · Sovereign’s Hand">
    <Crest/><span>Crownfall</span><b>Sovereign’s Hand</b>
  </span>;
}

const lines = {
  history: 'M4 12a10 10 0 1 1 1 8 M4 5v7h7 M14 8v7l5 3',
  collection: 'M7 5h14v20H7z M4 8H2v19h14 M24 8h2v19h-7 M14 9l4 6-4 6-4-6z',
  decks: 'M2 9l12-6 12 6-12 6z M2 14l12 6 12-6 M2 19l12 6 12-6',
  codex: 'M14 7Q9 3 2 5v18q7-2 12 2 5-4 12-2V5Q19 3 14 7v18 M6 10l4 1 M6 15l4 1 M22 10l-4 1 M22 15l-4 1',
  challenges: 'M14 2l10 4v8q0 7-10 12Q4 21 4 14V6z M9 13l4 4 6-7',
  achievements: 'M7 3h14v5q0 8-7 10-7-2-7-10z M7 6H2q0 8 7 8 M21 6h5q0 8-7 8 M14 18v5 M8 25h12',
  shop: 'M3 11l3-8h16l3 8q-2 5-6 1-5 4-10 0-4 4-6-1z M5 14v11h18V14 M11 25v-7h6v7',
  settings: 'M12 2h4l1 4 3 1 3-1 2 4-3 2v4l3 2-2 4-4-1-2 1-1 4h-4l-1-4-2-1-4 1-2-4 3-2v-4l-3-2 2-4 3 1 3-1z M18 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  battle: 'M3 3l5 1 14 17-1 1L4 8z M17 24l7-7 M21 21l5 5 M16 10l5-6 5-1-1 5-6 5 M11 17l-8 9 M5 17l7 7',
  fallen: 'M5 18a10 10 0 1 1 18 0l-4 2v5H9v-5z M9 12h2v3H9z M17 12h2v3h-2z M14 22v3',
  ascend: 'M14 25V3 M5 12l9-9 9 9 M5 20l9-9 9 9',
  next: 'M5 14h18 M15 6l8 8-8 8',
};
export function Sigil({ name }: { name: keyof typeof lines }) {
  return <svg viewBox="0 0 28 28" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={lines[name]}/></svg>;
}
