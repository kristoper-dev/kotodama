// Every quest, in the order they are offered. The first quest is introducing yourself.
import { introduce } from './quest-introduce.js';
import { drink } from './quest-drink.js';
import { buy } from './quest-buy.js';
import { umbrella } from './quest-umbrella.js';
import { way } from './quest-way.js';

export const QUESTS = [introduce, drink, buy, umbrella, way];
export const questsOf = (person) => QUESTS.filter((quest) => quest.person === person);

// Everything that has to be recorded, by file in voice/. Lines shared by two quests are recorded once.
export const RECORDINGS = {};
for (const { says } of QUESTS) {
  for (const [file, texts] of Object.entries(says)) RECORDINGS[file] = [...new Set([...(RECORDINGS[file] ?? []), ...texts])];
}
