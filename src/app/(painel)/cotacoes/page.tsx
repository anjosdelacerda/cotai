import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Cotações" };

export default function Cotacoes() {
  return (
    <>
      <CabecalhoPagina
        titulo="Cotações"
        descricao="Histórico das cotações geradas, com a proposta de cada uma."
      />
      <PaginaEmConstrucao />
    </>
  );
}
