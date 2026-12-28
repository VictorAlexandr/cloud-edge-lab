import { dadoPessoal } from "../src/politica";
import { entradaResumo } from "../src/wikipedia";

// O mesmo arquivo roda na borda (Cloudflare) e na região (Vercel): só o lugar muda.
export default {
  async fetch(request: Request): Promise<Response> {
    const entrada = entradaResumo.safeParse(await request.json().catch(() => null));
    if (!entrada.success) return Response.json({ decisao: "esquema" });
    if (dadoPessoal(entrada.data)) return Response.json({ decisao: "politica" });
    return Response.json({ decisao: "permitida" });
  },
};