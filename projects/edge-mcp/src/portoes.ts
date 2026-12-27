import {
  fromJsonSchema,
  type jsonSchemaValidator,
  type JsonSchemaValidatorResult,
  type McpServer,
} from "@modelcontextprotocol/server";
import { waitUntil } from "cloudflare:workers";
import { z } from "zod";
import { LIMITE } from "./limite";
import { dadoPessoal } from "./politica";

export type Contexto = { agente: string; colo: string; env: Env };

type Ferramenta<Entrada extends z.ZodObject> = {
  nome: string;
  descricao: string;
  entrada: Entrada;
  executar: (entrada: z.output<Entrada>) => Promise<unknown>;
};

type Resultado = {
  decisao: "permitida" | "limite" | "esquema" | "politica" | "falha";
  motivo?: string;
  texto: string;
};

// O SDK só publica o esquema. Quem confere é o portão, para a recusa também gastar o limite e entrar no log.
const semConferir: jsonSchemaValidator = {
  getValidator<T>() {
    return (dado: unknown): JsonSchemaValidatorResult<T> => ({ valid: true, data: dado as T, errorMessage: undefined });
  },
};

async function atravessar<Entrada extends z.ZodObject>(
  ferramenta: Ferramenta<Entrada>,
  argumentos: unknown,
  { agente, env }: Contexto,
): Promise<Resultado> {
  const { permitida, esperar } = await env.LIMITE.getByName(agente).consumir();
  if (!permitida) {
    return {
      decisao: "limite",
      texto: `Limite de ${LIMITE} chamadas por minuto atingido. Tente de novo em ${esperar} s.`,
    };
  }

  const entrada = ferramenta.entrada.safeParse(argumentos ?? {});
  if (!entrada.success) {
    // Só campo e tipo de erro: o valor recusado não pode ir parar no log.
    const motivo = entrada.error.issues.map((i) => `${i.path.join(".") || "entrada"}: ${i.code}`).join(", ");
    return { decisao: "esquema", motivo, texto: `Entrada inválida:\n${z.prettifyError(entrada.error)}` };
  }

  const achado = dadoPessoal(entrada.data);
  if (achado) {
    return {
      decisao: "politica",
      motivo: achado,
      texto: `Entrada recusada: parece conter ${achado}. Retire o dado pessoal e tente de novo.`,
    };
  }

  try {
    return { decisao: "permitida", texto: JSON.stringify(await ferramenta.executar(entrada.data)) };
  } catch (erro) {
    console.error(ferramenta.nome, erro);
    return { decisao: "falha", texto: "A fonte dos dados não respondeu. Tente de novo mais tarde." };
  }
}

async function anotar({ agente, colo, env }: Contexto, ferramenta: string, resultado: Resultado, duracao: number) {
  try {
    await env.LOG.prepare(
      "INSERT INTO chamadas (agente, ferramenta, decisao, motivo, duracao_ms, colo) VALUES (?, ?, ?, ?, ?, ?)",
    )
      .bind(agente, ferramenta, resultado.decisao, resultado.motivo ?? null, duracao, colo)
      .run();
  } catch (erro) {
    console.error("log", erro);
  }
}

// Única porta de entrada: toda ferramenta de leitura é registrada por aqui.
export function registrar<Entrada extends z.ZodObject>(
  server: McpServer,
  contexto: Contexto,
  ferramenta: Ferramenta<Entrada>,
) {
  server.registerTool(
    ferramenta.nome,
    {
      description: ferramenta.descricao,
      inputSchema: fromJsonSchema(z.toJSONSchema(ferramenta.entrada, { io: "input" }) as object, semConferir),
      annotations: { readOnlyHint: true },
    },
    async (argumentos: unknown) => {
      const inicio = Date.now();
      const resultado = await atravessar(ferramenta, argumentos, contexto);
      waitUntil(anotar(contexto, ferramenta.nome, resultado, Date.now() - inicio)); // grava depois de responder
      return { isError: resultado.decisao !== "permitida", content: [{ type: "text", text: resultado.texto }] };
    },
  );
}