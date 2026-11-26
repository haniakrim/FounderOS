import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

// next build copies neither .next/static nor public/ into .next/standalone/.
// Serving standalone without them CSS-404s as text/html (axe e2e fails).
// Idempotent; runs automatically after `npm run build` via the postbuild hook.
const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

if (!existsSync(path.join(standalone, "server.js"))) {
  console.error("copy-standalone-assets: .next/standalone/server.js missing — run `next build` with output: 'standalone' first");
  process.exit(1);
}

mkdirSync(path.join(standalone, ".next"), { recursive: true });
cpSync(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"), { recursive: true });
if (existsSync(path.join(root, "public"))) {
  cpSync(path.join(root, "public"), path.join(standalone, "public"), { recursive: true });
}
console.log("copy-standalone-assets: .next/static -> .next/standalone/.next/static, public/ -> .next/standalone/public");
