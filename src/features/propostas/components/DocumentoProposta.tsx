import type { ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import Separado from "@/components/Separado";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { formatarData, formatarPercentual } from "@/features/cotacoes/formatos";
import { formatarNumeroCotacao } from "@/features/cotacoes/retrato";
import { mascararCelular } from "@/features/negociacoes/campos";
import { mensagemParaOVendedor } from "../textos";
import type { PropostaComPlanos, PropostaPublica } from "../types";
import { linkDoWhatsApp } from "../whatsapp";
import BotaoWhatsApp from "./BotaoWhatsApp";
import Folha from "./Folha";
import PlanoDaProposta from "./PlanoDaProposta";

/*
 * Componente do servidor. Ícone do MUI não entra aqui como prop (deu erro de hidratação):
 * o botão do WhatsApp, que tem ícone, é um componente do navegador e recebe só o link.
 */

interface DocumentoPropostaProps {
  proposta: PropostaPublica;
}

/** Uma seção da folha. A linha fina entre seções vem da Folha. */
function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 px-4 py-6 sm:px-8" aria-label={titulo}>
      <Typography variant="overline" component="h2" color="text.secondary" className="font-bold leading-normal">
        {titulo}
      </Typography>
      {children}
    </section>
  );
}

function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <Typography variant="caption" color="text.secondary" component="dt">
        {rotulo}
      </Typography>
      <Typography variant="body1" component="dd" className="m-0 font-semibold break-words">
        {children}
      </Typography>
    </div>
  );
}

function Veiculo({ veiculo }: { veiculo: PropostaPublica["veiculo"] }) {
  return (
    <Secao titulo="Seu veículo">
      <div className="flex flex-col">
        <Typography variant="h6" component="p" className="font-bold break-words">
          {veiculo.marca} {veiculo.modelo}
        </Typography>
        {veiculo.ano_modelo !== null && (
          <Typography variant="body2" color="text.secondary">
            Ano {veiculo.ano_modelo}
          </Typography>
        )}
      </div>
      {/* Lado a lado também no celular. */}
      <dl className="m-0 grid grid-cols-2 gap-3">
        <Dado rotulo="Valor FIPE">{formatarReais(veiculo.valor_fipe_centavos)}</Dado>
        {veiculo.estado !== null && <Dado rotulo="Circula em">{veiculo.estado}</Dado>}
      </dl>
    </Secao>
  );
}

/** No computador, uma coluna por plano: com 2, metade cada; com 1, a largura toda. Até 3 colunas. */
const COLUNAS_DOS_PLANOS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
};
const COLUNAS_DE_MUITOS_PLANOS = "grid-cols-1 md:grid-cols-3";

function Planos({ conteudo }: { conteudo: PropostaComPlanos }) {
  const colunas = COLUNAS_DOS_PLANOS[conteudo.planos.length] ?? COLUNAS_DE_MUITOS_PLANOS;
  return (
    <Secao titulo="Seus planos">
      {conteudo.cobra_rastreador && (
        <Alert severity="info">A proteção deste veículo exige rastreador instalado.</Alert>
      )}
      <div className={`grid gap-4 ${colunas}`}>
        {conteudo.planos.map((plano, i) => (
          <PlanoDaProposta key={`${i}-${plano.nome}`} plano={plano} indice={i} />
        ))}
      </div>
    </Secao>
  );
}

/** Fora da tabela: só a frase, sem o título "Seus planos" (não há plano embaixo) e sem o motivo interno. */
function SemPlanos() {
  return (
    <section className="px-4 py-6 sm:px-8" aria-label="Planos">
      <Typography variant="body1" className="font-medium">
        No momento não temos um plano para este veículo.
      </Typography>
    </section>
  );
}

function Participacao({ participacao }: { participacao: PropostaComPlanos["participacao"] }) {
  return (
    <section className="flex flex-col gap-2 px-4 py-6 sm:px-8" aria-label="Participação em evento">
      <Typography variant="overline" component="h2" color="text.secondary" className="font-bold leading-normal">
        Participação em evento
      </Typography>
      <Typography variant="h6" component="p" className="font-bold">
        {formatarReais(participacao.valor_centavos)}
      </Typography>
      {participacao.bps !== null && (
        <Typography variant="body2" color="text.secondary">
          {formatarPercentual(participacao.bps)} da FIPE
        </Typography>
      )}
    </section>
  );
}

function Vendedor({ vendedor, numero }: { vendedor: PropostaPublica["vendedor"]; numero: number }) {
  const link = linkDoWhatsApp(vendedor.whatsapp, mensagemParaOVendedor(numero));
  return (
    <section className="flex flex-col gap-2 px-4 py-6 sm:px-8" aria-label="Seu vendedor">
      <Typography variant="overline" component="h2" color="text.secondary" className="font-bold leading-normal">
        Seu vendedor
      </Typography>
      <div className="flex flex-col">
        <Typography variant="h6" component="p" className="font-bold">
          {vendedor.nome}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          WhatsApp {mascararCelular(vendedor.whatsapp)}
        </Typography>
      </div>
      {link && (
        <div className="pt-1">
          <BotaoWhatsApp href={link} />
        </div>
      )}
    </section>
  );
}

/** A proposta pública: um documento para ler no celular. Tudo vem do retrato gravado. */
export default function DocumentoProposta({ proposta }: DocumentoPropostaProps) {
  const numero = formatarNumeroCotacao(proposta.numero);
  const { conteudo } = proposta;

  return (
    <Folha
      cabecalho={
        <div className="flex flex-col gap-1">
          <Typography variant="h5" component="h1" className="font-bold break-words">
            Proposta para {proposta.cliente.nome}
          </Typography>
          <Typography variant="body2" component="p" className="opacity-90">
            <Separado
              partes={[`Nº ${numero}`, proposta.valida_ate && `Válida até ${formatarData(proposta.valida_ate)}`]}
            />
          </Typography>
        </div>
      }
    >
      {proposta.vencida && proposta.valida_ate && (
        <div className="px-4 py-4 sm:px-8">
          <Alert severity="warning" role="status">
            Esta proposta venceu em {formatarData(proposta.valida_ate)}. Fale com o vendedor para receber os valores
            atualizados.
          </Alert>
        </div>
      )}

      <Veiculo veiculo={proposta.veiculo} />
      {conteudo.status === "ok" ? <Planos conteudo={conteudo} /> : <SemPlanos />}

      {/* Lado a lado no computador, um embaixo do outro no celular, com linha fina entre os dois. */}
      <div
        className={`grid grid-cols-1 divide-y divide-borda ${
          conteudo.status === "ok" ? "sm:grid-cols-2 sm:divide-x sm:divide-y-0" : ""
        }`}
      >
        {conteudo.status === "ok" && <Participacao participacao={conteudo.participacao} />}
        <Vendedor vendedor={proposta.vendedor} numero={proposta.numero} />
      </div>
    </Folha>
  );
}
