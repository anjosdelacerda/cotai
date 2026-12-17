import { redirect } from "next/navigation";

/** /negociacoes sozinho leva ao funil. */
export default function Negociacoes() {
  redirect("/negociacoes/funil");
}
