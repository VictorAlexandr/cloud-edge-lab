# cloud-edge-lab

> Leia em [português](README.pt-BR.md).

Open projects from my postgrad in **cloud and edge computing**. Every project answers the same question:

**What should run close to the user, and what should stay in the region?**

```mermaid
flowchart LR
  U[Users, agents, open data] --> E[Edge<br/>Cloudflare Workers]
  E -->|only what passed| R[Region<br/>AWS us-east-1]
  E -.->|blocked / rejected| X[stays at the edge]
```

| # | Project | At the edge | In the region | Status |
|---|---------|-------------|---------------|--------|
| 01 | [edge-mcp](projects/edge-mcp) | login, limits, guardrails and logs for AI agent tool calls | database and model | in progress |
| 02 | [data-contracts](projects/data-contracts) | contract check, PII masking and origin stamp for every event | queue, lake (S3 + Iceberg) and rejects | planned |
| 03 | [placement-radar](projects/placement-radar) | latency probes from many edge locations | cost, carbon and the placement call | planned |
| 04 | [live-sky](projects/live-sky) | groups nearby aircraft and sends a summary | history and map | planned |

## Ground rules

- **Open data only.** Wikimedia EventStreams, OpenSky, public carbon-intensity APIs. No private or company data.
- **Free tiers first.** Cloudflare free plan and the AWS free tier. Each project documents what it costs to run.
- **Infrastructure as code.** Wrangler for the edge, Terraform for AWS. Nothing is clicked by hand.
- **Measured, not claimed.** Every project ships with the benchmark that justifies its edge/region split.

## Run it

Open in GitHub Codespaces (the dev container brings Node, Wrangler, Terraform, the AWS CLI and Python), then follow the README inside each project.

## License

[MIT](LICENSE)
