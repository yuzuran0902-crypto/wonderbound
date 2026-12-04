begin;

create or replace function public.get_opening_preview(p_room_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_story private.story_content%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;

  select * into v_story
  from private.story_content
  where event_key = 'opening';

  if v_story.event_key is null then
    raise exception 'Opening preview not found' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'eventKey', 'opening-preview',
    'kind', 'opening',
    'regionLabel', null,
    'title', v_story.event_title,
    'scenes', jsonb_build_array(v_story.content->'scenes'->0)
  );
end;
$$;

revoke all on function public.get_opening_preview(uuid) from public;
grant execute on function public.get_opening_preview(uuid) to authenticated;

commit;
