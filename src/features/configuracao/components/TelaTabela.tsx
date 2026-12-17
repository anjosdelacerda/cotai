"use client";

import { useState } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CampoDinheiro from "@/components/CampoDinheiro";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import { errosPorCampo, esquemaDadosDaTabela } from "../esquemas";
import { useGravar, useItemDaConfiguracao } from "../hooks/useCadastro";
import { mesmoConteudo } from "../precos";
import type { DadosDaTabela, FaixaDetalhada, TabelaDetalhada } from "../types";
import AvisoDeSaida from "./AvisoDeSaida";
import ConfirmarAcao from "./ConfirmarAcao";
import FaixasDaCategoria from "./FaixasDaCategoria";
import JanelaDaFaixa from "./JanelaDaFaixa";
import SituacaoDaTabela from "./SituacaoDaTabela";

interface DadosEmEdicao {
  nome: string;
  vigente_de: string;
  vigente_ate: string;
  adesao_padrao_centavos: number | null;
}

function dadosEmEdicao(tabela: TabelaDetalhada): DadosEmEdicao {
  return {
    nome: tabela.nome,
    vigente_de: tabela.vigente_de,
    vigente_ate: tabela.vigente_ate ?? "",
    adesao_padrao_centavos: tabela.adesao_padrao_centavos,
  };
}

function VoltarParaTabelas() {
  return (
    <Button component={Link} href="/configuracao/tabelas-de-precos" variant="text" className="self-start">
      Voltar para as tabelas
    </Button>
  );
}

function DadosDaTabelaEmEdicao({ tabela, aoSalvar }: { tabela: TabelaDetalhada; aoSalvar: (aviso: string) => void }) {
  const gravar = useGravar<DadosDaTabela>("tabelas");
  const [dados, setDados] = useState(() => dadosEmEdicao(tabela));
  const [salvos, setSalvos] = useState(() => dadosEmEdicao(tabela));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [confirmacao, setConfirmacao] = useState<string | null>(null);
  const sujo = !mesmoConteudo(dados, salvos);

  const enviar = (confirmado: boolean) => {
    const pedido = {
      nome: dados.nome,
      vigente_de: dados.vigente_de,
      vigente_ate: dados.vigente_ate === "" ? null : dados.vigente_ate,
      adesao_padrao_centavos: dados.adesao_padrao_centavos ?? Number.NaN,
      confirmado,
    };
    const lido = esquemaDadosDaTabela.safeParse(pedido);
    setErros(errosPorCampo(lido));
    if (!lido.success) return;
    gravar.mutate(
      { id: tabela.id, dados: lido.data },
      {
        onSuccess: () => {
          setSalvos(dados);
          setConfirmacao(null);
          aoSalvar("Tabela salva.");
        },
        onError: (erro) => {
          if (erro.codigo === "regional_sem_tabela_hoje") setConfirmacao(erro.mensagem);
        },
      },
    );
  };

  const erroGeral = gravar.error && gravar.error.codigo !== "regional_sem_tabela_hoje" ? gravar.error.mensagem : null;

  return (
    <Paper variant="outlined" className="flex flex-col gap-4 p-4" component="section" aria-labelledby="titulo-dados-tabela">
      <AvisoDeSaida sujo={sujo} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography id="titulo-dados-tabela" variant="h6" component="h2">
          Dados da tabela
        </Typography>
        <SituacaoDaTabela situacao={tabela.situacao} />
      </div>
      <Typography variant="body2" color="text.secondary">
        Regional: {tabela.regional.nome}
      </Typography>
      {erroGeral && (
        <Alert severity="error" role="alert">
          {erroGeral}
        </Alert>
      )}
      <TextField
        label="Nome"
        value={dados.nome}
        onChange={(evento) => setDados({ ...dados, nome: evento.target.value })}
        error={Boolean(erros.nome)}
        helperText={erros.nome}
        required
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TextField
          label="Vigente de"
          type="date"
          value={dados.vigente_de}
          onChange={(evento) => setDados({ ...dados, vigente_de: evento.target.value })}
          error={Boolean(erros.vigente_de)}
          helperText={erros.vigente_de}
          required
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="Vigente até"
          type="date"
          value={dados.vigente_ate}
          onChange={(evento) => setDados({ ...dados, vigente_ate: evento.target.value })}
          error={Boolean(erros.vigente_ate)}
          helperText={erros.vigente_ate ?? "Vazio: sem data para acabar."}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <CampoDinheiro
          label="Adesão padrão"
          valor={dados.adesao_padrao_centavos}
          aoMudar={(centavos) => setDados({ ...dados, adesao_padrao_centavos: centavos })}
          error={Boolean(erros.adesao_padrao_centavos)}
          helperText={erros.adesao_padrao_centavos ?? "Vale nas faixas sem adesão própria."}
          required
        />
      </div>
      <div className="flex flex-nowrap justify-end gap-2">
        <Button
          onClick={() => {
            setDados(salvos);
            setErros({});
          }}
          disabled={!sujo || gravar.isPending}
        >
          Descartar
        </Button>
        <Button variant="contained" onClick={() => enviar(false)} disabled={!sujo || gravar.isPending}>
          {gravar.isPending ? "Salvando..." : "Salvar"}
        </Button>
      </div>

      {confirmacao !== null && (
        <ConfirmarAcao
          titulo="Deixar a regional sem tabela hoje?"
          rotuloDoConfirmar="Salvar mesmo assim"
          perigoso
          ocupado={gravar.isPending}
          aoConfirmar={() => enviar(true)}
          aoCancelar={() => setConfirmacao(null)}
        >
          {confirmacao}
        </ConfirmarAcao>
      )}
    </Paper>
  );
}

function FaixasDaTabela({ tabela, aoSalvar }: { tabela: TabelaDetalhada; aoSalvar: (aviso: string) => void }) {
  const [categoriaId, setCategoriaId] = useState(tabela.categorias[0]?.id ?? "");
  const [faixaAberta, setFaixaAberta] = useState<FaixaDetalhada | null>(null);
  const categoria = tabela.categorias.find((c) => c.id === categoriaId) ?? null;
  const planos = categoria ? tabela.planos.filter((p) => p.tipo_veiculo === categoria.tipo_veiculo) : [];
  const faixas = tabela.faixas
    .filter((f) => f.categoria_id === categoriaId)
    .sort((a, b) => a.fipe_de_centavos - b.fipe_de_centavos);

  return (
    <Paper variant="outlined" className="flex flex-col gap-4 p-4" component="section" aria-labelledby="titulo-faixas">
      <Typography id="titulo-faixas" variant="h6" component="h2">
        Faixas de preço
      </Typography>
      {tabela.categorias.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Esta tabela não tem faixas.
        </Typography>
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <TextField
              select
              label="Categoria"
              value={categoriaId}
              onChange={(evento) => setCategoriaId(evento.target.value)}
              className="sm:min-w-72"
            >
              {tabela.categorias.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.nome}
                </MenuItem>
              ))}
            </TextField>
            {categoria && (
              <Typography variant="body2" color="text.secondary">
                Teto da categoria: {formatarReais(categoria.teto_centavos)}. Os limites das faixas não mudam por aqui.
              </Typography>
            )}
          </div>
          <FaixasDaCategoria
            faixas={faixas}
            planos={planos}
            adesaoPadrao={tabela.adesao_padrao_centavos}
            aoEditar={setFaixaAberta}
          />
        </>
      )}
      {faixaAberta && (
        <JanelaDaFaixa
          faixa={faixaAberta}
          planos={planos}
          nomeDaRegional={tabela.regional.nome}
          adesaoPadrao={tabela.adesao_padrao_centavos}
          aoFechar={() => setFaixaAberta(null)}
          aoSalvar={() => {
            setFaixaAberta(null);
            aoSalvar("Faixa salva.");
          }}
        />
      )}
    </Paper>
  );
}

export default function TelaTabela({ id }: { id: string }) {
  const tabela = useItemDaConfiguracao<TabelaDetalhada>("tabelas", id);
  const [aviso, setAviso] = useState<string | null>(null);

  if (tabela.isPending) return <Carregando texto="Carregando a tabela..." />;
  if (tabela.isError)
    return (
      <div className="flex flex-col gap-4">
        <VoltarParaTabelas />
        <Falha mensagem={tabela.error.mensagem} aoTentarDeNovo={() => tabela.refetch()} />
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <VoltarParaTabelas />
      <DadosDaTabelaEmEdicao key={tabela.data.id} tabela={tabela.data} aoSalvar={setAviso} />
      <FaixasDaTabela key={`faixas-${tabela.data.id}`} tabela={tabela.data} aoSalvar={setAviso} />
      <Snackbar
        open={aviso !== null}
        autoHideDuration={4000}
        onClose={(_evento, motivo) => {
          if (motivo !== "clickaway") setAviso(null);
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: "calc(4rem + env(safe-area-inset-bottom) + 0.5rem)", md: "1.5rem" } }}
      >
        {aviso ? (
          <Alert severity="success" variant="filled" onClose={() => setAviso(null)}>
            {aviso}
          </Alert>
        ) : undefined}
      </Snackbar>
    </div>
  );
}
