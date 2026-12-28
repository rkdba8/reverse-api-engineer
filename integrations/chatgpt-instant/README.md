# ChatGPT Instant integration (experimental)

Goal: reuse RAE's capture and engineering workflow without invoking a model SDK, Codex, or a paid AI API. ChatGPT is the interactive agent, not a programmatic model endpoint.

## Phase 1: read-only capture handoff

Use RAE's manual capture mode on a site you own or are authorized to inspect. Export a reviewed HAR, then run the local summary tool in this directory. It emits only aggregate HTTP method/status/content-type counts; it does not export URLs, headers, cookies, query parameters, bodies or credentials. Share the output in ChatGPT and provide separately reviewed API documentation or examples as needed.

## Phase 2: MCP compatibility experiment

Expose a read-only summary of a synthetic capture using an authenticated remote MCP endpoint. Verify that ChatGPT Instant can discover and call it before adding any browser integration. Keep the browser and workspace local, isolated and explicitly authorized. Never expose a raw debugging port, arbitrary shell, personal browser profile or credentials. Respect site access controls and use approved APIs when access is denied.

## Status

Experimental branch. No remote service deployed, no model SDK invoked, no production integration or quota guarantee. Existing RAE code is unchanged.
