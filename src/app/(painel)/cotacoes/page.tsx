import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaCotacoes from "@/features/cotacoes/components/TelaCotacoes";
import { exigirUsuarioNaPagina } from "@/server/sessao";

export const metadata: Metadata = { title: "Cotações" };

export default async function Cotacoes() {
  const usuario = await exigirUsuarioNaPagina();
  return (
    <>
      <CabecalhoPagina titulo="Cotações" descricao="Histórico das cotações geradas, das mais recentes para as mais antigas." />
      <TelaCotacoes papel={usuario.papel} />
    </>
  );
}
