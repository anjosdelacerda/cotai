import { ADICIONAIS, rotasDoItem } from "@/server/configuracao/rotas";

const rotas = rotasDoItem(ADICIONAIS);

export const PATCH = rotas.PATCH;
export const DELETE = rotas.DELETE;
