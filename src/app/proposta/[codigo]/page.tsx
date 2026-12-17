import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { marca } from "@/config/marca";
import { formatarNumeroCotacao } from "@/features/cotacoes/retrato";
import DocumentoProposta from "@/features/propostas/components/DocumentoProposta";
import { carregarProposta } from "@/server/propostas/carregar";

const PRIVADA: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export async function generateMetadata({ params }: PageProps<"/proposta/[codigo]">): Promise<Metadata> {
  const { codigo } = await params;
  const proposta = await carregarProposta(codigo);
  if (!proposta) return { ...PRIVADA, title: { absolute: "Proposta não encontrada" } };
  const numero = formatarNumeroCotacao(proposta.numero);
  return {
    ...PRIVADA,
    title: { absolute: `Proposta nº ${numero}` },
    description: `${marca.nomeCompleto}: proposta nº ${numero}.`,
    ...compartilhamento(numero),
  };
}

function compartilhamento(numero: string): Metadata {
  const title = `Proposta nº ${numero} | ${marca.nome}`;
  const description = `Sua proposta de proteção veicular da ${marca.nomeCompleto}.`;
  return {
    openGraph: { type: "website", siteName: marca.nomeCompleto, locale: "pt_BR", title, description },
    twitter: { card: "summary", title, description },
  };
}

export default async function PaginaProposta({ params }: PageProps<"/proposta/[codigo]">) {
  const { codigo } = await params;
  const proposta = await carregarProposta(codigo);
  if (!proposta) notFound();
  return <DocumentoProposta proposta={proposta} />;
}
