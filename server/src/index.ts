import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const NOTES_DIR = path.resolve(__dirname, "../../notes");

async function ensureDir() {
  await fs.mkdir(NOTES_DIR, { recursive: true });
}

function safeName(name: string): string {
  const base = path.basename(name);
  return base.endsWith(".md") ? base : `${base}.md`;
}

const server = new McpServer({ name: "notes", version: "0.1.0" });

server.registerTool(
  "list_notes",
  {
    description: "List all notes in the notes directory.",
    inputSchema: {},
  },
  async () => {
    await ensureDir();
    const files = (await fs.readdir(NOTES_DIR)).filter((f) => f.endsWith(".md"));
    const text = files.length ? files.join("\n") : "(no notes)";
    return { content: [{ type: "text", text }] };
  },
);

server.registerTool(
  "read_note",
  {
    description: "Read a note by name. Pass filename with or without .md",
    inputSchema: {
      name: z.string().describe("Note filename, e.g. 'welcome' or 'welcome.md'"),
    },
  },
  async ({ name }) => {
    await ensureDir();
    const file = path.join(NOTES_DIR, safeName(name));
    const text = await fs.readFile(file, "utf8");
    return { content: [{ type: "text", text }] };
  },
);

server.registerTool(
  "write_note",
  {
    description: "Write (or overwrite) a note with markdown content.",
    inputSchema: {
      name: z.string().describe("Note filename"),
      content: z.string().describe("Markdown body to save"),
    },
  },
  async ({ name, content }) => {
    await ensureDir();
    const file = path.join(NOTES_DIR, safeName(name));
    await fs.writeFile(file, content, "utf8");
    return { content: [{ type: "text", text: `wrote ${path.basename(file)}` }] };
  },
);

await server.connect(new StdioServerTransport());
