import {
  insufficientScope,
  OAuthResourceServer,
  type AuthorizationServerBinding,
} from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { env } from "cloudflare:workers";
import { z } from "zod";
import { registrar, type Contexto } from "./portoes";
import { buscarResumo, entradaResumo } from "./wikipedia";

export { LimitePorAgente } from "./limite";

type Identidade = { usuario: string };

function criarServidor(contexto: Contexto) {
  const server = new McpServer({ name: "edge-mcp", version: "0.2.0" });

  registrar(server, contexto, {
    nome: "agora",
    descricao: "Devolve a hora atual (UTC) e o datacenter da borda que atendeu a chamada.",
    entrada: z.strictObject({}),
    executar: async () => ({ agora: new Date().toISOString(), colo: contexto.colo }),
  });

  registrar(server, contexto, {
    nome: "resumo",
    descricao: "Busca o resumo de um artigo da Wikipédia pelo título. Devolve o texto e o link da fonte.",
    entrada: entradaResumo,
    executar: (entrada) => buscarResumo(contexto.env, entrada),
  });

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
      return createMcpHandler(() => criarServidor({ agente, colo, env }))(request, env, ctx);
    },
  },
});