"use client";

import { useState } from "react";
import type { z } from "zod";
import { errosPorCampo } from "../esquemas";
import type { RecursoDeConfiguracao } from "../types";
import { useGravar } from "./useCadastro";

interface OpcoesDoFormulario {
  recurso: RecursoDeConfiguracao;
  id: string | null;
  aviso: string;
  aoSalvar: (aviso: string, id: string) => void;
}

export function useFormulario<S extends z.ZodType>(esquema: S, { recurso, id, aviso, aoSalvar }: OpcoesDoFormulario) {
  const gravar = useGravar<z.input<S>>(recurso);
  const [erros, setErros] = useState<Record<string, string>>({});

  const salvar = (dados: z.input<S>) => {
    const resultado = esquema.safeParse(dados);
    const encontrados = errosPorCampo(resultado);
    setErros(encontrados);
    if (!resultado.success) return;
    gravar.mutate({ id, dados }, { onSuccess: (gravado) => aoSalvar(aviso, gravado) });
  };

  return {
    erros,
    salvar,
    salvando: gravar.isPending,
    erroGeral: gravar.error?.mensagem ?? null,
  };
}
