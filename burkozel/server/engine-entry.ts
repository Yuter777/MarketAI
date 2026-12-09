// Everything the online server needs from the game engine, bundled into server/api/engine.js
// (npm run build:server) so the Deno edge function runs the very same rules as the app.
export { applyMove, createGame, currentActor, forfeit, hasForfeited, IllegalMoveError } from '../src/engine/game';
export { mediumMove } from '../src/engine/ai/medium';
export { makeRng } from '../src/engine/deck';
export { moveForSeat, seatView } from '../src/engine/online';
