# OWASP: CSRF prevention (Console POST endpoints)

Source: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html (read 2026-12-11)

## The cheat sheet's summary

- Use framework CSRF protection if there is one. Otherwise put **CSRF tokens** on all state-changing requests.
- For **modern browsers only**, you may rely on **Fetch Metadata headers**, with a fallback to standard Origin verification.
- Stateless software can use the **signed** double-submit cookie (bound to the session). The naive version is bypassable.
- API-driven sites can use **custom request headers**, which trigger the same-origin policy.
- `SameSite` on session cookies helps, but don't scope the cookie to a domain.
- **Verify origin with standard headers** (`Origin`, then `Referer`).
- **Never use GET for state-changing operations.**

## Fetch Metadata policy (from the cheat sheet)

`Sec-Fetch-Site` takes the values `same-origin`, `same-site`, `cross-site` or `none`. It is supported in all modern browsers, including Safari 16.4+ and iOS and Android webviews (98%+ coverage).

```js
const SAFE_METHODS = new Set(['GET','HEAD','OPTIONS']);
const site = req.get('Sec-Fetch-Site');
if (site === 'cross-site' && !SAFE_METHODS.has(req.method)) {
  return false; // forbid this request
}
```

If `Sec-Fetch-Site` is missing (an old browser), fall back to checking that `Origin` equals the site's own origin.

## Fanm Console rule (layered)

For every Console POST (`login`, `chat`, `propose`, `approve`, `logout`):

1. Reject if `Sec-Fetch-Site` is present and is not `same-origin`. The Console never needs `same-site` either.
2. If `Sec-Fetch-Site` is absent, require `Origin` to exactly equal `CONSOLE_ORIGIN` (env). If both are missing, reject.
3. Require `Content-Type: application/json`. Cross-site HTML forms can't send it without a preflight.
4. The session cookie is `SameSite=Strict` as an extra layer.

Implemented and tested in `examples/03-request-guard/`.
