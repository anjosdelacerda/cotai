"use client";

import Alert from "@mui/material/Alert";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Logo from "@/components/marca/Logo";
import { marca } from "@/config/marca";
import { useLimparSessaoDesativada } from "../hooks/useLimparSessaoDesativada";
import FormularioEntrar from "./FormularioEntrar";

interface TelaEntrarProps {
  volta: string | null;
  /** Mostra o aviso de acesso desativado. */
  avisoDesativado: boolean;
  /** Há uma sessão aberta de quem está desativado: apagar ao abrir a tela. */
  limparSessao: boolean;
}

export default function TelaEntrar({ volta, avisoDesativado, limparSessao }: TelaEntrarProps) {
  useLimparSessaoDesativada(limparSessao);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-fundo px-4 py-10">
      <Paper variant="outlined" className="flex w-full max-w-sm flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo tamanho={40} />
          <Typography variant="body2" color="text.secondary">
            {marca.slogan}
          </Typography>
        </div>

        <Typography variant="h6" component="h1" className="font-bold">
          Entrar
        </Typography>

        {avisoDesativado && (
          <Alert severity="warning">Seu acesso está desativado. Fale com o administrador.</Alert>
        )}

        <FormularioEntrar volta={volta} />
      </Paper>
    </main>
  );
}
