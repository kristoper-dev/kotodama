// Remembers what the player has practised, on this device only. Nothing is sent anywhere.
// It never holds what was said or typed, recordings, or the player's name.
// What the entries mean to the player is in abilities.js. Tested by tools/check_progress.mjs.
//
// Saved as { version, items: { id: entry } }. An entry is about one quest, word or sign:
//   first, last  when it was first and last finished (milliseconds since 1970)
//   lastAlone    when it was last finished without a hint or shown answer, or 0 for never
//   times        how many times it was finished
//   helped       whether the last time needed a hint or shown answer
//   wrong        how many answers were not understood or not right the last time

const SAVED = 'kotodama-progress';
const VERSION = 1; // raise it when the shape above changes, and convert the older shape in `understand`

const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const isEntry = (e) => e !== null && typeof e === 'object' && [e.first, e.last, e.times].every((n) => isCount(n) && n > 0)
  && isCount(e.lastAlone) && isCount(e.wrong) && typeof e.helped === 'boolean';

// Reads saved text. Damaged parts are left out and the rest is kept.
function understand(text) {
  let data = null;
  try { data = JSON.parse(text); } catch { /* damaged, so start fresh */ }
  if (data?.version > VERSION) return { items: {}, newer: true };
  const usable = data?.version === VERSION && data.items !== null && typeof data.items === 'object';
  return { items: usable ? Object.fromEntries(Object.entries(data.items).filter(([, entry]) => isEntry(entry))) : {}, newer: false };
}

// `getStorage` and `now` can be replaced for testing.
export function createProgress({ getStorage = () => localStorage, now = Date.now } = {}) {
  let items = {};
  let saving = true; // false when the browser refuses, or a newer game made the data: then remember until the page closes

  // Read again each time, in case the game is also open in another tab.
  function refresh() {
    if (!saving) return;
    try {
      const saved = understand(getStorage().getItem(SAVED));
      if (saved.newer) saving = false; // leave it alone
      else items = saved.items;
    } catch { saving = false; }
  }

  function save() {
    if (!saving) return;
    try { getStorage().setItem(SAVED, JSON.stringify({ version: VERSION, items })); } catch { saving = false; }
  }

  refresh();
  save(); // finds out now whether saving works, so the player can be told

  return {
    get saving() { return saving; },
    get(id) { return Object.hasOwn(items, id) ? items[id] : null; },
    // Call when something is finished.
    record(id, { helped, wrong }) {
      refresh();
      const time = now(), old = this.get(id);
      items = { ...items, [id]: {
        first: old?.first ?? time, last: time, lastAlone: helped ? old?.lastAlone ?? 0 : time,
        times: (old?.times ?? 0) + 1, helped, wrong,
      } };
      save();
    },
    startOver() {
      items = {};
      try { getStorage().removeItem(SAVED); saving = true; } catch { saving = false; }
      save();
    },
  };
}
