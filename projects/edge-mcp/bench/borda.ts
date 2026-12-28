import checar from "./checar";
export { LimitePorAgente } from "../src/limite";

// Em /limite, a chamada passa antes pelo Durable Object, como no edge-mcp. Fora dele, só a checagem.
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/limite") await env.LIMITE.getByName("bench").consumir();
    return checar.fetch(request);
  },
} satisfies ExportedHandler<Pick<Env, "LIMITE">>;