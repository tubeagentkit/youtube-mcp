// Keyless CI smoke test: starts index.js over stdio as a real MCP client,
// completes MCP initialization, lists tools, and verifies all expected tools.
// Run: npm run smoke --prefix server

import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const EXPECTED_TOOLS = [
  "get_channel_about",
  "get_channel_banner",
  "get_channel_history",
  "get_channel_latest_videos",
  "get_credits",
  "get_related_videos",
  "get_transcript_job",
  "get_transcript_languages",
  "get_video_comments",
  "get_video_details",
  "get_video_dislikes",
  "get_youtube_transcript",
  "list_channel_playlists",
  "list_channel_posts",
  "list_channel_videos",
  "list_playlist_videos",
  "search_channel_videos",
  "search_youtube",
];

const TIMEOUT_MS = 15_000;
const serverPath = fileURLToPath(new URL("./index.js", import.meta.url));

const env = { ...process.env };
delete env.GYT_API_KEY;

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [serverPath],
  env,
});

const client = new Client({ name: "youtube-mcp-smoke-test", version: "1.0.0" });

let timer;
const timeoutPromise = new Promise((_, reject) => {
  timer = setTimeout(() => {
    reject(new Error(`MCP smoke test timed out after ${TIMEOUT_MS}ms`));
  }, TIMEOUT_MS);
});

try {
  await Promise.race([
    (async () => {
      await client.connect(transport);
      const { tools } = await client.listTools();

      assert.ok(Array.isArray(tools), "tools/list response must include a tools array");

      const names = tools.map((t) => t.name);
      for (const tool of tools) {
        assert.equal(typeof tool.name, "string", "Every tool must have a string name");
        assert.ok(tool.name.length > 0, "Every tool must have a non-empty name");
        assert.equal(typeof tool.description, "string", `Tool ${tool.name} must have a string description`);
        assert.ok(tool.description.length > 0, `Tool ${tool.name} must have a non-empty description`);
      }

      const uniqueNames = new Set(names);
      assert.equal(uniqueNames.size, names.length, "Duplicate tool registration detected");

      const expectedSet = new Set(EXPECTED_TOOLS);
      const missing = EXPECTED_TOOLS.filter((name) => !uniqueNames.has(name));
      const unexpected = names.filter((name) => !expectedSet.has(name));

      assert.deepEqual(
        { missing, unexpected },
        { missing: [], unexpected: [] },
        `Tool mismatch: missing=[${missing.join(", ")}], unexpected=[${unexpected.join(", ")}]`
      );

      console.log(`Smoke test passed: ${names.length} tools verified over stdio MCP.`);
    })(),
    timeoutPromise,
  ]);
} finally {
  clearTimeout(timer);
  await client.close().catch(() => {});
  await transport.close().catch(() => {});
}
