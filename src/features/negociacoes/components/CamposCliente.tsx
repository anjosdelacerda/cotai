"use client";

import TextField from "@mui/material/TextField";
import { mascararCelular } from "../campos";
import { idDoCampo, type ErrosDoFormulario, type EstadoCliente } from "../formulario";

interface CamposClienteProps {
  cliente: EstadoCliente;
  aoMudar: (cliente: EstadoCliente) => void;
  erros: ErrosDoFormulario;
  desativado?: boolean;
}

export default function CamposCliente({ cliente, aoMudar, erros, desativado }: CamposClienteProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <TextField
        id={idDoCampo("nome")}
        label="Nome do cliente"
        required
        autoComplete="name"
        className="sm:col-span-2"
        value={cliente.nome}
        onChange={(e) => aoMudar({ ...cliente, nome: e.target.value })}
        error={Boolean(erros.nome)}
        helperText={erros.nome}
        disabled={desativado}
        slotProps={{ htmlInput: { maxLength: 120 } }}
      />
      <TextField
        id={idDoCampo("celular")}
        label="Celular"
        required
        type="tel"
        autoComplete="tel-national"
        placeholder="(11) 99999-9999"
        value={cliente.celular}
        onChange={(e) => aoMudar({ ...cliente, celular: mascararCelular(e.target.value) })}
        error={Boolean(erros.celular)}
        helperText={erros.celular ?? "Celular ou fixo, com DDD."}
        disabled={desativado}
        slotProps={{ htmlInput: { inputMode: "numeric" } }}
      />
      <TextField
        id={idDoCampo("email")}
        label="E-mail (opcional)"
        type="email"
        autoComplete="email"
        value={cliente.email}
        onChange={(e) => aoMudar({ ...cliente, email: e.target.value })}
        error={Boolean(erros.email)}
        helperText={erros.email}
        disabled={desativado}
        slotProps={{ htmlInput: { inputMode: "email", maxLength: 320 } }}
      />
    </div>
  );
}
