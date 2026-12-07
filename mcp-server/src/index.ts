// MCP strežnik za aplikacijo Delež (stdio transport, uradni SDK).
// Agent prek njega bere in piše podatke aplikacije prek obstoječega REST API-ja.
// Zagon: DELEZ_AGENT_EMAIL/DELEZ_AGENT_PASSWORD (obvezno) in DELEZ_API_URL (privzeto
// http://localhost:5000/api) nastavite v okolju; glej README.md.

import { readFile } from "node:fs/promises";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { DeležApi } from "./delezApi.js";

const api = new DeležApi(
  process.env.DELEZ_API_URL ?? "http://localhost:5000/api",
  process.env.DELEZ_AGENT_EMAIL ?? "",
  process.env.DELEZ_AGENT_PASSWORD ?? "",
);
if (!process.env.DELEZ_AGENT_EMAIL || !process.env.DELEZ_AGENT_PASSWORD) {
  console.error("Manjkata DELEZ_AGENT_EMAIL / DELEZ_AGENT_PASSWORD (glej mcp-server/README.md).");
  process.exit(1);
}

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };
const ok = (data: unknown): ToolResult => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
});
const fail = (msg: string): ToolResult => ({ isError: true, content: [{ type: "text", text: msg }] });

class ValidationError extends Error {}

function reqInt(v: unknown, name: string): number {
  if (typeof v !== "number" || !Number.isInteger(v) || v <= 0) {
    throw new ValidationError(`${name}: mora biti pozitivno celo število`);
  }
  return v;
}

function optInt(v: unknown, name: string): number | undefined {
  return v === undefined || v === null ? undefined : reqInt(v, name);
}

function reqString(v: unknown, name: string, max = 200): string {
  if (typeof v !== "string" || v.trim() === "") throw new ValidationError(`${name}: niz je obvezen`);
  const s = v.trim();
  if (s.length > max) throw new ValidationError(`${name}: največ ${max} znakov`);
  return s;
}

function reqAmount(v: unknown, name: string): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
    throw new ValidationError(`${name}: mora biti pozitivno število`);
  }
  if (Math.round(v * 100) / 100 !== v) throw new ValidationError(`${name}: največ dve decimalki`);
  if (v > 99_999_999.99) throw new ValidationError(`${name}: največ 99.999.999,99`);
  return v;
}

function reqDate(v: unknown, name: string): string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    throw new ValidationError(`${name}: datum mora biti v obliki YYYY-MM-DD`);
  }
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) {
    throw new ValidationError(`${name}: neveljaven datum`);
  }
  return v;
}

function optDate(v: unknown, name: string): string | undefined {
  return v === undefined || v === null ? undefined : reqDate(v, name);
}

function reqIntArray(v: unknown, name: string): number[] {
  if (
    !Array.isArray(v) ||
    v.length === 0 ||
    v.some((x) => typeof x !== "number" || !Number.isInteger(x) || x <= 0)
  ) {
    throw new ValidationError(`${name}: seznam pozitivnih celih števil (najmanj en element)`);
  }
  return [...new Set(v)];
}

const groupIdProp = { type: "integer", minimum: 1, description: "Id skupine (iz list_groups / get_group)" };

const tools = [
  {
    name: "list_groups",
    description: "READ: seznam skupin prijavljenega uporabnika (id, ime, vloga, stanje).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_group",
    description: "READ: podrobnosti skupine (id, ime, opis, vloga, clanstvoId).",
    inputSchema: {
      type: "object",
      properties: { groupId: groupIdProp },
      required: ["groupId"],
      additionalProperties: false,
    },
  },
  {
    name: "list_members",
    description: "READ: člani skupine (id članstva, ime, email, vloga).",
    inputSchema: {
      type: "object",
      properties: { groupId: groupIdProp },
      required: ["groupId"],
      additionalProperties: false,
    },
  },
  {
    name: "get_expenses",
    description: "READ: stroški skupine (urejeno po datumu padajoče, z deležem prijavljenega člana).",
    inputSchema: {
      type: "object",
      properties: { groupId: groupIdProp },
      required: ["groupId"],
      additionalProperties: false,
    },
  },
  {
    name: "get_balances",
    description: "READ: stanja članov skupine (kdo je komu koliko dolžan).",
    inputSchema: {
      type: "object",
      properties: { groupId: groupIdProp },
      required: ["groupId"],
      additionalProperties: false,
    },
  },
  {
    name: "get_history",
    description:
      "READ: zgodovina stroškov in nakazil skupine z izbirnima filtroma po obdobju (od/do, YYYY-MM-DD, meji vključeni) in članu (clanId).",
    inputSchema: {
      type: "object",
      properties: {
        groupId: groupIdProp,
        od: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Začetni datum (vključen)" },
        do: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Končni datum (vključen)" },
        clanId: { type: "integer", minimum: 1, description: "Id članstva (iz list_members)" },
      },
      required: ["groupId"],
      additionalProperties: false,
    },
  },
  {
    name: "add_expense",
    description:
      "WRITE: doda strošek v skupino (enakomerna delitev med claniIds). Vrne ustvarjen strošek.",
    inputSchema: {
      type: "object",
      properties: {
        groupId: groupIdProp,
        opis: { type: "string", maxLength: 200, description: "Opis stroška (največ 200 znakov)" },
        znesek: { type: "number", exclusiveMinimum: 0, description: "Znesek v EUR (največ 2 decimalki)" },
        datum: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Datum stroška YYYY-MM-DD" },
        placnikId: { type: "integer", minimum: 1, description: "Id članstva plačnika (list_members)" },
        claniIds: {
          type: "array",
          items: { type: "integer", minimum: 1 },
          minItems: 1,
          description: "Id-ji članov, med katere se strošek razdeli",
        },
      },
      required: ["groupId", "opis", "znesek", "datum", "placnikId", "claniIds"],
      additionalProperties: false,
    },
  },
  {
    name: "add_payment",
    description: "WRITE: zabeleži nakazilo med članoma skupine (poravnava dolga).",
    inputSchema: {
      type: "object",
      properties: {
        groupId: groupIdProp,
        placnikId: { type: "integer", minimum: 1, description: "Id članstva, ki plača" },
        prejemnikId: { type: "integer", minimum: 1, description: "Id članstva, ki prejme" },
        znesek: { type: "number", exclusiveMinimum: 0, description: "Znesek v EUR (največ 2 decimalki)" },
        datum: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Datum nakazila YYYY-MM-DD" },
      },
      required: ["groupId", "placnikId", "prejemnikId", "znesek", "datum"],
      additionalProperties: false,
    },
  },
];

async function callTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  try {
    switch (name) {
      case "list_groups":
        return ok(await api.call("/skupine"));
      case "get_group":
        return ok(await api.call(`/skupine/${reqInt(args.groupId, "groupId")}`));
      case "list_members":
        return ok(await api.call(`/skupine/${reqInt(args.groupId, "groupId")}/clani`));
      case "get_expenses":
        return ok(await api.call(`/skupine/${reqInt(args.groupId, "groupId")}/stroski`));
      case "get_balances":
        return ok(await api.call(`/skupine/${reqInt(args.groupId, "groupId")}/stanja`));
      case "get_history": {
        const q = new URLSearchParams();
        const od = optDate(args.od, "od");
        const doDatum = optDate(args.do, "do");
        const clanId = optInt(args.clanId, "clanId");
        if (od) q.set("od", od);
        if (doDatum) q.set("do", doDatum);
        if (clanId) q.set("clanId", String(clanId));
        const qs = q.toString();
        return ok(await api.call(`/skupine/${reqInt(args.groupId, "groupId")}/zgodovina${qs ? `?${qs}` : ""}`));
      }
      case "add_expense":
        return ok(
          await api.call(`/skupine/${reqInt(args.groupId, "groupId")}/stroski`, {
            method: "POST",
            body: {
              opis: reqString(args.opis, "opis", 200),
              znesek: reqAmount(args.znesek, "znesek"),
              datum: reqDate(args.datum, "datum"),
              placnikId: reqInt(args.placnikId, "placnikId"),
              claniIds: reqIntArray(args.claniIds, "claniIds"),
            },
          }),
        );
      case "add_payment":
        return ok(
          await api.call(`/skupine/${reqInt(args.groupId, "groupId")}/nakazila`, {
            method: "POST",
            body: {
              placnikId: reqInt(args.placnikId, "placnikId"),
              prejemnikId: reqInt(args.prejemnikId, "prejemnikId"),
              znesek: reqAmount(args.znesek, "znesek"),
              datum: reqDate(args.datum, "datum"),
            },
          }),
        );
      default:
        return fail(`Neznano orodje: ${name}`);
    }
  } catch (e) {
    if (e instanceof ValidationError) return fail(`Neveljaven vhod: ${e.message}`);
    return fail(e instanceof Error ? e.message : String(e));
  }
}

const API_PREGLED = `# Delež REST API (osnova: ${"{DELEZ_API_URL}"})

- POST /auth/registracija, POST /auth/prijava (brez žetona) → prijava
- GET  /skupine → skupine uporabnika
- GET  /skupine/{id} → podrobnosti skupine
- GET  /skupine/{id}/clani → člani
- GET  /skupine/{id}/stroski, POST /skupine/{id}/stroski → stroški
- GET  /skupine/{id}/nakazila, POST /skupine/{id}/nakazila → nakazila
- GET  /skupine/{id}/stanja → stanja članov
- GET  /skupine/{id}/zgodovina?od&do&clanId → zgodovina s filtri (US-14)
- GET  /skupine/{id}/povzetek?leto&mesec → mesečni povzetek (US-15)

Vsi endpointi razen /auth/* zahtevajo glavo Authorization: Bearer <zeton>.`;

const resources = [
  {
    uri: "delez://podatkovni-model",
    name: "Podatkovni model aplikacije Delež",
    description: "Opis podatkovnega modela (docs/03-podatkovni-model.md) — kontekst za razumevanje skupin, članov, stroškov, deležev in nakazil.",
    mimeType: "text/markdown",
  },
  {
    uri: "delez://api-pregled",
    name: "Pregled REST API-ja Delež",
    description: "Seznam endpointov backenda, ki jih kliče ta MCP strežnik.",
    mimeType: "text/markdown",
  },
];

const server = new Server(
  { name: "delez-mcp-server", version: "1.0.0" },
  { capabilities: { tools: {}, resources: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));

server.setRequestHandler(CallToolRequestSchema, async (request) =>
  callTool(request.params.name, (request.params.arguments ?? {}) as Record<string, unknown>),
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({ resources }));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const uri = request.params.uri;
  if (uri === "delez://podatkovni-model") {
    const besedilo = await readFile(new URL("../../docs/03-podatkovni-model.md", import.meta.url), "utf8");
    return { contents: [{ uri, mimeType: "text/markdown", text: besedilo }] };
  }
  if (uri === "delez://api-pregled") {
    return { contents: [{ uri, mimeType: "text/markdown", text: API_PREGLED }] };
  }
  throw new Error(`Neznan vir: ${uri}`);
});

await server.connect(new StdioServerTransport());
console.error("delez-mcp-server pripravljen (stdio)");
