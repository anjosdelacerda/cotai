import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaServicos from "@/features/configuracao/components/TelaServicos";

export const metadata: Metadata = { title: "Serviços" };

export default function Servicos() {
  return (
    <>
      <CabecalhoPagina titulo="Serviços" descricao="Serviços que os planos incluem." />
      <TelaServicos />
    </>
  );
}
