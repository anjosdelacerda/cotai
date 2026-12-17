import { REGIONAIS, rotasDoItem } from "@/server/configuracao/rotas";

const rotas = rotasDoItem(REGIONAIS);

export const PATCH = rotas.PATCH;
export const DELETE = rotas.DELETE;
