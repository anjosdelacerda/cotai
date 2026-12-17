"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import {
  CLIENTE_VAZIO,
  errosQueContinuam,
  idDoCampo,
  paraDadosCliente,
  paraDadosVeiculo,
  primeiroComErro,
  validarCliente,
  validarVeiculo,
  VEICULO_VAZIO,
  type ErrosDoFormulario,
  type EstadoCliente,
  type EstadoVeiculo,
} from "../formulario";
import { useCriarNegociacao } from "../hooks/useNegociacao";
import { useOpcoes } from "../hooks/useOpcoes";
import BlocoFormulario from "./BlocoFormulario";
import CamposCliente from "./CamposCliente";
import CamposVeiculo from "./CamposVeiculo";
import { Carregando, Falha } from "./EstadoDeCarregamento";

export function focarCampo(erros: ErrosDoFormulario): void {
  const campo = primeiroComErro(erros);
  if (campo) document.getElementById(idDoCampo(campo))?.focus();
}

export default function TelaNovaNegociacao() {
  const router = useRouter();
  const opcoes = useOpcoes();
  const criar = useCriarNegociacao();

  const [cliente, setCliente] = useState<EstadoCliente>(CLIENTE_VAZIO);
  const [veiculo, setVeiculo] = useState<EstadoVeiculo>(VEICULO_VAZIO);
  const [baseEscolhida, setBaseEscolhida] = useState<string | null>(null);
  const [erros, setErros] = useState<ErrosDoFormulario>({});

  if (opcoes.isPending) return <Carregando texto="Carregando as bases..." />;
  if (opcoes.isError) {
    return <Falha mensagem={opcoes.error.mensagem} aoTentarDeNovo={() => opcoes.refetch()} />;
  }

  const { bases } = opcoes.data;
  // Começa na base de quem está logado; a pessoa pode trocar.
  const base = baseEscolhida ?? opcoes.data.base_do_usuario;
  const ocupado = criar.isPending || criar.isSuccess;

  const validar = (): ErrosDoFormulario => ({
    ...validarCliente(cliente),
    ...validarVeiculo(veiculo, bases.find((b) => b.id === base)),
    ...(base ? {} : { base: "Escolha a base." }),
  });
  const errosNaTela = errosQueContinuam(erros, validar());

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (ocupado) return;
    const encontrados = validar();
    setErros(encontrados);
    if (primeiroComErro(encontrados)) {
      focarCampo(encontrados);
      return;
    }
    criar.mutate(
      { base, cliente: paraDadosCliente(cliente), veiculo: paraDadosVeiculo(veiculo) },
      { onSuccess: ({ id }) => router.push(`/negociacoes/${id}`) },
    );
  };

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      <BlocoFormulario titulo="Cliente">
        <CamposCliente cliente={cliente} aoMudar={setCliente} erros={errosNaTela} desativado={ocupado} />
      </BlocoFormulario>

      <BlocoFormulario titulo="Veículo">
        <CamposVeiculo
          veiculo={veiculo}
          aoMudar={(atualizar) => setVeiculo(atualizar)}
          erros={errosNaTela}
          bases={bases}
          base={base}
          aoMudarBase={(nova) => {
            setBaseEscolhida(nova);
            // Estado que a nova base não atende deixa de valer.
            setVeiculo((v) => ({ ...v, uf: "" }));
          }}
          desativado={ocupado}
        />
      </BlocoFormulario>

      {criar.isError && (
        <Alert severity="error" role="alert">
          {criar.error.mensagem}
        </Alert>
      )}

      <div className="flex justify-end">
        <Button type="submit" variant="contained" size="large" loading={ocupado} className="w-full sm:w-auto">
          Ver planos
        </Button>
      </div>
    </form>
  );
}
