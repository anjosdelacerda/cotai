"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { atualizarListas } from "@/features/negociacoes/hooks/chaves";
import type { ErroApi } from "@/services/http";
import { propostasService } from "@/services/propostas.service";
import type { EnvioRegistrado } from "../types";

export function useRegistrarEnvio() {
  const clienteConsultas = useQueryClient();
  return useMutation<EnvioRegistrado, ErroApi, string>({
    mutationFn: propostasService.registrarEnvio,
    onSuccess: () => atualizarListas(clienteConsultas),
  });
}
