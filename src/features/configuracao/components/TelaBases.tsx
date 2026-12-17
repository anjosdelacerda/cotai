"use client";

import { useState } from "react";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import TextField from "@mui/material/TextField";
import { esquemaBase } from "../esquemas";
import { useFormulario } from "../hooks/useFormulario";
import { useListaDaConfiguracao } from "../hooks/useCadastro";
import { ROTULO_DO_PUBLICO, type Base, type PublicoDaBase, type Regional } from "../types";
import CaixasDeMarcar from "./CaixasDeMarcar";
import JanelaDoFormulario from "./JanelaDoFormulario";
import TelaDeCadastro, { type PropsDoFormulario } from "./TelaDeCadastro";

const PUBLICOS: PublicoDaBase[] = ["interno", "externo"];

function FormularioBase({ item, aoFechar, aoSalvar }: PropsDoFormulario<Base>) {
  const regionais = useListaDaConfiguracao<Regional>("regionais");
  const [nome, setNome] = useState(item?.nome ?? "");
  const [publico, setPublico] = useState<PublicoDaBase>(item?.publico ?? "interno");
  const [escolhidas, setEscolhidas] = useState<string[]>(item?.regionais.map((r) => r.id) ?? []);
  const formulario = useFormulario(esquemaBase, {
    recurso: "bases",
    id: item?.id ?? null,
    aviso: "Base salva.",
    aoSalvar,
  });

  return (
    <JanelaDoFormulario
      titulo={item ? "Editar base" : "Nova base"}
      salvando={formulario.salvando}
      erro={formulario.erroGeral ?? (regionais.isError ? regionais.error.mensagem : null)}
      aoFechar={aoFechar}
      aoSalvar={() => formulario.salvar({ nome, publico, regionais: escolhidas })}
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
        <FormLabel id="publico-da-base">Público</FormLabel>
        <RadioGroup
          row
          aria-labelledby="publico-da-base"
          value={publico}
          onChange={(evento) => setPublico(evento.target.value === "externo" ? "externo" : "interno")}
        >
          {PUBLICOS.map((p) => (
            <FormControlLabel key={p} value={p} control={<Radio />} label={ROTULO_DO_PUBLICO[p]} />
          ))}
        </RadioGroup>
      </FormControl>
      <CaixasDeMarcar
        legenda="Regionais que atende (pelo menos uma)"
        opcoes={(regionais.data ?? []).map((r) => ({ id: r.id, rotulo: r.nome }))}
        marcados={escolhidas}
        aoMudar={setEscolhidas}
        erro={formulario.erros.regionais}
        vazio={regionais.isPending ? "Carregando as regionais..." : "Nenhuma regional cadastrada."}
      />
    </JanelaDoFormulario>
  );
}

export default function TelaBases() {
  return (
    <TelaDeCadastro<Base>
      recurso="bases"
      textos={{ novo: "Nova base", carregando: "Carregando as bases...", vazio: "Nenhuma base cadastrada.", busca: "Nome ou regional" }}
      colunas={[
        { rotulo: "Nome", valor: (b) => b.nome },
        { rotulo: "Público", valor: (b) => ROTULO_DO_PUBLICO[b.publico] },
        { rotulo: "Regionais", valor: (b) => b.regionais.map((r) => r.nome).join(", ") || "Nenhuma" },
      ]}
      camposDaBusca={(b) => [ROTULO_DO_PUBLICO[b.publico], ...b.regionais.map((r) => r.nome)]}
      nomeDoItem={(b) => b.nome}
      podeExcluir
      Formulario={FormularioBase}
    />
  );
}
