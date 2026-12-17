// Map data. Each character in `tiles` is one 32x32 tile (see TILES legend).
// Buildings and furniture are placed as objects on top of the tile grid.
// NPC and warp positions are in tile units.

import { prismStones } from './prism.js';
import { profTalk, momTalk, bedRest, nurseTalk, clerkTalk, usePC, pickUpItem } from './story.js';

export const TILES = {
  '.': { ground: 'grass' },
  ',': { ground: 'flowers' },
  'g': { ground: 'grassDark', obj: 'tallgrass', tallGrass: true },
  '=': { ground: 'path' },
  '_': { ground: 'sand' },
  '~': { ground: 'water', solid: true },
  '#': { ground: 'grassDark', obj: 'tree', solid: true },
  'T': { ground: 'grassDark', obj: 'pine', solid: true },
  'f': { ground: 'grass', obj: 'fence', solid: true },
  's': { ground: 'grass', obj: 'sign', solid: true },
  'S': { ground: 'path', obj: 'sign', solid: true },
  'R': { ground: 'grass', obj: 'rock', solid: true },
  'x': { ground: 'path', obj: 'barrier', solid: true },
  'o': { ground: 'wood' },
  'q': { ground: 'labfloor' },
  'r': { ground: 'rug' },
  'm': { ground: 'mat' },
  'W': { ground: 'wallbase', obj: 'wall', solid: true },
  'V': { ground: 'dark', solid: true },
};

export const MAPS = {
  mossbrook: {
    name: 'Mossbrook Town',
    music: 'town',
    outdoor: true,
    bg: '#1d4a2a',
    tiles: [
      '############==############',
      '############==############',
      '###.........==.........###',
      '##..,,......==......,,..##',
      '##..........==..........##',
      '##..........==..........##',
      '##..........==..........##',
      '##..........==..........##',
      '##...=......==.....=....##',
      '##...===============....##',
      '##..s.......==..........##',
      '##......==========......##',
      '##..,,..=........=..,,..##',
      '##......=........=......##',
      '##......=........=......##',
      '##......=........=......##',
      '##......=........=s.=...##',
      '##......=....=...====...##',
      '##......==========.,,,..##',
      '##.~~~~...............,.##',
      '##.~~~~.......,,........##',
      '##.~~~~..R..............##',
      '###....................###',
      '##########################',
    ],
    objects: [
      { sprite: 'house_red', x: 4, y: 5, w: 4, h: 3, door: [5, 7] },
      { sprite: 'house_blue', x: 18, y: 5, w: 4, h: 3, door: [19, 7] },
      { sprite: 'lab', x: 11, y: 13, w: 5, h: 4, door: [13, 16] },
      { sprite: 'center', x: 18, y: 12, w: 5, h: 4, door: [20, 15] },
    ],
    warps: [
      { x: 19, y: 7, w: 1, h: 1, to: 'mill', ax: 5, ay: 6.5, dir: 'up', sfx: 'door' },
      { x: 5, y: 7, w: 1, h: 1, to: 'playerHouse', ax: 5, ay: 6.6, dir: 'up', sfx: 'door' },
      { x: 13, y: 16, w: 1, h: 1, to: 'lab', ax: 6, ay: 9.5, dir: 'up', sfx: 'door' },
      { x: 20, y: 15, w: 1, h: 1, to: 'center', ax: 6, ay: 7.5, dir: 'up', sfx: 'door' },
      { x: 12, y: 0, w: 2, h: 1, to: 'route1', keepX: 12, ay: 38.4, dir: 'up' },
    ],
    texts: {
      '4,10': ['MOSSBROOK TOWN', 'Where every journey takes root.'],
      '18,16': ['MOSSBROOK OBSERVATORY', 'Visitors welcome! Please wipe your feet.'],
    },
    npcs: [
      ...prismStones('mossbrook'),
      {
        id: 'town_kid', look: 'kid', name: 'Kid', x: 9, y: 6, dir: 'down', wander: 2,
        lines: ['Hold Shift or B to run!', 'Zoom zoom! Nobody can catch me!'],
      },
      {
        id: 'town_girl', look: 'girl', name: 'Maya', x: 10, y: 21, dir: 'left',
        lines: ['My dad says that’s just a shiny rock. I’ve never heard a rock sing before.'],
      },
      {
        id: 'town_oldman', look: 'oldman', name: 'Old Man', x: 22, y: 18, dir: 'left', wander: 1,
        lines: [
          'Tall grass is where wild monsters hide.',
          "Weaken them in battle, then throw a Capture Orb. That's the trick!",
          'And if your monsters get hurt, the Monster Center will heal them for free.',
          'And if you see one wandering in the open, walk right up to it. Heh.',
        ],
      },
    ],
  },

  route1: {
    name: 'Route 1',
    music: 'route',
    outdoor: true,
    bg: '#1d4a2a',
    encounters: {
      rate: 0.13,
      levels: [2, 5],
      table: [['fluffinch', 30], ['pebblit', 24], ['brawlbit', 20], ['toxitoad', 10], ['mothwisp', 10], ['sparkrill', 6]],
    },
    roamers: {
      count: 3,
      levels: [3, 6],
      table: [['fluffinch', 35], ['pebblit', 30], ['psyfox', 15], ['frostnib', 12], ['kettlekin', 8]],
      rare: { species: 'skyrion', chance: 0.2, level: 8 },
    },
    tiles: [
      '#########==###########',
      '#########xx###########',
      '###.....s==......#####',
      '###......==.......####',
      '##..ggg..==..gggg..###',
      '##.ggggg.==.gggggg..##',
      '##.ggggg.==.gggggg..##',
      '##..ggg..==..gggg...##',
      '###......==.........##',
      '####.....=======....##',
      '####..,,......==....##',
      '###...........==....##',
      '##..gggg......==..TT##',
      '##.ggggggg....==....##',
      '##.ggggggg....==.,,.##',
      '##..ggggg.....==....##',
      '###...........==...###',
      '###.~~~~......==....##',
      '##..~~~~~.....==.gg.##',
      '##..~~~~~.....==ggg.##',
      '###..~~~......==ggg.##',
      '###...==========ggg.##',
      '##....==.....,,..gg.##',
      '##.R..==..gggggg....##',
      '##....==.ggggggg....##',
      '##....==.ggggggg..R.##',
      '##gg..==..ggggg.....##',
      '##gg..==............##',
      '##gg..=======.......##',
      '###.........==.....###',
      '###..,,.....==..s..###',
      '##..........==......##',
      '##.gggg.....==.gggg.##',
      '##.gggg.....==.gggg.##',
      '##.gggg.....==......##',
      '###.........==.....###',
      '#####.......==...#####',
      '######......==....####',
      '############==########',
      '############==########',
    ],
    objects: [],
    warps: [
      { x: 12, y: 39, w: 2, h: 1, to: 'mossbrook', keepX: 12, ay: 1.5, dir: 'down' },
    ],
    texts: {
      '8,2': ['ROUTE 1', 'North: Cinderpeak City', 'South: Mossbrook Town'],
      '16,30': ['TRAINER TIP', 'Wild monsters hide in tall grass. Step carefully!'],
      '9,1': ['ROAD CLOSED', 'Rockslide cleanup in progress.'],
      '10,1': ['ROAD CLOSED', 'Rockslide cleanup in progress.'],
    },
    npcs: [
      ...prismStones('route1'),
      {
        id: 'r1_guard', look: 'guard', name: 'Guard', x: 11, y: 2, dir: 'down',
        lines: [
          'Sorry, kid! The road to Cinderpeak City is closed.',
          "A rockslide buried the path. We're digging it out as fast as we can.",
          'Train your monsters in the tall grass while you wait!',
          'I could swear I heard the rocks singing.',
        ],
      },
      {
        id: 'r1_hiker', look: 'hiker', name: 'Hiker Bram', x: 4, y: 9, dir: 'right',
        trainer: {
          sight: 5, prize: 180, team: [['pebblit', 5], ['pebblit', 6]],
          intro: ['Hiking makes you tough! My rock buddies will show you!'],
          lose: ['Whoa! You really rock!'],
          after: ['Hiking is always better with a monster buddy.', 'You should climb a mountain sometime!'],
        },
      },
      {
        id: 'r1_girl', look: 'girl', name: 'Lass Poppy', x: 17, y: 14, dir: 'left',
        trainer: {
          sight: 3, prize: 100, team: [['fluffinch', 5], ['psyfox', 5]],
          intro: ['Hi there! Want to see the cutest monsters ever?'],
          lose: ['Aww, my cuties lost...'],
          after: ['These flowers smell amazing!', 'Wild monsters love them too. Sometimes they sneak out to sniff them.'],
        },
      },
      {
        id: 'r1_kid', look: 'youngster', name: 'Youngster Tim', x: 8, y: 24, dir: 'left',
        trainer: {
          sight: 3, prize: 64, team: [['brawlbit', 4], ['fluffinch', 4]],
          intro: ["Hey! You've got monsters! Let's battle!"],
          lose: ['No fair! I was just warming up!'],
          after: ["When I grow up I'm gonna beat all 8 Gym Leaders!", "...After my mom says it's okay."],
        },
      },
      {
        id: 'r1_camper', look: 'camper', name: 'Camper Leo', x: 9, y: 17, dir: 'right',
        trainer: {
          sight: 5, prize: 120, team: [['toxitoad', 6], ['kettlekin', 5]],
          intro: ["I've been camping by this pond all week. Let's see what you've got!"],
          lose: ['Guess I need more practice...'],
          after: ['Kettlekin makes great tea on cold nights.', 'Toxitoad... does not.'],
        },
      },
      { id: 'r1_item1', sprite: 'itemball', x: 18, y: 10, item: 'potion', count: 1, script: pickUpItem, hideIf: (g) => g.flags.items && g.flags.items.r1_item1 },
      { id: 'r1_item2', sprite: 'itemball', x: 3, y: 31, item: 'orb', count: 3, script: pickUpItem, hideIf: (g) => g.flags.items && g.flags.items.r1_item2 },
      { id: 'r1_item3', sprite: 'itemball', x: 18, y: 23, item: 'antidote', count: 1, script: pickUpItem, hideIf: (g) => g.flags.items && g.flags.items.r1_item3 },
      { id: 'r1_item4', sprite: 'itemball', x: 16, y: 36, item: 'moonstone', count: 1, script: pickUpItem, hideIf: (g) => g.flags.items && g.flags.items.r1_item4 },
    ],
  },

  playerHouse: {
    name: 'Home',
    music: 'town',
    outdoor: false,
    bg: '#000000',
    wallStyle: 'home',
    tiles: [
      'WWWWWWWWWW',
      'VooooooooV',
      'VooooooooV',
      'VoooorrooV',
      'VoooorrooV',
      'VooooooooV',
      'VooooooooV',
      'VVVVmmVVVV',
    ],
    objects: [
      { sprite: 'bed', x: 1, y: 1, w: 1, h: 2, script: bedRest },
      { sprite: 'pc', x: 3, y: 1, w: 1, h: 1, script: usePC },
      { sprite: 'tv', x: 6, y: 1, w: 1, h: 1, text: ["There's a monster battle on TV!", 'The Champion just won with a single move. So cool!'] },
      { sprite: 'bookshelf', x: 8, y: 1, w: 1, h: 1, text: ['It\'s packed with books.', '"Monsters of the Region, Vol. 1"... "How to Befriend a Dragon"...'] },
      { sprite: 'table', x: 6, y: 5, w: 2, h: 1, text: ['Breakfast is on the table.', 'Mom made pancakes!'] },
      { sprite: 'plant', x: 8, y: 6, w: 1, h: 1, text: ['A healthy potted plant.'] },
    ],
    warps: [
      { x: 4, y: 7, w: 2, h: 1, to: 'mossbrook', ax: 5.5, ay: 8.6, dir: 'down', sfx: 'door' },
    ],
    texts: {},
    npcs: [
      {
        id: 'mom', look: 'mom', name: 'Mom', x: 8, y: 4, dir: 'left', script: momTalk,
      },
    ],
  },

  mill: {
    name: 'Windmill Atelier', music: 'town', outdoor: false, wallStyle: 'home', bg: '#142846',
    tiles: [
      'WWWWWWWWWW',
      'VooooooooV',
      'VooooooooV',
      'VoorrrrooV',
      'VoorrrrooV',
      'VooooooooV',
      'VooooooooV',
      'VVVVmmVVVV',
    ],
    objects: [
      { sprite: 'machine', x: 1, y: 1, w: 2, h: 1, text: ['A little turbine hums under the glass. The pitch rises with the wind.'] },
      { sprite: 'machine', x: 7, y: 1, w: 2, h: 1, text: ['There’s a pile of tiny brass wings on the bench.'] },
      { sprite: 'labtable', x: 4, y: 3, w: 2, h: 1, script: tuneWings },
      { sprite: 'bookshelf', x: 1, y: 5, w: 1, h: 1, text: ['A sketch of a winged boot. Long strides, short landings.'] },
      { sprite: 'plant', x: 8, y: 6, w: 1, h: 1 },
    ],
    warps: [{ x: 4, y: 7, w: 2, h: 1, to: 'mossbrook', ax: 19.5, ay: 8.6, dir: 'down', sfx: 'door' }],
    texts: {}, npcs: [{ id: 'mechanic', look: 'camper', name: 'Pip', x: 4.5, y: 2, dir: 'down', script: tuneWings }],
  },

  lab: {
    name: "Mossbrook Observatory",
    music: 'town',
    outdoor: false,
    bg: '#000000',
    wallStyle: 'lab',
    tiles: [
      'WWWWWWWWWWWW',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VVVVVmmVVVVV',
    ],
    objects: [
      { sprite: 'bookshelf', x: 1, y: 1, w: 1, h: 1, text: ['Research notes on monster habitats.', '"Type matchups are key. Fire melts Ice, Water douses Fire..."'] },
      { sprite: 'bookshelf', x: 2, y: 1, w: 1, h: 1, text: ['"On Evolution: some monsters change at certain levels, others need special items."'] },
      { sprite: 'machine', x: 4, y: 1, w: 2, h: 1, text: ['A big humming machine.', 'The screen reads: MONSTER DATA SYNC... 87%'] },
      { sprite: 'pc', x: 7, y: 1, w: 1, h: 1, text: ['The Professor\'s PC.', "There's an email titled \"STARTER MONSTERS - READY SOON!\""] },
      { sprite: 'bookshelf', x: 9, y: 1, w: 1, h: 1, text: ['"Rare Prism variants shimmer with color and are stronger than normal."'] },
      { sprite: 'bookshelf', x: 10, y: 1, w: 1, h: 1, text: ['A dusty book: "Legends of the Mythical Types"'] },
      {
        sprite: 'labtable', x: 5, y: 4, w: 2, h: 1,
        script: (game) => (game.flags.hasStarter
          ? game.ui.dialog(["There's one capture orb left on the table.", 'The Professor is keeping it safe for the next new trainer.'])
          : profTalk(game)),
      },
      { sprite: 'plant', x: 1, y: 9, w: 1, h: 1, text: ['A lab-grown plant. It seems happy.'] },
      { sprite: 'plant', x: 10, y: 9, w: 1, h: 1, text: ['A lab-grown plant. One of its leaves twitched.'] },
    ],
    warps: [
      { x: 5, y: 10, w: 2, h: 1, to: 'mossbrook', ax: 13.5, ay: 17.6, dir: 'down', sfx: 'door' },
    ],
    texts: {},
    npcs: [
      {
        id: 'prof', look: 'prof', name: 'Prof. Hazel', x: 6, y: 3, dir: 'down', script: profTalk,
      },
      {
        id: 'kai', look: 'kai', name: 'Kai', x: 3, y: 6, dir: 'right', wander: 1,
        hideIf: (game) => game.flags.kaiLeft,
        talk: (game) => [
          'Yo, {name}! Took you long enough.',
          "The Professor's making us wait for our monsters. Ugh!",
          'Go talk to her already so we can pick!',
          "Whatever. When I get mine, I'm gonna be the strongest trainer ever.",
          "You'll see!",
        ],
      },
      {
        id: 'aide', look: 'aide', name: 'Lab Aide', x: 9, y: 7, dir: 'left', wander: 1,
        lines: ['Welcome to the lab!', 'The Professor studies how monsters grow, evolve, and battle.', 'There are fifteen known types... and maybe more.'],
      },
    ],
  },

  center: {
    name: 'Monster Center',
    music: 'center',
    outdoor: false,
    bg: '#000000',
    wallStyle: 'center',
    tiles: [
      'WWWWWWWWWWWW',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqqqqqqqV',
      'VqqqqrrqqqqV',
      'VqqqqrrqqqqV',
      'VqqqqqqqqqqV',
      'VVVVVmmVVVVV',
    ],
    objects: [
      { sprite: 'counter4', x: 4, y: 2, w: 4, h: 1, text: ['The Monster Center counter. It smells like clean towels.'] },
      { sprite: 'counter2', x: 9, y: 4, w: 2, h: 1, text: ['The shop counter. Items are neatly stacked behind it.'] },
      { sprite: 'pc', x: 1, y: 1, w: 1, h: 1, script: usePC },
      { sprite: 'bookshelf', x: 2, y: 1, w: 1, h: 1, text: ['"Type Matchups for Beginners" sits on the shelf.', 'Fire beats Grass, Grass beats Water, Water beats Fire. That\'s just the start!'] },
      { sprite: 'plant', x: 1, y: 7, w: 1, h: 1, text: ['A cheerful potted plant.'] },
      { sprite: 'plant', x: 10, y: 7, w: 1, h: 1, text: ['A cheerful potted plant.'] },
    ],
    warps: [
      { x: 5, y: 8, w: 2, h: 1, to: 'mossbrook', ax: 20.5, ay: 16.6, dir: 'down', sfx: 'door' },
    ],
    texts: {},
    npcs: [
      { id: 'nurse', look: 'nurse', name: 'Nurse Clover', x: 5.5, y: 1, dir: 'down', script: nurseTalk },
      { id: 'clerk', look: 'clerk', name: 'Clerk', x: 9.5, y: 3, dir: 'down', script: clerkTalk },
      {
        id: 'center_trainer', look: 'hiker', name: 'Traveler', x: 8, y: 6, dir: 'left', wander: 1,
        lines: ['Use the PC over there to store monsters when your team is full.', 'You can carry six monsters at a time!'],
      },
    ],
  },
};

async function tuneWings(game) {
  const who = { speaker: 'Pip' };
  if (game.flags.wings) return game.ui.dialog('How are those boots? Three taps of the heel and you’re halfway home!', who);
  if (!game.flags.chimes) return game.ui.dialog('My wind boots need a tune to work. Bring back the sound of the crystal at the pond and I’ll fit you a pair.', who);
  game.flags.wings = true;
  game.audio.sfx('caught');
  game.saveGame(false);
  await game.ui.dialog(['That’s the missing note! All I needed was a little lift.', 'You got Wind Boots! Your dash now travels farther and recharges twice as fast.'], who);
}
