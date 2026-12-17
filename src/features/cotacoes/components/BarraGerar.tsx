"use client";

import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Separado from "@/components/Separado";
import { formatarReais } from "@/domain/cotacao/dinheiro";

export interface ResumoDoPlano {
  nome: string;
  mensalidadeCentavos: number;
  adesaoCentavos: number;
}

interface BarraGerarProps {
  aoGerar: () => void;
  bloqueado: boolean;
  gerando: boolean;
  resumo: ResumoDoPlano | null;
  aviso: string | null;
  erro: string | null;
}

export default function BarraGerar({ aoGerar, bloqueado, gerando, resumo, aviso, erro }: BarraGerarProps) {
  const barra = useRef<HTMLDivElement>(null);
  const [altura, setAltura] = useState<number | null>(null);

  useEffect(() => {
    const elemento = barra.current;
    if (!elemento) return;
    const medir = () => setAltura(elemento.getBoundingClientRect().height);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return (
    <>
      <div aria-hidden="true" className={altura === null ? "h-36" : undefined} style={altura === null ? undefined : { height: altura }} />
      <Paper
        ref={barra}
        square
        elevation={3}
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 md:bottom-0 md:left-64"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-3 md:px-8">
          {erro && (
            <Alert severity="error" role="alert">
              {erro}
            </Alert>
          )}
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-4">
            <div className="min-w-0" role="status">
              {resumo ? (
                <Typography variant="body2" component="p">
                  <Separado
                    partes={[
                      <span key="nome" className="font-bold">
                        {resumo.nome}
                      </span>,
                      <span key="mensalidade" className="whitespace-nowrap">
                        {formatarReais(resumo.mensalidadeCentavos)}/mês
                      </span>,
                      <span key="adesao" className="whitespace-nowrap">
                        Adesão {formatarReais(resumo.adesaoCentavos)}
                      </span>,
                    ]}
                  />
                </Typography>
              ) : (
                aviso && (
                  <Typography variant="body2" color="text.secondary" component="p">
                    {aviso}
                  </Typography>
                )
              )}
            </div>
            <Button
              variant="contained"
              size="large"
              onClick={aoGerar}
              disabled={bloqueado}
              loading={gerando}
              className="w-full shrink-0 md:w-auto"
            >
              Gerar cotação
            </Button>
          </div>
        </div>
      </Paper>
    </>
  );
}
