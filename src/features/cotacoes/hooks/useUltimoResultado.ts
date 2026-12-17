"use client";

import { useState } from "react";
import type { ResultadoCotacao } from "../types";

/**
 * Guarda o último resultado que tinha planos ou motivo (ok ou fora da tabela).
 * Quando o cálculo novo dá erro (ex.: adicionais que não podem ir juntos), os cartões continuam
 * na tela para a pessoa conseguir desmarcar.
 */
export function useUltimoResultado(atual: ResultadoCotacao | undefined) {
  const [ultimoBom, setUltimoBom] = useState<ResultadoCotacao | undefined>(undefined);
  if (atual && atual.status !== "erro" && atual !== ultimoBom) setUltimoBom(atual);
  return ultimoBom;
}
