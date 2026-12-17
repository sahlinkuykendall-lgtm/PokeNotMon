// Scripted story events.

import { createMonster } from './monster.js';
import { SPECIES, COUNTER_STARTER } from './data/monsters.js';

const PROF = { speaker: 'Prof. Hazel' };
const KAI = { speaker: 'Kai' };
const MOM = { speaker: 'Mom' };

// Kai's first monster only knows basic moves, so the first battle is fair.
function rivalStarter(id) {
  const m = createMonster(id, 5);
  m.moves = [{ id: 'tackle', pp: 35 }, { id: 'growl', pp: 40 }];
  return m;
}

export async function starterSequence(game) {
  const ui = game.ui;
  game.flags.metProf = true;
  await ui.dialog([
    '{name}! A star fell into the valley. Listen…',
    'Three crystals are singing. The little ones keep trying to sing back. Pick a partner to help find the source.',
  ], PROF);
  const id = await ui.starterScreen();
  game.giveMonster(createMonster(id, 5));
  game.flags.hasStarter = true;
  game.flags.starter = id;
  const rivalId = COUNTER_STARTER[id];
  game.flags.rivalStarter = rivalId;
  game.addItem('orb', 5);
  game.addItem('potion', 3);
  game.audio.sfx('caught');
  game.saveGame(false);
  await finishIntro(game);
}

export async function finishIntro(game) {
  const ui = game.ui;
  const rivalId = game.flags.rivalStarter;
  await ui.dialog([`I’ll take ${SPECIES[rivalId].name}! First one to land an Echo wins bragging rights.`], KAI);
  await ui.dialog(['Land a move, then change attacks for a 30% Echo boost.', 'On defense, tap or press Enter when the marker reaches gold. A good guard halves the hit.'], PROF);
  const outcome = await game.startBattle({
    trainer: { name: 'Kai', look: 'kai', prize: 120 },
    foes: [rivalStarter(rivalId)], theme: 'lab', noBlackout: true,
  });
  game.healParty();
  game.flags.kaiLeft = true;
  game.world.npcs = game.world.npcs.filter(n => n.def.id !== 'kai');
  game.saveGame(false);
  await ui.dialog([outcome.result === 'win' ? 'Okay, you win. Just don’t tell anyone I lost in front of my own reflection.' : 'Ha! I’m writing that one down. Race you to the pond!'], KAI);
  await ui.dialog(['I healed your team and packed 5 Capture Orbs and 3 Potions.', 'Tap a destination or use the movement keys. Press F or Dash for a burst of speed.', 'Follow the compass to the pond. Play the notes back to the crystal.'], PROF);
  await game.warp('mossbrook', 13.5, 18.5, 'down', 'door');
}
export async function profTalk(game) {
  if (!game.flags.hasStarter) return starterSequence(game);
  if ((game.flags.chimes || 0) < 3) return game.ui.dialog(['Follow the golden compass to a singing crystal. Stand close and press A to answer its call.'], PROF);
  const caught = game.data.dex.caught.length;
  await game.ui.dialog([
    `You've caught ${caught} kind${caught === 1 ? '' : 's'} of monster so far, {name}!`,
    caught < 3 ? 'Try catching more on Route 1. Every monster is different!' : 'Wonderful work! Keep it up!',
  ], PROF);
}

export async function momTalk(game) {
  const ui = game.ui;
  if (!game.data.party.length) {
    await ui.dialog(game.flags.metProf
      ? ['Did you see the Professor, {name}?', 'Her lab is the big building at the south end of town.']
      : ['Good morning, {name}! Did you sleep well?', 'Professor Hazel stopped by. She wants to see you at her lab!', "It's the big building at the south end of town."], MOM);
    return;
  }
  await ui.dialog(['{name}! Your monsters look tired.', 'Let them rest here for a bit.'], MOM);
  await restParty(game);
  await ui.dialog(['There! Good as new.', "Now go get 'em, sweetie!"], MOM);
}

export async function bedRest(game) {
  if (!game.data.party.length) {
    await game.ui.dialog(['Your bed. Still warm.', 'Ten more minutes...? No! Adventure awaits!']);
    return;
  }
  await game.ui.dialog(['You took a quick nap...']);
  await restParty(game);
  await game.ui.dialog(['Your monsters are fully rested!']);
}

async function restParty(game) {
  await game.ui.fade(true);
  game.healParty();
  game.audio.sfx('heal');
  await new Promise((r) => setTimeout(r, 700));
  await game.ui.fade(false);
}

// ---------------------------------------------------------------------------
// Monster Center, shop, PC, items, trainers

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function nurseTalk(game) {
  const ui = game.ui;
  const N = { speaker: 'Nurse Clover' };
  const c = await ui.ask(['Welcome to the Monster Center!', 'Shall I restore your monsters to full health?'], ['Yes', 'No'], N);
  if (c !== 0) { await ui.dialog(['We hope to see you again!'], N); return; }
  if (!game.data.party.length) { await ui.dialog(["Oh! You don't have any monsters with you yet."], N); return; }
  await ui.dialog(["Okay, I'll take your monsters for a moment."], N);
  await restParty(game);
  game.flags.respawn = { map: 'center', x: 6, y: 3.7, dir: 'up' };
  await ui.dialog(['Thank you for waiting!', 'Your monsters are fighting fit. We hope to see you again!'], N);
  game.saveGame(false);
}

export async function clerkTalk(game) {
  await game.ui.dialog(['Welcome! How may I help you?'], { speaker: 'Clerk' });
  await game.ui.shopScreen();
  await game.ui.dialog(['Please come again!'], { speaker: 'Clerk' });
}

export async function usePC(game) {
  await game.ui.dialog(['{name} turned on the PC.']);
  if (!game.data.party.length && !game.data.box.length) {
    await game.ui.dialog(['The Monster Storage System is empty.', 'Catch some monsters first!']);
    return;
  }
  game.audio.sfx('select');
  await game.ui.boxScreen();
}

export async function pickUpItem(game, npc) {
  const def = npc.def;
  const it = game.items[def.item];
  game.flags.items = game.flags.items || {};
  game.flags.items[def.id] = true;
  game.addItem(def.item, def.count || 1);
  game.world.npcs = game.world.npcs.filter((n) => n !== npc);
  game.audio.sfx('pickup');
  const what = def.count > 1 ? `${def.count} ${it.name}s` : `a ${it.name}`;
  await game.ui.dialog([`{name} found ${what}!`, `{name} put it in the Bag.`]);
}

export function trainerDefeated(game, id) {
  return !!(game.flags.trainers && game.flags.trainers[id]);
}

export async function trainerBattle(game, npc, spotted) {
  const def = npc.def;
  const tr = def.trainer;
  const world = game.world;
  if (spotted) {
    game.audio.sfx('spotted');
    npc.emote = 1.1;
    await wait(1000);
    await world.approachPlayer(npc);
  }
  world.facePlayerTo(npc);
  await game.ui.dialog(tr.intro, { speaker: def.name });
  const foes = tr.team.map(([sp, lv]) => createMonster(sp, lv));
  const out = await game.startBattle({
    trainer: { name: def.name, look: def.look, prize: tr.prize, loseLines: tr.lose },
    foes,
    theme: 'field',
  });
  if (out.result === 'win') {
    game.flags.trainers = game.flags.trainers || {};
    game.flags.trainers[def.id] = true;
    game.saveGame(false);
  }
}

export async function trainerTalk(game, npc) {
  if (trainerDefeated(game, npc.def.id)) {
    await game.ui.dialog(npc.def.trainer.after, { speaker: npc.def.name });
    return;
  }
  await trainerBattle(game, npc, false);
}
