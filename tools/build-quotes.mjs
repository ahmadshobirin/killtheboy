#!/usr/bin/env node
// Builds one static share page + card images per quote in site/sastra/data.js.
// Output: site/sastra/k/<slug>/index.html, card.png (1200x630, the link preview) and story.png (1080x1920, for WhatsApp/Instagram stories).
// Usage: node tools/build-quotes.mjs   (CHROME_PATH overrides the headless Chrome binary)
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir, tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sastra = join(root, "site", "sastra");
const ORIGIN = "https://killtheboy.my.id";

const ctx = { window: {}, globalThis: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(join(sastra, "data.js"), "utf8"), ctx);
vm.runInContext(readFileSync(join(sastra, "slug.js"), "utf8"), ctx);
const quotes = ctx.window.SASTRA.quotes;
const slug = ctx.window.sastraSlug;

function chrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = join(homedir(), ".cache/ms-playwright");
  for (const d of existsSync(base) ? readdirSync(base) : []) {
    if (d.startsWith("chromium_headless_shell")) {
      const sub = readdirSync(join(base, d)).find((x) => x.startsWith("chrome-headless-shell-"));
      return join(base, d, sub, "chrome-headless-shell");
    }
  }
  throw new Error("No headless Chrome found; set CHROME_PATH");
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Keeps hyphenated words (mimpi-mimpi) on one line in the card images.
const img = (t) => esc(t).replace(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu, (w) => `<span style="white-space:nowrap">${w}</span>`);
const size = (n) => (n <= 70 ? 68 : n <= 110 ? 58 : n <= 160 ? 48 : n <= 220 ? 40 : 34);

const storySize = (n) => (n <= 70 ? 110 : n <= 110 ? 94 : n <= 160 ? 80 : n <= 220 ? 68 : 58);

const FONTS = "https://fonts.googleapis.com/css2?family=Anton&family=Work+Sans:wght@400;600&display=swap";

function cardHtml(q) {
  return `<!doctype html><meta charset="utf-8"><link href="${FONTS}" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#ff7a1f;color:#050f16;font:600 ${size(q.text.length)}px/1.18 "Work Sans",sans-serif;letter-spacing:-.01em;display:flex;flex-direction:column;padding:56px 72px 0;overflow:hidden}
.mark{font:400 180px/.7 Anton,sans-serif;height:84px}
.t{flex:1;display:flex;align-items:center;text-wrap:balance}
.f{display:flex;justify-content:space-between;align-items:center;border-top:4px solid #050f16;margin:0 -72px;padding:0 72px;height:104px;font:600 24px/1.2 "Work Sans",sans-serif;letter-spacing:.08em;text-transform:uppercase}
.f small{display:block;font:400 20px/1.3 "Work Sans",sans-serif;opacity:.75;margin-top:4px;letter-spacing:.06em}
.u{font:400 34px/1 Anton,sans-serif;letter-spacing:.02em}
</style><div class="mark">“</div><div class="t"><p>${img(q.text)}</p></div>
<div class="f"><div>${esc(q.author)}${q.source ? `<small>${esc(q.source)}</small>` : ""}</div><div class="u">killtheboy.my.id/sastra</div></div>`;
}

function storyHtml(q) {
  return `<!doctype html><meta charset="utf-8"><link href="${FONTS}" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;background:#ff7a1f;color:#050f16;font:600 ${storySize(q.text.length)}px/1.16 "Work Sans",sans-serif;letter-spacing:-.015em;display:flex;flex-direction:column;padding:240px 96px 0;overflow:hidden}
.mark{font:400 380px/.6 Anton,sans-serif;height:190px}
.t{flex:1;display:flex;align-items:center;text-wrap:balance}
.f{border-top:6px solid #050f16;margin:0 -96px;padding:44px 96px 0;height:420px;font:600 38px/1.25 "Work Sans",sans-serif;letter-spacing:.08em;text-transform:uppercase}
.f small{display:block;font:400 32px/1.3 "Work Sans",sans-serif;opacity:.75;margin-top:8px;letter-spacing:.06em}
.u{font:400 56px/1 Anton,sans-serif;letter-spacing:.02em;margin-top:44px}
</style><div class="mark">“</div><div class="t"><p>${img(q.text)}</p></div>
<div class="f"><div>${esc(q.author)}${q.source ? `<small>${esc(q.source)}</small>` : ""}</div><div class="u">killtheboy.my.id/sastra</div></div>`;
}

function pageHtml(q, s, i) {
  const url = `${ORIGIN}/sastra/k/${s}/`;
  const img = `${url}card.png`;
  const title = `“${q.text.length > 90 ? q.text.slice(0, 87).trimEnd() + "…" : q.text}”`;
  const desc = [q.author, q.source].filter(Boolean).join(" · ");
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(q.author)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#ff7a1f">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Kill the boy">
<meta property="og:locale" content="id_ID">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(q.text)} — ${esc(q.author)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' fill='%23ff7a1f'/><path d='M9 6v20M9 16l12-10M9 16l12 10' stroke='%23050f16' stroke-width='3' fill='none'/></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONTS}" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100svh;display:flex;flex-direction:column;background:#ff7a1f;color:#050f16;font:400 1.0625rem/1.55 "Work Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
main{flex:1;display:flex;flex-direction:column;justify-content:center;padding:clamp(24px,6vw,96px) max(16px,env(safe-area-inset-left));max-width:1100px;margin:0 auto;width:100%}
.mark{font:400 clamp(6rem,18vw,12rem)/.6 Anton,Impact,sans-serif}
blockquote{margin:.1em 0 0;font:600 clamp(1.5rem,1rem + 2.8vw,3.25rem)/1.15 "Work Sans",system-ui,sans-serif;letter-spacing:-.01em;text-wrap:balance}
cite{display:block;margin-top:24px;font-style:normal;font-size:.875rem;letter-spacing:.08em;text-transform:uppercase;font-weight:600}
cite span{display:block;font-weight:400;opacity:.75;margin-top:4px}
nav{display:flex;flex-wrap:wrap;gap:12px;margin-top:40px}
a{color:inherit;font-weight:600;min-height:44px;display:inline-flex;align-items:center;padding:0 18px;border:2px solid #050f16;text-decoration:none}
a:hover,a:focus-visible{background:#050f16;color:#ff7a1f;outline:none}
</style>
</head>
<body>
<main>
<div class="mark" aria-hidden="true">“</div>
<blockquote>${esc(q.text)}</blockquote>
<cite>${esc(q.author)}${q.source ? `<span>${esc(q.source)}</span>` : ""}</cite>
<nav><a href="/sastra/#kutipan">Kutipan lainnya</a><a href="/sastra/">Sastra Indonesia</a></nav>
</main>
</body>
</html>
`;
}

const outRoot = join(sastra, "k");
rmSync(outRoot, { recursive: true, force: true });
const bin = chrome();
const tmp = join(tmpdir(), "ktb-cards");
mkdirSync(tmp, { recursive: true });
const seen = new Set();

quotes.forEach((q, i) => {
  const s = slug(q);
  if (seen.has(s)) throw new Error(`Duplicate quote slug "${s}"; give one an explicit id`);
  seen.add(s);
  const dir = join(outRoot, s);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), pageHtml(q, s, i));
  const src = join(tmp, `${s}.html`);
  writeFileSync(src, cardHtml(q));
  execFileSync(bin, ["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=10000",
    "--window-size=1200,630", `--screenshot=${join(dir, "card.png")}`, `file://${src}`], { stdio: "ignore" });
  const sst = join(tmp, `${s}-story.html`);
  writeFileSync(sst, storyHtml(q));
  execFileSync(bin, ["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=10000",
    "--window-size=1080,1920", `--screenshot=${join(dir, "story.png")}`, `file://${sst}`], { stdio: "ignore" });
  console.log(`${s}`);
});
console.log(`${quotes.length} quotes -> ${outRoot}`);
