// Builds apps-script/Code.gs from apps-script/Code.template.gs, injecting the
// question catalog read straight out of index.html so the form and the
// dashboard can never disagree about question ids, order or answer options.
//
//   node tools/build-apps-script.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(path.join(root, "index.html"), "utf8");

function slice(startMarker, endMarker) {
  const a = html.indexOf(startMarker);
  const b = html.indexOf(endMarker, a);
  if (a < 0 || b < 0) throw new Error(`Marker not found: ${startMarker} / ${endMarker}`);
  return html.slice(a, b);
}

const src = [
  slice("const STAGES = [", "const Q = ["), // stages, story prompts and the branching helpers
  slice("const Q = [", "function issueYes"),
  "function issueYes(a){ return false; }",
  "globalThis.__out = { STAGES, Q, NO_TRIP_ISSUE };",
].join("\n");

const ctx = {};
vm.createContext(ctx);
vm.runInContext(src, ctx);
const { STAGES, Q, NO_TRIP_ISSUE } = ctx.__out;
const qv = (/const QV = "(\d+)"/.exec(html) || [])[1];
if (!qv) throw new Error("const QV not found in index.html");

// Options for questions whose choices are built from an earlier answer.
const derivedOpts = q => {
  const src = Q.find(x => x.id === q.dynFrom);
  if (!src) throw new Error(`${q.id}: dynFrom "${q.dynFrom}" not found`);
  if (q.dynFrom === "trip_issue") return src.opts.map(o => o[1]).filter(o => !NO_TRIP_ISSUE.includes(o));
  return src.opts.map(o => o[1]).concat(["Honestly, none were a hassle"]);
};

const catalog = Q.map((q, i) => {
  const c = { i, id: q.id, stage: q.stage, type: q.type, title: q.title };
  if (q.opts) c.opts = q.opts.map(o => o[1]);
  if (q.dyn) { c.opts = derivedOpts(q); c.dynamicFrom = q.dynFrom; }
  if (q.quick) c.quick = q.quick.map(x => x[0]);
  if (q.pairs) c.pairs = q.pairs.map(p => [p[0][1], p[1][1]]);
  if (q.optional) c.optional = true;
  if (q.showIf) c.conditional = true;
  if (q.other) c.other = q.other.when;
  if (q.story) c.story = true;
  if (q.exclusive) c.exclusive = q.exclusive;
  if (q.pick) c.pick = q.pick;
  if (q.max) c.max = q.max;
  return c;
});
const stages = Object.fromEntries([["gate", "Pre-check"], ...STAGES.map(s => [s.id, s.name])]);

const tpl = readFileSync(path.join(root, "apps-script", "Code.template.gs"), "utf8");
const out = tpl
  .replace("/*__CATALOG__*/null", JSON.stringify(catalog, null, 1))
  .replace("/*__STAGES__*/null", JSON.stringify(stages))
  .replace('/*__QV__*/"1"', JSON.stringify(qv))
  .replace("/*__BUILT__*/", `Built ${new Date().toISOString().slice(0, 10)} from index.html (${catalog.length} questions). Do not edit by hand: edit Code.template.gs and rebuild.`);
writeFileSync(path.join(root, "apps-script", "Code.gs"), out);
console.log(`apps-script/Code.gs written: ${catalog.length} questions, ${out.length.toLocaleString()} chars`);
