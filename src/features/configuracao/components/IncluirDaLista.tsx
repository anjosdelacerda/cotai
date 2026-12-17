"use client";

import { useState } from "react";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

interface IncluirDaListaProps {
  rotulo: string;
  opcoes: { id: string; nome: string }[];
  vazio: string;
  aoIncluir: (id: string) => void;
}

export default function IncluirDaLista({ rotulo, opcoes, vazio, aoIncluir }: IncluirDaListaProps) {
  const [escolhido, setEscolhido] = useState("");
  const valido = opcoes.some((opcao) => opcao.id === escolhido);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <TextField
        select
        size="small"
        label={rotulo}
        value={valido ? escolhido : ""}
        onChange={(evento) => setEscolhido(evento.target.value)}
        disabled={opcoes.length === 0}
        helperText={opcoes.length === 0 ? vazio : undefined}
        className="sm:min-w-72"
      >
        {opcoes.map((opcao) => (
          <MenuItem key={opcao.id} value={opcao.id}>
            {opcao.nome}
          </MenuItem>
        ))}
      </TextField>
      <Button
        variant="outlined"
        disabled={!valido}
        onClick={() => {
          aoIncluir(escolhido);
          setEscolhido("");
        }}
      >
        Incluir
      </Button>
    </div>
  );
}
