import { BASES, rotasDaLista } from "@/server/configuracao/rotas";

const rotas = rotasDaLista(BASES);

export const GET = rotas.GET;
export const POST = rotas.POST;
