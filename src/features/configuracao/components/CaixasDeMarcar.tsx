"use client";

import Checkbox from "@mui/material/Checkbox";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import FormLabel from "@mui/material/FormLabel";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

export interface OpcaoDeMarcar {
  id: string;
  rotulo: ReactNode;
  bloqueio?: string;
}

interface CaixasDeMarcarProps {
  legenda: string;
  opcoes: OpcaoDeMarcar[];
  marcados: string[];
  aoMudar: (marcados: string[]) => void;
  erro?: string;
  vazio?: string;
  desativado?: boolean;
}

export default function CaixasDeMarcar({ legenda, opcoes, marcados, aoMudar, erro, vazio, desativado }: CaixasDeMarcarProps) {
  const alternar = (id: string, marcar: boolean) =>
    aoMudar(marcar ? [...marcados, id] : marcados.filter((m) => m !== id));

  return (
    <FormControl component="fieldset" error={Boolean(erro)} disabled={desativado}>
      <FormLabel component="legend">{legenda}</FormLabel>
      {opcoes.length === 0 && vazio ? (
        <Typography variant="body2" color="text.secondary" className="py-2">
          {vazio}
        </Typography>
      ) : (
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          {opcoes.map((opcao) => (
            <FormControlLabel
              key={opcao.id}
              className="mr-0"
              disabled={Boolean(opcao.bloqueio)}
              control={
                <Checkbox
                  checked={marcados.includes(opcao.id)}
                  onChange={(evento) => alternar(opcao.id, evento.target.checked)}
                />
              }
              label={
                <span className="flex flex-col py-1">
                  <span>{opcao.rotulo}</span>
                  {opcao.bloqueio && (
                    <Typography variant="caption" color="text.secondary">
                      {opcao.bloqueio}
                    </Typography>
                  )}
                </span>
              }
            />
          ))}
        </div>
      )}
      {erro && <FormHelperText>{erro}</FormHelperText>}
    </FormControl>
  );
}
