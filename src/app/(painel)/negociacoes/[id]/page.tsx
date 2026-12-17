import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaNegociacao from "@/features/negociacoes/components/TelaNegociacao";

export const metadata: Metadata = { title: "Negociação" };

export default async function PaginaNegociacao({ params }: PageProps<"/negociacoes/[id]">) {
  const { id } = await params;
  return (
    <>
      <CabecalhoPagina titulo="Negociação" descricao="Escolha o plano, ajuste e gere a cotação." />
      <TelaNegociacao id={id} />
    </>
  );
}
