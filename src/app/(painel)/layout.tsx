import PainelLayout from "@/components/layout/PainelLayout";
import { exigirUsuarioNaPagina } from "@/server/sessao";

/** Confere o usuário no servidor (perfil ativo) antes de mostrar qualquer coisa do painel. */
export default async function LayoutPainel({ children }: LayoutProps<"/">) {
  const usuario = await exigirUsuarioNaPagina();
  return <PainelLayout usuario={usuario}>{children}</PainelLayout>;
}
