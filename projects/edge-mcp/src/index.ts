import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";

function criarServidor(colo: string) {
  const server = new McpServer({ name: "edge-mcp", version: "0.1.0" });

  server.registerTool(
    "agora",
    {
      description: "Devolve a hora atual (UTC) e o datacenter da borda que atendeu a chamada.",
      annotations: { readOnlyHint: true },
    },
    async () => ({
      content: [{ type: "text", text: JSON.stringify({ agora: new Date().toISOString(), colo }) }],
    }),
  );

  return server;
}

export default {
  fetch(request, env, ctx) {
    const colo = String(request.cf?.colo ?? "desconhecido");
    return createMcpHandler(() => criarServidor(colo))(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;