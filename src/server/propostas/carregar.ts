import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import { codigoValido } from "@/features/propostas/textos";
import type { PropostaPublica } from "@/features/propostas/types";
import { lerPropostaPublica } from "@/server/repositorios/cotacoes.repositorio";

export const carregarProposta = cache(async (codigo: string): Promise<PropostaPublica | null> => {
  await connection();
  if (!codigoValido(codigo)) return null;
  return lerPropostaPublica(codigo, dataEmSaoPaulo(new Date()));
});
