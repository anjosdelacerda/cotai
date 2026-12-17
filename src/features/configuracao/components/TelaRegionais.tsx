"use client";

import { useState } from "react";
import TextField from "@mui/material/TextField";
import Separado from "@/components/Separado";
import { NOMES_DOS_ESTADOS } from "@/features/negociacoes/estados";
import { esquemaRegional } from "../esquemas";
import { useFormulario } from "../hooks/useFormulario";
import { useListaDaConfiguracao } from "../hooks/useCadastro";
import type { Regional } from "../types";
import CaixasDeMarcar from "./CaixasDeMarcar";
import JanelaDoFormulario from "./JanelaDoFormulario";
import TelaDeCadastro, { type PropsDoFormulario } from "./TelaDeCadastro";

const SIGLAS = Object.keys(NOMES_DOS_ESTADOS).sort();

function FormularioRegional({ item, aoFechar, aoSalvar }: PropsDoFormulario<Regional>) {
  const regionais = useListaDaConfiguracao<Regional>("regionais");
  const [nome, setNome] = useState(item?.nome ?? "");
  const [ufs, setUfs] = useState<string[]>(item?.ufs ?? []);
  const formulario = useFormulario(esquemaRegional, {
    recurso: "regionais",
    id: item?.id ?? null,
    aviso: "Regional salva.",
    aoSalvar,
  });

  const donoDoEstado = new Map(
    (regionais.data ?? []).filter((r) => r.id !== item?.id).flatMap((r) => r.ufs.map((uf) => [uf, r.nome] as const)),
  );
  const opcoes = SIGLAS.map((uf) => {
    const dono = donoDoEstado.get(uf);
    return { id: uf, rotulo: <Separado partes={[uf, NOMES_DOS_ESTADOS[uf]]} />, bloqueio: dono ? `Da regional ${dono}` : undefined };
  });

  return (
    <JanelaDoFormulario
      titulo={item ? "Editar regional" : "Nova regional"}
      salvando={formulario.salvando}
      erro={formulario.erroGeral}
      aoFechar={aoFechar}
      aoSalvar={() => formulario.salvar({ nome, ufs })}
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
      <CaixasDeMarcar
        legenda="Estados (cada estado fica em uma regional só)"
        opcoes={opcoes}
        marcados={ufs}
        aoMudar={setUfs}
        erro={formulario.erros.ufs}
      />
    </JanelaDoFormulario>
  );
}

export default function TelaRegionais() {
  return (
    <TelaDeCadastro<Regional>
      recurso="regionais"
      textos={{
        novo: "Nova regional",
        carregando: "Carregando as regionais...",
        vazio: "Nenhuma regional cadastrada.",
        busca: "Nome ou estado",
      }}
      colunas={[
        { rotulo: "Nome", valor: (r) => r.nome },
        { rotulo: "Estados", valor: (r) => (r.ufs.length > 0 ? r.ufs.join(", ") : "Nenhum") },
      ]}
      camposDaBusca={(r) => [...r.ufs, ...r.ufs.map((uf) => NOMES_DOS_ESTADOS[uf] ?? uf)]}
      nomeDoItem={(r) => r.nome}
      podeExcluir
      Formulario={FormularioRegional}
    />
  );
}
