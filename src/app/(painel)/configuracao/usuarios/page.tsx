import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import TelaUsuarios from "@/features/configuracao/components/TelaUsuarios";
import { exigirAdminNaPagina } from "@/server/sessao";

export const metadata: Metadata = { title: "Usuários" };

export default async function Usuarios() {
  const eu = await exigirAdminNaPagina();
  return (
    <>
      <CabecalhoPagina titulo="Usuários" descricao="Quem acessa o sistema e com qual perfil." />
      <TelaUsuarios euId={eu.id} />
    </>
  );
}
