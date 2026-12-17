-- Arrels de Secà · Gestió privada per finca
-- Executa el bloc sencer una vegada al projecte que conté public.finques.
begin;
create table public.gestio_finca_v1 as
 select id as finca_id, user_id from public.finques with no data;
alter table public.gestio_finca_v1
 add column revision uuid not null default gen_random_uuid(),
 add column payload jsonb not null,
 add primary key (finca_id,user_id),
 add foreign key (finca_id) references public.finques(id) on delete cascade,
 add foreign key (user_id) references auth.users(id) on delete cascade,
 add constraint gestio_payload_valid check (
   jsonb_typeof(payload)='object'
   and (payload->>'owner') is not distinct from user_id::text
   and (payload->>'farm') is not distinct from finca_id::text
   and octet_length(payload::text)<=3500000
 );
alter table public.gestio_finca_v1 enable row level security;
revoke all on public.gestio_finca_v1 from public, anon, authenticated;
grant select,insert on public.gestio_finca_v1 to authenticated;
grant update (revision,payload) on public.gestio_finca_v1 to authenticated;
create policy gestio_propia on public.gestio_finca_v1 for all to authenticated
 using (user_id=(select auth.uid()) and exists (
   select 1 from public.finques f where f.id=gestio_finca_v1.finca_id and f.user_id=(select auth.uid())
 ))
 with check (user_id=(select auth.uid()) and exists (
   select 1 from public.finques f where f.id=gestio_finca_v1.finca_id and f.user_id=(select auth.uid())
 ));
notify pgrst, 'reload schema';
commit;