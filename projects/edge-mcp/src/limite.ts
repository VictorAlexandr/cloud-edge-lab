import { DurableObject } from "cloudflare:workers";

export const LIMITE = 10;
const JANELA_MS = 60_000;

type Janela = { inicio: number; usadas: number };

export class LimitePorAgente extends DurableObject<Env> {
  consumir() {
    const agora = Date.now();
    let janela = this.ctx.storage.kv.get<Janela>("janela");

    if (!janela || agora - janela.inicio >= JANELA_MS) {
      janela = { inicio: agora, usadas: 0 };
    }

    if (janela.usadas >= LIMITE) {
      const esperar = Math.ceil((janela.inicio + JANELA_MS - agora) / 1000);
      return { permitida: false, restantes: 0, esperar };
    }

    janela.usadas += 1;
    this.ctx.storage.kv.put("janela", janela);
    return { permitida: true, restantes: LIMITE - janela.usadas, esperar: 0 };
  }
}