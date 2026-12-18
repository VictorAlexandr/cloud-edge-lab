# 02 · data-contracts

Every event goes through a data contract at the edge before it lands in the lake.

**Question:** what changes when bad data is stopped at the edge instead of being cleaned after it lands?

```mermaid
flowchart LR
  S[Wikimedia EventStreams<br/>open, live] --> W[Worker at the edge<br/>contract · PII mask · origin stamp]
  W -->|valid| Q[SQS] --> L[S3 + Iceberg lake]
  W -.->|invalid, with reason| D[rejects queue]
```

| At the edge | In the region |
|-------------|---------------|
| JSON Schema contract, PII masking, origin and lineage stamp | queue, lake tables and the rejects queue |

## Milestones

- [ ] **M0** Read the public stream and validate against one contract.
- [ ] **M1** Masking and lineage stamp; rejects carry a reason.
- [ ] **M2** Terraform for SQS, S3 and Iceberg tables in us-east-1.
- [ ] **M3** Benchmark: bytes and cost saved by rejecting at the edge.

**Stack:** Cloudflare Workers, JSON Schema, AWS SQS, S3 + Iceberg, Terraform.
