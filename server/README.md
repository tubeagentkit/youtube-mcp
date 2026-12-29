# YouTube Transcript MCP Server (local)

An MCP server that gives Claude, Cursor, VS Code and other AI apps YouTube tools: transcripts, search, channels, playlists, video details and comments. It runs on your computer over stdio and calls the [GetYouTubeTranscript API](https://getyoutubetranscript.com/docs?utm_source=npm&utm_medium=readme&utm_campaign=youtube-mcp) with your API key.

## Set up

1. Create an API key on your [dashboard](https://getyoutubetranscript.com/dashboard). Plans and credits are on the [pricing page](https://getyoutubetranscript.com/pricing?utm_source=npm&utm_medium=readme&utm_campaign=youtube-mcp).
2. Add this to your app's MCP settings (Node.js 18 or newer):

```json
{
  "mcpServers": {
    "youtube-transcript": {
      "command": "npx",
      "args": ["-y", "@tubeagentkit/youtube-mcp"],
      "env": { "GYT_API_KEY": "sk_live_your_key_here" }
    }
  }
}
```

3. Restart the app and ask: "Get the transcript of this video and list the main points", with a YouTube link.

**No install needed in most apps:** the hosted server at `https://getyoutubetranscript.com/api/mcp` has the same tools and lets you sign in without a key. [Setup for each app](https://github.com/tubeagentkit/youtube-mcp#quick-install).

## Tools

| Tool | What it returns |
|---|---|
| `get_youtube_transcript` | A video's transcript, with timestamps if you want them. Can also make an AI transcript when a video has no captions |
| `get_transcript_job` | The result of a long AI transcript |
| `get_transcript_languages` | The caption languages a video has |
| `search_youtube` | Videos or channels for a search |
| `get_video_details`, `get_video_comments`, `get_video_dislikes`, `get_related_videos` | Facts about one video |
| `list_channel_videos`, `get_channel_latest_videos`, `search_channel_videos`, `list_channel_playlists`, `list_channel_posts` | What a channel has published |
| `get_channel_about`, `get_channel_history`, `get_channel_banner` | Facts about a channel |
| `list_playlist_videos` | The videos in a playlist |
| `get_credits` | Your remaining credits |

## License

MIT
