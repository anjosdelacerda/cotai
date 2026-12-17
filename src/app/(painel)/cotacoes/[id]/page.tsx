import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaCotacao from "@/features/cotacoes/components/TelaCotacao";

export const metadata: Metadata = { title: "Cotação" };

export default async function PaginaCotacao({ params }: PageProps<"/cotacoes/[id]">) {
  const { id } = await params;
  return (
    <>
      <CabecalhoPagina titulo="Cotação" descricao="O retrato gravado no momento em que a cotação foi gerada." />
      <TelaCotacao id={id} />
    </>
  );
}
