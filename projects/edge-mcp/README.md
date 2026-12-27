# 01 · edge-mcp

An MCP (Model Context Protocol) tool server for AI agents that runs at the edge.

**Question:** can the safety layer of an agent system live at the edge, so a blocked call never reaches (or costs) the region?

```mermaid
flowchart LR
  A[AI agents] -->|tool call| W[Worker at the edge<br/>auth · rate limit · guardrail · audit log]
  W -->|allowed| R[Region<br/>database and model]
  W -.->|blocked| L[audit log only]
```

| At the edge | In the region |
|-------------|---------------|
| OAuth login, per-agent rate limit (Durable Objects), input guardrails, audit log | the tools' data and any model call |

## Milestones

- [x] **M0** Hello MCP: one read-only tool on a Worker, called from Claude.
- [ ] **M1** Login and per-agent limits with Durable Objects.
- [ ] **M2** Guardrails (schema and policy checks) and an audit log you can query.
- [ ] **M3** Benchmark: latency and cost of a blocked call at the edge vs. the same check in the region.

## Run it

```bash
npm install
npx wrangler types   # generates the Cloudflare types
npm test             # starts the Worker and calls it over MCP
npx wrangler dev     # http://localhost:8787/mcp
```

The `agora` tool is read-only. It returns the current time (UTC) and the code of the edge data center that answered.

**Stack:** Cloudflare Workers, Durable Objects, MCP, TypeScript.
