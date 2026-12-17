import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaFunil from "@/features/funil/components/TelaFunil";
import { ETAPAS } from "@/features/funil/types";
import type { EtapaFunil } from "@/features/negociacoes/types";
import { exigirUsuarioNaPagina } from "@/server/sessao";

export const metadata: Metadata = { title: "Funil" };

function ehEtapa(valor: unknown): valor is EtapaFunil {
  return typeof valor === "string" && (ETAPAS as readonly string[]).includes(valor);
}

export default async function Funil({ searchParams }: PageProps<"/negociacoes/funil">) {
  const usuario = await exigirUsuarioNaPagina();
  const { etapa } = await searchParams;
  return (
    <>
      <CabecalhoPagina titulo="Funil" descricao="Acompanhe cada negociação e mova entre as etapas." />
      <TelaFunil papel={usuario.papel} etapaInicial={ehEtapa(etapa) ? etapa : ETAPAS[0]} />
    </>
  );
}
