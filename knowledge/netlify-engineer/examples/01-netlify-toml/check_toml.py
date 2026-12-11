"""Validate the example netlify.toml: it parses, holds no secrets, and has the
settings the Netlify docs and Fanm rules require. Run: python3 -I check_toml.py"""
import re, sys, tomllib, pathlib

path = pathlib.Path(__file__).with_name("netlify.toml")
raw = path.read_text()
cfg = tomllib.loads(raw)
problems = []

def need(cond, msg):
    if not cond: problems.append(msg)

need(cfg["build"]["publish"] == "dist", "publish dir should be dist (Vite)")
need(cfg["functions"]["directory"] == "netlify/functions", "functions dir")
need(cfg["functions"]["console-job"].get("background") is True, "console-job must be background")
need(cfg["functions"]["check-resources"].get("schedule", "").startswith("@"), "schedule uses a supported extension")
need(cfg["functions"]["check-resources"]["schedule"] not in ("@reboot", "@annually"), "unsupported cron extension")

spa = [r for r in cfg.get("redirects", []) if r["from"] == "/*"]
need(spa and spa[0]["status"] == 200 and spa[0]["to"] == "/index.html", "SPA fallback rewrite")

headers = {h["for"]: h["values"] for h in cfg.get("headers", [])}
csp = headers.get("/*", {}).get("Content-Security-Policy", "")
for d in ["default-src 'self'", "frame-ancestors 'none'", "object-src 'none'"]:
    need(d in csp, f"CSP missing {d}")
need("'unsafe-inline'" not in csp and "'unsafe-eval'" not in csp, "CSP must not allow unsafe-inline/eval")
need(headers.get("/sw.js", {}).get("Cache-Control") == "no-cache", "sw.js must be no-cache")

ignored = {"accept-ranges","age","allow","alt-svc","connection","content-encoding","content-length",
           "content-range","date","location","server","trailer","transfer-encoding","upgrade","set-cookie"}
for f, vals in headers.items():
    for k in vals:
        need(k.lower() not in ignored, f"{k} on {f} is ignored/overridden by Netlify")

secret_re = re.compile(r"(sk-ant-|github_pat_|ghp_|ANTHROPIC_API_KEY\s*=|GITHUB_TOKEN\w*\s*=|PASSWORD\w*\s*=)", re.I)
need(not secret_re.search(raw), "possible secret in netlify.toml")
need("VITE_" not in raw or "VITE_DEMO_MODE" in raw, "no secret VITE_ vars")

if problems:
    print("FAIL"); [print(" -", p) for p in problems]; sys.exit(1)
print(f"PASS: {path.name} parses and meets {len(headers)} header rules, background + schedule config, SPA fallback, no secrets")
