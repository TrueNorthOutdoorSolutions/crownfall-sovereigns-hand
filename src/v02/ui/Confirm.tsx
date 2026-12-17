import React, { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { Crest } from './Regalia';

interface Choice {
  title: string;
  detail: string;
  accept: string;
  cancel: string;
  proceed: () => void;
}
const Context = createContext<(choice: Choice) => void>(() => {});
export const useConfirm = () => useContext(Context);

/** A native modal keeps the game inert and returns focus on cancellation. */
export function Confirmations({ children }: { children: React.ReactNode }) {
  const [choice, ask] = useState<Choice | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    if (!choice) return;
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, [choice]);
  return <Context.Provider value={ask}>
    {children}
    {choice && <dialog ref={ref} className="court-confirm" aria-labelledby="choice-title" aria-describedby="choice-detail"
      onCancel={e => { e.preventDefault(); ask(null); }}>
      <Crest/>
      <h2 id="choice-title">{choice.title}</h2>
      <p id="choice-detail">{choice.detail}</p>
      <div>
        <button className="secondary" onClick={() => ask(null)}>{choice.cancel}</button>
        <button className="primary" onClick={() => { ask(null); choice.proceed(); }}>{choice.accept}</button>
      </div>
    </dialog>}
  </Context.Provider>;
}
