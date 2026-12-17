import { exigirAdminNaPagina } from "@/server/sessao";

export default async function LayoutConfiguracao({ children }: LayoutProps<"/configuracao">) {
  await exigirAdminNaPagina();
  return children;
}
