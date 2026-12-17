"use client";

import IconButton from "@mui/material/IconButton";
import ArrowDownwardRounded from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";

interface BotoesDeOrdemProps {
  nome: string;
  primeiro: boolean;
  ultimo: boolean;
  aoSubir: () => void;
  aoDescer: () => void;
  aoRemover: () => void;
}

export default function BotoesDeOrdem({ nome, primeiro, ultimo, aoSubir, aoDescer, aoRemover }: BotoesDeOrdemProps) {
  return (
    <div className="flex shrink-0 flex-nowrap">
      <IconButton aria-label={`Subir ${nome}`} onClick={aoSubir} disabled={primeiro}>
        <ArrowUpwardRounded />
      </IconButton>
      <IconButton aria-label={`Descer ${nome}`} onClick={aoDescer} disabled={ultimo}>
        <ArrowDownwardRounded />
      </IconButton>
      <IconButton aria-label={`Remover ${nome}`} color="error" onClick={aoRemover}>
        <DeleteOutlineRounded />
      </IconButton>
    </div>
  );
}
