import type { Metadata } from "next";
import TelaInicio from "@/features/inicio/components/TelaInicio";
import { exigirUsuarioNaPagina } from "@/server/sessao";

export const metadata: Metadata = { title: "Início" };

export default async function Inicio() {
  // O papel só muda o que a tela mostra; o que cada um vê de verdade é decidido no banco (RLS).
  const usuario = await exigirUsuarioNaPagina();
  return <TelaInicio nome={usuario.nome} papel={usuario.papel} />;
}
