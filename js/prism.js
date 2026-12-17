import { ScreenLayer, el } from './ui.js';
import { TILE } from './config.js';
import { createMonster } from './monster.js';

const stones = [
  { map: 'mossbrook', x: 7, y: 20, place: 'Mossbrook Pond', notes: [0, 1, 2], clue: 'A second voice answers from the flower beds on Route 1.' },
  { map: 'route1', x: 10, y: 31, place: 'Route 1 · South Meadow', notes: [2, 0, 1, 0], clue: 'Two voices sing in harmony. A third trembles by the lake to the north.' },
  { map: 'route1', x: 9, y: 19, place: 'Route 1 · Mirror Lake', notes: [1, 2, 0, 2, 1] },
];

export function prismStones(map) {
  return stones.flatMap((s, i) => s.map === map ? [{
    id: 'prism' + i, sprite: 'prism', x: s.x, y: s.y, stone: i,
    script: g => attune(g, i),
  }] : []);
}

// The HUD points to the next accessible doorway, never through another map.
export function objective(game) {
  const w = game.world, id = w.map.id;
  const index = game.flags.chimes || 0;
  const next = stones[index];
  if (!w.map.outdoor) {
    if (!game.flags.hasStarter && id === 'lab') return [6, 4.6, 'Meet Professor Hazel'];
    const exit = w.map.warps[0];
    return [exit.x + exit.w / 2, exit.y + .8, 'Back to town'];
  }
  if (!game.flags.hasStarter) return id === 'route1' ? [13, 39.5, 'Return to town'] : [13.5, 16.8, 'Find Hazel’s lab'];
  if (!next) return null;
  if (next.map !== id) return id === 'mossbrook' ? [13, .5, 'North to Route 1'] : [13, 39.5, 'Back to Mossbrook'];
  return [next.x + .5, next.y + .8, next.place, true];
}

export function updateCompass(game) {
  const trail = game.ui.trail;
  const target = game.state === 'world' && !game.ui.blocking && !game.scriptRunning && !game.transitioning && objective(game);
  if (!target) { trail.hidden = true; return; }
  const [x, y, text, stone] = target;
  const p = game.world.player;
  const dx = x * TILE - p.wx, dy = y * TILE - p.wy;
  const close = stone && Math.hypot(dx, dy) <= 46;
  const count = game.flags.chimes || 0;
  const label = close ? 'A / Enter · Play chime' : (game.flags.hasStarter ? count + '/3  ·  ' : '') + text;
  trail.hidden = false;
  if (trail.lastChild.textContent !== label) trail.lastChild.textContent = label;
  const arrow = game.renderer.cam.screen(dx,dy);
  trail.firstChild.style.transform = 'rotate(' + Math.atan2(arrow.y,arrow.x) + 'rad)';
  trail.classList.toggle('near', !!close);
}

async function attune(g, i) {
  const n = g.flags.chimes || 0;
  if (!g.flags.hasStarter) return g.ui.dialog('The crystal is waiting for two voices. Meet Professor Hazel at the observatory.');
  if (i !== n) return g.ui.dialog(i < n ? 'Your partner hums along with the crystal.' : 'Another crystal is calling first. Follow the compass.');
  const stone = stones[i];
  const done = await chimeScreen(g, stone, i);
  if (!done) return;
  g.flags.chimes = n + 1;
  g.audio.sfx('caught');
  const prize = ['greatorb', 'superpotion'][i];
  if (prize) {
    g.addItem(prize);
    g.saveGame(false);
    const news = [stone.clue, 'You found a ' + g.items[prize].name + ' inside the crystal!'];
    if (!i) news.push('Before you leave town, Pip at the northeast windmill can turn this tune into a new pair of boots.');
    await g.ui.dialog(news);
  } else {
    const friend = createMonster('lumiwisp', 5, { prism: true });
    const dest = g.addCaughtMonster(friend);
    g.saveGame(false);
    await g.ui.dialog(['The three notes become a tiny heartbeat. Something unfolds its wings in your hands.']);
    const panel = el('div', 'panel-screen finale');
    const art = g.monArt.front('lumiwisp', true);
    const c = el('canvas');
    c.width = art.width; c.height = art.height;
    c.getContext('2d').drawImage(art, 0, 0);
    panel.append(el('div', 'eyebrow', 'All three echoes restored'), c,
      el('h1', '', 'Prism Lumiwisp'), el('p', '', dest === 'party' ? 'Lumiwisp joined your team!' : 'Lumiwisp is waiting in your PC Box.'),
      el('button', 'big-btn primary', 'Keep exploring'));
    const layer = g.ui.push(new ScreenLayer(g.ui, panel));
    const button = panel.lastChild;
    button.onclick = () => layer.close();
    layer.setFocusables([button]);
    layer.focus = 0;
    layer.onBack = button.onclick;
    await layer.promise;
    await g.ui.dialog(['Wait. I can still hear a fourth note. It’s coming from under the mountain…'], { speaker: 'Prof. Hazel' });
  }
}

function chimeScreen(g, stone, index) {
  const { notes } = stone;
  const node = el('div', 'panel-screen chimes');
  node.innerHTML = `<button class="close-x" aria-label="Leave">✕</button>
    <div class="eyebrow">Crystal ${index + 1} of 3</div><h1>${stone.place}</h1>
    <p aria-live="polite"></p><div class="beats">${'<i></i>'.repeat(notes.length)}</div>
    <div class="keys"></div><button class="big-btn replay">Hear again</button>`;
  const layer = g.ui.push(new ScreenLayer(g.ui, node));
  const msg = node.querySelector('p');
  const beats = [...node.querySelector('.beats').children];
  const replay = node.querySelector('.replay');
  const shapes = ['◆', '●', '▲'];
  let cursor = 0, timer = null, mode = '', errors = 0;
  const close = (completed) => {
    clearTimeout(timer);
    window.removeEventListener('keydown', key);
    layer.close(completed);
    g.audio.playMusic(g.world.map.music);
  };
  const light = i => {
    g.audio.sfx('note' + i);
    buttons[i].classList.remove('lit');
    void buttons[i].offsetWidth;
    buttons[i].classList.add('lit');
  };
  const listen = () => {
    if (mode === 'done') return;
    clearTimeout(timer);
    cursor = 0;
    mode = 'listen';
    msg.textContent = 'Watch and listen…';
    beats.forEach(b => { b.className = ''; b.textContent = ''; });
    buttons.forEach(b => b.classList.remove('lit'));
    let i = 0;
    const step = () => {
      if (i === notes.length) {
        mode = 'play';
        msg.textContent = 'Repeat the notes in order';
        beats.forEach((b, j) => { b.textContent = errors >= 2 ? shapes[notes[j]] : ''; b.className = ''; });
        return;
      }
      light(notes[i]);
      beats[i].textContent = shapes[notes[i]];
      beats[i++].className = 'heard';
      timer = setTimeout(step, 650);
    };
    timer = setTimeout(step, 400);
  };
  const answer = i => {
    if (mode !== 'play') return;
    if (notes[cursor] !== i) {
      mode = 'miss';
      errors++;
      g.audio.sfx('error');
      msg.textContent = 'Almost! Listen once more.';
      timer = setTimeout(listen, 880);
      return;
    }
    light(i);
    beats[cursor].textContent = shapes[i];
    beats[cursor++].className = 'heard';
    if (cursor === notes.length) {
      mode = 'done';
      msg.textContent = 'In harmony!';
      timer = setTimeout(() => close(true), 650);
    }
  };
  const buttons = shapes.map((shape, i) => {
    const b = el('button', '', `<b>${shape}</b>${i + 1}`);
    b.onclick = () => answer(i);
    node.querySelector('.keys').append(b);
    return b;
  });
  const key = e => { if (!e.repeat && /^[123]$/.test(e.key)) answer(Number(e.key) - 1); };
  window.addEventListener('keydown', key);
  node.querySelector('.close-x').onclick = layer.onBack = () => close(mode === 'done');
  replay.onclick = listen;
  layer.setFocusables([...buttons, replay]);
  layer.focus = 0;
  layer.renderFocus();
  g.audio.stopMusic();
  listen();
  return layer.promise;
}
