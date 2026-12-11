// Key builders for Fanm Blobs stores. Limits: https://docs.netlify.com/build/data-and-storage/netlify-blobs/
import { createHash, randomUUID } from 'node:crypto';

export const STORES = ['scorecards', 'contacts', 'resources', 'console-sessions', 'proposals', 'jobs', 'budgets'];
const enc = new TextEncoder();

export function checkStoreName(name) {
  if (!name || /[/:]/.test(name) || enc.encode(name).length > 64) throw new Error(`bad store name: ${name}`);
  if (!STORES.includes(name)) throw new Error(`unknown store: ${name}`);
  return name;
}
export function checkKey(key) {
  if (!key || key.startsWith('/') || enc.encode(key).length > 600) throw new Error(`bad key: ${key}`);
  if (/@/.test(key)) throw new Error('keys must not contain an email address');
  return key;
}
const ID = /^[a-z0-9-]{8,64}$/;
const id = (v) => { if (!ID.test(v)) throw new Error(`bad id: ${v}`); return v; };

export const emailHash = (email) => createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
export const newId = () => randomUUID();

export const keys = {
  scorecard: (createdAt, scorecardId) => checkKey(`v1/${createdAt.toISOString().slice(0, 7)}/${id(scorecardId)}`),
  contact: (email) => checkKey(`v1/${emailHash(email)}`),
  session: (sessionId) => checkKey(`v1/${id(sessionId)}`),
  proposal: (proposalId) => checkKey(`v1/${id(proposalId)}`),
  job: (jobId) => checkKey(`v1/${id(jobId)}`),
  budget: (day) => checkKey(`v1/${day.toISOString().slice(0, 10)}`),
  monthPrefix: (d) => `v1/${d.toISOString().slice(0, 7)}/`,
};
