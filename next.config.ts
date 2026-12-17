import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A proposta pública abre sem login: fora de buscadores e sem passar o endereço (com o código) adiante.
  // Vai no cabeçalho, além da meta tag, para valer também na página de "não encontrada".
  async headers() {
    return [
      {
        source: "/proposta/:codigo*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
