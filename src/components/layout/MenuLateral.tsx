import Link from "next/link";
import Typography from "@mui/material/Typography";
import Logo from "@/components/marca/Logo";
import { marca } from "@/config/marca";
import ListaMenu from "./ListaMenu";
import { secoesMenu } from "./itensMenu";

/** Menu lateral fixo do desktop (md para cima). */
export default function MenuLateral() {
  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col overflow-y-auto border-r border-borda bg-papel md:flex">
      <div className="flex flex-col gap-1 px-5 pt-6 pb-4">
        <Link href="/inicio" aria-label={`${marca.nome}: ir para o início`} className="w-fit">
          <Logo tamanho={36} />
        </Link>
        <Typography variant="caption" color="text.secondary">
          {marca.slogan}
        </Typography>
      </div>
      <nav aria-label="Menu principal" className="pb-6">
        <ListaMenu secoes={secoesMenu} />
      </nav>
    </aside>
  );
}
