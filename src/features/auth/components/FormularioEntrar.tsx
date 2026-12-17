"use client";

import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import { useEntrar } from "../hooks/useEntrar";

interface FormularioEntrarProps {
  volta: string | null;
}

interface ErrosDosCampos {
  email?: string;
  senha?: string;
}

function conferirCampos(email: string, senha: string): ErrosDosCampos {
  const erros: ErrosDosCampos = {};
  if (email.trim() === "") erros.email = "Informe o e-mail.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) erros.email = "Informe um e-mail válido.";
  if (senha === "") erros.senha = "Informe a senha.";
  return erros;
}

export default function FormularioEntrar({ volta }: FormularioEntrarProps) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [errosDosCampos, setErrosDosCampos] = useState<ErrosDosCampos>({});
  const entrar = useEntrar();

  const ocupado = entrar.isPending || entrar.isSuccess;

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (ocupado) return;
    const erros = conferirCampos(email, senha);
    setErrosDosCampos(erros);
    if (erros.email || erros.senha) return;
    entrar.mutate({ email: email.trim(), senha, volta });
  };

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      <TextField
        label="E-mail"
        type="email"
        name="email"
        autoComplete="username"
        inputMode="email"
        autoFocus
        fullWidth
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={Boolean(errosDosCampos.email)}
        helperText={errosDosCampos.email}
        disabled={ocupado}
        slotProps={{ inputLabel: { shrink: true } }}
      />
      <TextField
        label="Senha"
        type={mostrarSenha ? "text" : "password"}
        name="senha"
        autoComplete="current-password"
        fullWidth
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        error={Boolean(errosDosCampos.senha)}
        helperText={errosDosCampos.senha}
        disabled={ocupado}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  edge="end"
                  aria-label={mostrarSenha ? "Esconder senha" : "Mostrar senha"}
                  aria-pressed={mostrarSenha}
                  onClick={() => setMostrarSenha((atual) => !atual)}
                >
                  {mostrarSenha ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />

      {entrar.isError && (
        <Alert severity="error" role="alert">
          {entrar.error.mensagem}
        </Alert>
      )}

      <Button type="submit" variant="contained" size="large" fullWidth loading={ocupado}>
        Entrar
      </Button>
    </form>
  );
}
