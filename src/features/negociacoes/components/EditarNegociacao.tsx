"use client";

import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import {
  estadoDoCliente,
  errosQueContinuam,
  estadoDoVeiculo,
  paraDadosCliente,
  paraDadosVeiculo,
  primeiroComErro,
  validarCliente,
  validarVeiculo,
  type ErrosDoFormulario,
  type EstadoCliente,
  type EstadoVeiculo,
} from "../formulario";
import { useCorrigirNegociacao } from "../hooks/useNegociacao";
import { useOpcoes } from "../hooks/useOpcoes";
import type { Negociacao } from "../types";
import BlocoFormulario from "./BlocoFormulario";
import CamposCliente from "./CamposCliente";
import CamposVeiculo from "./CamposVeiculo";
import { Carregando, Falha } from "./EstadoDeCarregamento";
import { focarCampo } from "./TelaNovaNegociacao";

interface EditarNegociacaoProps {
  negociacao: Negociacao;
  aoFechar: () => void;
  aoSalvar: () => void;
}

/** Janela para corrigir cliente, veículo e base. Abre já preenchida. */
export default function EditarNegociacao({ negociacao, aoFechar, aoSalvar }: EditarNegociacaoProps) {
  const tema = useTheme();
  const telaCheia = useMediaQuery(tema.breakpoints.down("sm"));
  const opcoes = useOpcoes();
  const corrigir = useCorrigirNegociacao(negociacao.id);

  const [cliente, setCliente] = useState<EstadoCliente>(() => estadoDoCliente(negociacao.cliente));
  const [veiculo, setVeiculo] = useState<EstadoVeiculo>(() => estadoDoVeiculo(negociacao.veiculo));
  const [base, setBase] = useState(negociacao.base.id);
  const [erros, setErros] = useState<ErrosDoFormulario>({});

  const validar = (): ErrosDoFormulario => ({
    ...validarCliente(cliente),
    ...validarVeiculo(veiculo, opcoes.data?.bases.find((b) => b.id === base)),
  });
  const errosNaTela = errosQueContinuam(erros, validar());

  const salvar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (corrigir.isPending || !opcoes.data) return;
    const encontrados = validar();
    setErros(encontrados);
    if (primeiroComErro(encontrados)) {
      focarCampo(encontrados);
      return;
    }
    corrigir.mutate(
      { base, cliente: paraDadosCliente(cliente), veiculo: paraDadosVeiculo(veiculo) },
      { onSuccess: aoSalvar },
    );
  };

  return (
    <Dialog open onClose={corrigir.isPending ? undefined : aoFechar} fullScreen={telaCheia} maxWidth="md" fullWidth>
      <form noValidate onSubmit={salvar} className="flex h-full flex-col">
        <DialogTitle>Editar dados da negociação</DialogTitle>
        <DialogContent dividers className="flex flex-col gap-4">
          {opcoes.isPending && <Carregando texto="Carregando as bases..." />}
          {opcoes.isError && <Falha mensagem={opcoes.error.mensagem} aoTentarDeNovo={() => opcoes.refetch()} />}
          {opcoes.data && (
            <>
              <BlocoFormulario titulo="Cliente">
                <CamposCliente cliente={cliente} aoMudar={setCliente} erros={errosNaTela} desativado={corrigir.isPending} />
              </BlocoFormulario>
              <BlocoFormulario titulo="Veículo">
                <CamposVeiculo
                  veiculo={veiculo}
                  aoMudar={(atualizar) => setVeiculo(atualizar)}
                  erros={errosNaTela}
                  bases={opcoes.data.bases}
                  base={base}
                  aoMudarBase={(nova) => {
                    setBase(nova);
                    setVeiculo((v) => ({ ...v, uf: "" }));
                  }}
                  desativado={corrigir.isPending}
                />
              </BlocoFormulario>
            </>
          )}
          {corrigir.isError && (
            <Alert severity="error" role="alert">
              {corrigir.error.mensagem}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={aoFechar} disabled={corrigir.isPending}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={corrigir.isPending} disabled={!opcoes.data}>
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
