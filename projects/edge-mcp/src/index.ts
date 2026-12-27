import {
  insufficientScope,
  OAuthResourceServer,
  type AuthorizationServerBinding,
} from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { env } from "cloudflare:workers";
import { LIMITE } from "./limite";

export { LimitePorAgente } from "./limite";

type Identidade = { usuario: string };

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

export default new OAuthResourceServer<Env, Identidade>({
  resourceMetadata: {
    resource: env.MCP_SERVER_URL,
    authorization_servers: [env.AUTH_SERVER_URL],
  },
  requiredScopes: ["mcp:read"],
  validateToken: (env) => (env.AUTH_SERVER as unknown as AuthorizationServerBinding<Identidade>).validateToken,
  handler: {
    fetch(request, env, ctx) {
      if (!ctx.auth.scope.includes("mcp:read")) return insufficientScope(ctx.auth, ["mcp:read"]);

      const colo = String(request.cf?.colo ?? "desconhecido");
      const agente = `${ctx.props.usuario}:${ctx.auth.clientId}`;
      return createMcpHandler(() => criarServidor(colo, agente, env))(request, env, ctx);
    },
  },
});