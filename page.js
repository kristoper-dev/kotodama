// The two things to try on the landing page. The Japanese lines are from game/js/quest-umbrella.js, and the stories from game/js/stories.js.
const COLOURS = {
  red: ['あかですね。 はい、どうぞ。', 'aka desu ne. hai, douzo.', 'Red, right? Here you are.'],
  blue: ['あおですね。 はい、どうぞ。', 'ao desu ne. hai, douzo.', 'Blue, right? Here you are.'],
  yellow: ['きいろですね。 はい、どうぞ。', 'kiiro desu ne. hai, douzo.', 'Yellow, right? Here you are.'],
};
const STORIES = {
  rain: 'It is starting to rain, and you have no umbrella. The store has some.',
  snow: 'It is snowing, and you are hungry. Buy a rice ball at the store.',
  mist: 'Mist has come down over the street. Ask the shrine person the way.',
  petals: 'A wind full of petals, and a new evening. Tell the café person who you are.',
};
const byId = (id) => document.getElementById(id);

// Buttons that choose which picture of a stack is seen. Hidden pictures are left out for screen readers too.
function chooser(buttons, pictures, onPick) {
  const images = [...byId(pictures).children];
  const show = (name) => images.forEach((image) => {
    const on = image.dataset.name === name;
    image.classList.toggle('on', on);
    image.setAttribute('aria-hidden', String(!on));
  });
  show(images.find((image) => image.classList.contains('on')).dataset.name);
  byId(buttons).addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    for (const other of byId(buttons).children) other.setAttribute('aria-pressed', String(other === button));
    show(button.dataset.pick);
    onPick(button.dataset.pick);
  });
}

chooser('colours', 'store-pictures', (colour) => {
  ['store-jp', 'store-romaji', 'store-english'].forEach((id, i) => { byId(id).textContent = COLOURS[colour][i]; });
});
chooser('fading', 'weather-pictures', (weather) => { byId('story').textContent = STORIES[weather]; });
