"use client";

import Link from "next/link";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import type { SecaoMenu } from "./itensMenu";
import { useRotaAtiva } from "./useRotaAtiva";

interface ListaMenuProps {
  secoes: SecaoMenu[];
  /** Chamado ao escolher um item (usado para fechar o menu no celular). */
  aoNavegar?: () => void;
}

export default function ListaMenu({ secoes, aoNavegar }: ListaMenuProps) {
  const estaAtivo = useRotaAtiva();

  return (
    <div className="flex flex-col gap-2">
      {secoes.map((secao) => (
        <List
          key={secao.id}
          dense
          disablePadding
          subheader={
            secao.titulo ? (
              <ListSubheader disableSticky className="bg-transparent">
                {secao.titulo}
              </ListSubheader>
            ) : undefined
          }
        >
          {secao.itens.map((item) => {
            const ativo = estaAtivo(item.href);
            const Icone = item.icone;

            if (item.destaque) {
              return (
                <ListItem key={item.href} className="px-2 py-1">
                  <Button
                    component={Link}
                    href={item.href}
                    onClick={aoNavegar}
                    variant="contained"
                    fullWidth
                    startIcon={<Icone />}
                    aria-current={ativo ? "page" : undefined}
                  >
                    {item.rotulo}
                  </Button>
                </ListItem>
              );
            }

            return (
              <ListItemButton
                key={item.href}
                component={Link}
                href={item.href}
                onClick={aoNavegar}
                selected={ativo}
                aria-current={ativo ? "page" : undefined}
                className="mx-2 rounded-lg"
              >
                <ListItemIcon className="min-w-10">
                  <Icone color={ativo ? "primary" : "inherit"} />
                </ListItemIcon>
                <ListItemText
                  primary={item.rotulo}
                  slotProps={{ primary: { className: ativo ? "font-bold" : "font-medium" } }}
                />
              </ListItemButton>
            );
          })}
        </List>
      ))}
    </div>
  );
}
