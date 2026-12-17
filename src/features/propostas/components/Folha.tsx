import type { ReactNode } from "react";
import FaixaDaMarca from "./FaixaDaMarca";

interface FolhaProps {
  cabecalho?: ReactNode;
  children: ReactNode;
}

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
