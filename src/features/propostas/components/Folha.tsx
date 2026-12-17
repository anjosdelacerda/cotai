import type { ReactNode } from "react";
import FaixaDaMarca from "./FaixaDaMarca";

interface FolhaProps {
  /** O que vai dentro da faixa verde, abaixo do logo. */
  cabecalho?: ReactNode;
  children: ReactNode;
}

/**
 * A proposta como uma folha: no computador, um bloco branco centralizado sobre fundo cinza claro,
 * com borda fina e cantos arredondados; no celular, a folha ocupa a largura toda.
 * As seções dentro dela são separadas por linhas finas (divide-y).
 */
export default function Folha({ cabecalho, children }: FolhaProps) {
  return (
    <div className="min-h-dvh bg-fundo sm:px-4 sm:py-8">
      <article className="mx-auto w-full max-w-[860px] overflow-hidden bg-papel sm:rounded-xl sm:border sm:border-borda">
        <FaixaDaMarca>{cabecalho}</FaixaDaMarca>
        <div className="flex flex-col divide-y divide-borda">{children}</div>
      </article>
    </div>
  );
}
