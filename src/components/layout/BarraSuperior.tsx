"use client";

import { useState } from "react";
import Link from "next/link";
import AppBar from "@mui/material/AppBar";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import CloseRounded from "@mui/icons-material/CloseRounded";
import Logo from "@/components/marca/Logo";
import { marca } from "@/config/marca";
import ListaMenu from "./ListaMenu";
import { secoesMenuCelular } from "./itensMenu";

/** Barra do topo no celular, com o logo e o menu de Configuração. */
export default function BarraSuperior() {
  const [menuAberto, setMenuAberto] = useState(false);
  const fecharMenu = () => setMenuAberto(false);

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
            aria-label="Abrir configuração"
            aria-expanded={menuAberto}
            aria-controls="menu-configuracao"
            onClick={() => setMenuAberto(true)}
          >
            <SettingsOutlined />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer anchor="right" open={menuAberto} onClose={fecharMenu}>
        <div id="menu-configuracao" className="flex w-72 max-w-[85vw] flex-col">
          <div className="flex items-center justify-between px-4 py-2">
            <Typography variant="subtitle1" component="h2" className="font-bold">
              Menu
            </Typography>
            <IconButton aria-label="Fechar menu" onClick={fecharMenu}>
              <CloseRounded />
            </IconButton>
          </div>
          <nav aria-label="Configuração">
            <ListaMenu secoes={secoesMenuCelular} aoNavegar={fecharMenu} />
          </nav>
        </div>
      </Drawer>
    </>
  );
}
