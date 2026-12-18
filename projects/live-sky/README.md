# 04 · live-sky

Live aircraft from open data, on a map that never stalls.

**Question:** how much less traffic reaches the region when each edge location sends a summary instead of every point?

```mermaid
flowchart LR
  O[OpenSky API<br/>open ADS-B data] --> W[Worker at the edge<br/>groups nearby aircraft]
  W -->|summary| R[Region<br/>DynamoDB history]
  W --> M[Live map]
```

| At the edge | In the region |
|-------------|---------------|
| grouping by area and short-lived state (Durable Objects) | history and the map's backfill |

## Milestones

- [ ] **M0** Pull OpenSky for one area and draw it on a map.
- [ ] **M1** Edge grouping with Durable Objects.
- [ ] **M2** History in DynamoDB (Terraform).
- [ ] **M3** Benchmark: messages and cost with and without edge grouping.

**Stack:** OpenSky, Cloudflare Workers, Durable Objects, DynamoDB, MapLibre.
