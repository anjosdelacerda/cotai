"use client";

import { useState } from "react";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { esquemaServico } from "../esquemas";
import { useFormulario } from "../hooks/useFormulario";
import { ROTULO_DO_TIPO_DE_SERVICO, type Servico, type TipoDeServico } from "../types";
import JanelaDoFormulario from "./JanelaDoFormulario";
import TelaDeCadastro, { type PropsDoFormulario } from "./TelaDeCadastro";

const TIPOS: TipoDeServico[] = ["assistencia", "beneficio"];

function NomeEDescricao({ servico }: { servico: Servico }) {
  return (
    <span className="flex flex-col">
      <span>{servico.nome}</span>
      {servico.descricao && (
        <Typography variant="caption" color="text.secondary">
          {servico.descricao}
        </Typography>
      )}
    </span>
  );
}

function FormularioServico({ item, aoFechar, aoSalvar }: PropsDoFormulario<Servico>) {
  const [nome, setNome] = useState(item?.nome ?? "");
  const [tipo, setTipo] = useState<TipoDeServico>(item?.tipo ?? "assistencia");
  const [descricao, setDescricao] = useState(item?.descricao ?? "");
  const formulario = useFormulario(esquemaServico, {
    recurso: "servicos",
    id: item?.id ?? null,
    aviso: "Serviço salvo.",
    aoSalvar,
  });

  return (
    <JanelaDoFormulario
      titulo={item ? "Editar serviço" : "Novo serviço"}
      salvando={formulario.salvando}
      erro={formulario.erroGeral}
      aoFechar={aoFechar}
      aoSalvar={() => formulario.salvar({ nome, tipo, descricao })}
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
      <FormControl>
        <FormLabel id="tipo-do-servico">Tipo</FormLabel>
        <RadioGroup
          row
          aria-labelledby="tipo-do-servico"
          value={tipo}
          onChange={(evento) => setTipo(evento.target.value === "beneficio" ? "beneficio" : "assistencia")}
        >
          {TIPOS.map((t) => (
            <FormControlLabel key={t} value={t} control={<Radio />} label={ROTULO_DO_TIPO_DE_SERVICO[t]} />
          ))}
        </RadioGroup>
      </FormControl>
      <TextField
        label="Descrição"
        value={descricao}
        onChange={(evento) => setDescricao(evento.target.value)}
        error={Boolean(formulario.erros.descricao)}
        helperText={formulario.erros.descricao}
        multiline
        minRows={3}
      />
    </JanelaDoFormulario>
  );
}

export default function TelaServicos() {
  return (
    <TelaDeCadastro<Servico>
      recurso="servicos"
      textos={{ novo: "Novo serviço", carregando: "Carregando os serviços...", vazio: "Nenhum serviço cadastrado.", busca: "Nome, tipo ou descrição" }}
      colunas={[
        { rotulo: "Nome", valor: (s) => <NomeEDescricao servico={s} /> },
        { rotulo: "Tipo", valor: (s) => ROTULO_DO_TIPO_DE_SERVICO[s.tipo], naoQuebra: true },
      ]}
      camposDaBusca={(s) => [ROTULO_DO_TIPO_DE_SERVICO[s.tipo], s.descricao]}
      nomeDoItem={(s) => s.nome}
      podeExcluir
      Formulario={FormularioServico}
    />
  );
}
