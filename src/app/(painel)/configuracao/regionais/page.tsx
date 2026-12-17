import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Regionais" };

export default function Regionais() {
  return (
    <>
      <CabecalhoPagina
        titulo="Regionais"
        descricao="Regionais e os estados que cada uma atende."
      />
      <PaginaEmConstrucao />
    </>
  );
}
