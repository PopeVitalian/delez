// Primer uporabe MCP strežnika z "agentom": skripta zažene strežnik prek stdio,
// se z njim pogovorí prek JSON-RPC in izvede nalogo z več klici orodij
// (branje + pisanje). Zagon: DELEZ_API_URL, DELEZ_AGENT_EMAIL, DELEZ_AGENT_PASSWORD
// v okolju, nato `npm run build && npm run demo`.

import { spawn } from "node:child_process";

const API = process.env.DELEZ_API_URL ?? "http://localhost:5000/api";
const EMAIL = process.env.DELEZ_AGENT_EMAIL;
const PASSWORD = process.env.DELEZ_AGENT_PASSWORD;
if (!EMAIL || !PASSWORD) {
  console.error("Manjkata DELEZ_AGENT_EMAIL / DELEZ_AGENT_PASSWORD.");
  process.exit(1);
}

// --- pomožni REST klici (registracija agenta + demo skupina) ---
async function rest(path, { method = "GET", body, token } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, data };
}

await rest("/auth/registracija", {
  method: "POST",
  body: { ime: "MCP agent", email: EMAIL, geslo: PASSWORD },
}); // 201 ali 400 (že registriran) — oboje v redu
const { data: prijava } = await rest("/auth/prijava", {
  method: "POST",
  body: { email: EMAIL, geslo: PASSWORD },
});
const token = prijava.zeton;

const { data: skupine } = await rest("/skupine", { token });
let demo = skupine.find((s) => s.ime === "MCP demo (agent)");
if (!demo) {
  const { data: ustvarjena } = await rest("/skupine", {
    method: "POST",
    token,
    body: { ime: "MCP demo (agent)", opis: "Demonstracijska skupina za MCP strežnik" },
  });
  demo = { id: ustvarjena.id, ime: ustvarjena.ime };
}
console.log(`# Demo skupina: "${demo.ime}" (id=${demo.id})\n`);

// --- minimalni MCP odjemalec prek stdio ---
const child = spawn("node", ["dist/index.js"], { stdio: ["pipe", "pipe", "inherit"] });
let buf = "";
const pending = new Map();
let nextId = 1;
child.stdout.on("data", (chunk) => {
  buf += chunk.toString();
  let idx;
  while ((idx = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  }
});
function send(method, params) {
  const id = nextId++;
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  return new Promise((resolve) => pending.set(id, resolve));
}
function notify(method, params) {
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
}
async function call(name, args = {}) {
  const res = await send("tools/call", { name, arguments: args });
  const text = res.result?.content?.[0]?.text ?? JSON.stringify(res.result ?? res.error);
  console.log(`> tools/call ${name} ${JSON.stringify(args)}`);
  console.log(text.length > 400 ? `${text.slice(0, 400)}…` : text);
  console.log("");
  return res.result;
}

await send("initialize", {
  protocolVersion: "2025-06-18",
  capabilities: {},
  clientInfo: { name: "demo-client", version: "1.0.0" },
});
notify("notifications/initialized", {});
const { result: seznamOrodij } = await send("tools/list", {});
console.log(`# tools/list → ${seznamOrodij.tools.length} orodij: ${seznamOrodij.tools.map((t) => t.name).join(", ")}\n`);

await call("list_groups");
const skupina = JSON.parse((await call("get_group", { groupId: demo.id })).content[0].text);
const clani = JSON.parse((await call("list_members", { groupId: demo.id })).content[0].text);
const mojClanstvoId = skupina.clanstvoId ?? clani[0]?.id;
await call("add_expense", {
  groupId: demo.id,
  opis: "Demo strošek prek MCP (agent)",
  znesek: 42.5,
  datum: "2026-12-07",
  placnikId: mojClanstvoId,
  claniIds: [mojClanstvoId],
});
await call("get_expenses", { groupId: demo.id });
await call("get_balances", { groupId: demo.id });
await call("get_history", { groupId: demo.id, od: "2026-12-01", do: "2026-12-31" });

const vir = await send("resources/read", { uri: "delez://podatkovni-model" });
console.log(`> resources/read delez://podatkovni-model → ${vir.result.contents[0].text.length} znakov (docs/03-podatkovni-model.md)`);

child.kill();
console.log("\n# Konec demo seje (5+ klicev orodij, med njimi add_expense — pisanje).");
