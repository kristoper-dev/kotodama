// The button that appears next to a place with something to do by hand: the writing board and the kanji stand.
const $ = (id) => document.getElementById(id);

// Each spot is { place: { x, z, reach }, words, open }.
export function createSpots({ game, spots, canOffer }) {
  const { player, onFrame } = game, offer = $('spot-offer');
  let near = null;

  function setNear(spot) {
    if (spot === near) return;
    near = spot;
    offer.hidden = !spot;
    if (spot) $('spot-offer-words').textContent = spot.words;
  }
  onFrame(() => {
    const { x, z } = player.position;
    setNear(canOffer() ? spots.find(({ place }) => Math.hypot(place.x - x, place.z - z) < place.reach) ?? null : null);
  });

  function open() {
    const spot = near;
    if (!spot) return;
    setNear(null);
    spot.open();
  }
  offer.addEventListener('click', open);
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || !near || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    open();
  });
}
