// In-memory stand-in for a Netlify Blobs store with the documented
// conditional-write semantics: onlyIfNew, onlyIfMatch (ETag), last-write-wins.
let n = 0;
export function fakeStore() {
  const m = new Map();
  return {
    async get(key, { type } = {}) { const e = m.get(key); return e ? (type === "json" ? JSON.parse(e.v) : e.v) : null; },
    async getWithMetadata(key, { type } = {}) { const e = m.get(key); return e ? { data: type === "json" ? JSON.parse(e.v) : e.v, etag: e.etag } : null; },
    async setJSON(key, value, { onlyIfNew, onlyIfMatch } = {}) {
      const cur = m.get(key);
      if (onlyIfNew && cur) return { modified: false };
      if (onlyIfMatch && (!cur || cur.etag !== onlyIfMatch)) return { modified: false };
      const etag = `"e${++n}"`;
      m.set(key, { v: JSON.stringify(value), etag });
      return { modified: true, etag };
    },
    async delete(key) { m.delete(key); },
    _dump: () => m,
  };
}
