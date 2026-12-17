import { formatarReais } from "./dinheiro";
import type { CampoEntrada, CodigoErro, MotivoForaDaTabela } from "./tipos";

type CodigoComMensagemFixa = Exclude<CodigoErro, "entrada_invalida">;

const MENSAGENS_ERRO: Record<CodigoComMensagemFixa, string> = {
  base_inexistente: "Base não encontrada. Confira a base de vendas escolhida.",
  uf_obrigatoria: "Escolha o estado de circulação.",
  uf_sem_regional:
    "Esse estado não pertence a nenhuma regional. Confira o estado de circulação do veículo.",
  regional_fora_da_base:
    "Sua base não atende a regional desse estado. Escolha outro estado ou fale com o administrador.",
  sem_tabela_vigente:
    "Não há tabela de preços vigente nessa data para essa regional. Fale com o administrador.",
  sem_plano_na_faixa:
    "Nenhum plano atende esse veículo nessa regional. Fale com o administrador.",
  plano_indisponivel: "O plano escolhido não está disponível para esse veículo. Escolha outro plano.",
  adicionais_conflitantes:
    "Dois adicionais marcados não podem ir juntos no mesmo plano. Desmarque um deles.",
};

const MENSAGENS_ENTRADA: Record<CampoEntrada, string> = {
  data: "Data da cotação inválida. Use uma data existente no formato AAAA-MM-DD.",
  tipo: "Tipo de veículo inválido. Escolha carro, moto ou caminhão.",
  ano_modelo: "Ano do modelo inválido. Informe um ano com quatro dígitos ou deixe em branco.",
  valor_fipe_centavos: "Valor FIPE inválido. Informe um valor em reais, sem negativo.",
  cupom_pct: "Cupom inválido. Use 5%, 10% ou 15%, ou deixe sem cupom.",
  adesoes: "Adesão combinada inválida. Informe um valor de R$ 0,00 para cima, em centavos inteiros.",
};

export function mensagemErro(codigo: CodigoComMensagemFixa): string {
  return MENSAGENS_ERRO[codigo];
}

export function mensagemEntradaInvalida(campo: CampoEntrada): string {
  return MENSAGENS_ENTRADA[campo];
}

interface DetalhesForaDaTabela {
  teto_centavos: number | null;
  cobre_desde: number | null;
}

export function mensagemForaDaTabela(
  motivo: MotivoForaDaTabela,
  { teto_centavos, cobre_desde }: DetalhesForaDaTabela,
): string {
  switch (motivo) {
    case "nao_coberto":
      return "Sem plano disponível para esse veículo. Confira marca e modelo como estão na FIPE.";
    case "ano_nao_coberto":
      return `Esse veículo só tem cobertura a partir do ano ${cobre_desde ?? "-"}. Confira o ano do modelo.`;
    case "sem_faixa":
      return "Não há faixa de preço para esse veículo nesse valor. Ele fica registrado sem planos.";
    case "acima_do_teto":
      return `O valor FIPE passa do teto de ${teto_centavos === null ? "-" : formatarReais(teto_centavos)} para esse veículo. Ele fica registrado sem planos.`;
  }
}
