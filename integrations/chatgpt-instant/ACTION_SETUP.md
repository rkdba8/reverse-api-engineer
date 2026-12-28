# Action Belgique MCP — connection and verification

Endpoint: `https://action-be-mcp.abkdr.workers.dev/mcp`

## Deployed status (2026-12-28)
- Worker `action-be-mcp` deployed, workers.dev enabled, browser binding `BROWSER` available.
- Four tools implemented: `list_promotions`, `list_new_products`, `get_product`, `search_products`.
- Search is **limited** to the first public page of promotions and new arrivals, not Action's entire catalogue.
- Cloudflare Browser Run returned **HTTP 429 with Retry-After 75483 seconds** during external browser verification; end-to-end live tool execution has **not** passed.
- GitHub Actions smoke workflow passed static/contract tests for these four tools.
- **No MCP_TOKEN secret is installed.** The server must reject all external calls with 401 until a valid bearer token exists. A temporary development placeholder was explicitly deleted.

## Secure activation (required)
1. In Cloudflare, open Workers & Pages → `action-be-mcp` → Settings → Variables and Secrets.
2. Add a **Secret**, name `MCP_TOKEN`, value a new cryptographically random secret at least 32 bytes long, and deploy/apply. Do not put it into GitHub, a chat message or a URL.
3. In ChatGPT Plugins, add the endpoint above and configure Bearer token authentication with this value **if your account's custom MCP flow supports it**. If only OAuth/no authentication is available, **do not use no-auth**: the server requires an OAuth adaptation first.
4. Test initialize, tools/list, and list_new_products. Use a low-frequency call and respect any 429 responses.

## Safety and cost
- No arbitrary target URLs: get_product requires an official French-Belgian Action product URL.
- Page range limited to 1–3, max 40 result cards per catalog call, no credentials or user account automation.
- Browser calls consume Cloudflare Browser Run resources, subject to daily quotas and potential billing.
- Server is not an official Action product, not an unrestricted scraping tool, and not the original Reverse API Engineer engine.
