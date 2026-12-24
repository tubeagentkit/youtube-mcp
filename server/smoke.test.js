// Offline smoke test: starts index.js over stdio, lists its tools and checks that each
// one has a description and an input schema. No API key and no API calls, so it runs on forks.
// Run: npm run smoke --prefix server

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { EXPECTED_TOOLS } from "./expected-tools.js";

const SERVER = fileURLToPath(new URL("./index.js", import.meta.url));

const { GYT_API_KEY: _ignored, ...envWithoutKey } = process.env;
const noKey = spawnSync(process.execPath, [SERVER], { env: envWithoutKey, encoding: "utf8", timeout: 10_000 });
assert.equal(noKey.status, 1, "the server should exit with 1 when GYT_API_KEY is missing");
assert.match(noKey.stderr, /GYT_API_KEY is not set/);
console.log("missing key message ok");

const client = new Client({ name: "youtube-mcp-smoke", version: "1.0.0" });
await client.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: [SERVER],
    env: { ...envWithoutKey, GYT_API_KEY: "smoke-test-not-a-real-key" },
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
} finally {
  await client.close();
}
