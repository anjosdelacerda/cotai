import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Adicionais" };

export default function Adicionais() {
  return (
    <>
      <CabecalhoPagina
        titulo="Adicionais"
        descricao="Serviços extras e seus preços."
      />
      <PaginaEmConstrucao />
    </>
  );
}
