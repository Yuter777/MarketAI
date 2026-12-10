# Bura online server

Supabase project **bura-online** (`mvtgslsuepyahhyhlytt`, Frankfurt, free plan).

| Part | What it does |
|---|---|
| `migrations/` | Tables: `profiles` (nick, avatar, free coins), `rooms` (lobby), `room_secrets` (hashed passwords), `games` (full game with every card — server only), `seat_views` (each player's own view). Row-level security: a player reads only their profile and their own view; rooms are public to signed-in players. |
| `api/index.ts` | The one Edge Function (`api`, deployed with `verify_jwt = false`; it checks the caller's token itself). Actions: `guest`, `me`, `profile`, `link`, `gift`, `create`, `join`, `leave`, `start`, `quick`, `move`, `tick`. |
| `engine-entry.ts` | The game engine bundled for the function (`npm run build:server` → `api/engine.js`), so the server runs exactly the app's rules. |

How a game runs: the server applies every move with the engine, then writes one
`seat_views` row per player (`src/engine/online.ts`: other hands, the deck, other
players' face-down throws and the hidden last card are replaced by placeholders;
seats are turned so the reader is seat 0). Phones get the rows by realtime.
Each state has a deadline; when it passes, any phone at the table calls `tick`
and the server takes the step (computer player's move, collecting a trick, next
round). A player who does not lead or answer within 30 s **loses** (`forfeit` in
the engine): with two teams the other one wins at once, with more the computer
plays the player's cards to the end of the round and then they are out. Leaving a
running game loses it the same way. Optimistic version checks make sure only one
step happens.

Timing (`T_BOT`, `T_TRICK`, … in `api/index.ts`): a computer's step is due 450 ms
after the previous one, a finished trick stays on the table 900 ms, the next round
starts after 5 s. The first step of a game also waits for the deal animation
(320 ms per seat + 250 ms). Phones ask for a step 300 ms before it is due: `tick`
may come up to 400 ms early, and the server then waits the rest itself, so the
network delay is hidden. A move or a step is one request: the function checks
the sign-in token itself with the project's public key (`auth.getClaims`, asking
the auth server only if that fails) and lets the browser keep its CORS check for
a day (`Access-Control-Max-Age`). Measured from the US (Frankfurt server): a move
~0.3 s, a computer's step ~0.45 s. On this free project each function worker
lives ~75 s; the first request on a fresh one is ~0.3–1 s slower.

Coins are free: 1000 to start, a daily gift (+300, or a refill to 1000 when below
200). All players' bets go into the pot; the winner (both partners in 2×2) gets it.

Deploy after changing the function or the engine:

    npm run build:server   # api/engine.js + one bundled file dist/index.js
    supabase functions deploy api --project-ref mvtgslsuepyahhyhlytt --no-verify-jwt   # from server/ with api/index.ts + api/engine.js

End-to-end checks against the live server:

    NODE_USE_ENV_PROXY=1 npx tsx scripts/online-sim.ts 2 100        # guests play a whole game
    NODE_USE_ENV_PROXY=1 npx tsx scripts/online-forfeit-sim.ts      # time runs out / leaving: the other wins
    NODE_USE_ENV_PROXY=1 npx tsx scripts/online-latency.ts 12 3 eu-central-1   # how long each kind of step takes
