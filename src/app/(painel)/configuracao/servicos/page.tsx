import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Serviços" };

export default function Servicos() {
  return (
    <>
      <CabecalhoPagina
        titulo="Serviços"
        descricao="Serviços que compõem os planos."
      />
      <PaginaEmConstrucao />
    </>
  );
}
