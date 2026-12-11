// Key builder for the `scorecards` store. Limits: https://docs.netlify.com/build/data-and-storage/netlify-blobs/
const enc = new TextEncoder();
const ID = /^[a-z0-9-]{8,64}$/;

export function checkKey(key) {
  if (!key || key.startsWith('/') || enc.encode(key).length > 600) throw new Error('bad key');
  if (key.includes('@')) throw new Error('keys must not contain an email address');
  return key;
}

/** `v1/{yyyy-mm}/{id}`; month is UTC from the server clock. No client value ever goes in a key. */
export function scorecardKey(createdAt, id) {
  if (typeof id !== 'string' || !ID.test(id)) throw new Error('bad id');
  return checkKey(`v1/${createdAt.toISOString().slice(0, 7)}/${id}`);
}
