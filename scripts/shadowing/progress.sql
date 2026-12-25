-- Progresso do shadowing (src/shadowing/progress.js). Rode uma vez no SQL Editor do Supabase.
-- Cada linha pertence a um usuário e só ele lê e grava (RLS). Não guarda nada do livro.

-- tempo e passadas: uma linha por usuário, aparelho, dia e section (o app soma os aparelhos)
create table if not exists public.shadow_log (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  device  text not null,                -- id aleatório do aparelho
  day     date not null,                -- dia local de quem treinou
  sec     text not null,                -- section, ex.: u2s03
  seconds integer not null default 0,
  passes  real not null default 0,
  step    smallint not null default 0,  -- maior passo (1–5) usado no dia
  updated_at timestamptz not null default now(),
  primary key (user_id, device, day, sec)
);

-- meta e sections dominadas (um registro por usuário)
create table if not exists public.shadow_state (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.shadow_log enable row level security;
alter table public.shadow_state enable row level security;

drop policy if exists "shadow_log: só o dono" on public.shadow_log;
create policy "shadow_log: só o dono" on public.shadow_log for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "shadow_state: só o dono" on public.shadow_state;
create policy "shadow_state: só o dono" on public.shadow_state for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.shadow_log, public.shadow_state to authenticated;
