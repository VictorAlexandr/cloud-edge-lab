# 03 · placement-radar

Measures the edge and recommends where each workload should run: fastest, cheapest or cleanest.

**Question:** does the best region change with the criterion, and by how much?

```mermaid
flowchart LR
  P[Probes on many edge locations] -->|latency| A[Analysis]
  C[Public carbon-intensity API] --> A
  PL[Public cloud price lists] --> A
  A --> D[Placement call per workload]
```

| At the edge | In the region |
|-------------|---------------|
| scheduled latency probes (Cron Triggers) | cost and carbon model, the recommendation and the open dataset |

## Milestones

- [ ] **M0** Probes on a schedule, results stored.
- [ ] **M1** Carbon and price data joined to latency.
- [ ] **M2** Recommendation per criterion, with a small report.
- [ ] **M3** Publish the measurements as an open dataset.

**Stack:** Cloudflare Workers, Cron Triggers, carbon-intensity API, Python, Terraform.
