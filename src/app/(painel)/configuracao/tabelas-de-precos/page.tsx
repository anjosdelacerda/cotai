import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaTabelas from "@/features/configuracao/components/TelaTabelas";

export const metadata: Metadata = { title: "Tabelas de preços" };

export default function TabelasDePrecos() {
  return (
    <>
      <CabecalhoPagina titulo="Tabelas de preços" descricao="Vigência e valores de cada faixa." />
      <TelaTabelas />
    </>
  );
}
