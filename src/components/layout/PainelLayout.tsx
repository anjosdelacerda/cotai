import type { ReactNode } from "react";
import type { UsuarioSessao } from "@/features/auth/types";
import BarraInferior from "./BarraInferior";
import BarraSuperior from "./BarraSuperior";
import MenuLateral from "./MenuLateral";
import VigiaVoltar from "./VigiaVoltar";

interface PainelLayoutProps {
  usuario: UsuarioSessao;
  children: ReactNode;
}

/** Estrutura do painel: menu lateral no desktop; barras de topo e de baixo no celular. */
export default function PainelLayout({ usuario, children }: PainelLayoutProps) {
  return (
    <div className="min-h-dvh bg-fundo">
      <VigiaVoltar />
      <MenuLateral usuario={usuario} />
      <div className="md:pl-64">
        <BarraSuperior usuario={usuario} />
        {/* O espaço de baixo no celular impede que a barra inferior cubra o conteúdo.
            Página com data-largura-total (o funil) usa toda a largura, sem o limite de leitura. */}
        <main className="mx-auto w-full max-w-6xl has-[[data-largura-total]]:max-w-none px-4 pt-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-10">
          {children}
        </main>
      </div>
      <BarraInferior />
    </div>
  );
}
