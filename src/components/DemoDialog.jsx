import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { common, landing } from '../lib/copy/index.js';
import { Arrow } from './Arrow.jsx';

const DemoContext = createContext({ openDemo: () => {} });
export const useDemo = () => useContext(DemoContext);

// Which message each opener shows. All of these are Zora's strings; nothing is stored or sent.
const MESSAGES = {
  reserve: common.reserve.message,
  generic: common.errors.hostedDemo,
  email: common.notices.emailNotSaved,
  newsletter: landing.s20Footer.newsletter.demoNote,
  results: common.reserve.message,
  help: common.help.demoMessage,
};

/**
 * The one shared demo dialog. Paid buttons and every "not built yet" button open it.
 * Native <dialog> + showModal(): focus trap, Escape, inert background and focus return come with it.
 */
export function DemoProvider({ children }) {
  const ref = useRef(null);
  const [kind, setKind] = useState('reserve');
  const [open, setOpen] = useState(false);

  const openDemo = useCallback((k = 'reserve') => {
    setKind(MESSAGES[k] ? k : 'reserve');
    setOpen(true);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const onClick = (e) => { if (e.target === ref.current) setOpen(false); }; // tap on the scrim

  return (
    <DemoContext.Provider value={{ openDemo }}>
      {children}
      <dialog
        ref={ref}
        className="glass-sheet demo-dialog"
        aria-labelledby="demo-title"
        aria-describedby="demo-body"
        onClose={() => setOpen(false)}
        onClick={onClick}
        data-testid="demo-dialog"
      >
        <h2 id="demo-title" className="demo-title">{common.reserve.title}</h2>
        <p id="demo-body">{MESSAGES[kind]}</p>
        <p>{common.reserve.nextStep}</p>
        <div className="dialog-actions">
          <button type="button" className="btn btn-outline" autoFocus onClick={() => setOpen(false)}>{common.reserve.close}</button>
          <Link to="/scorecard" className="btn btn-primary" onClick={() => setOpen(false)}>{common.reserve.primary}<Arrow /></Link>
        </div>
      </dialog>
    </DemoContext.Provider>
  );
}
