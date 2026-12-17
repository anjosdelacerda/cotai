"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ErroApi } from "@/services/http";

interface ProvedorConsultasProps {
  children: ReactNode;
}

function deveRepetir(tentativas: number, erro: unknown): boolean {
  if (erro instanceof ErroApi && erro.status !== null && erro.status < 500) return false;
  return tentativas < 2;
}

export default function ProvedorConsultas({ children }: ProvedorConsultasProps) {
  const [cliente] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: deveRepetir, refetchOnWindowFocus: false, staleTime: 30_000 },
          mutations: { retry: false },
        },
      }),
  );
  return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
}
