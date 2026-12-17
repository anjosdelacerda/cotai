import { exigirAdminNaPagina } from "@/server/sessao";

/** Configuração é só do admin. Vendedor que digitar o endereço vai para /inicio (decidido no servidor). */
export default async function LayoutConfiguracao({ children }: LayoutProps<"/configuracao">) {
  await exigirAdminNaPagina();
  return children;
}
