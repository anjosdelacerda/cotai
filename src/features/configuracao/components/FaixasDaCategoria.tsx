"use client";

import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { textoDaAdesao, textoDaMensalidade, textoDaParticipacao } from "../precos";
import type { FaixaDetalhada, PlanoDaTabela } from "../types";
import { textoDosLimites } from "./JanelaDaFaixa";

interface FaixasDaCategoriaProps {
  faixas: FaixaDetalhada[];
  planos: PlanoDaTabela[];
  adesaoPadrao: number;
  aoEditar: (faixa: FaixaDetalhada) => void;
}

const textoDoRastreador = (faixa: FaixaDetalhada) => (faixa.cobra_rastreador ? "Exige" : "Não exige");

function colunasDaFaixa(faixa: FaixaDetalhada, planos: PlanoDaTabela[], adesaoPadrao: number) {
  return [
    ...planos.map((plano) => ({ rotulo: plano.nome, valor: textoDaMensalidade(faixa.mensalidades[plano.id]) })),
    { rotulo: "Adesão", valor: textoDaAdesao(faixa.adesao_centavos, adesaoPadrao) },
    { rotulo: "Participação", valor: textoDaParticipacao(faixa.participacao) },
    { rotulo: "Rastreador", valor: textoDoRastreador(faixa) },
  ];
}

export default function FaixasDaCategoria({ faixas, planos, adesaoPadrao, aoEditar }: FaixasDaCategoriaProps) {
  const tema = useTheme();
  const emTabela = useMediaQuery(tema.breakpoints.up("md"));

  if (faixas.length === 0)
    return (
      <Typography variant="body2" color="text.secondary">
        Esta categoria não tem faixas nesta tabela.
      </Typography>
    );

  if (emTabela)
    return (
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Faixa FIPE</TableCell>
              {colunasDaFaixa(faixas[0], planos, adesaoPadrao).map((coluna) => (
                <TableCell key={coluna.rotulo}>{coluna.rotulo}</TableCell>
              ))}
              <TableCell>
                <span className="sr-only">Ações</span>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {faixas.map((faixa) => (
              <TableRow key={faixa.id} hover>
                <TableCell className="whitespace-nowrap">{textoDosLimites(faixa)}</TableCell>
                {colunasDaFaixa(faixa, planos, adesaoPadrao).map((coluna) => (
                  <TableCell key={coluna.rotulo} className="whitespace-nowrap">
                    {coluna.valor}
                  </TableCell>
                ))}
                <TableCell className="w-px whitespace-nowrap">
                  <Button size="small" variant="outlined" onClick={() => aoEditar(faixa)}>
                    Editar
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );

  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {faixas.map((faixa) => (
        <li key={faixa.id}>
          <Paper variant="outlined" className="flex flex-col gap-2 p-3">
            <Typography variant="subtitle2" component="p">
              {textoDosLimites(faixa)}
            </Typography>
            <dl className="m-0 grid grid-cols-2 gap-2">
              {colunasDaFaixa(faixa, planos, adesaoPadrao).map((coluna) => (
                <div key={coluna.rotulo} className="flex min-w-0 flex-col">
                  <Typography variant="caption" color="text.secondary" component="dt">
                    {coluna.rotulo}
                  </Typography>
                  <Typography variant="body2" component="dd" className="m-0 break-words">
                    {coluna.valor}
                  </Typography>
                </div>
              ))}
            </dl>
            <Button size="small" variant="outlined" className="self-end" onClick={() => aoEditar(faixa)}>
              Editar
            </Button>
          </Paper>
        </li>
      ))}
    </ul>
  );
}
