"use client";

import Link from "next/link";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import AddRounded from "@mui/icons-material/AddRounded";
import Separado from "@/components/Separado";
import type { Papel } from "@/features/auth/types";
import { textoDaMensalidade, textoDoTempoNaEtapa } from "@/features/funil/funil";
import { useAgora } from "@/features/funil/hooks/useAgora";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import { ROTULO_DA_ETAPA } from "@/features/negociacoes/types";
import { useInicio } from "../hooks/useInicio";

interface TelaInicioProps {
  nome: string;
  papel: Papel;
}

interface NumeroProps {
  titulo: string;
  /** No celular, onde os três ficam lado a lado. */
  tituloCurto: string;
  valor: number;
  detalhe?: string;
  /** Sem link, o número só informa. */
  href?: string;
  compacto: boolean;
}

function Numero({ titulo, tituloCurto, valor, detalhe, href, compacto }: NumeroProps) {
  const conteudo = (
    <>
      <Typography
        variant={compacto ? "caption" : "body2"}
        color="text.secondary"
        component="h3"
        title={compacto ? titulo : undefined}
      >
        {compacto ? tituloCurto : titulo}
      </Typography>
      <Typography variant={compacto ? "h5" : "h3"} component="p" className="font-bold">
        {valor}
      </Typography>
      {detalhe && (
        <Typography variant={compacto ? "caption" : "body2"} color="text.secondary">
          {detalhe}
        </Typography>
      )}
    </>
  );
  const classes = `flex min-w-0 flex-col ${compacto ? "gap-0.5 p-2.5" : "gap-1 p-5"}`;
  return href ? (
    <Paper
      variant="outlined"
      component={Link}
      href={href}
      className={`${classes} text-inherit no-underline transition-colors hover:border-primary`}
    >
      {conteudo}
    </Paper>
  ) : (
    <Paper variant="outlined" className={classes}>
      {conteudo}
    </Paper>
  );
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

export default function TelaInicio({ nome, papel }: TelaInicioProps) {
  const resumo = useInicio();
  const agora = useAgora();
  const tema = useTheme();
  // No celular os três números ficam lado a lado, pequenos, para "Continue de onde parou" aparecer logo.
  const compacto = useMediaQuery(tema.breakpoints.down("sm"));
  const ehAdmin = papel === "admin";

  const cabecalho = (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <Typography variant="h5" component="h1" className="font-bold">
          Olá, {primeiroNome(nome)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {ehAdmin ? "O resumo do dia de toda a equipe." : "O resumo do seu dia."}
        </Typography>
      </div>
      <Button component={Link} href="/negociacoes/nova" variant="contained" startIcon={<AddRounded />}>
        Nova negociação
      </Button>
    </header>
  );

  if (resumo.isPending) {
    return (
      <div className="flex flex-col gap-6">
        {cabecalho}
        <Carregando texto="Carregando o resumo do dia..." />
      </div>
    );
  }
  if (resumo.isError) {
    return (
      <div className="flex flex-col gap-6">
        {cabecalho}
        <Falha mensagem={resumo.error.mensagem} aoTentarDeNovo={() => resumo.refetch()} />
      </div>
    );
  }

  const dados = resumo.data;

  if (dados.total_negociacoes === 0) {
    return (
      <div className="flex flex-col gap-6">
        {cabecalho}
        <Paper variant="outlined" className="flex flex-col items-start gap-3 p-5">
          <Typography variant="h6" component="h2" className="font-bold">
            Boas-vindas ao Cotai
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {ehAdmin
              ? "A equipe ainda não tem nenhuma negociação."
              : "Você ainda não tem nenhuma negociação."}{" "}
            O primeiro passo é cadastrar o cliente e o veículo em uma nova negociação. Depois é só escolher o plano e
            gerar a cotação.
          </Typography>
          <Button component={Link} href="/negociacoes/nova" variant="contained">
            Começar a primeira negociação
          </Button>
        </Paper>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {cabecalho}

      <section aria-labelledby="titulo-numeros" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Typography id="titulo-numeros" variant="subtitle1" component="h2" className="font-bold">
            Hoje
          </Typography>
          {ehAdmin && <Chip size="small" color="secondary" variant="outlined" label="Números de toda a equipe" />}
        </div>
        <div className={`grid grid-cols-3 ${compacto ? "gap-2" : "gap-3"}`}>
          <Numero
            titulo="Negociações abertas"
            tituloCurto="Abertas"
            valor={dados.abertas}
            href="/negociacoes/funil"
            compacto={compacto}
          />
          <Numero
            titulo="Propostas enviadas hoje"
            tituloCurto="Propostas hoje"
            valor={dados.propostas_hoje}
            compacto={compacto}
          />
          <Numero
            titulo="Vendas hoje"
            tituloCurto="Vendas hoje"
            valor={dados.vendas_hoje}
            detalhe={`No mês: ${dados.vendas_mes}`}
            href="/negociacoes/funil?etapa=venda"
            compacto={compacto}
          />
        </div>
      </section>

      <section aria-labelledby="titulo-continue" className="flex flex-col gap-2">
        <Typography id="titulo-continue" variant="subtitle1" component="h2" className="font-bold">
          Continue de onde parou
        </Typography>
        {dados.recentes.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Nenhuma negociação aberta agora.
          </Typography>
        ) : (
          <Paper variant="outlined" component="ul" className="m-0 flex list-none flex-col divide-y divide-borda p-0">
            {dados.recentes.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/negociacoes/${n.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-inherit no-underline hover:bg-fundo"
                >
                  <div className="flex min-w-0 flex-col">
                    <Typography variant="body2" className="font-bold break-words">
                      {n.cliente.nome}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <Separado
                        partes={[
                          [n.veiculo.marca, n.veiculo.modelo].join(" "),
                          textoDaMensalidade(n),
                          ehAdmin && n.vendedor.nome,
                        ]}
                      />
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {textoDoTempoNaEtapa(n.etapa_mudou_em, agora)}
                    </Typography>
                  </div>
                  <Chip size="small" variant="outlined" label={ROTULO_DA_ETAPA[n.etapa]} />
                </Link>
              </li>
            ))}
          </Paper>
        )}
      </section>
    </div>
  );
}
