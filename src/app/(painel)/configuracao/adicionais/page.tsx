import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaAdicionais from "@/features/configuracao/components/TelaAdicionais";

export const metadata: Metadata = { title: "Adicionais" };

export default function Adicionais() {
  return (
    <>
      <CabecalhoPagina titulo="Adicionais" descricao="Adicionais, preços e os que não podem ir juntos." />
      <TelaAdicionais />
    </>
  );
}
