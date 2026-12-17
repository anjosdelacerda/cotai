"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ErroApi } from "@/services/http";
import { sessaoService } from "@/services/sessao.service";
import type { DadosEntrar, RespostaEntrar } from "../types";

/** Entra e troca a página inteira pelo destino (o painel é montado do zero, já com a sessão). */
export function useEntrar() {
  const clienteConsultas = useQueryClient();

  return useMutation<RespostaEntrar, ErroApi, DadosEntrar>({
    mutationFn: sessaoService.entrar,
    onSuccess: ({ destino }) => {
      clienteConsultas.clear();
      window.location.replace(destino);
    },
  });
}
