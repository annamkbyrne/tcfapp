import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { common } from '../lib/copy/index.js';
import { Arrow } from './Arrow.jsx';

const DemoContext = createContext({ openDemo: () => {} });
export const useDemo = () => useContext(DemoContext);

/**
 * The one shared message-only dialog. Every paid or "not built yet" button opens it. It shows one message,
 * stores nothing and sends nothing. Native <dialog> + showModal(): focus trap, Escape, inert background and
 * focus return come with it. On phones it rises from the bottom like a sheet (data-placement).
 */
export function DemoProvider({ children }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const openDemo = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <DemoContext.Provider value={{ openDemo }}>
      {children}
      <dialog
        ref={ref}
        className="glass-sheet demo-dialog"
        data-placement="bottom"
        aria-labelledby="demo-title"
        aria-describedby="demo-body"
        onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === ref.current) setOpen(false); }} // tap on the scrim
        data-testid="demo-dialog"
      >
        <h2 id="demo-title" className="demo-title">{common.reserve.title}</h2>
        <p id="demo-body">{common.reserve.message}</p>
        <p>{common.reserve.nextStep}</p>
        <div className="dialog-actions">
          <button type="button" className="btn btn-outline" autoFocus onClick={() => setOpen(false)}>{common.reserve.close}</button>
          <Link to="/scorecard" className="btn btn-primary" onClick={() => setOpen(false)}>{common.reserve.primary}<Arrow /></Link>
        </div>
      </dialog>
    </DemoContext.Provider>
  );
}
