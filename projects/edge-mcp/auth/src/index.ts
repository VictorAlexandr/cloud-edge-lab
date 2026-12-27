import {
  AuthorizationError,
  authorizationErrorRedirect,
  CimdFetchError,
  OAuthAuthorizationServer,
} from "@cloudflare/workers-oauth-provider";
import { env, WorkerEntrypoint } from "cloudflare:workers";
import { buscarUsuario, urlDeLogin } from "./github";
import { paginaDeConsentimento } from "./pagina";

const servidor = new OAuthAuthorizationServer<Env>({
  issuer: env.ISSUER,
  resources: [env.MCP_SERVER_URL],
  scopesSupported: ["mcp:read", "offline_access"],
  clientIdMetadataDocumentEnabled: true,
});

function redirecionar(headers: Headers, destino: string) {
  headers.set("Location", destino);
  return new Response(null, { status: 302, headers });
}

// 1. O Claude manda a pessoa para cá: mostra quem está pedindo acesso.
async function pedirConsentimento(request: Request, env: Env) {
  const oauth = servidor.getOAuthApi(env);
  const pedido = await oauth.parseAuthRequest(request);
  const detalhes = await oauth.describeConsent(pedido);
  const { handle, headers } = await oauth.beginConsent(pedido);
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(paginaDeConsentimento(detalhes, handle), { headers });
}

// 2. A pessoa autorizou: só agora vai para o GitHub provar quem é.
async function irParaGithub(request: Request, env: Env) {
  const oauth = servidor.getOAuthApi(env);
  const form = await request.formData();
  const handle = String(form.get("handle"));
  if (form.get("decisao") !== "aprovar") {
    const negado = await oauth.denyConsent(request, handle);
    return new Response(null, { status: 302, headers: negado.headers });
  }

  const aprovado = await oauth.approveConsent(request, handle);
  const verifier = crypto.randomUUID() + crypto.randomUUID();
  const { state, headers } = await oauth.beginUpstream(aprovado.request, {
    data: { verifier },
    headers: aprovado.headers,
  });
  return redirecionar(headers, await urlDeLogin(env, state, verifier));
}

// 3. O GitHub devolveu a pessoa: confere quem é e emite o acesso.
async function concluir(request: Request, env: Env) {
  const oauth = servidor.getOAuthApi(env);
  const { request: pedido, data, headers } = await oauth.finishUpstream<{ verifier: string }>(request);
  const code = new URL(request.url).searchParams.get("code");
  if (!code) return redirecionar(headers, authorizationErrorRedirect(pedido, "access_denied"));

  const usuario = await buscarUsuario(env, code, data.verifier);
  if (String(usuario.id) !== env.GITHUB_ID_PERMITIDO) {
    return redirecionar(headers, authorizationErrorRedirect(pedido, "access_denied"));
  }

  const { redirectTo } = await oauth.completeAuthorization({
    request: pedido,
    userId: String(usuario.id),
    metadata: {},
    scope: pedido.scope,
    props: { usuario: usuario.login },
  });
  return redirecionar(headers, redirectTo);
}

export default class EdgeAuth extends WorkerEntrypoint<Env> {
  async fetch(request: Request) {
    const rota = `${request.method} ${new URL(request.url).pathname}`;
    try {
      if (rota === "GET /authorize") return await pedirConsentimento(request, this.env);
      if (rota === "POST /authorize") return await irParaGithub(request, this.env);
      if (rota === "GET /callback") return await concluir(request, this.env);
      return await servidor.fetch(request, this.env, this.ctx);
    } catch (erro) {
      if (erro instanceof AuthorizationError && erro.redirectTo) return Response.redirect(erro.redirectTo, 302);
      if (erro instanceof AuthorizationError || erro instanceof CimdFetchError) {
        return new Response("Pedido de login inválido ou expirado. Comece de novo pelo Claude.", { status: 400 });
      }
      throw erro;
    }
  }

  // O edge-mcp chama por Service Binding, sem passar pela internet.
  validateToken(resource: string, token: string) {
    return servidor.validateToken(resource, token, this.env);
  }
}