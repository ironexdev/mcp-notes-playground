import Anthropic from "@anthropic-ai/sdk";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import dotenv from "dotenv";
import readline from "node:readline/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");
const SERVER_ENTRY = path.resolve(REPO_ROOT, "server/dist/index.js");

dotenv.config({ path: path.resolve(REPO_ROOT, ".env") });

if (!process.env.ANTHROPIC_API_KEY) {
  console.error(
    "Missing ANTHROPIC_API_KEY. Copy .env.example to .env and add your key.",
  );
  process.exit(1);
}

if (!process.env.MODEL) {
  console.error(
    "Missing MODEL. Copy .env.example to .env and set a Claude model name.",
  );
  process.exit(1);
}

const MODEL = process.env.MODEL;

async function main() {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [SERVER_ENTRY],
  });
  const mcp = new Client({ name: "notes-client", version: "0.1.0" });
  await mcp.connect(transport);

  const { tools } = await mcp.listTools();
  const anthropicTools: Anthropic.Tool[] = tools.map((t) => ({
    name: t.name,
    description: t.description ?? "",
    input_schema: t.inputSchema as Anthropic.Tool["input_schema"],
  }));

  const anthropic = new Anthropic();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const messages: Anthropic.MessageParam[] = [];

  console.log("Notes chat. Type 'exit' to quit.\n");

  while (true) {
    const user = (await rl.question("you> ")).trim();
    if (!user) continue;
    if (user === "exit") break;
    messages.push({ role: "user", content: user });

    while (true) {
      const res = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 1024,
        tools: anthropicTools,
        messages,
      });
      messages.push({ role: "assistant", content: res.content });

      if (res.stop_reason !== "tool_use") {
        const text = res.content
          .filter((b): b is Anthropic.TextBlock => b.type === "text")
          .map((b) => b.text)
          .join("\n");
        console.log(`claude> ${text}\n`);
        break;
      }

      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const block of res.content) {
        if (block.type !== "tool_use") continue;
        console.log(`[tool] ${block.name}(${JSON.stringify(block.input)})`);
        const result = await mcp.callTool({
          name: block.name,
          arguments: block.input as Record<string, unknown>,
        });
        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: result.content as Anthropic.ToolResultBlockParam["content"],
        });
      }
      messages.push({ role: "user", content: toolResults });
    }
  }

  rl.close();
  await mcp.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
