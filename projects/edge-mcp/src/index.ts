import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { LIMITE } from "./limite";

export { LimitePorAgente } from "./limite";

function criarServidor(colo: string, agente: string, env: Env) {
  const server = new McpServer({ name: "edge-mcp", version: "0.1.0" });

  server.registerTool(
    "agora",
    {
      description: "Devolve a hora atual (UTC) e o datacenter da borda que atendeu a chamada.",
      annotations: { readOnlyHint: true },
    },
    async () => {
      const { permitida, esperar } = await env.LIMITE.getByName(agente).consumir();
      if (!permitida) {
        const aviso = `Limite de ${LIMITE} chamadas por minuto atingido. Tente de novo em ${esperar} s.`;
        return { isError: true, content: [{ type: "text", text: aviso }] };
      }

      return {
        content: [{ type: "text", text: JSON.stringify({ agora: new Date().toISOString(), colo }) }],
      };
    },
  );

  return server;
}

export default {
  fetch(request, env, ctx) {
    const colo = String(request.cf?.colo ?? "desconhecido");
    const agente = request.headers.get("x-agente") ?? "anonimo"; // provisório: vira o login
    return createMcpHandler(() => criarServidor(colo, agente, env))(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;