-- Lembretes do shadowing (Web Push às 8h e às 20h). Rode no SQL Editor do Supabase, depois de progress.sql.
-- Não use este arquivo direto: `node scripts/shadowing/push-keys.mjs <pasta de dados>` gera push-setup.sql
-- na pasta de dados com o projeto e o segredo já preenchidos (o segredo nunca entra no repositório).

-- 1) Inscrições: uma linha por aparelho (o navegador dá o endpoint e as chaves de criptografia)
create table if not exists public.shadow_push (
  endpoint   text primary key,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh     text not null,
  auth       text not null,
  tz         text not null default 'America/Sao_Paulo', -- fuso do aparelho: 8h e 20h na hora dele
  lang       text not null default 'pt',
  last_sent  jsonb not null default '{}',               -- {"8": "2026-12-26", "20": ...}: no máximo 1 aviso por horário/dia
  created_at timestamptz not null default now()
);
alter table public.shadow_push enable row level security;
drop policy if exists "só o dono" on public.shadow_push;
create policy "só o dono" on public.shadow_push for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.shadow_push to authenticated;

-- 2) Agendador: chama a Edge Function shadow-push de hora em hora; ela decide quem está nas 8h ou 20h locais
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('shadow-push') where exists (select 1 from cron.job where jobname = 'shadow-push');
select cron.schedule('shadow-push', '0 * * * *', $$
  select net.http_post(
    url := 'https://<REF>.supabase.co/functions/v1/shadow-push',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "<CRON_SECRET>"}'::jsonb,
    body := '{}'::jsonb
  )
$$);
