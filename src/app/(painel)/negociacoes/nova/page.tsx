import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Nova negociação" };

export default function NovaNegociacao() {
  return (
    <>
      <CabecalhoPagina
        titulo="Nova negociação"
        descricao="Cadastre o cliente e o veículo para cotar os planos."
      />
      <PaginaEmConstrucao />
    </>
  );
}
