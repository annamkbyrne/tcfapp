// Checks a manifest against the Chromium installability list on MDN
// (knowledge/pwa-engineer/docs/01-making-pwas-installable.md) and that each icon file exists with its declared size.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";

export function checkManifest(manifest, readIcon) {
  const errors = [];
  if (!manifest.name && !manifest.short_name) errors.push("name or short_name is required");
  if (!manifest.start_url) errors.push("start_url is required");
  if (!manifest.display && !manifest.display_override) errors.push("display or display_override is required");
  if (manifest.prefer_related_applications === true) errors.push("prefer_related_applications must be false or absent");
  const sizes = (manifest.icons ?? []).flatMap((i) => (i.sizes ?? "").split(" "));
  for (const need of ["192x192", "512x512"]) if (!sizes.includes(need)) errors.push(`an icon of ${need} is required`);
  for (const icon of manifest.icons ?? []) {
    const png = readIcon(icon.src);
    if (!png) { errors.push(`icon file missing: ${icon.src}`); continue; }
    const w = png.readUInt32BE(16), h = png.readUInt32BE(20); // PNG IHDR width/height
    if (`${w}x${h}` !== icon.sizes) errors.push(`${icon.src} is ${w}x${h}, manifest says ${icon.sizes}`);
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2] ?? join(dirname(process.argv[1]), "manifest.webmanifest");
  const root = dirname(file);
  const manifest = JSON.parse(readFileSync(file, "utf8"));
  const readIcon = (src) => { const p = join(root, src.replace(/^\//, "")); return existsSync(p) ? readFileSync(p) : null; };
  const errors = checkManifest(manifest, readIcon);
  // A deliberately broken copy must fail, so the checker is proven to catch problems.
  const broken = checkManifest({ ...manifest, icons: manifest.icons.slice(1), prefer_related_applications: true }, readIcon);
  console.log(errors.length ? `FAIL\n- ${errors.join("\n- ")}` : "PASS: manifest meets the Chromium installability list");
  console.log(`Broken copy caught ${broken.length} problems: ${broken.join("; ")}`);
  process.exit(errors.length || broken.length !== 2 ? 1 : 0);
}
