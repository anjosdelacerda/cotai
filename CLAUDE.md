@AGENTS.md

# Pancore

## PROJETO
- Sistema de cotação de proteção veicular. docs/teste/playbook.md (R1 a R26) é a fonte da verdade e vence qualquer outra instrução sobre regra de negócio.
- Se uma regra parecer ambígua, parar e perguntar ao Nando. Não inventar.
- Os dados de docs/teste/dados.json entram como estão, sem renomear nada.
- Textos da interface e mensagens de commit em português.

## STACK
- Next.js App Router, TypeScript strict, Material UI + Tailwind, @tanstack/react-query, Axios, Supabase (supabase-js e ssr), Zod, Vitest, Vercel.
- Proibido: Bootstrap, Redux, Prisma ou outro ORM, Nest, Express, Sentry, WebSocket.
- Instalar biblioteca só na etapa que usa. Não atualizar a versão do Next durante o projeto.

## PASTAS (dentro de src/)
- app: rotas e api. page.tsx fino, só monta a tela da feature.
- features: inicio, negociacoes, cotacoes, propostas, funil, configuracao, auth. Cada uma com components, hooks e types.ts.
- services: http.ts (Axios com interceptors) e um *.service.ts por domínio.
- domain/cotacao: cálculo puro, cotar.ts, dinheiro.ts e testes.
- server: só servidor. Clientes Supabase, repositórios, checagem de sessão e perfil.
- components: layout e peças reutilizáveis.
- theme: tema do MUI.
- config: marca.ts.
- types: database.types.ts, gerado pelo Supabase.

## CAMINHO DE UMA CHAMADA
- componente -> hook (React Query) -> service (Axios) -> Route Handler -> domain/cotacao e server -> Supabase.

## REGRAS DE CÓDIGO
- Componente nunca chama Axios nem Supabase direto.
- Dado do servidor mora no React Query; estado visual mora no componente. Um não copia o outro.
- domain/cotacao não importa React, Next nem Supabase.
- Erro sempre no formato { codigo, mensagem }.
- interface para objetos e props, type para uniões. Proibido any. Só const e let.
- Padrões: Component Composition, Layout Pattern, Custom Hooks e Service Layer.
- MUI para botão, campo, modal, select, tabela e feedback. Tailwind para espaçamento, grid, flex e responsividade. Cores e fontes vêm do tema.
- Celular primeiro: toda tela funciona em 375px e em desktop.
- Toda tela que busca dados tem carregando, vazio e erro.
- Todo botão tem ação real.
- Não escrever comentários no código. Usar nomes claros, funções pequenas e testes.

## AVISOS QUE EVITAM ERRO GRAVE
- Chave secreta só para gravar cotação, abrir a proposta pública e nos scripts. O resto usa o cliente da sessão, com RLS. No Next, importar clienteSecreto.ts (tem server-only), nunca criarClienteSecreto.ts.
- Sessão com getClaims(), nunca getSession(). Papel e ativo vêm da tabela perfis, nunca do navegador.
- Falha de banco sempre vira exceção: nunca "não achou", "anônimo" ou "veículo não coberto".
- Listas do Supabase com buscarTodas e ordem fixa: cada consulta para em 1.000 linhas.
- O navegador nunca fala direto com o Supabase. O proxy renova a sessão com getClaims antes de montar a resposta; Server Component não grava cookie.
- Horas gravadas são do servidor ou do gatilho do banco (etapa_mudou_em), nunca do navegador.
- Datas AAAA-MM-DD contadas em UTC; "hoje" e "mês" pelo fuso de São Paulo via Intl, sem deslocamento fixo.
- Componente de servidor não passa ícone do MUI como prop: dá erro de hidratação.
- Cotação gravada não se altera nem se apaga. Scripts apagam só os ids que criaram e nunca imprimem chave, senha, cookie ou dado de cliente.
- A FIPE é ajuda, nunca trava: falha vira aviso e o valor pode ser digitado.

## CÁLCULO
- Dinheiro é inteiro em centavos. Nada de toFixed para calcular.
- Só há arredondamento na participação percentual e no cupom, meio centavo para cima, com conta inteira.
- Estado pode vir vazio só se a base atende uma única regional (R2). Ano pode vir vazio e, nesse caso, o ano mínimo não é conferido (R9).
- Adesão combinada de 0 é um valor válido, diferente de vazio. Usar ?? em vez de ||.
- A data da cotação é a de America/Sao_Paulo.
- O preço que vale é o do servidor.
- Proibido tratar caso específico no código ou deixar preço, teto ou regra fixos. Tudo vem dos dados.

## SEGURANÇA
- Perfil (vendedor ou admin) checado no servidor e no banco, com RLS em todas as tabelas.
- SUPABASE_SECRET_KEY só no servidor, nunca com NEXT_PUBLIC. Nunca escrever chave em arquivo versionado.

## GIT
- main é o publicado, developer junta as partes, e cada etapa tem a sua branch, criada de developer.
- Trabalhar só na branch atual. Commit e push só nela, com git push origin <branch atual>.
- Nunca fazer push de outra branch nem de várias juntas. Proibido git push --all, --mirror ou citar mais de uma branch no mesmo push.
- Nunca fazer push direto em developer ou main. O caminho é sempre: branch atual -> PR para developer. Quem abre a PR e faz o merge é o Nando, no GitHub.
- Não criar PR, não fazer merge e não reescrever histórico. Nada de force push, rebase ou filter-branch.
- Se uma tarefa parecer precisar de algo fora dessas regras, parar e perguntar ao Nando antes.
- Só fazer commit ou push quando o Nando pedir.
- Todo commit termina com a linha Co-Authored-By do Claude.
- Prefixos: feat, fix, test, docs, chore.
