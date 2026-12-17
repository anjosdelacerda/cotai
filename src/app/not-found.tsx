"use client";

import Link from "next/link";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Logo from "@/components/marca/Logo";
import { marca } from "@/config/marca";

export default function PaginaNaoEncontrada() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-fundo p-4">
      <Paper variant="outlined" className="flex w-full max-w-md flex-col items-center gap-4 p-6 text-center sm:p-8">
        <Logo />
        <Typography variant="h5" component="h1" className="font-bold">
          Página não encontrada
        </Typography>
        <Typography variant="body2" color="text.secondary">
          O endereço pode estar errado ou a página não existe mais no {marca.nome}.
        </Typography>
        <Button component={Link} href="/" variant="contained">
          Voltar para o Início
        </Button>
      </Paper>
    </main>
  );
}
