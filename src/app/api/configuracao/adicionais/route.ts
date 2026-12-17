import { ADICIONAIS, rotasDaLista } from "@/server/configuracao/rotas";

const rotas = rotasDaLista(ADICIONAIS);

export const GET = rotas.GET;
export const POST = rotas.POST;
