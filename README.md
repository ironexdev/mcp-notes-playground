# mcp-notes-playground

A tiny learning project: build your own **MCP client** and **MCP server** in TypeScript, wired to Claude so you can chat with an AI that reads and writes your local notes.

## TLDR - Just Run it

**Step 1.** Create your `.env` (manual, one-time):

```bash
cp .env.example .env
# then open .env and paste your ANTHROPIC_API_KEY
```

**Step 2.** Install, build, and start the chat (one command):

```bash
npm start
```

That runs `npm install && npm run build && npm run client:start` for you. First run pulls deps and compiles; later runs are fast. Quit the chat with `exit`.

Want more detail on what's happening? Read on.

## What is this?

**MCP** (Model Context Protocol) is a standard way for AI assistants to talk to tools and data. In this repo:

- **server/** is an MCP server. It exposes 3 tools: `list_notes`, `read_note`, `write_note`. It reads and writes markdown files in `notes/`.
- **client/** is an MCP client *and* a mini chat app. It:
  1. Starts the server as a child process and connects to it.
  2. Asks Claude to answer your messages, telling Claude which tools the server has.
  3. When Claude wants to use a tool, the client calls the server and passes the result back to Claude.
- **notes/** is just a folder of markdown files. This is the "data" your assistant works with.

You talk to Claude in the terminal. Claude decides when to call a tool. You see the tool calls live.

## What you need

- **Node.js 18 or newer.** Check with `node -v`.
- An **Anthropic API key**. Get one at https://console.anthropic.com/.

## 1. Install dependencies

From the repo root:

```bash
npm install
```

This project uses **npm workspaces**, so one install at the root installs everything for both `server/` and `client/`.

## 2. Add your API key

Copy the example file and fill in your key:

```bash
cp .env.example .env
```

Open `.env` and replace `sk-ant-your-key-here` with your real key. The `.env` file is git-ignored, so it will not be committed.

## 3. Build

```bash
npm run build
```

This compiles the TypeScript in both `server/` and `client/` into JavaScript in their `dist/` folders. **Rerun this any time you change a `.ts` file.**

If you only changed one side:

```bash
npm run server:build    # just the server
npm run client:build    # just the client
```

## 4. Chat with it

```bash
npm run client:start
```

The client loads your `.env`, starts the server in the background, and gives you a prompt. Try:

```
you> what notes do I have?
[tool] list_notes({})
claude> You have one note: welcome.md

you> write a note called ideas.md with a list of 3 side project ideas
[tool] write_note({"name":"ideas.md","content":"..."})
claude> Done! I created ideas.md with three ideas.

you> exit
```

The `[tool] ...` lines show Claude calling your MCP server. Those are real tool calls going through the protocol you built.

## Poke at the server on its own

Want to test the server without Claude? Use the official **MCP Inspector**:

```bash
npm run server:build
npx @modelcontextprotocol/inspector node server/dist/index.js
```

This opens a web UI where you can call each tool by hand and see the raw JSON-RPC messages. Great for debugging.

## Change the model

The model is read from the `MODEL` variable in your `.env` - required, no fallback. `.env.example` ships with `claude-sonnet-4-5`. Swap in any Claude model name (e.g. `claude-sonnet-4-6`, `claude-opus-4-7`, `claude-haiku-4-5`) and restart the client - no rebuild needed, since `.env` is read at runtime.

## Troubleshooting

- **`Missing ANTHROPIC_API_KEY`** or **`Missing MODEL`** - you skipped step 2. Copy `.env.example` to `.env` and fill both values.
- **`Cannot find module '.../server/dist/index.js'`** - you skipped the build. Run `npm run build`.
- **Changes to `.ts` files are not taking effect** - rebuild. Node runs the compiled `dist/` files, not your TypeScript source.
- **`Error: 401`** from Anthropic - your API key is wrong or expired. Double-check `.env`.