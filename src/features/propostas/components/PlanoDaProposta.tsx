import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { formatarPrecoAdicional } from "@/features/cotacoes/formatos";
import type { PlanoNaProposta } from "../types";

const SERVICOS_VISIVEIS = 6;

interface PlanoDaPropostaProps {
  plano: PlanoNaProposta;
  /** Para ligar o título ao cartão (aria-labelledby). */
  indice: number;
}

/*
 * Este arquivo é do servidor: nada de ícone do MUI passado como prop (deu erro de hidratação).
 * O check é um svg simples e a etiqueta "Escolhido" é um span.
 */
function Check() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-px size-5 shrink-0 fill-current text-primary">
      <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
    </svg>
  );
}

function ListaDeServicos({ servicos }: { servicos: string[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {servicos.map((servico, i) => (
        <li key={`${i}-${servico}`} className="flex items-start gap-2">
          <Check />
          <Typography variant="body2" className="min-w-0 break-words">
            {servico}
          </Typography>
        </li>
      ))}
    </ul>
  );
}

/** Um plano do retrato, só para ler. "Ver mais" é details/summary nativo: funciona sem JavaScript. */
export default function PlanoDaProposta({ plano, indice }: PlanoDaPropostaProps) {
  const idTitulo = `plano-${indice}`;
  const visiveis = plano.servicos.slice(0, SERVICOS_VISIVEIS);
  const resto = plano.servicos.slice(SERVICOS_VISIVEIS);

  return (
    <Paper
      component="article"
      aria-labelledby={idTitulo}
      variant="outlined"
      className={`flex min-w-0 flex-col gap-4 p-4 sm:p-5 ${plano.escolhido ? "border-2 border-primary" : ""}`}
    >
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography id={idTitulo} variant="h6" component="h3" className="font-bold">
            {plano.nome}
          </Typography>
          {plano.escolhido && (
            <span className="rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-contraste">
              Escolhido
            </span>
          )}
        </div>
        {plano.descricao && (
          <Typography variant="body2" color="text.secondary">
            {plano.descricao}
          </Typography>
        )}
      </header>

      <div className="flex flex-col gap-1">
        <Typography variant="h4" component="p" className="font-bold text-primary">
          {formatarReais(plano.mensalidade_final_centavos)}
          <Typography component="span" variant="body1" color="text.secondary">
            /mês
          </Typography>
        </Typography>
        {plano.cupom && (
          <Typography variant="body2" className="font-medium text-sucesso">
            Cupom de {plano.cupom.pct}% aplicado: − {formatarReais(plano.cupom.desconto_centavos)}
          </Typography>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <ListaDeServicos servicos={visiveis} />
        {resto.length > 0 && (
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center font-semibold text-primary [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Ver mais {resto.length} serviços</span>
              <span className="hidden group-open:inline">Ver menos</span>
            </summary>
            <ListaDeServicos servicos={resto} />
          </details>
        )}
      </div>

      {plano.adicionais.length > 0 && (
        <div className="flex flex-col gap-1">
          <Typography variant="subtitle2" component="h4">
            Adicionais
          </Typography>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {plano.adicionais.map((adicional, i) => (
              <li key={`${i}-${adicional.nome}`} className="flex items-baseline justify-between gap-3">
                <Typography variant="body2" component="span" className="min-w-0">
                  {adicional.nome}
                </Typography>
                <Typography variant="body2" component="span" className="shrink-0 whitespace-nowrap font-bold">
                  {formatarPrecoAdicional(adicional.preco_centavos)}
                </Typography>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Divider className="mt-auto" />

      <div className="flex items-baseline justify-between gap-3">
        <Typography variant="body2" color="text.secondary">
          Adesão
        </Typography>
        <Typography variant="body1" className="whitespace-nowrap font-bold">
          {formatarReais(plano.adesao_centavos)}{" "}
          <Typography component="span" variant="body2" color="text.secondary">
            uma vez
          </Typography>
        </Typography>
      </div>
    </Paper>
  );
}
