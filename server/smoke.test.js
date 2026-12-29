// Offline smoke test: starts index.js over stdio without an API key, lists its tools, checks that
// each one has a description and an input schema, and that a call explains the missing key.
// No API calls, so it runs on forks.
// Run: npm run smoke --prefix server

import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { EXPECTED_TOOLS } from "./expected-tools.js";

const SERVER = fileURLToPath(new URL("./index.js", import.meta.url));

const { GYT_API_KEY: _ignored, ...envWithoutKey } = process.env;

const client = new Client({ name: "youtube-mcp-smoke", version: "1.0.0" });
await client.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: [SERVER],
    env: { ...envWithoutKey, GYT_API_BASE: "http://127.0.0.1:9/must-not-be-called" },
    stderr: "ignore",
  }),
);

try {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), EXPECTED_TOOLS);
  for (const tool of tools) {
    assert.ok(tool.description, `${tool.name} needs a description`);
    assert.equal(tool.inputSchema.type, "object", `${tool.name} needs an object input schema`);
  }
  console.log(`${tools.length} tools ok`);

  const noKey = await client.callTool({ name: "get_credits", arguments: {} });
  assert.equal(noKey.isError, true, "a call without a key should be an error");
  assert.match(noKey.content[0].text, /MISSING_API_KEY/);
  assert.match(noKey.content[0].text, /GYT_API_KEY/);
  console.log("missing key message ok");
} finally {
  await client.close();
}
