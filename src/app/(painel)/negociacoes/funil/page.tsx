import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Funil" };

export default function Funil() {
  return (
    <>
      <CabecalhoPagina
        titulo="Funil"
        descricao="Acompanhe cada negociação e mova entre as etapas."
      />
      <PaginaEmConstrucao />
    </>
  );
}
