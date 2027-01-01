// How much Japanese the player is ready for. Everything in the game is level 1, simple Japanese, for now.
//
// To add harder talk later:
//   1. Give a quest, a step of a quest, or a dish on the menu `level: 2`. It stays hidden from level 1 players.
//   2. In a quest's respond(), check talk.level before accepting or answering something harder, such as small talk.
//   3. Make levelOf() below return 2 for players who are ready, judged from their saved progress.
export const FIRST_LEVEL = 1;
export const levelOf = (/* progress */) => FIRST_LEVEL;
export const suits = (thing, level) => (thing.level ?? FIRST_LEVEL) <= level;
