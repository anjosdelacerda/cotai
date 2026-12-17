"use client";

import { useState } from "react";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CampoDinheiro from "@/components/CampoDinheiro";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { esquemaAdicional } from "../esquemas";
import { useFormulario } from "../hooks/useFormulario";
import { useListaDaConfiguracao } from "../hooks/useCadastro";
import { listarComE } from "../regras";
import type { Adicional, OfertaNosPlanos } from "../types";
import CaixasDeMarcar from "./CaixasDeMarcar";
import JanelaDoFormulario from "./JanelaDoFormulario";
import TelaDeCadastro, { type PropsDoFormulario } from "./TelaDeCadastro";

function textoDosPlanos(quantidade: number): string {
  return quantidade === 1 ? "1 plano" : `${quantidade} planos`;
}

interface AplicarNosPlanosProps {
  oferta: OfertaNosPlanos;
  marcado: boolean;
  aoMudar: (marcado: boolean) => void;
}

function AplicarNosPlanos({ oferta, marcado, aoMudar }: AplicarNosPlanosProps) {
  const precosDiferentes = oferta.precos_centavos.length > 1;
  return (
    <Paper variant="outlined" className="flex flex-col gap-1 p-3">
      <FormControlLabel
        className="mr-0"
        control={<Checkbox checked={marcado} onChange={(evento) => aoMudar(evento.target.checked)} />}
        label={`Aplicar o novo preço nos ${textoDosPlanos(oferta.planos)} que já oferecem este adicional`}
      />
      <Typography variant="body2" color="text.secondary">
        {marcado
          ? "O preço fica igual em todos os planos e regionais que oferecem este adicional."
          : "Sem marcar, o novo preço vale só quando este adicional for incluído em um plano."}
      </Typography>
      {precosDiferentes && (
        <Typography variant="body2" color="warning.main" className="font-medium">
          Hoje os preços são diferentes entre eles: {listarComE(oferta.precos_centavos.map(formatarReais))}.
        </Typography>
      )}
    </Paper>
  );
}

function FormularioAdicional({ item, aoFechar, aoSalvar }: PropsDoFormulario<Adicional>) {
  const adicionais = useListaDaConfiguracao<Adicional>("adicionais");
  const [nome, setNome] = useState(item?.nome ?? "");
  const [preco, setPreco] = useState<number | null>(item?.preco_centavos ?? null);
  const [conflitos, setConflitos] = useState<string[]>(item?.conflita_com.map((c) => c.id) ?? []);
  const [aplicar, setAplicar] = useState(true);
  const formulario = useFormulario(esquemaAdicional, {
    recurso: "adicionais",
    id: item?.id ?? null,
    aviso: "Adicional salvo.",
    aoSalvar,
  });

  const mudouPreco = item !== null && preco !== null && preco !== item.preco_centavos;
  const mostrarAplicar = mudouPreco && item.oferta.planos > 0;

  return (
    <JanelaDoFormulario
      titulo={item ? "Editar adicional" : "Novo adicional"}
      salvando={formulario.salvando}
      erro={formulario.erroGeral}
      aoFechar={aoFechar}
      aoSalvar={() =>
        formulario.salvar({
          nome,
          preco_centavos: preco ?? Number.NaN,
          conflita_com: conflitos,
          aplicar_nos_planos: mostrarAplicar && aplicar,
        })
      }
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
      <CampoDinheiro
        label="Preço"
        valor={preco}
        aoMudar={setPreco}
        error={Boolean(formulario.erros.preco_centavos)}
        helperText={formulario.erros.preco_centavos ?? "Preço padrão, usado quando o adicional entra em um plano."}
        required
      />
      {mostrarAplicar && <AplicarNosPlanos oferta={item.oferta} marcado={aplicar} aoMudar={setAplicar} />}
      <CaixasDeMarcar
        legenda="Conflita com (não podem ir juntos no mesmo plano)"
        opcoes={(adicionais.data ?? []).filter((a) => a.id !== item?.id).map((a) => ({ id: a.id, rotulo: a.nome }))}
        marcados={conflitos}
        aoMudar={setConflitos}
        erro={formulario.erros.conflita_com}
        vazio={adicionais.isPending ? "Carregando os adicionais..." : "Nenhum outro adicional cadastrado."}
      />
    </JanelaDoFormulario>
  );
}

export default function TelaAdicionais() {
  return (
    <TelaDeCadastro<Adicional>
      recurso="adicionais"
      textos={{ novo: "Novo adicional", carregando: "Carregando os adicionais...", vazio: "Nenhum adicional cadastrado.", busca: "Nome ou conflito" }}
      colunas={[
        { rotulo: "Nome", valor: (a) => a.nome },
        { rotulo: "Preço", valor: (a) => formatarReais(a.preco_centavos) },
        { rotulo: "Conflita com", valor: (a) => a.conflita_com.map((c) => c.nome).join(", ") || "Nenhum" },
        { rotulo: "Em planos", valor: (a) => (a.oferta.planos > 0 ? textoDosPlanos(a.oferta.planos) : "Nenhum") },
      ]}
      camposDaBusca={(a) => a.conflita_com.map((c) => c.nome)}
      nomeDoItem={(a) => a.nome}
      podeExcluir
      Formulario={FormularioAdicional}
    />
  );
}
