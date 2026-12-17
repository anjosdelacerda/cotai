import type SvgIcon from "@mui/material/SvgIcon";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import ViewKanbanOutlined from "@mui/icons-material/ViewKanbanOutlined";
import AddRounded from "@mui/icons-material/AddRounded";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import MapOutlined from "@mui/icons-material/MapOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import MiscellaneousServicesOutlined from "@mui/icons-material/MiscellaneousServicesOutlined";
import AddBoxOutlined from "@mui/icons-material/AddBoxOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import TableChartOutlined from "@mui/icons-material/TableChartOutlined";
import PeopleOutlined from "@mui/icons-material/PeopleOutlined";
import CalculateOutlined from "@mui/icons-material/CalculateOutlined";
import type { Papel } from "@/features/auth/types";

type IconeMenu = typeof SvgIcon;

export interface ItemMenu {
  rotulo: string;
  href: string;
  icone: IconeMenu;
  /** Rótulo na barra de baixo do celular. Sem ele, o item não vai para a barra. */
  rotuloBarraInferior?: string;
  /** Ação principal de quem vende. */
  destaque?: boolean;
}

export interface SecaoMenu {
  id: string;
  titulo?: string;
  itens: ItemMenu[];
  /** Só o admin vê. A proteção de verdade é no servidor (layout de /configuracao). */
  somenteAdmin?: boolean;
}

/** Lista única do menu, usada no desktop e no celular. */
export const secoesMenu: SecaoMenu[] = [
  {
    id: "inicio",
    itens: [
      { rotulo: "Início", href: "/inicio", icone: HomeOutlined, rotuloBarraInferior: "Início" },
    ],
  },
  {
    id: "negociacoes",
    titulo: "Negociações",
    itens: [
      {
        rotulo: "Funil",
        href: "/negociacoes/funil",
        icone: ViewKanbanOutlined,
        rotuloBarraInferior: "Funil",
      },
      {
        rotulo: "Nova negociação",
        href: "/negociacoes/nova",
        icone: AddRounded,
        rotuloBarraInferior: "Nova",
        destaque: true,
      },
    ],
  },
  {
    id: "cotacoes",
    itens: [
      {
        rotulo: "Cotações",
        href: "/cotacoes",
        icone: ReceiptLongOutlined,
        rotuloBarraInferior: "Cotações",
      },
    ],
  },
  {
    id: "configuracao",
    titulo: "Configuração",
    somenteAdmin: true,
    itens: [
      { rotulo: "Regionais", href: "/configuracao/regionais", icone: MapOutlined },
      { rotulo: "Bases", href: "/configuracao/bases", icone: StorefrontOutlined },
      { rotulo: "Serviços", href: "/configuracao/servicos", icone: MiscellaneousServicesOutlined },
      { rotulo: "Adicionais", href: "/configuracao/adicionais", icone: AddBoxOutlined },
      { rotulo: "Planos", href: "/configuracao/planos", icone: Inventory2Outlined },
      {
        rotulo: "Tabelas de preços",
        href: "/configuracao/tabelas-de-precos",
        icone: TableChartOutlined,
      },
      { rotulo: "Usuários", href: "/configuracao/usuarios", icone: PeopleOutlined },
      { rotulo: "Simular cotação", href: "/configuracao/simular", icone: CalculateOutlined },
    ],
  },
];

/** Itens da barra de baixo do celular, na ordem da lista: Início, Funil, Nova, Cotações. */
export const itensBarraInferior: ItemMenu[] = secoesMenu
  .flatMap((secao) => secao.itens)
  .filter((item) => item.rotuloBarraInferior !== undefined);

/** Seções que o papel pode ver. */
export function secoesDoPapel(papel: Papel): SecaoMenu[] {
  return secoesMenu.filter((secao) => !secao.somenteAdmin || papel === "admin");
}

/** Seções que, no celular, ficam no menu aberto pelo ícone do topo (as que não estão na barra de baixo). */
export function secoesMenuCelular(papel: Papel): SecaoMenu[] {
  return secoesDoPapel(papel).filter((secao) => secao.id === "configuracao");
}
