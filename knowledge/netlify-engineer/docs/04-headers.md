# Netlify custom headers

Source: https://docs.netlify.com/manage/routing/headers/ (read 2026-12-11)

- Headers can be set in a `_headers` file in the publish directory or in `[[headers]]` tables in `netlify.toml` (`for = "/*"`, `[headers.values]`).
- **Custom headers apply only to files Netlify serves from its store. They are *not* applied to responses from functions, edge functions or proxies.** Those must set their own headers. So **every Fanm function sets its own `Content-Security-Policy`, `Cache-Control: no-store`, etc.**
- Headers are global. They can't be scoped per branch or deploy context, except by copying a different `_headers` file in the build command.
- Paths support `*` wildcards (anywhere in a segment) and `:placeholders` (at the start of a segment), but not both in the same segment.
- For multi-value headers in TOML, use a multi-line string. The values are joined with commas.
- Netlify ignores custom values for `Accept-Ranges`, `Age`, `Allow`, `Alt-Svc`, `Connection`, `Content-Encoding`, `Content-Length`, `Content-Range`, `Date`, `Location`, `Server`, `Trailer`, `Transfer-Encoding` and `Upgrade`. **`Set-Cookie` may be overridden by Netlify's cookie handling**, so set cookies from functions (`context.cookies` or the response headers).
- Basic-auth headers are available on Pro and Enterprise plans.
