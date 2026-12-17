"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { dataEmSaoPaulo, dataValida } from "@/domain/cotacao/datas";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import BlocoFormulario from "@/features/negociacoes/components/BlocoFormulario";
import CamposVeiculo from "@/features/negociacoes/components/CamposVeiculo";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import { focarCampo } from "@/features/negociacoes/components/TelaNovaNegociacao";
import {
  errosQueContinuam,
  idDoCampo,
  paraDadosVeiculo,
  primeiroComErro,
  validarVeiculo,
  VEICULO_VAZIO,
  type ErrosDoFormulario,
  type EstadoVeiculo,
} from "@/features/negociacoes/formulario";
import { useOpcoes } from "@/features/negociacoes/hooks/useOpcoes";
import { formatarData, TITULO_DO_MOTIVO } from "../formatos";
import { useSimulacao } from "../hooks/useCotacao";
import {
  AJUSTES_INICIAIS,
  type AjustesCotacao,
  type PedidoSimulacao,
  type ItemComNome,
  type RespostaSimulacao,
  type VeiculoParaCalculo,
} from "../types";
import PainelPlanos, { type AtualizarAjustes } from "./PainelPlanos";

type SimulacaoBase = VeiculoParaCalculo & { data: string };

/** "Sudeste (sudeste)": o nome, e o código entre parênteses para quem confere a tabela. */
const comCodigo = (item: ItemComNome) => (item.nome === item.id ? item.nome : `${item.nome} (${item.id})`);

function Conferencia({ resposta }: { resposta: RespostaSimulacao }) {
  const { resultado, nomes } = resposta;
  if (resultado.status === "erro" || nomes === null) return null;
  const comuns: [string, string][] = [
    ["Regional", comCodigo(nomes.regional)],
    ["Tabela usada", comCodigo(nomes.tabela)],
    ["Categoria", nomes.categoria ? comCodigo(nomes.categoria) : "Nenhuma"],
  ];
  const linhas: [string, string][] =
    resultado.status === "ok"
      ? [
          ...comuns,
          ["Faixa", `${formatarReais(resultado.faixa[0])} a ${formatarReais(resultado.faixa[1])}`],
          ["Validade", formatarData(resultado.valida_ate)],
        ]
      : [...comuns, ["Motivo", TITULO_DO_MOTIVO[resultado.motivo]]];

  return (
    <Paper variant="outlined" className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {linhas.map(([rotulo, valor]) => (
        <div key={rotulo} className="flex flex-col">
          <Typography variant="caption" color="text.secondary">
            {rotulo}
          </Typography>
          <Typography variant="body2" className="font-medium break-words">
            {valor}
          </Typography>
        </div>
      ))}
    </Paper>
  );
}

export default function TelaSimular() {
  const opcoes = useOpcoes();
  const [veiculo, setVeiculo] = useState<EstadoVeiculo>(VEICULO_VAZIO);
  const [baseEscolhida, setBaseEscolhida] = useState<string | null>(null);
  const [data, setData] = useState(() => dataEmSaoPaulo(new Date()));
  const [erros, setErros] = useState<ErrosDoFormulario>({});
  const [simulacao, setSimulacao] = useState<SimulacaoBase | null>(null);
  const [ajustes, setAjustes] = useState<AjustesCotacao>(AJUSTES_INICIAIS);

  const pedido = useMemo<PedidoSimulacao | null>(
    () => (simulacao ? { ...simulacao, ...ajustes } : null),
    [simulacao, ajustes],
  );
  const simulada = useSimulacao(pedido);
  const mudarAjustes = useCallback<AtualizarAjustes>((atualizar) => setAjustes(atualizar), []);

  if (opcoes.isPending) return <Carregando texto="Carregando as bases..." />;
  if (opcoes.isError) return <Falha mensagem={opcoes.error.mensagem} aoTentarDeNovo={() => opcoes.refetch()} />;

  const { bases } = opcoes.data;
  const base = baseEscolhida ?? opcoes.data.base_do_usuario;

  const validar = (): ErrosDoFormulario => ({
    ...validarVeiculo(veiculo, bases.find((b) => b.id === base)),
    ...(dataValida(data) ? {} : { data: "Informe uma data válida." }),
  });
  const errosNaTela = errosQueContinuam(erros, validar());

  const simular = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const encontrados = validar();
    setErros(encontrados);
    if (primeiroComErro(encontrados)) {
      focarCampo(encontrados);
      return;
    }
    const v = paraDadosVeiculo(veiculo);
    setAjustes(AJUSTES_INICIAIS);
    setSimulacao({
      data,
      base,
      uf: v.uf,
      tipo: v.tipo,
      marca: v.marca,
      modelo: v.modelo,
      ano_modelo: v.ano_modelo,
      valor_fipe_centavos: v.valor_fipe_centavos,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <Alert severity="warning" variant="filled" className="sticky top-16 z-[5] md:top-2">
        Simulação: nada é gravado e não gera proposta.
      </Alert>

      <form noValidate onSubmit={simular} className="flex flex-col gap-4">
        <BlocoFormulario titulo="Data e veículo">
          <TextField
            id={idDoCampo("data")}
            type="date"
            label="Data da simulação"
            required
            value={data}
            onChange={(e) => setData(e.target.value)}
            error={Boolean(errosNaTela.data)}
            helperText={errosNaTela.data ?? "A tabela usada é a vigente nesta data."}
            className="sm:max-w-xs"
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <CamposVeiculo
            veiculo={veiculo}
            aoMudar={(atualizar) => setVeiculo(atualizar)}
            erros={errosNaTela}
            bases={bases}
            base={base}
            aoMudarBase={(nova) => {
              setBaseEscolhida(nova);
              setVeiculo((v) => ({ ...v, uf: "" }));
            }}
            comPlaca={false}
          />
        </BlocoFormulario>
        <div className="flex justify-end">
          <Button type="submit" variant="contained" size="large" className="w-full sm:w-auto">
            Simular
          </Button>
        </div>
      </form>

      {simulacao === null ? (
        <Typography variant="body2" color="text.secondary">
          Preencha a data e o veículo e toque em Simular para ver os planos.
        </Typography>
      ) : (
        <section aria-label="Resultado da simulação" className="flex flex-col gap-4">
          {simulada.data && <Conferencia resposta={simulada.data} />}
          <PainelPlanos
            resultado={simulada.data?.resultado}
            calculando={simulada.isFetching}
            erro={simulada.error}
            aoTentarDeNovo={() => simulada.refetch()}
            ajustes={ajustes}
            aoMudarAjustes={mudarAjustes}
            simulacao
          />
        </section>
      )}
    </div>
  );
}
