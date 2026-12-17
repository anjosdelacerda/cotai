import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaBases from "@/features/configuracao/components/TelaBases";

export const metadata: Metadata = { title: "Bases" };

export default function Bases() {
  return (
    <>
      <CabecalhoPagina titulo="Bases" descricao="Bases (equipes de vendas) e as regionais que cada uma atende." />
      <TelaBases />
    </>
  );
}
