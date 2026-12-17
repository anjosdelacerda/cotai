import { REGIONAIS, rotasDaLista } from "@/server/configuracao/rotas";

const rotas = rotasDaLista(REGIONAIS);

export const GET = rotas.GET;
export const POST = rotas.POST;
