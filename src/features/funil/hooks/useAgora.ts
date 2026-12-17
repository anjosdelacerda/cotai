"use client";

import { useEffect, useState } from "react";

/** A cada minuto: bom para "há 3 horas" e para saber se a cotação venceu, sem recarregar. */
const INTERVALO_MS = 60_000;

/** O instante atual (ms), atualizado a cada minuto. */
export function useAgora(): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const relogio = setInterval(() => setAgora(Date.now()), INTERVALO_MS);
    return () => clearInterval(relogio);
  }, []);
  return agora;
}
