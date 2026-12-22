begin;

create table private.room_story_event_revision_history (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms(id) on delete cascade,
  event_key text not null,
  from_revision text not null check (from_revision ~ '^v[0-9]+$'),
  to_revision text not null check (to_revision ~ '^v[0-9]+$'),
  change_reason text not null check (char_length(change_reason) between 1 and 80),
  changed_at timestamptz not null default now()
);

alter table private.room_story_event_revision_history enable row level security;
revoke all on private.room_story_event_revision_history from anon, authenticated;

create index room_story_event_revision_history_lookup
on private.room_story_event_revision_history(room_id, event_key, changed_at desc);

commit;
