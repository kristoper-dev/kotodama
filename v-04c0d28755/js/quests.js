// Every quest, in the order they are offered. The first quest is introducing yourself.
import { introduce } from './quest-introduce.js';
import { door } from './quest-door.js';
import { order } from './quest-order.js';
import { pay } from './quest-pay.js';
import { suits, FIRST_LEVEL } from './level.js';
import { buy } from './quest-buy.js';
import { umbrella } from './quest-umbrella.js';
import { way } from './quest-way.js';

export const QUESTS = [introduce, door, order, pay, buy, umbrella, way];
// `place` is '' on the street, or where the two of you have gone, such as 'cafe'.
export const questsOf = (person, place = '', level = FIRST_LEVEL) => QUESTS.filter((quest) => quest.person === person && (quest.place ?? '') === place && suits(quest, level));

// Everything that has to be recorded, by file in voice/. Lines shared by two quests are recorded once.
export const RECORDINGS = {};
for (const { says } of QUESTS) {
  for (const [file, texts] of Object.entries(says)) RECORDINGS[file] = [...new Set([...(RECORDINGS[file] ?? []), ...texts])];
}
