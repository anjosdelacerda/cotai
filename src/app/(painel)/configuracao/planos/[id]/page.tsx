import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaPlano from "@/features/configuracao/components/TelaPlano";

export const metadata: Metadata = { title: "Plano" };

export default async function PaginaPlano({ params }: PageProps<"/configuracao/planos/[id]">) {
  const { id } = await params;
  return (
    <>
      <CabecalhoPagina titulo="Plano" descricao="Dados do plano e o que ele inclui em cada regional." />
      <TelaPlano id={id} />
    </>
  );
}
