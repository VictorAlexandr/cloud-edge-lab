import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chamarMcp, desligar, entrar, ligar, obterToken } from "./ambiente.mjs";

before(ligar);
after(desligar);

async function resultado(method, params, token) {
  const texto = await (await chamarMcp(method, params, token)).text();
  return JSON.parse(texto.split("\n").find((l) => l.startsWith("data: ")).slice(6)).result;
}

const agora = (token) => resultado("tools/call", { name: "agora", arguments: {} }, token);

test("sem token ou com token falso, responde 401 e aponta o login", async () => {
  for (const token of [undefined, "inventado"]) {
    const resposta = await chamarMcp("tools/list", {}, token);
    assert.equal(resposta.status, 401);
    assert.match(resposta.headers.get("www-authenticate"), /resource_metadata=/);
  }
});

test("quem não é o dono entra no GitHub, mas não recebe acesso", async () => {
  const { retorno } = await entrar({ pessoa: 2 });
  assert.equal(retorno.get("error"), "access_denied");
  assert.equal(retorno.get("code"), null);
});

test("com login, lista as duas ferramentas, só de leitura, com o esquema", async () => {
  const { tools } = await resultado("tools/list", {}, await obterToken());
  assert.deepEqual(tools.map((t) => t.name), ["agora", "resumo"]);
  assert.ok(tools.every((t) => t.annotations.readOnlyHint));
  assert.deepEqual(tools[1].inputSchema.properties.idioma.enum, ["pt", "en", "es"]);
  assert.deepEqual(tools[1].inputSchema.required, ["titulo"]);
});

test("agora devolve a hora certa e o colo", async () => {
  const { content } = await agora(await obterToken({ clientId: "outro" }));
  const dado = JSON.parse(content[0].text);
  assert.ok(Math.abs(Date.now() - Date.parse(dado.agora)) < 5000);
  assert.match(dado.colo, /^[A-Z]{3}$/);
});

test("barra a 11ª chamada do agente, mesmo com login novo, e deixa o outro passar", async () => {
  const token = await obterToken();
  const respostas = await Promise.all(Array.from({ length: 12 }, () => agora(token)));
  const barradas = respostas.filter((r) => r.isError);
  assert.equal(barradas.length, 2);
  assert.match(barradas[0].content[0].text, /Limite de 10 chamadas por minuto/);

  assert.ok((await agora(await obterToken())).isError);
  assert.ok(!(await agora(await obterToken({ clientId: "outro" }))).isError);
});