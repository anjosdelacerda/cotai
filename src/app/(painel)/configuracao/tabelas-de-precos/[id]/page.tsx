import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaTabela from "@/features/configuracao/components/TelaTabela";

export const metadata: Metadata = { title: "Tabela de preços" };

export default async function PaginaTabela({ params }: PageProps<"/configuracao/tabelas-de-precos/[id]">) {
  const { id } = await params;
  return (
    <>
      <CabecalhoPagina titulo="Tabela de preços" descricao="Vigência, adesão padrão e os valores de cada faixa." />
      <TelaTabela id={id} />
    </>
  );
}
