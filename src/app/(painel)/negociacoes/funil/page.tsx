import type { Metadata } from "next";
import TelaFunil from "@/features/funil/components/TelaFunil";
import { exigirUsuarioNaPagina } from "@/server/sessao";

export const metadata: Metadata = { title: "Funil" };

export default async function Funil() {
  // O papel só muda o que a tela mostra; o que cada um vê de verdade é decidido no banco (RLS).
  // A etapa aberta vem da URL (?etapa=), lida pela própria tela.
  const usuario = await exigirUsuarioNaPagina();
  return <TelaFunil papel={usuario.papel} />;
}
