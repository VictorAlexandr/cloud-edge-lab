import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { unstable_startWorker } from "wrangler";

let worker;

before(async () => {
  worker = await unstable_startWorker({
    config: "wrangler.jsonc",
    dev: { server: { port: 0 }, inspector: false, logLevel: "error", persist: false },
  });
});

after(() => worker.dispose());

async function chamar(method, params = {}, agente = "teste") {
  const resposta = await worker.fetch("http://localhost/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "x-agente": agente,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const linha = (await resposta.text()).split("\n").find((l) => l.startsWith("data: "));
  return JSON.parse(linha.slice(6)).result;
}

test("lista só a ferramenta agora, marcada como leitura", async () => {
  const { tools } = await chamar("tools/list");
  assert.deepEqual(tools.map((t) => t.name), ["agora"]);
  assert.equal(tools[0].annotations.readOnlyHint, true);
});

test("agora devolve a hora certa e o colo", async () => {
  const { content } = await chamar("tools/call", { name: "agora", arguments: {} });
  const dado = JSON.parse(content[0].text);
  assert.ok(Math.abs(Date.now() - Date.parse(dado.agora)) < 5000);
  assert.match(dado.colo, /^[A-Z]{3}$/);
});

test("barra a 11ª chamada do agente e deixa os outros passarem", async () => {
  const usar = (agente) => chamar("tools/call", { name: "agora", arguments: {} }, agente);

  const respostas = await Promise.all(Array.from({ length: 12 }, () => usar("apressado")));
  const barradas = respostas.filter((r) => r.isError);
  assert.equal(barradas.length, 2);
  assert.match(barradas[0].content[0].text, /Limite de 10 chamadas por minuto/);

  const outro = await usar("tranquilo");
  assert.ok(!outro.isError);
});