import type { ConsentDescription } from "@cloudflare/workers-oauth-provider";

const limpar = (texto: string) => texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function paginaDeConsentimento(pedido: ConsentDescription, handle: string) {
  const nome = limpar(pedido.clientName);
  const origem = pedido.clientDomain
    ? `Publicado por <strong>${limpar(pedido.clientDomain)}</strong>.`
    : "Este aplicativo não tem domínio verificado.";
  const local = pedido.redirectIsLoopback
    ? "<p><strong>O acesso vai para um programa no seu computador.</strong> Continue só se foi você quem começou este login.</p>"
    : "";

  return `<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Autorizar ${nome}</title>
<style>
  body { font: 15px/1.6 system-ui, sans-serif; max-width: 420px; margin: 15vh auto; padding: 0 24px; color: #1a1a1a; }
  h1 { font-size: 20px; line-height: 1.3; }
  button { font: inherit; padding: 8px 16px; border: 1px solid #d0d0d0; border-radius: 6px; background: #fff; cursor: pointer; }
  button[value=aprovar] { background: #c41cff; border-color: #c41cff; color: #fff; }
</style>
<h1>${nome} quer usar as ferramentas do edge-mcp</h1>
<p>${origem} O acesso será enviado para <strong>${limpar(pedido.redirectHost)}</strong>.</p>
<p>Permissões: ${limpar(pedido.scope.join(", "))}</p>
${local}
<form method="post" action="/authorize">
  <input type="hidden" name="handle" value="${limpar(handle)}">
  <button name="decisao" value="aprovar">Autorizar com GitHub</button>
  <button name="decisao" value="negar">Negar</button>
</form>
</html>`;
}