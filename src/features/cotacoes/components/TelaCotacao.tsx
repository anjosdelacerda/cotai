"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Separado from "@/components/Separado";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { useAgora } from "@/features/funil/hooks/useAgora";
import { formatarPlaca, mascararCelular } from "@/features/negociacoes/campos";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import BotoesDaProposta from "@/features/propostas/components/BotoesDaProposta";
import { formatarData, formatarDataHora } from "../formatos";
import { useCotacaoGravada } from "../hooks/useCotacao";
import { esquecerRecemGerada, foiRecemGerada } from "../recemGerada";
import { formatarNumeroCotacao } from "../retrato";
import { situacaoDaValidade } from "../validade";
import CartaoPlano from "./CartaoPlano";
import ForaDaTabela from "./ForaDaTabela";

interface TelaCotacaoProps {
  id: string;
}

function Item({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <Typography variant="caption" color="text.secondary">
        {rotulo}
      </Typography>
      <Typography variant="body2" className="font-medium break-words">
        {valor}
      </Typography>
    </div>
  );
}

/** Mostra o retrato gravado. Não recalcula nada. */
export default function TelaCotacao({ id }: TelaCotacaoProps) {
  const cotacao = useCotacaoGravada(id);
  const agora = useAgora();
  // Lido uma vez ao abrir: o aviso fica até sair desta tela, e não volta ao abrir de novo.
  const [recemGerada] = useState(() => foiRecemGerada(id));
  useEffect(() => () => esquecerRecemGerada(id), [id]);

  if (cotacao.isPending) return <Carregando texto="Carregando a cotação..." />;
  if (cotacao.isError) {
    return (
      <Falha
        mensagem={cotacao.error.mensagem}
        aoTentarDeNovo={cotacao.error.status === 404 ? undefined : () => cotacao.refetch()}
      />
    );
  }

  const { retrato } = cotacao.data;
  const { veiculo } = retrato;
  const descricaoVeiculo = (
    <Separado partes={[veiculo.marca, veiculo.modelo, veiculo.ano_modelo ?? "ano não informado"]} />
  );
  const numero = formatarNumeroCotacao(cotacao.data.numero);
  const vencida = situacaoDaValidade(retrato.valida_ate, dataEmSaoPaulo(new Date(agora))) === "vencida";

  return (
    <div className="flex flex-col gap-6">
      {retrato.status === "ok" && retrato.valida_ate && (
        <BotoesDaProposta
          cotacaoId={cotacao.data.id}
          codigoPublico={cotacao.data.codigo_publico}
          nomeDoCliente={retrato.cliente.nome}
          celularDoCliente={cotacao.data.celular_do_cliente ?? retrato.cliente.celular}
          veiculo={[veiculo.marca, veiculo.modelo, veiculo.ano_modelo].filter((parte) => parte !== null).join(" ")}
          validaAte={retrato.valida_ate}
          vencida={vencida}
        />
      )}

      {recemGerada && (
        <Alert severity="success" role="status" variant="filled">
          Cotação nº {numero} gerada
        </Alert>
      )}

      <Paper variant="outlined" className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <Typography variant="h6" component="h2" className="font-bold">
              Cotação nº {numero}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              <Separado
                partes={[
                  `Gerada em ${formatarDataHora(cotacao.data.criada_em)}`,
                  retrato.valida_ate && `válida até ${formatarData(retrato.valida_ate)}`,
                ]}
              />
            </Typography>
          </div>
          <Chip
            size="small"
            variant="outlined"
            color={retrato.status === "ok" ? "success" : "warning"}
            label={retrato.status === "ok" ? "Com planos" : "Fora da tabela"}
          />
        </div>

        <Alert severity="info">Esta cotação não muda mais. Se precisar alterar algo, gere uma nova.</Alert>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Item
            rotulo="Cliente"
            valor={
              <Separado
                partes={[retrato.cliente.nome, mascararCelular(retrato.cliente.celular), retrato.cliente.email]}
              />
            }
          />
          <Item rotulo={veiculo.tipo_nome} valor={descricaoVeiculo} />
          <Item rotulo="Valor FIPE" valor={formatarReais(veiculo.valor_fipe_centavos)} />
          <Item rotulo="Placa" valor={veiculo.placa ? formatarPlaca(veiculo.placa) : "Não informada"} />
          <Item
            rotulo="Estado"
            valor={retrato.estado.uf ? `${retrato.estado.nome} (${retrato.estado.uf})` : "Não informado"}
          />
          <Item rotulo="Cotado por" valor={<Separado partes={[retrato.cotado_por.nome, retrato.base.nome]} />} />
          <Item rotulo="Tabela" valor={<Separado partes={[retrato.tabela.nome, retrato.regional.nome]} />} />
          {retrato.categoria && <Item rotulo="Categoria" valor={retrato.categoria.nome} />}
          {retrato.status === "ok" && (
            <Item
              rotulo="Plano escolhido"
              valor={retrato.plano_escolhido?.nome ?? "Nenhum: o cliente vai decidir pela proposta"}
            />
          )}
        </div>
      </Paper>

      {retrato.status === "fora_da_tabela" ? (
        <ForaDaTabela motivo={retrato.motivo} mensagem={retrato.mensagem} mostrarOQueFazer={false} />
      ) : (
        <section aria-label="Planos" className="flex flex-col gap-3">
          {retrato.cobra_rastreador && (
            <Alert severity="info">Para este valor de veículo, a proteção exige rastreador instalado.</Alert>
          )}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {retrato.planos.map((plano) => (
              <CartaoPlano key={plano.id} plano={plano} participacao={retrato.participacao} />
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-col gap-2">
        <Typography variant="body2" color="text.secondary">
          Para mudar plano, cupom ou adicionais, volte e gere uma nova cotação.
        </Typography>
        <Button
          component={Link}
          href={`/negociacoes/${cotacao.data.negociacao_id}`}
          variant="contained"
          className="w-full sm:w-auto sm:self-start"
        >
          Voltar para a negociação
        </Button>
      </div>
    </div>
  );
}
