"use client";

import { useEffect, useState } from "react";

const INTERVALO_MS = 60_000;

export function useAgora(): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const relogio = setInterval(() => setAgora(Date.now()), INTERVALO_MS);
    return () => clearInterval(relogio);
  }, []);
  return agora;
}
