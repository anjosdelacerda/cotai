import { BASES, rotasDoItem } from "@/server/configuracao/rotas";

const rotas = rotasDoItem(BASES);

export const PATCH = rotas.PATCH;
export const DELETE = rotas.DELETE;
