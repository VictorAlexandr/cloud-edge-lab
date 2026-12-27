import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { createTestHarness } from "wrangler";

const AUTH = "http://localhost:9001";
export const MCP = "http://localhost:9002/mcp";
const RETORNO = "http://localhost:9003/callback";
export const PERMITIDO = 1;

// GitHub de mentira: o "code" do login é o próprio id de quem entrou.
const github = createServer(async (req, res) => {
  let corpo = "";
  for await (const parte of req) corpo += parte;
  const resposta = req.url === "/user"
    ? { id: Number(req.headers.authorization.split("-")[1]), login: "pessoa" }
    : { access_token: `token-${new URLSearchParams(corpo).get("code")}` };
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(resposta));
});

let servidor;

export async function ligar() {
  await new Promise((pronto) => github.listen(0, "127.0.0.1", pronto));
  const GITHUB = `http://127.0.0.1:${github.address().port}`;
  servidor = createTestHarness({
    workers: [
      { configPath: "wrangler.jsonc", vars: { AUTH_SERVER_URL: AUTH, MCP_SERVER_URL: MCP } },
      {
        configPath: "auth/wrangler.jsonc",
        vars: {
          ISSUER: AUTH,
          MCP_SERVER_URL: MCP,
          GITHUB_ID_PERMITIDO: String(PERMITIDO),
          GITHUB_URL: GITHUB,
          GITHUB_API_URL: GITHUB,
        },
        secrets: { GITHUB_CLIENT_ID: "teste", GITHUB_CLIENT_SECRET: "teste" },
      },
    ],
  });
  await servidor.listen();

  const { OAUTH_KV } = await auth().getEnv();
  for (const clientId of ["claude", "outro"]) {
    const cliente = { clientId, redirectUris: [RETORNO], clientName: clientId, tokenEndpointAuthMethod: "none" };
    await OAUTH_KV.put(`client:${clientId}`, JSON.stringify(cliente));
  }
}

export async function desligar() {
  await servidor.close();
  github.close();
}

const auth = () => servidor.getWorker("edge-auth");
const cookies = (resposta) => resposta.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

// Faz o login inteiro e devolve a resposta final do edge-auth ao cliente.
export async function entrar({ clientId = "claude", pessoa = PERMITIDO } = {}) {
  const verifier = randomUUID() + randomUUID();
  const pedido = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: RETORNO,
    scope: "mcp:read",
    state: "estado",
    resource: MCP,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  const pagina = await auth().fetch(`${AUTH}/authorize?${pedido}`);
  const html = await pagina.text();
  const handle = html.match(/name="handle" value="([^"]+)"/)[1];

  const ida = await auth().fetch(`${AUTH}/authorize`, {
    method: "POST",
    headers: { cookie: cookies(pagina), origin: AUTH },
    body: new URLSearchParams({ handle, decisao: "aprovar" }),
    redirect: "manual",
  });
  const state = new URL(ida.headers.get("location")).searchParams.get("state");

  const volta = await auth().fetch(`${AUTH}/callback?${new URLSearchParams({ code: pessoa, state })}`, {
    headers: { cookie: cookies(ida) },
    redirect: "manual",
  });
  return { retorno: new URL(volta.headers.get("location")).searchParams, verifier, clientId };
}

export async function obterToken(opcoes) {
  const { retorno, verifier, clientId } = await entrar(opcoes);
  const resposta = await auth().fetch(`${AUTH}/oauth/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      code: retorno.get("code"),
      redirect_uri: RETORNO,
      code_verifier: verifier,
      resource: MCP,
    }),
  });
  return (await resposta.json()).access_token;
}

export function chamarMcp(method, params = {}, token) {
  return servidor.getWorker("edge-mcp").fetch(MCP, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
}
