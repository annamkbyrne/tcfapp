import { common, landing } from '../lib/copy/index.js';
import { formatVerified, isHttps } from '../lib/stats.js';

/**
 * One sourced statistic: value, claim, source link, verified date and the data-year caveat.
 * Only ever called with a stat that getStat()/statsForSection() returned, so source and date exist.
 */
export function StatFigure({ stat }) {
  const L = landing.statLabels;
  return (
    <figure className="stat">
      <p className="numeral stat-value">{stat.value}</p>
      <figcaption>
        <span className="stat-claim">{stat.claim}</span>
        <span className="source stat-source">
          {isHttps(stat.source_url) ? (
            <a href={stat.source_url} target="_blank" rel="noopener noreferrer">
              {L.sourceLink(stat.source_name)}<span className="sr-only"> ({common.a11y.opensNewTab})</span>
            </a>
          ) : L.sourceLink(stat.source_name)}
        </span>
        <span className="source">{L.verifiedOn(formatVerified(stat.verified_date))}</span>
        <span className="source">{stat.data_year ? common.statTile.dataYearValue(stat.data_year) : common.statTile.dataYearUnknown}</span>
      </figcaption>
    </figure>
  );
}
