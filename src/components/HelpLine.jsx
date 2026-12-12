import { Link } from 'react-router-dom';
import { common } from '../lib/copy/index.js';
import { RESOURCES } from '../lib/resources/data.js';
import { hasAdvising } from '../lib/resources/index.js';

/**
 * Consistent help (WCAG 3.2.6): same words, same place (the end of every page), same link.
 * With a live free-advising record it points to those programs; otherwise to the FAQ. It never opens a dialog.
 */
export function HelpLine() {
  const H = common.help;
  const advising = hasAdvising(RESOURCES);
  return (
    <div className="help-line">
      <p className="fine">
        <strong>{H.label}:</strong>{' '}
        {advising ? (
          <>{H.withAdvising} <Link className="help-link" to="/resources?type=program">{H.withAdvisingLink}</Link></>
        ) : (
          <>{H.fallbackLead} <Link className="help-link" to={{ pathname: '/', hash: '#faq' }}>{H.fallbackLink}</Link>{H.fallbackEnd}</>
        )}
      </p>
    </div>
  );
}
