import type { Metadata } from "next";
import CabecalhoPagina from "@/components/CabecalhoPagina";
import PaginaEmConstrucao from "@/components/PaginaEmConstrucao";

export const metadata: Metadata = { title: "Usuários" };

export default function Usuarios() {
  return (
    <>
      <CabecalhoPagina
        titulo="Usuários"
        descricao="Quem acessa o sistema e com qual perfil."
      />
      <PaginaEmConstrucao />
    </>
  );
}
