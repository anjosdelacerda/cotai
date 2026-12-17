"use client";

import { useState } from "react";
import type { ResultadoCotacao } from "../types";

export function useUltimoResultado(atual: ResultadoCotacao | undefined) {
  const [ultimoBom, setUltimoBom] = useState<ResultadoCotacao | undefined>(undefined);
  if (atual && atual.status !== "erro" && atual !== ultimoBom) setUltimoBom(atual);
  return ultimoBom;
}
