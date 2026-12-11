---
name: third-party-api-clients
description: "Building robust clients for external APIs (email, Open-Meteo or others) inside Netlify Functions: timeouts, retries, caching, terms. Use when adding any third-party API."
user-invocable: false
metadata:
  roster-skill: "Third-party API clients"
  lead: api-integration-engineer
  shared-by: "netlify-engineer"
---
# Third-party API clients

- One module per API in `netlify/lib/clients/`, with a typed function per call. No API is called from the browser if it needs a key.
- Timeouts on every request (`AbortSignal.timeout`), sized to the function's limit. Retry only idempotent calls, with backoff and jitter, at most 2 times; respect `Retry-After`.
- Cache responses in Blobs when the data allows it, with a TTL.
- Read and record each API's terms: rate limits, attribution and commercial use. Example: Open-Meteo is free only for non-commercial use (Fanm is commercial, so it needs a paid `apikey`) and requires CC-BY 4.0 attribution. Not integrated today.
- No OpenAI API is used in this project. Adding any new API needs `software-architect` and `security-engineer` sign-off and a new entry in `.env.example` and `docs/06-apis-and-api-keys.md`.
- Write tests against recorded fixtures; CI never calls live APIs.
