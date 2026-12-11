// Layered CSRF guard for Console POSTs (OWASP CSRF cheat sheet):
// Fetch Metadata first, Origin fallback, JSON-only, POST-only.

export function guardRequest(request, { origin }) {
  const h = request.headers;
  if (request.method !== "POST") return { ok: false, status: 405, reason: "POST only" };
  const site = h.get("sec-fetch-site");
  if (site !== null) {
    if (site !== "same-origin") return { ok: false, status: 403, reason: `Sec-Fetch-Site ${site}` };
  } else {
    const o = h.get("origin");
    if (o !== origin) return { ok: false, status: 403, reason: o ? `Origin ${o}` : "no Origin" };
  }
  if (!(h.get("content-type") ?? "").toLowerCase().startsWith("application/json"))
    return { ok: false, status: 415, reason: "JSON only" };
  return { ok: true };
}
