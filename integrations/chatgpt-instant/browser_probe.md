# Remote browser smoke test

2026-12-28: Cloudflare Browser Rendering content API returned HTTP 200 and rendered a controlled HTML fixture whose inline JavaScript changed the DOM to `RAE_BROWSER_JS_OK`. No local computer or model API was used.

This validates remote rendering through the Cloudflare connector, not browser integration with the custom MCP, persistent sessions, network capture, or billing limits.

Constraints: ChatGPT Instant orchestrates all tasks; no Codex or paid model API; no paid infrastructure activation without approval. Use controlled fixtures first. Authenticate the MCP before adding any browser or execution capability. Never expose raw browser debugging ports, credentials, or unrestricted shell access. Keep captures private and redact sensitive fields.

Next: test browser network events on a controlled fixture, then authenticated MCP access and isolated GitHub Actions execution. Preserve upstream RAE components where practical.
