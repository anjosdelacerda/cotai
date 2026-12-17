"use client";

import Chip from "@mui/material/Chip";
import { ROTULO_DA_SITUACAO, type SituacaoDaTabela as Situacao } from "../types";

const COR_DA_SITUACAO: Record<Situacao, "success" | "info" | "default" | "warning"> = {
  vigente: "success",
  futura: "info",
  encerrada: "default",
  substituida: "warning",
};

export default function SituacaoDaTabela({ situacao }: { situacao: Situacao }) {
  return <Chip size="small" color={COR_DA_SITUACAO[situacao]} label={ROTULO_DA_SITUACAO[situacao]} />;
}
