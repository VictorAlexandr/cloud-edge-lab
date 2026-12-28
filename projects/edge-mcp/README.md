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
- [x] **M1** Login and per-agent limits with Durable Objects.
- [x] **M2** Guardrails (schema and policy checks) and an audit log you can query.
- [ ] **M3** Benchmark: latency and cost of a blocked call at the edge vs. the same check in the region.

## How a call gets in

1. An agent calls `/mcp` without a token and gets a `401` that points to `edge-auth`, a second Worker in [auth/](auth).
2. `edge-auth` shows who is asking for access, sends the user to GitHub and issues a token only to the allowed account.
3. `edge-mcp` checks the token with `edge-auth` over a Service Binding, inside Cloudflare's network.
4. One Durable Object per user and client allows 10 tool calls per minute. The next call gets the reason and how long to wait.
5. The schema gate checks the shape of the input, and the policy gate refuses personal data (e-mail or CPF, the Brazilian taxpayer id). A refused call never reaches the data source.
6. Every decision goes to a D1 table after the answer is sent: who, which tool, decision, reason, duration and data center. The input text is never stored.

## Tools

Both are read-only and go through the same gates in [src/portoes.ts](src/portoes.ts).

| Tool | Input | Returns |
|------|-------|---------|
| `agora` | none | current time (UTC) and the code of the edge data center that answered |
| `resumo` | `titulo`, `idioma` (`pt`, `en` or `es`) | summary of a Wikipedia article, with the source link |

## Ask the log

```bash
npx wrangler d1 execute LOG --remote --command \
  "SELECT decisao, motivo, COUNT(*) AS total FROM chamadas GROUP BY decisao, motivo ORDER BY total DESC"
```

## Run it

```bash
npm install
npx wrangler types   # generates the Cloudflare types for each Worker
npx wrangler types -c auth/wrangler.jsonc auth/worker-configuration.d.ts
npm test             # full login, limit, gates and log, with a fake GitHub and a fake Wikipedia
```

To deploy your own copy:

1. Change the URLs in both `wrangler.jsonc` files, and set `GITHUB_ID_PERMITIDO` to your GitHub user id. Remove the KV `id` and the D1 `database_id` so Wrangler creates new ones.
2. Create a GitHub OAuth app with `<your edge-auth URL>/callback` as the callback URL.
3. Store `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` with `npx wrangler secret put <name> -c auth/wrangler.jsonc`.
4. Deploy `edge-auth` first with `npx wrangler deploy -c auth/wrangler.jsonc`, then `edge-mcp` with `npx wrangler deploy`.
5. Create the log table with `npx wrangler d1 migrations apply LOG --remote`.

**Stack:** Cloudflare Workers, Durable Objects, D1, KV, OAuth, MCP, TypeScript.
