# Netlify Blobs

Source: https://docs.netlify.com/build/data-and-storage/netlify-blobs/ (read 2026-12-11)

## API (`@netlify/blobs`)

- `getStore(name, { consistency?, region? })` opens a **site-wide** store that persists across deploys and is shared by all deploy contexts. `getDeployStore(name)` opens a **deploy-specific** store.
- Inside Functions, `siteID` and `token` are set for you.
- Writes: `set(key, value, { metadata, onlyIfMatch, onlyIfNew })` and `setJSON(key, value, {...})`. The result includes `etag` when a new entry was written.
  - `onlyIfNew: true` means the write succeeds only if the key doesn't exist (create-once).
  - `onlyIfMatch: etag` means the write succeeds only if the entry exists with that ETag (compare-and-swap).
- Reads: `get(key, { consistency, type: "json" | "text" | "arrayBuffer" | "blob" | "stream" })` and `getWithMetadata(key, { etag })`. There are also `list()` and `delete()`.
- If several writes hit the same key, **the last write wins** unless you use the conditional options.

## Consistency

- The default is **eventual**: data lives in one region and is cached at the edge. New blobs are visible immediately. **Updates and deletes reach all edges within 60 s.**
- `consistency: "strong"` can be set per store or per read. Reads are slower, but updates are visible to all readers at once. The CLI always reads strongly.
- **Fanm rule:** sessions, proposals, budgets and job state are read with `strong`. Public resource lists can stay eventual.

## Limits

- Store names: no `/` or `:`, at most **64 bytes**.
- Keys: not empty, can't start with `/`, at most **600 bytes**, any Unicode allowed.
- Objects up to **5 GB**, and metadata up to **2 KB**.
- Go functions can't use Blobs. Local dev uses a sandboxed store, so you can't read production data locally.
- Build plugins can read any store but write only to deploy-specific stores.
