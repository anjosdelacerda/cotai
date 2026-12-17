import type { ReactNode } from "react";
import Logo from "@/components/marca/Logo";

interface FaixaDaMarcaProps {
  children?: ReactNode;
}

/** Faixa verde no topo da folha, com o logo em versão clara. */
export default function FaixaDaMarca({ children }: FaixaDaMarcaProps) {
  return (
    <header className="flex flex-col gap-4 bg-primary px-4 py-6 text-primary-contraste sm:px-8 sm:py-7">
      <Logo tom="claro" tamanho={30} />
      {children}
    </header>
  );
}
