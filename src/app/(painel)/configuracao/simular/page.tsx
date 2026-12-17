import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaSimular from "@/features/cotacoes/components/TelaSimular";

export const metadata: Metadata = { title: "Simular cotação" };

export default function PaginaSimular() {
  return (
    <>
      <CabecalhoPagina
        titulo="Simular cotação"
        descricao="Confira o cálculo em qualquer data, com as tabelas vigentes naquele dia."
      />
      <TelaSimular />
    </>
  );
}
