begin;

create type public.papel_usuario     as enum ('vendedor', 'admin');
create type public.tipo_veiculo      as enum ('carro', 'moto', 'caminhao');
create type public.etapa_funil       as enum ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida');
create type public.status_cotacao    as enum ('ok', 'fora_da_tabela');
create type public.tipo_participacao as enum ('fixa', 'percentual');
create type public.tipo_busca_modelo as enum ('versao', 'familia');

create table public.regionais (
  id   text primary key,
  nome text not null check (btrim(nome) <> '')
);

create table public.regional_ufs (
  uf          text primary key check (uf ~ '^[A-Z]{2}$'),
  regional_id text not null references public.regionais (id) on delete cascade
);

create table public.bases (
  id      text primary key,
  nome    text not null check (btrim(nome) <> ''),
  publico text not null default 'interno' check (publico in ('interno', 'externo'))
);

create table public.base_regionais (
  base_id     text not null references public.bases (id) on delete cascade,
  regional_id text not null references public.regionais (id),
  primary key (base_id, regional_id)
);

create table public.categorias (
  id           text primary key,
  nome         text not null,
  tipo_veiculo public.tipo_veiculo not null,
  desempate    integer not null
);

create table public.servicos (
  id        text primary key,
  nome      text not null check (btrim(nome) <> ''),
  tipo      text not null check (tipo in ('assistencia', 'beneficio')),
  descricao text
);

create table public.adicionais (
  id             text primary key,
  nome           text not null check (btrim(nome) <> ''),
  preco_centavos integer not null check (preco_centavos >= 0)
);

create table public.adicional_conflitos (
  adicional_id    text not null references public.adicionais (id) on delete cascade,
  conflita_com_id text not null references public.adicionais (id) on delete cascade,
  primary key (adicional_id, conflita_com_id),
  check (adicional_id <> conflita_com_id)
);

create table public.planos (
  id           text primary key,
  nome         text not null check (btrim(nome) <> ''),
  descricao    text,
  tipo_veiculo public.tipo_veiculo not null,
  ordem        integer not null
);

create table public.plano_regionais (
  plano_id    text not null references public.planos (id) on delete cascade,
  regional_id text not null references public.regionais (id),
  primary key (plano_id, regional_id)
);

create table public.plano_servicos (
  plano_id    text not null references public.planos (id) on delete cascade,
  regional_id text not null references public.regionais (id),
  servico_id  text not null references public.servicos (id),
  detalhe     text,
  ordem       integer not null,
  primary key (plano_id, regional_id, servico_id)
);

create table public.plano_adicionais (
  plano_id       text not null references public.planos (id) on delete cascade,
  regional_id    text not null references public.regionais (id),
  adicional_id   text not null references public.adicionais (id),
  preco_centavos integer not null check (preco_centavos >= 0),
  ordem          integer not null,
  primary key (plano_id, regional_id, adicional_id)
);

create table public.listas_de_veiculos (
  id text primary key
);

create table public.lista_marcas (
  id                bigint generated always as identity primary key,
  lista_id          text not null references public.listas_de_veiculos (id) on delete cascade,
  categoria_id      text not null references public.categorias (id),
  marca             text not null,
  marca_normalizada text not null check (marca_normalizada ~ '^[A-Z0-9]+$'),
  ano_minimo        integer,
  unique (lista_id, categoria_id, marca_normalizada)
);

create table public.lista_modelos (
  id               bigint generated always as identity primary key,
  lista_marca_id   bigint not null references public.lista_marcas (id) on delete cascade,
  tipo             public.tipo_busca_modelo not null,
  nome             text not null,
  nome_normalizado text not null check (nome_normalizado ~ '^[A-Z0-9]+$')
);

create table public.tabelas_de_preco (
  id                     text primary key,
  regional_id            text not null references public.regionais (id),
  nome                   text not null check (btrim(nome) <> ''),
  vigente_de             date not null,
  vigente_ate            date,
  adesao_padrao_centavos integer not null check (adesao_padrao_centavos >= 0),
  lista_de_veiculos_id   text not null references public.listas_de_veiculos (id),
  check (vigente_ate is null or vigente_ate >= vigente_de)
);

create table public.faixas (
  id                    bigint generated always as identity primary key,
  tabela_id             text not null references public.tabelas_de_preco (id) on delete cascade,
  categoria_id          text not null references public.categorias (id),
  fipe_de_centavos      integer not null check (fipe_de_centavos >= 0),
  fipe_ate_centavos     integer not null,
  adesao_centavos       integer check (adesao_centavos >= 0),
  participacao_tipo     public.tipo_participacao not null,
  participacao_centavos integer check (participacao_centavos >= 0),
  participacao_bps      integer check (participacao_bps between 0 and 10000),
  cobra_rastreador      boolean not null default false,
  unique (tabela_id, categoria_id, fipe_de_centavos),
  check (fipe_ate_centavos >= fipe_de_centavos),
  check (
    (participacao_tipo = 'fixa'       and participacao_centavos is not null and participacao_bps is null) or
    (participacao_tipo = 'percentual' and participacao_bps is not null and participacao_centavos is null)
  )
);

create table public.faixa_mensalidades (
  faixa_id             bigint not null references public.faixas (id) on delete cascade,
  plano_id             text not null references public.planos (id),
  mensalidade_centavos integer not null check (mensalidade_centavos >= 0),
  primary key (faixa_id, plano_id)
);

create table public.perfis (
  id        uuid primary key references auth.users (id),
  nome      text not null check (btrim(nome) <> ''),
  whatsapp  text not null check (whatsapp ~ '^[0-9]{10,13}$'),
  papel     public.papel_usuario not null default 'vendedor',
  base_id   text not null references public.bases (id),
  ativo     boolean not null default true,
  criado_em timestamptz not null default now()
);

create table public.clientes (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null check (btrim(nome) <> ''),
  celular        text not null check (celular ~ '^[0-9]{10,13}$'),
  email          text,
  cadastrado_por uuid not null references public.perfis (id),
  criado_em      timestamptz not null default now()
);

create table public.negociacoes (
  id                  uuid primary key default gen_random_uuid(),
  cliente_id          uuid not null references public.clientes (id),
  vendedor_id         uuid not null references public.perfis (id),
  base_id             text not null references public.bases (id),
  tipo                public.tipo_veiculo not null,
  marca               text not null check (btrim(marca) <> ''),
  modelo              text not null check (btrim(modelo) <> ''),
  ano_modelo          integer check (ano_modelo between 1900 and 2100),
  placa               text,
  valor_fipe_centavos integer not null check (valor_fipe_centavos >= 0),
  uf                  text check (uf ~ '^[A-Z]{2}$'),
  etapa               public.etapa_funil not null default 'novo_lead',
  etapa_mudou_em      timestamptz not null default now(),
  proposta_enviada_em timestamptz,
  criada_em           timestamptz not null default now()
);

create table public.cotacoes (
  id              uuid primary key default gen_random_uuid(),
  numero          bigint generated always as identity unique,
  codigo_publico  text not null unique
                  default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  negociacao_id   uuid not null references public.negociacoes (id),
  criada_por      uuid not null references public.perfis (id),
  criada_em       timestamptz not null default now(),
  data_cotacao    date not null,
  valida_ate      date,
  status          public.status_cotacao not null,
  motivo          text,
  plano_escolhido text,
  retrato         jsonb not null,
  check (
    (status = 'ok' and motivo is null and valida_ate = data_cotacao + 7) or
    (status = 'fora_da_tabela' and motivo is not null and plano_escolhido is null)
  )
);

create index on public.regional_ufs (regional_id);
create index on public.lista_marcas (lista_id, marca_normalizada);
create index on public.lista_modelos (lista_marca_id, tipo, nome_normalizado);
create index on public.tabelas_de_preco (regional_id, vigente_de desc);
create index on public.perfis (base_id);
create index on public.clientes (cadastrado_por);
create index on public.negociacoes (vendedor_id, etapa);
create index on public.negociacoes (cliente_id);
create index on public.cotacoes (negociacao_id);
create index on public.cotacoes (criada_por, criada_em desc);

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create function private.usuario_ativo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.ativo
  );
$$;

create function private.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.ativo and p.papel = 'admin'
  );
$$;

revoke all on function private.usuario_ativo(), private.eh_admin() from public;
grant execute on function private.usuario_ativo(), private.eh_admin() to authenticated, service_role;

create function private.cotacao_nao_muda() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Cotação gerada não pode ser alterada nem apagada. Gere uma nova.';
end;
$$;

create trigger cotacao_nao_muda
  before update or delete on public.cotacoes
  for each row execute function private.cotacao_nao_muda();

create trigger cotacao_nao_esvazia
  before truncate on public.cotacoes
  for each statement execute function private.cotacao_nao_muda();

create function private.marca_mudanca_de_etapa() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.etapa is distinct from old.etapa then
    new.etapa_mudou_em := now();
  end if;
  return new;
end;
$$;

create trigger marca_mudanca_de_etapa
  before update on public.negociacoes
  for each row execute function private.marca_mudanca_de_etapa();

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
revoke update, delete, truncate on public.cotacoes from service_role;

do $$
declare
  tabela text;
begin
  foreach tabela in array array[
    'regionais', 'regional_ufs', 'bases', 'base_regionais', 'categorias',
    'servicos', 'adicionais', 'adicional_conflitos', 'planos', 'plano_regionais',
    'plano_servicos', 'plano_adicionais', 'listas_de_veiculos', 'lista_marcas',
    'lista_modelos', 'tabelas_de_preco', 'faixas', 'faixa_mensalidades'
  ] loop
    execute format('alter table public.%I enable row level security', tabela);
    execute format('grant select, insert, update, delete on public.%I to authenticated', tabela);
    execute format('create policy "usuario ativo le" on public.%I for select to authenticated using ((select private.usuario_ativo()))', tabela);
    execute format('create policy "admin inclui" on public.%I for insert to authenticated with check ((select private.eh_admin()))', tabela);
    execute format('create policy "admin altera" on public.%I for update to authenticated using ((select private.eh_admin())) with check ((select private.eh_admin()))', tabela);
    execute format('create policy "admin apaga" on public.%I for delete to authenticated using ((select private.eh_admin()))', tabela);
  end loop;
end;
$$;

alter table public.perfis enable row level security;
grant select, insert, update on public.perfis to authenticated;
create policy "ve o proprio perfil ou e admin" on public.perfis for select to authenticated
  using (id = (select auth.uid()) or (select private.eh_admin()));
create policy "admin inclui" on public.perfis for insert to authenticated
  with check ((select private.eh_admin()));
create policy "admin altera" on public.perfis for update to authenticated
  using ((select private.eh_admin())) with check ((select private.eh_admin()));

alter table public.clientes enable row level security;
grant select, insert, update on public.clientes to authenticated;
create policy "ve os seus ou e admin" on public.clientes for select to authenticated
  using ((select private.eh_admin()) or (cadastrado_por = (select auth.uid()) and (select private.usuario_ativo())));
create policy "cadastra em seu nome" on public.clientes for insert to authenticated
  with check (cadastrado_por = (select auth.uid()) and (select private.usuario_ativo()));
create policy "altera os seus ou e admin" on public.clientes for update to authenticated
  using ((select private.eh_admin()) or (cadastrado_por = (select auth.uid()) and (select private.usuario_ativo())))
  with check ((select private.eh_admin()) or (cadastrado_por = (select auth.uid()) and (select private.usuario_ativo())));

alter table public.negociacoes enable row level security;
grant select, insert, update on public.negociacoes to authenticated;
create policy "ve as suas ou e admin" on public.negociacoes for select to authenticated
  using ((select private.eh_admin()) or (vendedor_id = (select auth.uid()) and (select private.usuario_ativo())));
create policy "abre em seu nome" on public.negociacoes for insert to authenticated
  with check (
    vendedor_id = (select auth.uid()) and (select private.usuario_ativo())
    and exists (select 1 from public.clientes c where c.id = cliente_id)
  );
create policy "altera as suas ou e admin" on public.negociacoes for update to authenticated
  using ((select private.eh_admin()) or (vendedor_id = (select auth.uid()) and (select private.usuario_ativo())))
  with check (
    ((select private.eh_admin()) or (vendedor_id = (select auth.uid()) and (select private.usuario_ativo())))
    and exists (select 1 from public.clientes c where c.id = cliente_id)
  );

alter table public.cotacoes enable row level security;
grant select on public.cotacoes to authenticated;
create policy "ve as das suas negociacoes ou e admin" on public.cotacoes for select to authenticated
  using (
    (select private.usuario_ativo())
    and exists (select 1 from public.negociacoes n where n.id = negociacao_id)
  );

commit;

select
  count(*)                                as tabelas_criadas,
  count(*) filter (where c.relrowsecurity) as tabelas_protegidas
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r';
