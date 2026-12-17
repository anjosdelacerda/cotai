import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Bases" };

export default function Bases() {
  return (
    <>
      <CabecalhoPagina
        titulo="Bases"
        descricao="Bases de venda e as regionais que cada uma atende."
      />
      <PaginaEmConstrucao />
    </>
  );
}
