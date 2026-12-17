import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Início" };

export default function Inicio() {
  return (
    <>
      <CabecalhoPagina
        titulo="Início"
        descricao="O resumo do seu dia: negociações abertas, propostas enviadas e vendas."
      />
      <PaginaEmConstrucao />
    </>
  );
}
