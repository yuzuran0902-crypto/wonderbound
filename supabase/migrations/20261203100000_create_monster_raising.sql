begin;

create table public.monster_answer_status (
  room_id uuid not null references public.rooms(id) on delete cascade,
  question_date date not null,
  monster_index smallint not null check (monster_index between 1 and 6),
  user_id uuid not null references public.profiles(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  primary key (room_id, question_date, user_id)
);

create table public.monster_answers (
  room_id uuid not null references public.rooms(id) on delete cascade,
  question_date date not null,
  monster_index smallint not null check (monster_index between 1 and 6),
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer text not null check (char_length(trim(answer)) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (room_id, question_date, user_id),
  foreign key (room_id, question_date, user_id)
    references public.monster_answer_status(room_id, question_date, user_id)
    on delete cascade
    deferrable initially deferred
);

create index monster_answer_status_room_idx on public.monster_answer_status(room_id, question_date);
create index monster_answers_room_idx on public.monster_answers(room_id, question_date);

alter table public.monster_answer_status enable row level security;
alter table public.monster_answers enable row level security;

create policy "monster_answer_status_select_room_members"
on public.monster_answer_status for select to authenticated
using (private.is_room_member(room_id));

create policy "monster_answers_select_own"
on public.monster_answers for select to authenticated
using (private.is_room_member(room_id) and user_id = auth.uid());

revoke all on public.monster_answer_status, public.monster_answers from anon;
grant select on public.monster_answer_status, public.monster_answers to authenticated;

create or replace function private.monster_index_for_date(target_date date)
returns integer
language sql
immutable
security definer
set search_path = ''
as $$
  select period.monster_index
  from (values
    (1, date '2026-12-22', date '2027-02-22'),
    (2, date '2027-02-22', date '2027-04-22'),
    (3, date '2027-04-22', date '2027-06-22'),
    (4, date '2027-06-22', date '2027-08-22'),
    (5, date '2027-08-22', date '2027-10-22'),
    (6, date '2027-10-22', date '2027-12-22')
  ) as period(monster_index, starts_on, ends_on)
  where target_date >= period.starts_on and target_date < period.ends_on;
$$;

revoke all on function private.monster_index_for_date(date) from public;
grant execute on function private.monster_index_for_date(date) to authenticated;

create or replace function public.save_monster_answer(
  p_room_id uuid,
  p_question_date date,
  p_answer text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Tokyo')::date;
  v_monster_index integer;
  v_active_monster_index integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;

  if char_length(trim(p_answer)) not between 1 and 500 then
    raise exception 'Answer must be between 1 and 500 characters' using errcode = '22023';
  end if;

  v_monster_index := private.monster_index_for_date(p_question_date);
  v_active_monster_index := private.monster_index_for_date(v_today);

  if p_question_date > v_today or v_monster_index is null or v_monster_index <> v_active_monster_index then
    raise exception 'Question is not available' using errcode = '22023';
  end if;

  insert into public.monster_answer_status (
    room_id, question_date, monster_index, user_id, submitted_at
  ) values (
    p_room_id, p_question_date, v_monster_index, auth.uid(), now()
  )
  on conflict (room_id, question_date, user_id) do update
  set submitted_at = excluded.submitted_at,
      monster_index = excluded.monster_index;

  insert into public.monster_answers (
    room_id, question_date, monster_index, user_id, answer
  ) values (
    p_room_id, p_question_date, v_monster_index, auth.uid(), trim(p_answer)
  )
  on conflict (room_id, question_date, user_id) do update
  set answer = excluded.answer,
      monster_index = excluded.monster_index,
      updated_at = now();
end;
$$;

create or replace function public.get_monster_answer_state(p_room_id uuid)
returns table (
  question_date date,
  monster_index integer,
  my_answer text,
  partner_submitted boolean,
  partner_answer text,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;

  return query
  with answer_dates as (
    select distinct status.question_date, status.monster_index
    from public.monster_answer_status status
    where status.room_id = p_room_id
  )
  select
    answer_dates.question_date,
    answer_dates.monster_index::integer,
    mine.answer,
    partner_status.user_id is not null,
    case when mine.answer is not null then partner.answer else null end,
    mine.updated_at
  from answer_dates
  left join public.monster_answers mine
    on mine.room_id = p_room_id
   and mine.question_date = answer_dates.question_date
   and mine.user_id = auth.uid()
  left join public.monster_answer_status partner_status
    on partner_status.room_id = p_room_id
   and partner_status.question_date = answer_dates.question_date
   and partner_status.user_id <> auth.uid()
  left join public.monster_answers partner
    on partner.room_id = p_room_id
   and partner.question_date = answer_dates.question_date
   and partner.user_id = partner_status.user_id
  order by answer_dates.question_date desc;
end;
$$;

revoke all on function public.save_monster_answer(uuid, date, text) from public;
revoke all on function public.get_monster_answer_state(uuid) from public;
grant execute on function public.save_monster_answer(uuid, date, text) to authenticated;
grant execute on function public.get_monster_answer_state(uuid) to authenticated;

alter publication supabase_realtime add table public.monster_answer_status;

commit;
