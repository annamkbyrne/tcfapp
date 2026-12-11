// Reads content/stats.json (bundled, never fetched). Only records that are live AND have a
// source link and a verified date are ever returned, so an unsourced number can't render.
import data from '../../content/stats.json';

const usable = (s) => s.status === 'live' && Boolean(s.source_url) && Boolean(s.verified_date);

/** Find a live, sourced stat by id or by one of its alias ids. Returns undefined when missing or dropped. */
export function getStat(id) {
  const s = data.stats.find((x) => x.id === id || (x.alias_ids || []).includes(id));
  return s && usable(s) ? s : undefined;
}

/** Live, sourced stats for a landing section number. */
export function statsForSection(section) {
  return data.stats.filter((s) => s.section === section && usable(s));
}

/** "2026-12-11" -> "December 11, 2026". Parsed by hand so the time zone can't shift the day. */
export function formatVerified(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(d);
}

/** External links must be https. Anything else is not rendered as a link. */
export const isHttps = (url) => {
  try { return new URL(url).protocol === 'https:'; } catch { return false; }
};
