# Instant orchestration architecture

Verified: ChatGPT calls the synthetic MCP; authenticated Cloudflare connector renders HTML and executes a Playwright network fixture; GitHub connector commits code and reads successful Actions logs. HAR privacy fixture passed in run 52212288320.

## Decision
Use the existing authenticated Cloudflare connector for browser experiments rather than putting an account API token into the public diagnostic Worker. Use GitHub Actions for finite code validation. No new paid service or model API. The public diagnostic MCP remains synthetic only.

## Browser boundary
A future authenticated MCP must enforce per-user authorization, a bounded authorized target list, short sessions and explicit close, no raw CDP or unrestricted shell, no credentials in tool results, no persistent personal profile. Test authorization rejection before enabling real browser operations. Do not store real captures in this public fork.

## Next milestone
Demonstrate an end-to-end client generation and test on a controlled fixture using existing connectors. Then decide whether a separate browser MCP is necessary; authentication and session persistence remain unverified. No claim of unlimited connector or Browser Run usage.
