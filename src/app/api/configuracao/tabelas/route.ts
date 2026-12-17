import type { TabelaDaLista } from "@/features/configuracao/types";
import { hojeEmSaoPaulo } from "@/server/cotacao/calcular";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { listarTabelas } from "@/server/repositorios/tabelas.repositorio";
import { exigirAdmin } from "@/server/sessao";

export const GET = rota(async () => {
  const { cliente } = await exigirAdmin();
  return responderJson<TabelaDaLista[]>(await listarTabelas(cliente, hojeEmSaoPaulo()));
});
