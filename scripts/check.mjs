// Outside check (run by .github/workflows/check.yml). Calls the same addresses
// the status page checks, and appends to history.json only when a part's state
// changes. Keeps 90 days.
import { readFileSync, writeFileSync } from "node:fs";

const PARTS = [
  { id: "app", url: "https://app.hotseat.global/", ok: (r) => r.status === 200 },
  { id: "core", url: "https://app.hotseat.global/api/public/health", ok: (r) => r.status === 200 },
  { id: "updates", url: "https://hotseat-updates.dane-6f4.workers.dev/", ok: (r) => r.status < 500 },
];

async function state(p) {
  // Two tries, so a single dropped request isn't recorded as an outage.
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(p.url, { signal: AbortSignal.timeout(20000), redirect: "follow" });
      if (p.ok(r)) return "up";
    } catch {}
    if (i === 0) await new Promise((r) => setTimeout(r, 15000));
  }
  return "down";
}

const file = new URL("../history.json", import.meta.url);
const history = JSON.parse(readFileSync(file, "utf8"));
const now = new Date().toISOString();
let changed = false;
const down = [];
for (const p of PARTS) {
  const s = await state(p);
  if (s === "down") down.push(p.id);
  const last = [...history].reverse().find((e) => e.part === p.id);
  console.log(p.id, s, last ? `(was ${last.state})` : "(first check)");
  if (!last || last.state !== s) {
    history.push({ t: now, part: p.id, state: s });
    changed = true;
  }
}
const cutoff = Date.now() - 90 * 864e5;
const kept = history.filter((e, i, all) => {
  if (new Date(e.t).getTime() >= cutoff) return true;
  // Keep the last old entry per part, so each part's state before the cutoff is known.
  return !all.slice(i + 1).some((x) => x.part === e.part && new Date(x.t).getTime() < cutoff);
});
if (changed || kept.length !== history.length) writeFileSync(file, JSON.stringify(kept, null, 1) + "\n");

// A part down fails the run after the history is saved (check.yml), so GitHub
// emails the owner: this is hotseat's outside uptime alert (LAUNCH 5.2).
if (process.env.GITHUB_OUTPUT) {
  const { appendFileSync } = await import("node:fs");
  appendFileSync(process.env.GITHUB_OUTPUT, `down=${down.join(",")}\n`);
}
