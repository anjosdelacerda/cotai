import { SERVICOS, rotasDaLista } from "@/server/configuracao/rotas";

const rotas = rotasDaLista(SERVICOS);

export const GET = rotas.GET;
export const POST = rotas.POST;
