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
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import { ROTULO_DO_TIPO } from "@/features/negociacoes/types";
import { errosPorCampo, esquemaComposicao, esquemaDadosDoPlano } from "../esquemas";
import { useGravar, useGravarComposicao, useItemDaConfiguracao, useListaDaConfiguracao } from "../hooks/useCadastro";
import { composicaoEmEdicao, mesmoConteudo } from "../precos";
import type { Adicional, DadosDoPlano, PlanoDetalhado, Regional, Servico } from "../types";
import AvisoDeSaida from "./AvisoDeSaida";
import BarraDeSalvar from "./BarraDeSalvar";
import CaixasDeMarcar from "./CaixasDeMarcar";
import ConfirmarAcao from "./ConfirmarAcao";
import EditorDaComposicao from "./EditorDaComposicao";
import { numeroDoTexto } from "./TelaPlanos";

interface DadosEmEdicao {
  nome: string;
  descricao: string;
  ordem: string;
  regionais: string[];
}

interface EditorDoPlanoProps {
  plano: PlanoDetalhado;
  regionais: Regional[];
  servicos: Servico[];
  adicionais: Adicional[];
}

function dadosEmEdicao(plano: PlanoDetalhado): DadosEmEdicao {
  return {
    nome: plano.nome,
    descricao: plano.descricao ?? "",
    ordem: String(plano.ordem),
    regionais: plano.regionais.map((r) => r.id).sort(),
  };
}

function regionalInicial(plano: PlanoDetalhado, regionais: Regional[]): string {
  return plano.regionais[0]?.id ?? regionais[0]?.id ?? "";
}

function VoltarParaPlanos() {
  return (
    <Button component={Link} href="/configuracao/planos" variant="text" className="self-start">
      Voltar para os planos
    </Button>
  );
}

function EditorDoPlano({ plano, regionais, servicos, adicionais }: EditorDoPlanoProps) {
  const gravarDados = useGravar<DadosDoPlano>("planos");
  const gravarComposicao = useGravarComposicao(plano.id);
  const [dados, setDados] = useState(() => dadosEmEdicao(plano));
  const [dadosSalvos, setDadosSalvos] = useState(() => dadosEmEdicao(plano));
  const [regionalId, setRegionalId] = useState(() => regionalInicial(plano, regionais));
  const [composicao, setComposicao] = useState(() => composicaoEmEdicao(plano.composicoes[regionalId]));
  const [composicaoSalva, setComposicaoSalva] = useState(composicao);
  const [trocaPendente, setTrocaPendente] = useState<string | null>(null);
  const [copiarDe, setCopiarDe] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroDaComposicao, setErroDaComposicao] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const dadosSujos = !mesmoConteudo({ ...dados, regionais: [...dados.regionais].sort() }, dadosSalvos);
  const composicaoSuja = !mesmoConteudo(composicao, composicaoSalva);
  const sujo = dadosSujos || composicaoSuja;
  const salvando = gravarDados.isPending || gravarComposicao.isPending;
  const nomeDaRegional = (id: string) => regionais.find((r) => r.id === id)?.nome ?? id;
  const atendida = (id: string) => dados.regionais.includes(id);
  const origensDaCopia = regionais.filter(
    (r) => r.id !== regionalId && (plano.composicoes[r.id]?.servicos.length ?? 0) + (plano.composicoes[r.id]?.adicionais.length ?? 0) > 0,
  );

  const abrirRegional = (id: string) => {
    const salva = composicaoEmEdicao(plano.composicoes[id]);
    setRegionalId(id);
    setComposicao(salva);
    setComposicaoSalva(salva);
    setErroDaComposicao(null);
    setCopiarDe("");
  };

  const pedirRegional = (id: string) => {
    if (id === regionalId) return;
    if (composicaoSuja) setTrocaPendente(id);
    else abrirRegional(id);
  };

  const descartar = () => {
    setDados(dadosSalvos);
    setComposicao(composicaoSalva);
    setErros({});
    setErroDaComposicao(null);
  };

  const salvar = async () => {
    const pedidoDosDados = { nome: dados.nome, descricao: dados.descricao, ordem: numeroDoTexto(dados.ordem), regionais: dados.regionais };
    const lidoDados = esquemaDadosDoPlano.safeParse(pedidoDosDados);
    const lidaComposicao = esquemaComposicao.safeParse({
      servicos: composicao.servicos,
      adicionais: composicao.adicionais,
    });
    setErros(errosPorCampo(lidoDados));
    setErroDaComposicao(lidaComposicao.success ? null : (lidaComposicao.error.issues[0]?.message ?? "Confira a composição."));
    if (!lidoDados.success || !lidaComposicao.success) return;
    gravarDados.reset();
    gravarComposicao.reset();
    try {
      if (dadosSujos) {
        await gravarDados.mutateAsync({ id: plano.id, dados: lidoDados.data });
        setDadosSalvos({ ...dados, regionais: [...dados.regionais].sort() });
      }
      if (composicaoSuja) {
        await gravarComposicao.mutateAsync({ regionalId, composicao: lidaComposicao.data });
        setComposicaoSalva(composicao);
      }
      setAviso("Plano salvo.");
    } catch {
      return;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <AvisoDeSaida sujo={sujo} />
      <VoltarParaPlanos />

      <Paper variant="outlined" className="flex flex-col gap-4 p-4" component="section" aria-labelledby="titulo-dados">
        <Typography id="titulo-dados" variant="h6" component="h2">
          Dados do plano
        </Typography>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_8rem]">
          <TextField
            label="Nome"
            value={dados.nome}
            onChange={(evento) => setDados({ ...dados, nome: evento.target.value })}
            error={Boolean(erros.nome)}
            helperText={erros.nome}
            required
          />
          <TextField
            label="Ordem"
            value={dados.ordem}
            onChange={(evento) => setDados({ ...dados, ordem: evento.target.value.replace(/\D/g, "") })}
            error={Boolean(erros.ordem)}
            helperText={erros.ordem}
            required
            slotProps={{ htmlInput: { inputMode: "numeric", autoComplete: "off" } }}
          />
        </div>
        <TextField
          label="Descrição"
          value={dados.descricao}
          onChange={(evento) => setDados({ ...dados, descricao: evento.target.value })}
          error={Boolean(erros.descricao)}
          helperText={erros.descricao}
          multiline
          minRows={2}
        />
        <TextField
          label="Tipo de veículo"
          value={ROTULO_DO_TIPO[plano.tipo_veiculo]}
          helperText="O tipo de veículo não muda depois de criar o plano."
          slotProps={{ input: { readOnly: true } }}
        />
        <CaixasDeMarcar
          legenda="Regionais que o plano atende"
          opcoes={regionais.map((r) => ({ id: r.id, rotulo: r.nome }))}
          marcados={dados.regionais}
          aoMudar={(marcados) => setDados({ ...dados, regionais: marcados })}
          erro={erros.regionais}
          vazio="Nenhuma regional cadastrada."
        />
        <Typography variant="caption" color="text.secondary">
          Desmarcar uma regional não apaga a composição dela: se voltar a marcar, ela está lá.
        </Typography>
      </Paper>

      <Paper variant="outlined" className="flex flex-col gap-4 p-4" component="section" aria-labelledby="titulo-composicao">
        <Typography id="titulo-composicao" variant="h6" component="h2">
          Composição por regional
        </Typography>
        {regionais.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Cadastre uma regional para montar a composição.
          </Typography>
        ) : (
          <>
            <TextField select label="Regional" value={regionalId} onChange={(evento) => pedirRegional(evento.target.value)}>
              {regionais.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {atendida(r.id) ? r.nome : `${r.nome} (não atendida)`}
                </MenuItem>
              ))}
            </TextField>
            {!atendida(regionalId) && (
              <Alert severity="info">
                O plano não atende {nomeDaRegional(regionalId)}. A composição fica guardada, mas só aparece na cotação se a regional for marcada nos dados do plano.
              </Alert>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <TextField
                select
                size="small"
                label="Copiar de outra regional"
                value={origensDaCopia.some((r) => r.id === copiarDe) ? copiarDe : ""}
                onChange={(evento) => setCopiarDe(evento.target.value)}
                disabled={origensDaCopia.length === 0}
                helperText={origensDaCopia.length === 0 ? "Nenhuma outra regional tem composição salva." : "Preenche o formulário. Só grava ao salvar."}
                className="sm:min-w-72"
              >
                {origensDaCopia.map((r) => (
                  <MenuItem key={r.id} value={r.id}>
                    {r.nome}
                  </MenuItem>
                ))}
              </TextField>
              <Button
                variant="outlined"
                disabled={!origensDaCopia.some((r) => r.id === copiarDe)}
                onClick={() => {
                  setComposicao(composicaoEmEdicao(plano.composicoes[copiarDe]));
                  setCopiarDe("");
                }}
              >
                Copiar
              </Button>
            </div>
            {erroDaComposicao && (
              <Alert severity="error" role="alert">
                {erroDaComposicao}
              </Alert>
            )}
            <EditorDaComposicao composicao={composicao} aoMudar={setComposicao} servicos={servicos} adicionais={adicionais} />
          </>
        )}
      </Paper>

      <BarraDeSalvar
        sujo={sujo}
        salvando={salvando}
        erro={gravarDados.error?.mensagem ?? gravarComposicao.error?.mensagem ?? null}
        aoSalvar={salvar}
        aoDescartar={descartar}
      />

      {trocaPendente !== null && (
        <ConfirmarAcao
          titulo="Trocar de regional sem salvar?"
          rotuloDoConfirmar="Descartar e trocar"
          rotuloDoCancelar="Continuar editando"
          perigoso
          aoConfirmar={() => {
            abrirRegional(trocaPendente);
            setTrocaPendente(null);
          }}
          aoCancelar={() => setTrocaPendente(null)}
        >
          A composição de {nomeDaRegional(regionalId)} tem mudanças não salvas. Se trocar agora, elas se perdem.
        </ConfirmarAcao>
      )}

      <Snackbar
        open={aviso !== null}
        autoHideDuration={4000}
        onClose={(_evento, motivo) => {
          if (motivo !== "clickaway") setAviso(null);
        }}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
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

export default function TelaPlano({ id }: { id: string }) {
  const plano = useItemDaConfiguracao<PlanoDetalhado>("planos", id);
  const regionais = useListaDaConfiguracao<Regional>("regionais");
  const servicos = useListaDaConfiguracao<Servico>("servicos");
  const adicionais = useListaDaConfiguracao<Adicional>("adicionais");
  const consultas = [plano, regionais, servicos, adicionais];
  const falha = consultas.find((consulta) => consulta.isError)?.error;

  if (falha)
    return (
      <div className="flex flex-col gap-4">
        <VoltarParaPlanos />
        <Falha mensagem={falha.mensagem} aoTentarDeNovo={() => consultas.forEach((consulta) => consulta.refetch())} />
      </div>
    );
  if (!plano.data || !regionais.data || !servicos.data || !adicionais.data) return <Carregando texto="Carregando o plano..." />;

  return (
    <EditorDoPlano
      key={plano.data.id}
      plano={plano.data}
      regionais={regionais.data}
      servicos={servicos.data}
      adicionais={adicionais.data}
    />
  );
}
