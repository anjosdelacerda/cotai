"use client";

import { useQuery } from "@tanstack/react-query";
import { CHAVE_DO_INICIO } from "@/features/negociacoes/hooks/chaves";
import type { ErroApi } from "@/services/http";
import { inicioService } from "@/services/inicio.service";
import type { ResumoInicio } from "../types";

export function useInicio() {
  return useQuery<ResumoInicio, ErroApi>({ queryKey: CHAVE_DO_INICIO, queryFn: inicioService.resumo });
}
