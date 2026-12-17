"use client";

import { useState } from "react";
import Link from "next/link";
import AppBar from "@mui/material/AppBar";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import AccountCircleOutlined from "@mui/icons-material/AccountCircleOutlined";
import CloseRounded from "@mui/icons-material/CloseRounded";
import Logo from "@/components/marca/Logo";
import { marca } from "@/config/marca";
import type { UsuarioSessao } from "@/features/auth/types";
import CartaoUsuario from "./CartaoUsuario";
import ListaMenu from "./ListaMenu";
import { secoesMenuCelular } from "./itensMenu";

interface BarraSuperiorProps {
  usuario: UsuarioSessao;
}

/** Barra do topo no celular: logo e o menu da conta (nome, papel, Sair e, para o admin, Configuração). */
export default function BarraSuperior({ usuario }: BarraSuperiorProps) {
  const [menuAberto, setMenuAberto] = useState(false);
  const fecharMenu = () => setMenuAberto(false);
  const secoes = secoesMenuCelular(usuario.papel);

  return (
    <>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        className="border-b border-borda md:hidden"
      >
        <Toolbar className="justify-between">
          <Link href="/inicio" aria-label={`${marca.nome}: ir para o início`}>
            <Logo tamanho={30} />
          </Link>
          <IconButton
            edge="end"
            aria-label="Abrir menu da conta"
            aria-expanded={menuAberto}
            aria-controls="menu-conta"
            onClick={() => setMenuAberto(true)}
          >
            <AccountCircleOutlined />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer anchor="right" open={menuAberto} onClose={fecharMenu}>
        <div id="menu-conta" className="flex h-full w-72 max-w-[85vw] flex-col">
          <div className="flex shrink-0 items-center justify-between px-4 py-2">
            <Typography variant="subtitle1" component="h2" className="font-bold">
              Menu
            </Typography>
            <IconButton aria-label="Fechar menu" onClick={fecharMenu}>
              <CloseRounded />
            </IconButton>
          </div>
          <div className="shrink-0 px-4 pb-4">
            <CartaoUsuario usuario={usuario} />
          </div>
          {secoes.length > 0 && (
            <>
              <Divider />
              <nav aria-label="Configuração" className="min-h-0 flex-1 overflow-y-auto py-2">
                <ListaMenu secoes={secoes} aoNavegar={fecharMenu} />
              </nav>
            </>
          )}
        </div>
      </Drawer>
    </>
  );
}
