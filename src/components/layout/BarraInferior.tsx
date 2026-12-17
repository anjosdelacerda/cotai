"use client";

import Link from "next/link";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import Paper from "@mui/material/Paper";
import { itensBarraInferior } from "./itensMenu";
import { useRotaAtiva } from "./useRotaAtiva";

/** Barra de navegação de baixo, só no celular. */
export default function BarraInferior() {
  const estaAtivo = useRotaAtiva();
  const itemAtivo = itensBarraInferior.find((item) => estaAtivo(item.href));

  return (
    <Paper
      component="nav"
      aria-label="Navegação principal"
      square
      elevation={0}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-borda pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <BottomNavigation showLabels value={itemAtivo?.href ?? null} className="h-16">
        {itensBarraInferior.map((item) => {
          const ativo = itemAtivo?.href === item.href;
          const Icone = item.icone;
          const icone = item.destaque ? (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-contraste">
              <Icone fontSize="small" />
            </span>
          ) : (
            <Icone />
          );

          return (
            <BottomNavigationAction
              key={item.href}
              component={Link}
              href={item.href}
              value={item.href}
              label={item.rotuloBarraInferior}
              icon={icone}
              aria-current={ativo ? "page" : undefined}
            />
          );
        })}
      </BottomNavigation>
    </Paper>
  );
}
