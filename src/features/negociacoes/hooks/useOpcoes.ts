"use client";

import { useQuery } from "@tanstack/react-query";
import type { ErroApi } from "@/services/http";
import { opcoesService } from "@/services/opcoes.service";
import type { Opcoes } from "../types";

export function useOpcoes() {
  return useQuery<Opcoes, ErroApi>({ queryKey: ["opcoes"], queryFn: opcoesService.carregar, staleTime: 10 * 60 * 1000 });
}
