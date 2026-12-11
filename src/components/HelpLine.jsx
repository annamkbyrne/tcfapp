import { common } from '../lib/copy/index.js';
import { useDemo } from './DemoDialog.jsx';

/** Consistent help (WCAG 3.2.6): the same line and the same trigger, at the bottom of both routes. */
export function HelpLine() {
  const { openDemo } = useDemo();
  return (
    <aside className="help-line" aria-label={common.help.label}>
      <p className="fine">
        <strong>{common.help.label}:</strong> {common.help.line}{' '}
        <button type="button" className="link-button" onClick={() => openDemo('help')}>{common.help.trigger}</button>
      </p>
    </aside>
  );
}
