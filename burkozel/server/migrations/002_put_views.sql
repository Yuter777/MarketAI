-- Write the players' views of a game; an older version never overwrites a newer one.
create function public.put_views(p_game uuid, p_rows jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  for r in select * from jsonb_array_elements(p_rows) loop
    insert into public.seat_views (game_id, seat, user_id, version, deadline, view, updated_at)
    values (p_game, (r->>'seat')::int, nullif(r->>'user_id', '')::uuid, (r->>'version')::int,
            (r->>'deadline')::timestamptz, r->'view', now())
    on conflict (game_id, seat) do update
      set user_id = excluded.user_id, version = excluded.version, deadline = excluded.deadline,
          view = excluded.view, updated_at = now()
      where public.seat_views.version < excluded.version;
  end loop;
end;
$$;
revoke all on function public.put_views(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.put_views(uuid, jsonb) to service_role;
