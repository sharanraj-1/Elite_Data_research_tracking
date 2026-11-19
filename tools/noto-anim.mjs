// Finds every emoji in index.html, asks Google which ones have a Noto animated (Lottie) version,
// and writes the result into the ANIM table in index.html. Run after adding or changing emoji.
//   node tools/noto-anim.mjs
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
let src = readFileSync(file, "utf8");
const re = /(?:\p{RI}\p{RI})|(?:\p{Extended_Pictographic}(?:️|\p{EMod})?(?:‍\p{Extended_Pictographic}(?:️|\p{EMod})?)*)/gu;
const found = [...new Set(src.match(re) || [])];
const hex = s => [...s].map(c => c.codePointAt(0).toString(16)).join("_");
const anim = {};
await Promise.all(found.map(async e => {
  for (const cp of new Set([hex(e), hex(e.replace(/️/g, ""))])) {
    const r = await fetch(`https://fonts.gstatic.com/s/e/notoemoji/latest/${cp}/lottie.json`, { method: "HEAD" }).catch(() => null);
    if (r && r.ok) { anim[e] = cp; return; }
  }
}));
const sorted = Object.fromEntries(Object.entries(anim).sort((a, b) => a[1].localeCompare(b[1])));
const line = `const ANIM = ${JSON.stringify(sorted)}; /*__ANIM__*/`;
const next = src.replace(/const ANIM = [^\n]*\/\*__ANIM__\*\//, line);
if (next === src && !src.includes(line)) throw new Error("ANIM marker not found in index.html");
writeFileSync(file, next);
console.log(`${found.length} emoji, ${Object.keys(anim).length} animated. ANIM table updated.`);
