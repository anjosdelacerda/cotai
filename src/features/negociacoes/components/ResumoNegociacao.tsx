import type { ReactNode } from "react";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Separado from "@/components/Separado";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { formatarPlaca, mascararCelular } from "../campos";
import { nomeDoEstado } from "../estados";
import { ROTULO_DA_ETAPA, ROTULO_DO_TIPO, type Negociacao } from "../types";

interface ResumoNegociacaoProps {
  negociacao: Negociacao;
  aoEditar: () => void;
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

export default function ResumoNegociacao({ negociacao, aoEditar }: ResumoNegociacaoProps) {
  const { cliente, veiculo } = negociacao;
  const descricaoVeiculo = (
    <Separado partes={[veiculo.marca, veiculo.modelo, veiculo.ano_modelo ?? "ano não informado"]} />
  );

  return (
    <Paper variant="outlined" className="flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <Typography variant="h6" component="h2" className="font-bold break-words">
            {cliente.nome}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            <Separado partes={[mascararCelular(cliente.celular), cliente.email]} />
          </Typography>
        </div>
        <Chip label={ROTULO_DA_ETAPA[negociacao.etapa]} color="secondary" variant="outlined" size="small" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Item rotulo={ROTULO_DO_TIPO[veiculo.tipo]} valor={descricaoVeiculo} />
        <Item rotulo="Valor FIPE" valor={formatarReais(veiculo.valor_fipe_centavos)} />
        <Item
          rotulo="Estado"
          valor={veiculo.uf ? `${nomeDoEstado(veiculo.uf)} (${veiculo.uf})` : "Não informado"}
        />
        <Item rotulo="Placa" valor={veiculo.placa ? formatarPlaca(veiculo.placa) : "Não informada"} />
      </div>

      <div>
        <Button variant="outlined" size="small" startIcon={<EditOutlined />} onClick={aoEditar}>
          Editar dados
        </Button>
      </div>
    </Paper>
  );
}
