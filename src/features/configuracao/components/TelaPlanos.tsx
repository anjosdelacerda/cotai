"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { TipoVeiculo } from "@/domain/cotacao/tipos";
import { ROTULO_DO_TIPO } from "@/features/negociacoes/types";
import { esquemaNovoPlano } from "../esquemas";
import { useFormulario } from "../hooks/useFormulario";
import { listarComE } from "../regras";
import type { PlanoDaLista } from "../types";
import JanelaDoFormulario from "./JanelaDoFormulario";
import TelaDeCadastro, { type PropsDoFormulario } from "./TelaDeCadastro";

const TIPOS: TipoVeiculo[] = ["carro", "moto", "caminhao"];

export const enderecoDoPlano = (id: string) => `/configuracao/planos/${encodeURIComponent(id)}`;

export const numeroDoTexto = (texto: string): number => (texto.trim() === "" ? Number.NaN : Number(texto));

function tipoDoValor(valor: string): TipoVeiculo {
  return TIPOS.find((tipo) => tipo === valor) ?? "carro";
}

function NomeEDescricao({ plano }: { plano: PlanoDaLista }) {
  return (
    <span className="flex flex-col">
      <span>{plano.nome}</span>
      {plano.descricao && (
        <Typography variant="caption" color="text.secondary">
          {plano.descricao}
        </Typography>
      )}
    </span>
  );
}

function FormularioNovoPlano({ aoFechar }: PropsDoFormulario<PlanoDaLista>) {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [tipo, setTipo] = useState<TipoVeiculo>("carro");
  const [ordem, setOrdem] = useState("");
  const formulario = useFormulario(esquemaNovoPlano, {
    recurso: "planos",
    id: null,
    aviso: "Plano criado.",
    aoSalvar: (_aviso, id) => router.push(enderecoDoPlano(id)),
  });

  return (
    <JanelaDoFormulario
      titulo="Novo plano"
      salvando={formulario.salvando}
      erro={formulario.erroGeral}
      aoFechar={aoFechar}
      aoSalvar={() => formulario.salvar({ nome, descricao, tipo_veiculo: tipo, ordem: numeroDoTexto(ordem) })}
    >
      <TextField
        label="Nome"
        value={nome}
        onChange={(evento) => setNome(evento.target.value)}
        error={Boolean(formulario.erros.nome)}
        helperText={formulario.erros.nome}
        required
        autoFocus
      />
      <TextField
        label="Descrição"
        value={descricao}
        onChange={(evento) => setDescricao(evento.target.value)}
        error={Boolean(formulario.erros.descricao)}
        helperText={formulario.erros.descricao}
        multiline
        minRows={2}
      />
      <FormControl>
        <FormLabel id="tipo-do-plano">Tipo de veículo</FormLabel>
        <RadioGroup row aria-labelledby="tipo-do-plano" value={tipo} onChange={(evento) => setTipo(tipoDoValor(evento.target.value))}>
          {TIPOS.map((t) => (
            <FormControlLabel key={t} value={t} control={<Radio />} label={ROTULO_DO_TIPO[t]} />
          ))}
        </RadioGroup>
        <Typography variant="caption" color="text.secondary">
          O tipo de veículo não muda depois de criar o plano.
        </Typography>
      </FormControl>
      <TextField
        label="Ordem"
        value={ordem}
        onChange={(evento) => setOrdem(evento.target.value.replace(/\D/g, ""))}
        error={Boolean(formulario.erros.ordem)}
        helperText={formulario.erros.ordem ?? "Posição do plano na cotação. O menor vem primeiro."}
        required
        slotProps={{ htmlInput: { inputMode: "numeric", autoComplete: "off" } }}
      />
    </JanelaDoFormulario>
  );
}

export default function TelaPlanos() {
  return (
    <TelaDeCadastro<PlanoDaLista>
      recurso="planos"
      textos={{ novo: "Novo plano", carregando: "Carregando os planos...", vazio: "Nenhum plano cadastrado.", busca: "Nome, tipo ou regional" }}
      colunas={[
        { rotulo: "Nome", valor: (p) => <NomeEDescricao plano={p} /> },
        { rotulo: "Tipo de veículo", valor: (p) => ROTULO_DO_TIPO[p.tipo_veiculo], naoQuebra: true },
        {
          rotulo: "Regionais",
          valor: (p) => (p.regionais.length === 0 ? "Nenhuma" : listarComE(p.regionais.map((r) => r.nome))),
        },
        { rotulo: "Ordem", valor: (p) => p.ordem, naoQuebra: true },
      ]}
      camposDaBusca={(p) => [p.descricao, ROTULO_DO_TIPO[p.tipo_veiculo], ...p.regionais.map((r) => r.nome)]}
      nomeDoItem={(p) => p.nome}
      podeExcluir
      Formulario={FormularioNovoPlano}
      enderecoDoItem={(p) => enderecoDoPlano(p.id)}
    />
  );
}
