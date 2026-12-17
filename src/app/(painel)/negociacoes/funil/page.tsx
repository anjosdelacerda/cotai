import type { Metadata } from "next";
import TelaFunil from "@/features/funil/components/TelaFunil";
import { exigirUsuarioNaPagina } from "@/server/sessao";

export const metadata: Metadata = { title: "Funil" };

export default async function Funil() {
  const usuario = await exigirUsuarioNaPagina();
  return <TelaFunil papel={usuario.papel} />;
}
