import Link from "next/link";
import Typography from "@mui/material/Typography";
import Logo from "@/components/marca/Logo";
import { marca } from "@/config/marca";
import type { UsuarioSessao } from "@/features/auth/types";
import CartaoUsuario from "./CartaoUsuario";
import ListaMenu from "./ListaMenu";
import { secoesDoPapel } from "./itensMenu";

interface MenuLateralProps {
  usuario: UsuarioSessao;
}

/** Menu lateral fixo do desktop (md para cima). Só a lista rola; topo e rodapé ficam sempre visíveis. */
export default function MenuLateral({ usuario }: MenuLateralProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r border-borda bg-papel md:flex">
      <div className="flex shrink-0 flex-col gap-1 px-5 pt-6 pb-4">
        <Link href="/inicio" aria-label={`${marca.nome}: ir para o início`} className="w-fit">
          <Logo tamanho={36} />
        </Link>
        <Typography variant="caption" color="text.secondary">
          {marca.slogan}
        </Typography>
      </div>
      <nav aria-label="Menu principal" className="min-h-0 flex-1 overflow-y-auto pb-4">
        <ListaMenu secoes={secoesDoPapel(usuario.papel)} />
      </nav>
      <div className="shrink-0 border-t border-borda px-4 py-4">
        <CartaoUsuario usuario={usuario} />
      </div>
    </aside>
  );
}
