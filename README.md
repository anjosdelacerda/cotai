# Pancore

Sistema de cotação de proteção veicular. O vendedor cadastra o cliente e o veículo, vê os planos com o preço calculado pelas regras da base, gera a cotação, envia a proposta pública pelo WhatsApp e acompanha a negociação no funil. O admin vê toda a equipe e cuida dos usuários, planos e tabelas de preços.

- App: [cotai-puce.vercel.app](https://cotai-puce.vercel.app)
- Manual de como cotar: [docs/manual-como-cotar.pdf](docs/manual-como-cotar.pdf)
- Como rodar localmente, passo a passo: [docs/README.md](docs/README.md)

## Tecnologias

Next.js (App Router) com TypeScript strict, Material UI e Tailwind, TanStack Query, Axios, Supabase (Postgres, Auth e RLS), Zod, Vitest e Vercel.

## Como rodar do zero

Resumo abaixo. O passo a passo completo está em [docs/README.md](docs/README.md).

1. Instale as dependências com `npm install`.
2. Crie um projeto no Supabase.
3. Copie `.env.example` para `.env.local` e preencha:
   - `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: URL e chave publicável do projeto.
   - `SUPABASE_SECRET_KEY`: chave secreta, usada só no servidor e nos scripts.
   - `TESTE_VENDEDOR_EMAIL`, `TESTE_VENDEDOR_SENHA`, `TESTE_ADMIN_EMAIL`, `TESTE_ADMIN_SENHA` e `TESTE_WHATSAPP`: os usuários que o script cria e o WhatsApp de contato deles.
4. Rode o SQL de `supabase/migrations/0001_estrutura_inicial.sql` no editor SQL do Supabase.
5. Importe os dados de `docs/teste/dados.json` com `npm run banco:importar`.
6. Crie os usuários com `npm run banco:usuarios`.
7. Suba o app com `npm run dev` e abra http://localhost:3000.

## Testes e scripts

- `npm test`: testes do cálculo, das regras e das telas.
- `npm run lint` e `npx tsc --noEmit`: padrão do código e tipos.
- `npm run build`: build de produção.
- Conferências contra o banco real, que apagam só o que criam: `banco:conferir`, `acesso:conferir`, `cotador:conferir`, `funil:conferir`, `proposta:conferir` e `configuracao:conferir` (todos com `npm run`).

## Organização das pastas

Tudo fica em `src/`:

- `app`: rotas e Route Handlers da API. Cada `page.tsx` só monta a tela da feature.
- `features`: uma pasta por área (inicio, negociacoes, cotacoes, propostas, funil, configuracao, auth), com componentes, hooks e tipos.
- `services`: chamadas HTTP com Axios, uma por domínio.
- `domain/cotacao`: o cálculo da cotação, puro e testado, em centavos inteiros.
- `server`: só servidor: clientes do Supabase, repositórios, sessão e perfil.
- `components`, `theme`, `config` e `types`: peças reutilizáveis, tema do MUI, marca e tipos gerados do banco.

O caminho de uma chamada é: componente, hook do React Query, service, Route Handler, domínio e servidor, Supabase.

## Segurança

- O navegador nunca fala direto com o Supabase. A sessão é conferida no servidor com `getClaims()`, e o papel (vendedor ou admin) vem da tabela `perfis`.
- Todas as tabelas têm RLS. A chave secreta fica só no servidor e é usada apenas para gravar a cotação, abrir a proposta pública e nos scripts.
- O preço que vale é sempre o calculado no servidor. Cotação gravada não se altera nem se apaga.
- Nenhuma chave ou senha fica no repositório.

## Decisões

As decisões e correções do projeto estão em [docs/decisoes.md](docs/decisoes.md).
