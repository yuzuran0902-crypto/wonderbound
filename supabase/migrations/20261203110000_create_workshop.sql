begin;

create table public.craft_records (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 60),
  craft_date date not null,
  notes text not null default '' check (char_length(trim(notes)) <= 500),
  photo_path text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (photo_path is null or photo_path like room_id::text || '/%')
);

create index craft_records_room_idx on public.craft_records(room_id, craft_date desc);

create or replace function private.validate_craft_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and (new.room_id <> old.room_id or new.created_by <> old.created_by) then
    raise exception 'Craft record ownership cannot be changed' using errcode = '22023';
  end if;

  if new.craft_date > (now() at time zone 'Asia/Tokyo')::date then
    raise exception 'Craft date cannot be in the future' using errcode = '22023';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger validate_craft_record_before_write
before insert or update on public.craft_records
for each row execute function private.validate_craft_record();

alter table public.craft_records enable row level security;

create policy "craft_records_select_room_members"
on public.craft_records for select to authenticated
using (private.is_room_member(room_id));

create policy "craft_records_insert_room_members"
on public.craft_records for insert to authenticated
with check (private.is_room_member(room_id) and created_by = auth.uid());

create policy "craft_records_update_room_members"
on public.craft_records for update to authenticated
using (private.is_room_member(room_id))
with check (private.is_room_member(room_id));

create policy "craft_records_delete_room_members"
on public.craft_records for delete to authenticated
using (private.is_room_member(room_id));

revoke all on public.craft_records from anon;
grant select, insert, update, delete on public.craft_records to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'craft-photos',
  'craft-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
);

create policy "craft_photos_select_room_members"
on storage.objects for select to authenticated
using (
  bucket_id = 'craft-photos'
  and private.is_room_member(((storage.foldername(name))[1])::uuid)
);

create policy "craft_photos_insert_room_members"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'craft-photos'
  and private.is_room_member(((storage.foldername(name))[1])::uuid)
);

create policy "craft_photos_update_room_members"
on storage.objects for update to authenticated
using (
  bucket_id = 'craft-photos'
  and private.is_room_member(((storage.foldername(name))[1])::uuid)
)
with check (
  bucket_id = 'craft-photos'
  and private.is_room_member(((storage.foldername(name))[1])::uuid)
);

create policy "craft_photos_delete_room_members"
on storage.objects for delete to authenticated
using (
  bucket_id = 'craft-photos'
  and private.is_room_member(((storage.foldername(name))[1])::uuid)
);

alter publication supabase_realtime add table public.craft_records;

commit;
