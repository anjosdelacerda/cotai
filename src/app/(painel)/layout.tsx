import PainelLayout from "@/components/layout/PainelLayout";
import { exigirUsuarioNaPagina } from "@/server/sessao";

export default async function LayoutPainel({ children }: LayoutProps<"/">) {
  const usuario = await exigirUsuarioNaPagina();
  return <PainelLayout usuario={usuario}>{children}</PainelLayout>;
}
