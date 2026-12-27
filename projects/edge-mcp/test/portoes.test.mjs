import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { chamarMcp, desligar, lerLog, ligar, obterToken, visitas } from "./ambiente.mjs";

before(ligar);
after(desligar);
beforeEach(() => visitas.splice(0));

async function resumo(token, argumentos) {
  const resposta = await chamarMcp("tools/call", { name: "resumo", arguments: argumentos }, token);
  const linha = (await resposta.text()).split("\n").find((l) => l.startsWith("data: "));
  const { isError, content } = JSON.parse(linha.slice(6)).result;
  return { barrada: isError, texto: content[0].text };
}

test("resumo devolve o texto com a fonte e usa português por padrão", async () => {
  const { barrada, texto } = await resumo(await obterToken({ clientId: "leitor" }), { titulo: "Santos Dumont" });
  assert.equal(barrada, false);
  assert.deepEqual(JSON.parse(texto), { titulo: "Santos Dumont", resumo: "Texto.", fonte: "https://exemplo.org" });
  assert.deepEqual(visitas, ["/pt/api/rest_v1/page/summary/Santos%20Dumont"]);
});

test("entrada fora do esquema morre na borda", async () => {
  const token = await obterToken({ clientId: "leitor" });
  for (const entrada of [{}, { titulo: "x".repeat(201) }, { titulo: "Lua", idioma: "xx" }, { titulo: "Lua", extra: 1 }]) {
    const { barrada, texto } = await resumo(token, entrada);
    assert.ok(barrada);
    assert.match(texto, /Entrada inválida/);
  }
  assert.deepEqual(visitas, []);
});

test("dado pessoal morre na borda, mas número comum passa", async () => {
  const token = await obterToken({ clientId: "claude" });
  for (const titulo of ["ana@exemplo.com", "CPF 529.982.247-25", "52998224725", "５２９９８２２４７２５"]) {
    const { barrada, texto } = await resumo(token, { titulo });
    assert.ok(barrada, titulo);
    assert.match(texto, /parece conter/);
  }
  assert.deepEqual(visitas, []);

  assert.equal((await resumo(token, { titulo: "12345678901" })).barrada, false);
  assert.equal(visitas.length, 1);
});

test("cada decisão vai para o log, sem o texto enviado", async () => {
  const token = await obterToken({ clientId: "auditado" });
  await resumo(token, { titulo: "Lua" });
  await resumo(token, { titulo: "Lua", idioma: "xx" });
  await resumo(token, { titulo: "segredo@exemplo.com" });
  await resumo(token, { titulo: "Quebrado" });
  await Promise.all(Array.from({ length: 7 }, () => resumo(token, { titulo: "Lua" })));

  const linhas = await lerLog("auditado", 11);
  const contar = (decisao) => linhas.filter((l) => l.decisao === decisao).length;
  assert.deepEqual(
    { permitida: contar("permitida"), esquema: contar("esquema"), politica: contar("politica"), falha: contar("falha"), limite: contar("limite") },
    { permitida: 7, esquema: 1, politica: 1, falha: 1, limite: 1 },
  );
  assert.equal(linhas.find((l) => l.decisao === "politica").motivo, "e-mail");
  assert.equal(linhas.find((l) => l.decisao === "esquema").motivo, "idioma: invalid_value");
  assert.ok(!JSON.stringify(linhas).includes("segredo"));
});