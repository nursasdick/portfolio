-- =============================================================================
-- UNDO a setup.sql run that stopped partway, on a NEW project with no content.
-- It removes everything setup.sql creates (tables, the private schema, its
-- functions and security rules), so setup.sql can be run again cleanly.
-- DO NOT run this on a site that has real content: it deletes all of it.
-- Storage folders (buckets) are kept: setup.sql skips ones that already exist.
-- =============================================================================

-- The admin check and its helpers; "cascade" also removes every security rule
-- and trigger that uses them (including the storage upload rules)
drop schema if exists private cascade;

-- All tables in the public schema (on a new project, only setup.sql's tables)
do $$
declare
  r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('drop table if exists public.%I cascade', r.tablename);
  end loop;
end;
$$;

drop function if exists public.get_testimonial_request(text);
drop function if exists public.submit_testimonial(text, text, text, text);

-- In case any storage rules are left
drop policy if exists "Admin can see files" on storage.objects;
drop policy if exists "Admin can upload files" on storage.objects;
drop policy if exists "Admin can replace files" on storage.objects;
drop policy if exists "Admin can delete files" on storage.objects;

-- Check: should show 0 tables and no private schema
select
  (select count(*) from pg_tables where schemaname = 'public') as public_tables,
  (select count(*) from information_schema.schemata where schema_name = 'private') as private_schema;
