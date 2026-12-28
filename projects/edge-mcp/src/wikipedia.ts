import { z } from "zod";

export const entradaResumo = z.strictObject({
  titulo: z.string().trim().min(1).max(200).describe("Título do artigo, por exemplo: Santos Dumont"),
  idioma: z.enum(["pt", "en", "es"]).default("pt").describe("Idioma da Wikipédia"),
});

type Pagina = { title: string; extract: string; content_urls: { desktop: { page: string } } };

export async function buscarResumo(env: Env, { titulo, idioma }: z.output<typeof entradaResumo>) {
  const base = env.WIKIPEDIA_URL.replace("{idioma}", idioma);
  const resposta = await fetch(`${base}/api/rest_v1/page/summary/${encodeURIComponent(titulo)}`, {
    headers: { "user-agent": "mcp-server/0.2" },
    signal: AbortSignal.timeout(5000),
  });
  if (resposta.status === 404) return { encontrado: false, titulo, idioma };
  if (!resposta.ok) throw new Error(`A Wikipédia respondeu ${resposta.status}`);

  const pagina = await resposta.json<Pagina>();
  return { titulo: pagina.title, resumo: pagina.extract, fonte: pagina.content_urls.desktop.page };
}