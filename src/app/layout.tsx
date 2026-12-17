import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import ProvedorConsultas from "@/components/ProvedorConsultas";
import ProvedorTema from "@/components/ProvedorTema";
import { marca } from "@/config/marca";
import "./globals.css";

const overpass = Overpass({
  variable: "--font-overpass",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: marca.nome, template: `%s | ${marca.nome}` },
  description: `${marca.nomeCompleto}: sistema de cotação.`,
};

export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${overpass.variable} antialiased`}>
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <ProvedorTema>
            <ProvedorConsultas>{children}</ProvedorConsultas>
          </ProvedorTema>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
