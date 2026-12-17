"use client";

import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { centavosDoColado, MAXIMO_DE_DIGITOS } from "./dinheiroColado";

type PropsDoTextField = Omit<TextFieldProps, "value" | "onChange" | "type" | "defaultValue">;

interface CampoDinheiroProps extends PropsDoTextField {
  valor: number | null;
  aoMudar: (centavos: number | null) => void;
}

export default function CampoDinheiro({ valor, aoMudar, slotProps, ...resto }: CampoDinheiroProps) {
  const mudar = (texto: string) => {
    const digitos = texto.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, MAXIMO_DE_DIGITOS);
    aoMudar(digitos === "" ? null : Number(digitos));
  };

  return (
    <TextField
      {...resto}
      value={valor === null ? "" : formatarReais(valor)}
      onChange={(evento) => mudar(evento.target.value)}
      onPaste={(evento) => {
        const colado = centavosDoColado(evento.clipboardData.getData("text"));
        if (colado === null) return;
        evento.preventDefault();
        aoMudar(colado);
      }}
      slotProps={{
        ...slotProps,
        htmlInput: { inputMode: "numeric", autoComplete: "off", ...(slotProps?.htmlInput ?? {}) },
      }}
    />
  );
}
