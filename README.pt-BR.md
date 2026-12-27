# cloud-edge-lab

> Read in [English](README.md).

Projetos abertos da minha pós em **cloud e edge computing**. Todos respondem à mesma pergunta:

**O que deve rodar perto de quem usa, e o que deve ficar na região?**

```mermaid
flowchart LR
  U[Quem usa, agentes, dado aberto] --> E[Borda<br/>Cloudflare Workers]
  E -->|só o que passou| R[Região<br/>AWS us-east-1]
  E -.->|barrado / rejeitado| X[fica na borda]
```

| # | Projeto | Na borda | Na região | Status |
|---|---------|----------|-----------|--------|
| 01 | [edge-mcp](projects/edge-mcp) | login, limite, guardrail e log das chamadas de ferramenta dos agentes | banco e modelo | em andamento |
| 02 | [data-contracts](projects/data-contracts) | contrato, máscara de dado pessoal e carimbo de origem em cada evento | fila, lake (S3 + Iceberg) e rejeitados | planejado |
| 03 | [placement-radar](projects/placement-radar) | sondas de latência em vários pontos da borda | custo, carbono e a escolha de onde rodar | planejado |
| 04 | [live-sky](projects/live-sky) | agrega os aviões por perto e manda um resumo | histórico e mapa | planejado |

## Regras do laboratório

- **Só dado aberto.** Wikimedia EventStreams, OpenSky, APIs públicas de intensidade de carbono. Nada privado, nada de empresa.
- **Plano grátis primeiro.** Plano grátis da Cloudflare e o free tier da AWS. Cada projeto documenta quanto custa rodar.
- **Infra como código.** Wrangler pra borda, Terraform pra AWS. Nada é clicado na mão.
- **Medido, não prometido.** Cada projeto vem com o benchmark que justifica a divisão entre borda e região.

## Como rodar

Abra no GitHub Codespaces (o dev container já traz Node, Wrangler, Terraform, AWS CLI e Python) e siga o README de cada projeto.

## Licença

[MIT](LICENSE)
