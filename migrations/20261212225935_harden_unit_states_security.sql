-- Endurece privacidad de notas internas (ocultas a anon) y auditoría automática en servidor
revoke select on public.unit_states from anon;
grant select (id, s, precio, updated_at) on public.unit_states to anon;
grant select on public.unit_states to authenticated;

create or replace function public.set_unit_state_audit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  if auth.uid() is not null then
    new.updated_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_unit_states_audit on public.unit_states;
create trigger trg_unit_states_audit
  before insert or update on public.unit_states
  for each row
  execute function public.set_unit_state_audit();
