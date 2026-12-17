# Como rodar o Pancore localmente

Passo a passo para subir o projeto do zero na sua máquina.

## 1. O que você precisa

- Node.js 24 ou mais novo (`node -v` para conferir) e npm.
- Git.
- Uma conta no [Supabase](https://supabase.com), com um projeto criado.

## 2. Baixar o código e instalar as dependências

```bash
git clone https://github.com/anjosdelacerda/cotai.git
cd cotai
npm install
```

## 3. Configurar as variáveis de ambiente

Copie o modelo:

```bash
cp .env.example .env.local
```

Preencha o `.env.local`:

| Variável | De onde vem |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API: URL do projeto. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase > Project Settings > API Keys: chave publicável. |
| `SUPABASE_SECRET_KEY` | Supabase > Project Settings > API Keys: chave secreta. Usada só no servidor e nos scripts. |
| `TESTE_VENDEDOR_EMAIL` e `TESTE_VENDEDOR_SENHA` | E-mail e senha que você escolhe para o usuário vendedor. |
| `TESTE_ADMIN_EMAIL` e `TESTE_ADMIN_SENHA` | E-mail e senha que você escolhe para o usuário admin. |
| `TESTE_WHATSAPP` | WhatsApp dos usuários, com DDD (10 ou 11 dígitos, com ou sem 55). |

O `.env.local` não vai para o Git. Nunca coloque a chave secreta numa variável com `NEXT_PUBLIC`.

## 4. Criar a estrutura do banco

1. No Supabase, abra **SQL Editor**.
2. Cole o conteúdo de `supabase/migrations/0001_estrutura_inicial.sql`.
3. Clique em **Run**.

Isso cria as tabelas, as regras de acesso (RLS) e os gatilhos.

## 5. Importar os dados

```bash
npm run banco:importar
```

Grava bases, regionais, planos, tabelas de preços e o resto de `docs/teste/dados.json`. No fim, mostra quantas linhas foram gravadas em cada tabela. Pode rodar de novo sem duplicar nada.

## 6. Criar os usuários

```bash
npm run banco:usuarios
```

Cria (ou atualiza) o vendedor e o admin com os e-mails e senhas do `.env.local`.

## 7. Subir o app

```bash
npm run dev
```

Abra http://localhost:3000 e entre com um dos usuários do passo 6.

## 8. Conferir se está tudo certo

```bash
npm test            # testes do cálculo e das regras
npm run lint        # padrão do código
npx tsc --noEmit    # tipos
npm run build       # build de produção
npm run banco:conferir   # confere o banco e o cálculo com os dados
```

Há também `acesso:conferir`, `cotador:conferir`, `funil:conferir`, `proposta:conferir` e `configuracao:conferir`, que testam o app contra o banco real e apagam só o que criaram. Para eles, deixe o `npm run dev` rodando em outro terminal.

## Problemas comuns

- **"Falta a variável ..."**: alguma linha do `.env.local` ficou vazia.
- **Erro de tabela que não existe ao importar**: o SQL do passo 4 não foi rodado, ou foi rodado em outro projeto.
- **Não consigo entrar**: rode `npm run banco:usuarios` de novo e confira o e-mail e a senha no `.env.local`.
- **A FIPE não responde**: o app mostra um aviso e deixa digitar marca, modelo, ano e valor à mão.
