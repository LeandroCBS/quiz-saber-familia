-- Banco dos dados de uso do Quiz Saber Família (Supabase / Postgres).
-- Rode uma vez no SQL Editor do projeto. Depois:
--   1. Em Authentication > Users, crie o usuário de quem vai ver o painel (e-mail e senha).
--   2. Rode a linha do fim deste arquivo, com esse e-mail, para dar acesso ao painel.
--   3. Em Project Settings > API, copie a URL do projeto e a chave pública (anon ou publishable)
--      para CONFIG, no início de dados.js, e rode python montar.py.

create table if not exists public.quiz_eventos (
  id            bigint generated always as identity primary key,
  criado_em     timestamptz not null default now(),
  consentimento text not null check (consentimento in ('total','parcial','recusa')),
  tipo          text not null check (tipo ~ '^[a-z]{2,20}$'),
  visitante     text check (visitante ~ '^[a-z0-9]{6,16}$'),
  sessao        text check (sessao ~ '^[a-z0-9]{6,16}$'),
  versao        text check (char_length(versao) <= 20),
  dados         jsonb not null default '{}'::jsonb check (pg_column_size(dados) < 8000),
  -- cada escolha só pode mandar o que prometeu
  constraint quiz_recusa_vazia check (consentimento <> 'recusa' or (visitante is null and sessao is null and dados = '{}'::jsonb)),
  constraint quiz_parcial_sem_codigo check (consentimento <> 'parcial' or (visitante is null and not dados ?| array['email','cidade','geo','idade','hora']))
);

create index if not exists quiz_eventos_criado on public.quiz_eventos (criado_em desc);
create index if not exists quiz_eventos_visitante on public.quiz_eventos (visitante) where visitante is not null;

-- Sem data exata para quem não aceitou tudo: guarda só o dia.
create or replace function public.quiz_eventos_dia() returns trigger language plpgsql set search_path = public as $$
begin
  if new.consentimento <> 'total' then new.criado_em := date_trunc('day', now()); else new.criado_em := now(); end if;
  return new;
end $$;
drop trigger if exists quiz_eventos_dia on public.quiz_eventos;
create trigger quiz_eventos_dia before insert on public.quiz_eventos for each row execute function public.quiz_eventos_dia();

-- Quem pode ver o painel
create table if not exists public.quiz_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.quiz_eventos enable row level security;
alter table public.quiz_admins  enable row level security;

-- A checagem de quem é admin fica num esquema fora da API, que o público não chama.
create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;
create or replace function privado.quiz_e_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.quiz_admins where user_id = auth.uid())
$$;
revoke execute on function privado.quiz_e_admin() from public, anon;
grant execute on function privado.quiz_e_admin() to authenticated;

-- O app (chave pública) só consegue inserir. Ninguém de fora lê, muda ou apaga.
drop policy if exists quiz_insere on public.quiz_eventos;
create policy quiz_insere on public.quiz_eventos for insert to anon, authenticated with check (true);

drop policy if exists quiz_le on public.quiz_eventos;
create policy quiz_le on public.quiz_eventos for select to authenticated using (privado.quiz_e_admin());

-- Para atender pedidos de exclusão pelo painel
drop policy if exists quiz_apaga on public.quiz_eventos;
create policy quiz_apaga on public.quiz_eventos for delete to authenticated using (privado.quiz_e_admin());

drop policy if exists quiz_admin_ve on public.quiz_admins;
create policy quiz_admin_ve on public.quiz_admins for select to authenticated using (user_id = auth.uid());

grant insert on public.quiz_eventos to anon, authenticated;
grant select, delete on public.quiz_eventos to authenticated;
grant select on public.quiz_admins to authenticated;
revoke update on public.quiz_eventos from anon, authenticated;
revoke select, delete on public.quiz_eventos from anon;
revoke all on public.quiz_admins from anon;

-- Dar acesso ao painel (troque pelo e-mail criado no passo 1 e rode só esta linha):
-- insert into public.quiz_admins (user_id) select id from auth.users where email = 'SEU-EMAIL-AQUI';
