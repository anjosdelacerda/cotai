/* Lê o corpo JSON da requisição e valida com Zod. Falha vira 400 entrada_invalida. */
import "server-only";
import type { z } from "zod";
import { erros } from "./respostas";

export async function lerCorpo<S extends z.ZodType>(request: Request, esquema: S): Promise<z.infer<S>> {
  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    throw erros.entradaInvalida("O corpo da requisição precisa ser JSON.");
  }

  const resultado = esquema.safeParse(corpo);
  if (!resultado.success) {
    const primeira = resultado.error.issues[0];
    throw erros.entradaInvalida(primeira?.message ?? "Confira os dados enviados.");
  }
  return resultado.data;
}
