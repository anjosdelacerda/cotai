import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaPlanos from "@/features/configuracao/components/TelaPlanos";

export const metadata: Metadata = { title: "Planos" };

export default function Planos() {
  return (
    <>
      <CabecalhoPagina titulo="Planos" descricao="O que cada plano inclui em cada regional e os adicionais que oferece." />
      <TelaPlanos />
    </>
  );
}
