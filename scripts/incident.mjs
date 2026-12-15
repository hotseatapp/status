// Post or update an incident on the status page, then publish it.
//   node scripts/incident.mjs new "<title>" "<what we know>"
//   node scripts/incident.mjs update <id> <investigating|identified|monitoring|resolved> "<text>"
//   node scripts/incident.mjs list
// Plain words for brands and creators: what isn't working, what we're doing, when it's fixed.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const file = new URL("../incidents.json", import.meta.url);
const list = JSON.parse(readFileSync(file, "utf8"));
const [cmd, ...args] = process.argv.slice(2);
const now = new Date().toISOString();
const STATUSES = ["investigating", "identified", "monitoring", "resolved"];
const dash = /[–—]/;

function save(message) {
  writeFileSync(file, JSON.stringify(list, null, 1) + "\n");
  const git = (...a) => execFileSync("git", a, { cwd: new URL("..", import.meta.url), stdio: "inherit" });
  git("pull", "--rebase", "-q");
  git("add", "incidents.json");
  git("commit", "-q", "-m", message);
  git("push", "-q");
  console.log("Published. The page shows it within about a minute.");
}

if (cmd === "new") {
  const [title, text] = args;
  if (!title || !text) throw new Error('usage: new "<title>" "<what we know>"');
  if (dash.test(title + text)) throw new Error("No em or en dashes in public text.");
  const id = now.slice(0, 16).replace(/[-:T]/g, "");
  list.push({ id, title, status: "investigating", started: now, updates: [{ t: now, status: "investigating", text }] });
  save(`Incident ${id}: ${title}`);
  console.log("id:", id);
} else if (cmd === "update") {
  const [id, status, text] = args;
  const inc = list.find((i) => i.id === id);
  if (!inc) throw new Error(`no incident ${id}`);
  if (!STATUSES.includes(status)) throw new Error(`status must be one of ${STATUSES.join(", ")}`);
  if (!text || dash.test(text)) throw new Error("Text required, with no em or en dashes.");
  inc.status = status;
  inc.updates.push({ t: now, status, text });
  if (status === "resolved") inc.resolved = now;
  save(`Incident ${id}: ${status}`);
} else if (cmd === "list") {
  for (const i of list) console.log(i.id, i.status, i.title);
} else {
  console.log(readFileSync(new URL(import.meta.url)).toString().split("\n").slice(0, 6).join("\n"));
}
