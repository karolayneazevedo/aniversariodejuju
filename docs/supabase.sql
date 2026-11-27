-- Mural da Festa e Ranking: banco no Supabase.
-- Como usar: Supabase → seu projeto → SQL Editor → New query → cole este arquivo inteiro,
-- troque TROQUE-A-SENHA (linha marcada) pela senha da festa e clique em Run.
-- Pode rodar de novo quando quiser trocar a senha: os recados não são apagados.
--
-- Segurança: as tabelas têm RLS ligado e NENHUMA política, então a chave pública (anon) do site
-- não consegue ler nem gravar nelas diretamente. Tudo passa pelas três funções abaixo,
-- que conferem a senha da festa antes de fazer qualquer coisa.

create table if not exists public.mural_posts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 40),
  message text not null default '' check (char_length(message) <= 300),
  -- foto já reduzida no celular (JPEG em data URL, ~150–400 KB)
  photo text check (photo is null or (char_length(photo) <= 900000 and photo like 'data:image/%')),
  check (char_length(message) > 0 or photo is not null)
);
alter table public.mural_posts enable row level security;

create table if not exists public.mural_config (
  id int primary key default 1 check (id = 1),
  party_code text not null
);
alter table public.mural_config enable row level security;

insert into public.mural_config (id, party_code)
values (1, 'TROQUE-A-SENHA')   -- ← senha da festa (maiúsculas e minúsculas não importam)
on conflict (id) do update set party_code = excluded.party_code;

create or replace function public.mural_check(code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from mural_config where lower(party_code) = lower(trim(code))) then
    raise exception 'senha da festa incorreta' using errcode = '28P01';
  end if;
end $$;

-- lista os recados (sem as fotos, para carregar rápido)
create or replace function public.mural_list(code text)
returns table (id bigint, created_at timestamptz, name text, message text, has_photo boolean)
language plpgsql security definer set search_path = public as $$
begin
  perform mural_check(code);
  return query
    select p.id, p.created_at, p.name, p.message, p.photo is not null
    from mural_posts p order by p.created_at desc limit 500;
end $$;

-- foto de um recado (o carrossel busca só as fotos que vai mostrar)
create or replace function public.mural_photo(code text, post_id bigint) returns text
language plpgsql security definer set search_path = public as $$
begin
  perform mural_check(code);
  return (select photo from mural_posts where id = post_id);
end $$;

create or replace function public.mural_post(code text, p_name text, p_message text, p_photo text) returns bigint
language plpgsql security definer set search_path = public as $$
declare new_id bigint;
begin
  perform mural_check(code);
  insert into mural_posts (name, message, photo)
  values (trim(p_name), coalesce(trim(p_message), ''), nullif(p_photo, ''))
  returning id into new_id;
  return new_id;
end $$;

revoke all on function public.mural_check(text) from public, anon, authenticated;
revoke all on function public.mural_list(text) from public;
revoke all on function public.mural_photo(text, bigint) from public;
revoke all on function public.mural_post(text, text, text, text) from public;
grant execute on function public.mural_list(text) to anon;
grant execute on function public.mural_photo(text, bigint) to anon;
grant execute on function public.mural_post(text, text, text, text) to anon;

-- Para apagar um recado: Table Editor → mural_posts → selecione a linha → Delete.

-- ═════════════════════════════ RANKING ═════════════════════════════
-- Melhor placar de cada jogo por aparelho (device = id aleatório guardado no navegador).
-- Não precisa de senha: guarda só o primeiro nome e os pontos.

create table if not exists public.ranking_scores (
  device text not null check (char_length(device) between 8 and 64),
  game text not null check (game in ('academy','star-sequences','magic-arena','memory','dance-challenge','detectives')),
  name text not null check (char_length(name) between 1 and 24),
  score int not null check (score between 0 and 100000),
  updated_at timestamptz not null default now(),
  primary key (device, game)
);
alter table public.ranking_scores enable row level security;

create or replace function public.ranking_submit(p_device text, p_name text, p_game text, p_score int) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into ranking_scores (device, game, name, score)
  values (p_device, p_game, trim(p_name), p_score)
  on conflict (device, game) do update
    set score = greatest(ranking_scores.score, excluded.score),
        name = excluded.name,             -- trocar o nome atualiza todos os jogos do aparelho
        updated_at = now();
  update ranking_scores set name = trim(p_name) where device = p_device;
end $$;

create or replace function public.ranking_list()
returns table (device text, name text, game text, score int)
language sql security definer set search_path = public as $$
  select device, name, game, score from ranking_scores order by updated_at desc limit 3000;
$$;

revoke all on function public.ranking_submit(text, text, text, int) from public;
revoke all on function public.ranking_list() from public;
grant execute on function public.ranking_submit(text, text, text, int) to anon;
grant execute on function public.ranking_list() to anon;

-- Para tirar alguém do ranking: Table Editor → ranking_scores → apague as linhas daquele nome.
