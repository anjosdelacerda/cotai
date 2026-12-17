import { SERVICOS, rotasDoItem } from "@/server/configuracao/rotas";

const rotas = rotasDoItem(SERVICOS);

export const PATCH = rotas.PATCH;
export const DELETE = rotas.DELETE;
