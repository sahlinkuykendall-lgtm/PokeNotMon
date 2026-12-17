// Decode once, then share the packed art between the field, Dex and battles.
export const sheets = {};
export async function loadArt(onProgress = () => {}) {
  await Promise.all(['prismfall', 'rangers', 'people', 'landmarks', 'valley', 'interiors', 'bestiary', 'arenas'].map(async name => {
    const image = new Image();
    image.src = 'art/' + name + '.webp';
    try {
      await image.decode();
      sheets[name] = image;
    } catch {
      console.warn('Using built-in art for ' + name);
    }
    onProgress();
  }));
}

export function cell(name, index, width, height, flip = false) {
  const src = sheets[name];
  if (!src) return null;
  const columns = src.width / width;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (flip) ctx.setTransform(-1, 0, 0, 1, width, 0);
  ctx.drawImage(src, index % columns * width, Math.floor(index / columns) * height,
    width, height, 0, 0, width, height);
  return c;
}

const rows = [
  ['emberpup', 'sproutle', 'finnlet'],
  ['fluffinch', 'pebblit', 'brawlbit', 'toxitoad', 'mothwisp', 'sparkrill'],
  ['psyfox', 'frostnib', 'kettlekin', 'skyrion', 'lumiwisp', 'boulderon'],
  ['blazehound', 'infernox', 'thornback', 'verdantor', 'tidalfin', 'abyssail'],
  ['voltalon', 'thundrake', 'galewing', 'punchare', 'lunamoth', 'emperice'],
];

const slots = { brewlord: [54, 55], mystifox: [56, 57] };
let offset = 0;
for (const row of rows) {
  row.forEach((id, i) => { slots[id] = [offset + i, offset + i + row.length]; });
  offset += 2 * row.length;
}

export function beast(id, back) {
  return slots[id] && cell('bestiary', slots[id][+back], 152, 144);
}

export function ranger(look, dir, frame) {
  const row = ['p1', 'p2', 'p3', 'p4'].indexOf(look);
  if (row < 0) {
    const faces = ['prof','kai','nurse','mom','kid','girl','oldman','guard','hiker','camper','aide','clerk'];
    const n = faces.indexOf(look === 'youngster' ? 'kid' : look);
    if (n < 0 || !sheets.people) return null;
    return { img: cell('people', n, 160, 160, dir === 'right'), ax: 80, ay: 156, scale: n === 4 ? .22 : .27 };
  }
  if (!sheets.rangers) return null;
  const col = dir === 'down' ? 0 : dir === 'up' ? 1 : frame ? 3 : 2;
  const img = cell('rangers', row * 4 + col, 102, 126, dir === 'left');
  return { img, ax: 51, ay: 122, scale: .34 };
}

export function portrait(speaker) {
  const i = ['Prof. Hazel', 'Kai', 'Nurse Clover', 'Mom'].indexOf(speaker);
  return i < 0 ? null : cell('interiors', i, 224, 224);
}

export function decorate(objects) {
  function add(sheet, size, id, index, span, anchor = .5) {
    const img = cell(sheet, index, size, size);
    if (img) objects[id] = { img, ax: size * anchor, ay: size - 6, scale: span / size };
  }
  const town = (...args) => add('valley', 288, ...args);
  town('house_red', 0, 137, .62);
  town('house_blue', 0, 131);
  town('lab', 1, 160);
  town('center', 2, 149);
  town('tree', 3, 69);
  town('tree2', 3, 55);
  town('pine', 4, 79);
  town('cherry', 5, 75);
  town('lamp', 6, 51);
  town('prism', 7, 50);
  town('bush', 8, 35);
  const room = (...args) => add('interiors', 224, ...args);
  room('bookshelf', 4, 36);
  room('plant', 5, 31);
  room('pc', 6, 38);
  room('labtable', 7, 63);
  room('bed', 8, 48);
  room('window', 9, 54);
  room('sign', 10, 30);
  room('rock', 11, 36);
  for (const [i, id] of ['house_red','house_blue','lab','center'].entries()) {
    add('landmarks', 364, id, i, [145,150,177,165][i], [.39,.32,.35,.33][i]);
  }
  add('people',160,'machine',12,61);
  add('people',160,'counter4',13,60);
  add('people',160,'counter2',13,53);
  add('people',160,'table',14,54);
  add('people',160,'tv',15,34);
}
