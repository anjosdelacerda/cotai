import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaNovaNegociacao from "@/features/negociacoes/components/TelaNovaNegociacao";

export const metadata: Metadata = { title: "Nova negociação" };

export default function NovaNegociacao() {
  return (
    <>
      <CabecalhoPagina
        titulo="Nova negociação"
        descricao="Cadastre o cliente e o veículo para cotar os planos."
      />
      <TelaNovaNegociacao />
    </>
  );
}
