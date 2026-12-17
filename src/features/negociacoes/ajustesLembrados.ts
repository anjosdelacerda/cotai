import type { ResultadoCotacao } from "@/features/cotacoes/types";

export interface SituacaoDosAjustesLembrados {
  mudouNaTela: boolean;
  vieramDaUltima: boolean;
  placeholder: boolean;
  buscando: boolean;
  status: ResultadoCotacao["status"] | undefined;
}

export function deveVoltarAosAjustesIniciais(situacao: SituacaoDosAjustesLembrados): boolean {
  return (
    !situacao.mudouNaTela &&
    situacao.vieramDaUltima &&
    !situacao.placeholder &&
    !situacao.buscando &&
    situacao.status === "erro"
  );
}
