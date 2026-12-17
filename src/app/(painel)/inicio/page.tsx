import type { Metadata } from "next";
import TelaInicio from "@/features/inicio/components/TelaInicio";
import { exigirUsuarioNaPagina } from "@/server/sessao";

export const metadata: Metadata = { title: "Início" };

export default async function Inicio() {
  const usuario = await exigirUsuarioNaPagina();
  return <TelaInicio nome={usuario.nome} papel={usuario.papel} />;
}
