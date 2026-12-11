import { useEffect, useState } from 'react';
import { common } from '../lib/copy/index.js';

/**
 * "New version ready" toast in a polite live region. The update is applied only when she taps Refresh,
 * so a new worker never replaces the page mid-question. Fed by registerSW({ onUpdateReady }) in main.jsx
 * through the "fanm:sw-update" window event.
 */
export function UpdateToast() {
  const [apply, setApply] = useState(null);
  useEffect(() => {
    const on = (e) => setApply(() => e.detail.applyUpdate);
    window.addEventListener('fanm:sw-update', on);
    return () => window.removeEventListener('fanm:sw-update', on);
  }, []);
  return (
    <div role="status" aria-live="polite">
      {apply ? (
        <div className="glass-sheet toast">
          <span>{common.notices.updateReady}</span>{' '}
          <button type="button" className="btn btn-primary" onClick={() => apply()}>{common.notices.updateAction}</button>
          <button type="button" className="btn btn-outline" onClick={() => setApply(null)}>{common.notices.installDismiss}</button>
        </div>
      ) : null}
    </div>
  );
}
