begin;

create table private.story_artwork_assets (
  asset_key text primary key check (asset_key ~ '^[a-z0-9][a-z0-9_-]{2,79}$'),
  object_path text not null unique check (object_path ~ '^[a-z0-9][a-z0-9_/-]+\.png$'),
  unlock_event_key text not null references private.story_content(event_key) on delete restrict,
  created_at timestamptz not null default now()
);

alter table private.story_artwork_assets enable row level security;
revoke all on private.story_artwork_assets from anon, authenticated;

insert into private.story_artwork_assets (asset_key, object_path, unlock_event_key)
values
  ('opening_hill_night', 'opening/opening-hill-night.png', 'opening'),
  ('opening_road_dawn', 'opening/opening-road-dawn.png', 'opening'),
  ('opening_support_01', 'opening/opening-support-01.png', 'opening'),
  ('opening_support_02', 'opening/opening-support-02.png', 'opening'),
  ('opening_support_03', 'opening/opening-support-03.png', 'opening'),
  ('region_01_hills_day', 'region-01/region-01-hills-day.png', 'region_01_event_01'),
  ('region_01_field_day', 'region-01/region-01-field-day.png', 'region_01_event_01');

create or replace function private.can_read_story_artwork(p_object_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.story_artwork_assets artwork
    join private.story_content story on story.event_key = artwork.unlock_event_key
    join public.room_members membership on membership.user_id = auth.uid()
    join public.rooms room on room.id = membership.room_id
    left join public.adventure_progress progress on progress.room_id = room.id
    where artwork.object_path = p_object_path
      and story.unlock_date <= (now() at time zone 'Asia/Tokyo')::date
      and story.required_level <= least(100, floor(coalesce(progress.total_xp, 0)::numeric / 50)::integer + 1)
  );
$$;

revoke all on function private.can_read_story_artwork(text) from public;
grant execute on function private.can_read_story_artwork(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'story-artwork',
  'story-artwork',
  false,
  2097152,
  array['image/png']
);

create policy "story_artwork_select_unlocked"
on storage.objects for select to authenticated
using (
  bucket_id = 'story-artwork'
  and private.can_read_story_artwork(name)
);

commit;
