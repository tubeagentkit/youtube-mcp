// Offline smoke test: starts index.js over stdio without an API key, lists its tools, checks that
// each one has a description and an input schema, and that a call explains the missing key.
// No API calls, so it runs on forks.
// Run: npm run smoke --prefix server

import assert from "node:assert/strict";
import { createServer } from "node:http";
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

// The API takes `page_token` alone for the next search page (a continuation
// already carries the query and type), so search_youtube must drop q/type
// when a continuation is set, like the other paged tools do.
const seenUrls = [];
const api = createServer((req, res) => {
  seenUrls.push(new URL(req.url, "http://127.0.0.1"));
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ success: true, data: { video_results: [] } }));
});
await new Promise((resolve) => api.listen(0, "127.0.0.1", resolve));

const pagingClient = new Client({ name: "youtube-mcp-smoke-paging", version: "1.0.0" });
try {
  await pagingClient.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [SERVER],
      env: {
        ...envWithoutKey,
        GYT_API_KEY: "test-key",
        GYT_API_BASE: `http://127.0.0.1:${api.address().port}/api/v1`,
      },
      stderr: "ignore",
    }),
  );

  const first = await pagingClient.callTool({
    name: "search_youtube",
    arguments: { query: "linear algebra", search_type: "channel" },
  });
  assert.equal(first.isError, undefined, first.content[0].text);
  assert.deepEqual(Object.fromEntries(seenUrls[0].searchParams), { q: "linear algebra", type: "channel" });

  const next = await pagingClient.callTool({
    name: "search_youtube",
    arguments: { query: "linear algebra", search_type: "channel", continuation: "c_next" },
  });
  assert.equal(next.isError, undefined, next.content[0].text);
  assert.deepEqual(Object.fromEntries(seenUrls[1].searchParams), { page_token: "c_next" });
  console.log("search_youtube continuation sends page_token alone ok");
} finally {
  await pagingClient.close();
  api.close();
}
