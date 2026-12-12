-- Tabla compartida de estado comercial de viviendas
create table public.unit_states (
  id         text primary key,
  s          text not null check (s in ('disponible', 'reservada', 'vendida', 'bloqueada', 'no disponible')),
  precio     integer,
  nota       text,
  updated_by text default auth.uid(),
  updated_at timestamptz not null default now()
);

alter table public.unit_states enable row level security;

-- Lectura pública para que cualquier visitante vea la disponibilidad en tiempo real
create policy "unit_states_select_public" on public.unit_states
  for select to anon, authenticated
  using (true);

-- Solo el equipo comercial autenticado puede crear, modificar o borrar estados
create policy "unit_states_insert_auth" on public.unit_states
  for insert to authenticated
  with check ((select auth.uid()) is not null);

create policy "unit_states_update_auth" on public.unit_states
  for update to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

create policy "unit_states_delete_auth" on public.unit_states
  for delete to authenticated
  using ((select auth.uid()) is not null);

grant select on public.unit_states to anon, authenticated;
grant insert, update, delete on public.unit_states to authenticated;
