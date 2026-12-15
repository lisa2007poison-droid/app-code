-- =====================================================================
--  MONTASTIER — schéma Supabase (base de données, droits, fichiers)
--  À exécuter une fois dans Supabase : SQL Editor → New query → Run.
--  Le script est ré-exécutable : il ne détruit aucune donnée existante.
-- =====================================================================

-- ---------- 1. Tables : une par collection de l'application ----------
-- Chaque ligne = un document. Les champs métier sont dans "data" (jsonb),
-- les colonnes techniques sont tenues à jour par un déclencheur.
do $$
declare t text;
begin
  foreach t in array array['chantiers','routes','branchements','interventions','journal',
    'fournitures','carto','photos','documents','mouvements','historique','membres','parametres']
  loop
    execute format($f$
      create table if not exists public.%1$I (
        id          text primary key,
        data        jsonb not null default '{}'::jsonb,
        created_at  timestamptz not null default now(),
        created_by  uuid default auth.uid(),
        updated_at  timestamptz not null default now(),
        updated_by  uuid default auth.uid()
      )$f$, t);
    execute format('create index if not exists %1$s_updated_idx on public.%1$I (updated_at desc)', t);
  end loop;
end $$;

-- Profils lisibles des utilisateurs (nom, e-mail), alimentés à l'inscription
create table if not exists public.profils (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text,
  nom        text,
  created_at timestamptz not null default now(),
  last_seen  timestamptz
);

-- ---------- 2. Rôle et droits (miroir exact de l'application) ----------
create or replace function public.mt_role() returns text
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then null
    else coalesce(
      (select r from (
         select data->>'role' as r, 0 as prio from public.membres where id = auth.uid()::text
         union all
         select data->>'role', 1 from public.membres
          where coalesce(auth.jwt()->>'email','') <> ''
            and lower(data->>'email') = lower(auth.jwt()->>'email')
       ) m
       where r in ('Administrateur','Conducteur de travaux','Chef de chantier','Chef d''équipe','Compagnon')
       order by prio limit 1),
      -- base vierge : le tout premier utilisateur devient administrateur
      case when not exists (select 1 from public.membres) then 'Administrateur' else 'Compagnon' end)
  end
$$;

create or replace function public.mt_can(p_col text, p_act text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  r text; perms text; ov jsonb;
  def constant jsonb := '{
    "Conducteur de travaux":{"chantiers":"cud","routes":"cud","branchements":"cud","interventions":"cud","journal":"cud","carto":"cud","photos":"cud","documents":"cud","fournitures":"cud","mouvements":"cud","parametres":"","membres":""},
    "Chef de chantier":{"chantiers":"u","routes":"cud","branchements":"cud","interventions":"cud","journal":"cud","carto":"cud","photos":"cud","documents":"cud","fournitures":"cu","mouvements":"cud","parametres":"","membres":""},
    "Chef d''équipe":{"chantiers":"","routes":"u","branchements":"cu","interventions":"cu","journal":"cu","carto":"cu","photos":"cu","documents":"c","fournitures":"","mouvements":"c","parametres":"","membres":""},
    "Compagnon":{"chantiers":"","routes":"","branchements":"","interventions":"","journal":"c","carto":"c","photos":"c","documents":"","fournitures":"","mouvements":"c","parametres":"","membres":""}
  }'::jsonb;
begin
  if auth.uid() is null then return false; end if;
  r := public.mt_role();
  if r = 'Administrateur' then return true; end if;
  perms := def -> r ->> p_col;
  select data -> 'table' -> r -> p_col into ov from public.parametres where id = 'droits';
  if ov is not null and jsonb_typeof(ov) = 'string' then perms := ov #>> '{}'; end if;
  return position(p_act in coalesce(perms, '')) > 0;
end $$;

grant execute on function public.mt_role() to authenticated;
grant execute on function public.mt_can(text, text) to authenticated;

-- ---------- 3. Horodatage serveur ----------
create or replace function public.mt_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  if tg_op = 'INSERT' then new.created_by := coalesce(new.created_by, auth.uid()); end if;
  return new;
end $$;

-- ---------- 4. Sécurité ligne à ligne (RLS) ----------
do $$
declare t text;
begin
  foreach t in array array['chantiers','routes','branchements','interventions','journal',
    'fournitures','carto','photos','documents','mouvements','historique','membres','parametres']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('drop trigger if exists mt_touch on public.%I', t);
    execute format('create trigger mt_touch before insert or update on public.%I for each row execute function public.mt_touch()', t);
    execute format('drop policy if exists mt_select on public.%I', t);
    execute format('drop policy if exists mt_insert on public.%I', t);
    execute format('drop policy if exists mt_update on public.%I', t);
    execute format('drop policy if exists mt_delete on public.%I', t);
    execute format('create policy mt_select on public.%I for select to authenticated using (true)', t);
    if t = 'historique' then
      -- journal des modifications : chacun écrit ses propres lignes, l'administration purge
      execute format('create policy mt_insert on public.%I for insert to authenticated with check (coalesce(data->>''user'','''') = auth.uid()::text)', t);
      execute format('create policy mt_delete on public.%I for delete to authenticated using (public.mt_can(''parametres'',''u''))', t);
    else
      execute format('create policy mt_insert on public.%I for insert to authenticated with check (public.mt_can(%L,''c''))', t, t);
      execute format('create policy mt_update on public.%I for update to authenticated using (public.mt_can(%L,''u'')) with check (public.mt_can(%L,''u''))', t, t, t);
      execute format('create policy mt_delete on public.%I for delete to authenticated using (public.mt_can(%L,''d''))', t, t);
    end if;
  end loop;
end $$;

alter table public.profils enable row level security;
revoke all on table public.profils from anon;
grant select, insert, update on table public.profils to authenticated;
drop policy if exists mt_profils_select on public.profils;
drop policy if exists mt_profils_insert on public.profils;
drop policy if exists mt_profils_update on public.profils;
create policy mt_profils_select on public.profils for select to authenticated using (true);
create policy mt_profils_insert on public.profils for insert to authenticated with check (id = auth.uid());
create policy mt_profils_update on public.profils for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- profil créé automatiquement à l'inscription
create or replace function public.mt_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profils (id, email, nom)
  values (new.id, new.email, coalesce(nullif(new.raw_user_meta_data->>'nom',''), split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists mt_on_auth_user on auth.users;
create trigger mt_on_auth_user after insert on auth.users for each row execute function public.mt_new_user();

-- ---------- 5. Temps réel (synchronisation instantanée entre appareils) ----------
do $$
declare t text;
begin
  foreach t in array array['chantiers','routes','branchements','interventions','journal',
    'fournitures','carto','photos','documents','mouvements','historique','membres','parametres','profils']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- 6. Fichiers : photos, documents, exports ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('photos','photos',false,26214400),
       ('documents','documents',false,52428800),
       ('exports','exports',false,104857600)
on conflict (id) do nothing;

drop policy if exists "montastier lecture" on storage.objects;
drop policy if exists "montastier envoi" on storage.objects;
drop policy if exists "montastier suppression" on storage.objects;
create policy "montastier lecture" on storage.objects for select to authenticated
  using (bucket_id in ('photos','documents','exports'));
create policy "montastier envoi" on storage.objects for insert to authenticated
  with check (bucket_id in ('photos','documents','exports'));
create policy "montastier suppression" on storage.objects for delete to authenticated
  using ((bucket_id = 'photos'    and (public.mt_can('photos','d') or public.mt_can('parametres','u')))
      or (bucket_id = 'documents' and public.mt_can('documents','d'))
      or (bucket_id = 'exports'   and (owner = auth.uid() or public.mt_can('parametres','u'))));

-- ---------- 7. Demandes de contact du site vitrine ----------
-- Le site (visiteurs anonymes) peut seulement déposer une demande ; il ne peut ni la lire
-- ni la modifier. L'administrateur et le conducteur de travaux les traitent dans
-- l'application (Paramètres → Demandes de contact).
create extension if not exists pgcrypto;
create table if not exists public.demandes (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  nom         text not null check (char_length(nom) between 2 and 120),
  organisme   text check (char_length(organisme) <= 160),
  email       text not null check (char_length(email) <= 200 and email ~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  telephone   text check (char_length(telephone) <= 40),
  commune     text check (char_length(commune) <= 120),
  travaux     text[] not null default '{}' check (cardinality(travaux) <= 8),
  message     text not null check (char_length(message) between 10 and 4000),
  statut      text not null default 'nouvelle' check (statut in ('nouvelle','en cours','traitée','archivée')),
  traite_par  uuid,
  traite_le   timestamptz
);
create index if not exists demandes_created_idx on public.demandes (created_at desc);
alter table public.demandes enable row level security;
revoke all on table public.demandes from anon, authenticated;
grant insert (nom, organisme, email, telephone, commune, travaux, message) on table public.demandes to anon, authenticated;
grant select, update, delete on table public.demandes to authenticated;
drop policy if exists demandes_depot on public.demandes;
drop policy if exists demandes_lecture on public.demandes;
drop policy if exists demandes_suivi on public.demandes;
drop policy if exists demandes_suppression on public.demandes;
create policy demandes_depot on public.demandes for insert to anon, authenticated
  with check (statut = 'nouvelle' and traite_par is null and traite_le is null);
create policy demandes_lecture on public.demandes for select to authenticated
  using (public.mt_role() in ('Administrateur','Conducteur de travaux'));
create policy demandes_suivi on public.demandes for update to authenticated
  using (public.mt_role() in ('Administrateur','Conducteur de travaux'))
  with check (public.mt_role() in ('Administrateur','Conducteur de travaux'));
create policy demandes_suppression on public.demandes for delete to authenticated
  using (public.mt_role() = 'Administrateur');

-- Fin du script. Dans Authentication → URL Configuration, ajoutez l'adresse
-- où l'application est hébergée (Site URL + Redirect URLs).
