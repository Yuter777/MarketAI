-- Bura online: players, lobby rooms, games and per-player views.
-- Applied to the Supabase project "bura-online" (ref mvtgslsuepyahhyhlytt).

-- Players: nick, avatar and free coins (changed only by the server function).
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nick text not null default 'O''yinchi' check (char_length(nick) between 1 and 24),
  avatar int not null default 3 check (avatar between 1 and 24),
  coins bigint not null default 1000 check (coins >= 0),
  games int not null default 0,
  wins int not null default 0,
  last_gift date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));

-- Lobby rooms. seats: one entry per seat, {uid, nick, avatar} or null (empty / bot).
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  stake int not null check (stake >= 0),
  mode text not null check (mode in ('2','3','4','2x2')),
  penalty_limit int not null default 12 check (penalty_limit in (12, 24)),
  trump_change boolean not null default true,
  bura_wins boolean not null default false,
  redeal boolean not null default false,
  private boolean not null default false,
  seats jsonb not null,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  game_id uuid,
  version int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index rooms_status_idx on public.rooms (status, updated_at desc);
alter table public.rooms enable row level security;
create policy "rooms readable" on public.rooms for select to authenticated using (true);

-- Private room passwords (hashed), never readable by players.
create table public.room_secrets (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  password_hash text not null
);
alter table public.room_secrets enable row level security;

-- Full game state with every hidden card: server only.
create table public.games (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  state jsonb not null,
  version int not null default 0,
  seat_users uuid[] not null,
  stakes int[] not null,
  timeouts int[] not null,
  deadline timestamptz not null default now(),
  settled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index games_room_idx on public.games (room_id);
alter table public.games enable row level security;

-- What each player may see (own cards only), seats turned so the reader is seat 0.
create table public.seat_views (
  game_id uuid not null references public.games(id) on delete cascade,
  seat int not null,
  user_id uuid references auth.users(id) on delete cascade,
  version int not null,
  deadline timestamptz not null,
  view jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (game_id, seat)
);
create index seat_views_user_idx on public.seat_views (user_id);
alter table public.seat_views enable row level security;
create policy "own seat view" on public.seat_views for select to authenticated using (user_id = (select auth.uid()));

-- Atomic coin change: the new balance, or nothing when it would go below zero.
create function public.change_coins(p_user uuid, p_delta bigint) returns bigint
language sql security definer set search_path = '' as $$
  update public.profiles set coins = coins + p_delta, updated_at = now()
  where id = p_user and coins + p_delta >= 0
  returning coins;
$$;
revoke all on function public.change_coins(uuid, bigint) from public, anon, authenticated;
grant execute on function public.change_coins(uuid, bigint) to service_role;

alter publication supabase_realtime add table public.rooms, public.seat_views, public.profiles;
