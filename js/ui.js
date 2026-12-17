import { wordmark, icon } from './brand.js';
// DOM-based UI: dialog boxes, pause menu, trainer card, settings, title and new-game screens.

import { portrait } from './art.js';
import { LOOKS } from './sprites.js';
import { formatPlayTime } from './save.js';
import { VERSION } from './config.js';
import { DEX_ORDER } from './data/monsters.js';

const DEX_TOTAL = DEX_ORDER.length;

const $ = (sel, root = document) => root.querySelector(sel);
export const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TEXT_SPEED = { slow: 28, normal: 55, fast: 130 };
const NAMES = ['Rowan', 'Skye', 'Juno', 'Remy', 'Kit', 'Sage', 'Quinn', 'Ezra', 'Luna', 'Milo', 'Wren', 'Zara'];

// Newly shown buttons ignore taps briefly, so the tap that revealed them
// doesn't "fall through" and press whatever appeared under the finger.
export function guardClicks(node, ms = 400) {
  node.style.pointerEvents = 'none';
  setTimeout(() => { node.style.pointerEvents = ''; }, ms);
}

export function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// ---------------------------------------------------------------------------
// Layers: whatever is on top of the stack gets the input.
// ---------------------------------------------------------------------------

class DialogLayer {
  constructor(ui, lines, opts = {}) {
    this.ui = ui;
    this.lines = lines.map((l) => [...ui.fmt(l)]);
    this.opts = opts;
    this.i = 0;
    this.shown = 0;
    this.blip = 0;
    this.el = el('div', 'box dialog');
    if (opts.speaker) this.el.appendChild(el('div', 'speaker', escapeHtml(opts.speaker)));
    const face = portrait(opts.speaker);
    if (face) {
      face.className = 'face';
      this.el.classList.add('with-face');
      this.el.append(face);
    }
    this.textEl = el('div', 'text');
    this.moreEl = el('div', 'more');
    this.moreEl.style.display = 'none';
    this.el.append(this.textEl, this.moreEl);
    this.el.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.tapped = true; });
    ui.overlay.appendChild(this.el);
    this.promise = new Promise((r) => { this.resolve = r; });
  }

  update(dt, input) {
    const line = this.lines[this.i];
    const tapped = this.tapped || this.ui.consumeViewTap();
    this.tapped = false;
    const advance = () => input.consume('a') || input.consume('b') || tapped;

    if (this.shown < line.length) {
      const cps = TEXT_SPEED[this.ui.game.settings.textSpeed] || 55;
      const before = Math.floor(this.shown);
      this.shown = advance() ? line.length : Math.min(line.length, this.shown + cps * dt);
      const now = Math.floor(this.shown);
      if (now !== before) {
        this.textEl.textContent = line.slice(0, now).join('');
        this.blip += now - before;
        if (this.blip >= 3) { this.blip = 0; this.ui.game.audio.sfx('text'); }
      }
      this.moreEl.style.display = 'none';
      return;
    }
    const last = this.i === this.lines.length - 1;
    if (last && this.opts.choices) {
      if (!this.choice) this.choice = new ChoiceBox(this.ui, this.el, this.opts.choices);
      const r = this.choice.update(input);
      if (r != null) this.close(r);
      return;
    }
    this.moreEl.style.display = 'block';
    if (advance()) {
      this.ui.game.audio.sfx('blip');
      if (last) { this.close(); return; }
      this.i++;
      this.shown = 0;
      this.textEl.textContent = '';
    }
  }

  close(result) {
    this.el.remove();
    this.ui.pop(this);
    this.resolve(result);
  }
}

class ChoiceBox {
  constructor(ui, parent, options) {
    this.ui = ui;
    this.options = options;
    this.focus = 0;
    this.el = el('div', 'box choices');
    this.items = options.map((label, i) => {
      const b = el('button', 'menu-item', escapeHtml(label));
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.picked = i; });
      this.el.appendChild(b);
      return b;
    });
    parent.appendChild(this.el);
    this.render();
  }
  render() { this.items.forEach((b, i) => b.classList.toggle('focus', i === this.focus)); }
  update(input) {
    if (this.picked != null) { this.ui.game.audio.sfx('select'); return this.picked; }
    const nav = input.consumeNav();
    if (nav === 'up' || nav === 'down') {
      this.focus = (this.focus + (nav === 'up' || nav === 'left' ? -1 : 1) + this.options.length) % this.options.length;
      this.ui.game.audio.sfx('blip');
      this.render();
    }
    if (input.consume('a')) { this.ui.game.audio.sfx('select'); return this.focus; }
    if (input.consume('b')) { this.ui.game.audio.sfx('back'); return this.options.length - 1; }
    return null;
  }
}

// Full-screen layers (title, settings, new game) are mostly touch-driven.
export class ScreenLayer {
  constructor(ui, node) {
    this.ui = ui;
    this.el = node;
    ui.screen.appendChild(node);
    ui.screen.classList.add('open');
    ui.stage.classList.add('screen-open');
    this.promise = new Promise((r) => { this.resolve = r; });
    this.focus = -1;
    this.focusables = [];
  }
  setFocusables(list) {
    this.focusables = list;
    this.focus = list.length ? 0 : -1;
    this.renderFocus();
  }
  renderFocus() { this.focusables.forEach((b, i) => b.classList.toggle('focus', i === this.focus)); }
  update(dt, input) {
    if (this.onUpdate && this.onUpdate(dt, input)) return;
    const nav = input.consumeNav();
    if (this.focusables.length && nav) {
      const n = this.focusables.length;
      this.focus = this.focus < 0 ? 0 : (this.focus + (nav === 'up' || nav === 'left' ? -1 : 1) + n) % n;
      this.ui.game.audio.sfx('blip');
      this.renderFocus();
      this.focusables[this.focus].scrollIntoView({block: 'nearest'});
    }
    if (input.consume('a') && this.focus >= 0 && this.focusables[this.focus]) this.focusables[this.focus].click();
    if ((input.consume('b') || input.consume('menu')) && this.onBack) this.onBack();
  }
  close(result) {
    this.el.remove();
    this.ui.pop(this);
    if (!this.ui.layers.some((l) => l instanceof ScreenLayer)) {
      this.ui.screen.classList.remove('open');
      this.ui.stage.classList.remove('screen-open');
    }
    this.resolve(result);
  }
}

// ---------------------------------------------------------------------------

export class UI {
  constructor(game) {
    this.game = game;
    this.stage = $('#stage');
    this.overlay = $('#overlay');
    this.screen = $('#screen');
    this.fadeEl = $('#fade');
    this.trail = $('#trail');
    this.toastEl = $('#toast');
    this.bannerEl = $('#banner');
    this.saveEl = $('#save-indicator');
    this.layers = [];
    this.viewTap = false;
    $('#view').addEventListener('pointerdown', () => { this.viewTap = true; });
  }

  get blocking() { return this.layers.length > 0; }
  get top() { return this.layers[this.layers.length - 1]; }
  push(layer) { this.layers.push(layer); this.viewTap = false; return layer; }
  pop(layer) { this.layers = this.layers.filter((l) => l !== layer); }

  consumeViewTap() {
    const t = this.viewTap;
    this.viewTap = false;
    return t;
  }

  update(dt, input) {
    const top = this.top;
    if (top) top.update(dt, input);
    this.viewTap = false;
  }

  fmt(text) {
    const d = this.game.data || {};
    return String(text).replaceAll('{name}', d.name || 'you').replaceAll('{rival}', 'Kai');
  }

  // ----- small helpers -----

  dialog(lines, opts) {
    const layer = this.push(new DialogLayer(this, Array.isArray(lines) ? lines : [lines], opts));
    return layer.promise;
  }

  ask(lines, choices, opts = {}) {
    return this.dialog(lines, { ...opts, choices });
  }

  fade(on) {
    this.fadeEl.classList.toggle('on', on);
    return wait(300);
  }

  toast(msg, ms = 1800) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }

  banner(name) {
    this.bannerEl.textContent = name;
    this.bannerEl.classList.add('show');
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(() => this.bannerEl.classList.remove('show'), 2400);
  }

  flashSaving() {
    this.saveEl.classList.add('show');
    clearTimeout(this._saveT);
    this._saveT = setTimeout(() => this.saveEl.classList.remove('show'), 900);
  }

  // ----- pause menu -----

  openPauseMenu() {
    const g=this.game, data=g.data, flags=g.flags;
    g.world.route=[]; g.world.destination=null;
    g.audio.sfx('select');
    const node=el('div','panel-screen journal');
    node.innerHTML=`
      <div class="journal-wrap">
        <div class="journal-lead">
          <span class="where">${escapeHtml(g.world.map.name)}</span>
          <div class="eyebrow">Field journal</div>
          <h1>${escapeHtml(data.name)}</h1>
          <div class="money">$ ${data.money} &nbsp; · &nbsp; ${formatPlayTime(data.playTime)}</div>
          <div class="journal-crew"></div>
          <div class="journal-quest">
            <div class="eyebrow">The singing crystals</div>
            <div class="quest-track"></div>
            <div class="next"></div>
          </div>
        </div>
        <div class="journal-actions"></div>
      </div>`;
    const layer=this.push(new ScreenLayer(this,node));
    const crew=node.querySelector('.journal-crew');
    const art=(img,cls)=>{
      const c=el('canvas',cls);
      c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);
      crew.append(c);
    };
    art(g.sprites.trainer(data.look,'down',0).img,'hero');
    const n=flags.chimes||0;
    for(let i=0;i<3;i++) node.querySelector('.quest-track').append(el('i',i<n?'filled':'','◆'));
    function refresh() {
      crew.querySelector('.partner')?.remove();
      const lead=data.party.find(m=>m.hp>0);
      if(lead) art(g.monArt.front(lead.species,lead.prism),'partner');
    }
    refresh();
    node.querySelector('.next').textContent=!flags.hasStarter ? 'Visit Hazel at the observatory.' : [
      'Answer the crystal beside Mossbrook Pond.',
      'Cross into Route 1 and search the southern meadow.',
      'Follow the shore of Mirror Lake on Route 1.',
      'Three voices restored. A fourth calls from the mountain.'
    ][n];
    const actions=node.querySelector('.journal-actions');
    const close=()=>{ g.audio.sfx('back'); layer.close(); };
    const commands=[
      ['play','Resume',close],
      ['party','Team',async()=>{ if (!data.party.length) return this.toast('Visit Hazel to meet your partner.'); await this.partyScreen({mode:'field'}); refresh(); },data.party.length+'/6'],
      ['bag','Bag',async()=>{ await this.bagScreen({battle:false}); refresh(); }],
      ['book','Dex',()=>this.dexScreen(),data.dex.caught.length+'/'+DEX_TOTAL],
      ['star','Field guide',()=>this.guide()],
      ['settings','Settings',()=>this.openSettings()],
      ['save','Save adventure',()=>g.saveGame(true)],
    ];
    const buttons=commands.map(([symbol,title,action,count])=>{
      const b=el('button','journal-btn',icon(symbol)+'<span>'+title+'</span>'+(count?'<small>'+count+'</small>':''));
      b.onclick=action; actions.append(b);
      return b;
    });
    layer.onBack=close;
    layer.setFocusables(buttons);
    layer.onUpdate=(dt,input)=>{
      const nav=input.consumeNav();
      if (!nav) return;
      const current=layer.focus;
      let f=current;
      if(nav==='up') f=current===0?6:current===6?4:Math.max(0,current-2);
      if(nav==='down') f=current===6?0:current===0?1:Math.min(6,current+2);
      if(nav==='left'||nav==='right') f=(current+(nav==='right'?1:6))%7;
      layer.focus=f;
      layer.renderFocus();
      g.audio.sfx('blip');
      buttons[f].scrollIntoView({block:'nearest'});
      return true;
    };
    return layer.promise;
  }

  // ----- settings -----

  openSettings() {
    const g = this.game;
    const s = g.settings;
    g.audio.sfx('select');
    const node = el('div', 'panel-screen');
    node.innerHTML = `
      <h1>Settings</h1>
      <button class="close-x" data-act="back" aria-label="Close">✕</button>
      <div class="box settings-list">
        <div class="setting"><span>Layout</span>
          <div class="seg" data-key="layout">
            <button data-v="landscape">Landscape</button><button data-v="portrait">Portrait</button>
          </div></div>
        <div class="setting"><span>Music</span><input type="range" min="0" max="100" data-key="music"></div>
        <div class="setting"><span>Sound effects</span><input type="range" min="0" max="100" data-key="sfx"></div>
        <div class="setting"><span>Text speed</span>
          <div class="seg" data-key="textSpeed">
            <button data-v="slow">Slow</button><button data-v="normal">Normal</button><button data-v="fast">Fast</button>
          </div></div>
        <div class="setting"><span>Save data</span><button class="danger" data-act="delete">Delete save</button></div>
      </div>
      <div class="screen-actions"><button class="big-btn primary" data-act="back">Done</button></div>
      <div class="small-note">
        Tip: on iPhone, open this page in Safari, tap <b>Share</b> → <b>Add to Home Screen</b> to play fullscreen like an app.
        If the ringer switch is on silent, iPhone mutes game audio.<br>PokeNotMon v${VERSION} · Prismfall
      </div>`;
    const layer = this.push(new ScreenLayer(this, node));

    const refresh = () => {
      node.querySelectorAll('.seg').forEach((seg) => {
        seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', s[seg.dataset.key] === b.dataset.v));
      });
    };
    node.querySelectorAll('.seg button').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.parentElement.dataset.key;
        g.setSetting(key, b.dataset.v);
        g.audio.sfx('blip');
        refresh();
      });
    });
    node.querySelectorAll('input[type=range]').forEach((r) => {
      r.value = Math.round(s[r.dataset.key] * 100);
      r.addEventListener('input', () => g.setSetting(r.dataset.key, Number(r.value) / 100));
      r.addEventListener('change', () => g.audio.sfx('blip'));
    });
    const del = node.querySelector('[data-act=delete]');
    let armed = false;
    del.addEventListener('click', () => {
      if (!g.hasSave()) { this.toast('There is no save data.'); return; }
      if (!armed) { armed = true; del.textContent = 'Tap again to confirm'; g.audio.sfx('error'); return; }
      g.deleteSave();
    });
    const back = () => { g.audio.sfx('back'); layer.close(); };
    node.querySelectorAll('[data-act=back]').forEach((b) => b.addEventListener('click', back));
    layer.onBack = back;
    layer.setFocusables([...node.querySelectorAll('.seg button, .danger, .big-btn[data-act=back]')]);
    refresh();
    return layer.promise;
  }

  // ----- title -----

  showTitle({ save, onContinue, onNewGame }) {
    const g = this.game;
    const node = el('div', 'title-screen');
    node.innerHTML = `
      <div class="starlight" aria-hidden="true"></div>
      <div class="title-stack">
        <div class="brand">${wordmark()}<div class="subtitle"><i></i>PRISMFALL<i></i></div></div>
        <div class="title-buttons"></div>
      </div>
      <span class="version">v${VERSION}</span>`;
    const layer = this.push(new ScreenLayer(this, node));
    const buttons = node.querySelector('.title-buttons');
    for (let i = 0; i < 26; i++) {
      const star = el('i');
      star.style.cssText = `left:${i * 73 % 100}%;top:${(i * 29 + 5) % 100}%;animation-delay:-${i * .37}s`;
      node.firstElementChild.append(star);
    }
    const add = (label, symbol, handler, primary = false) => {
      const b = el('button', 'title-btn' + (primary ? ' primary' : ''), icon(symbol) + '<span>' + label + '</span>');
      b.addEventListener('click', () => {
        if (layer.leaving) return;
        g.audio.unlock();
        g.audio.playMusic('title');
        g.audio.sfx('select');
        handler();
      });
      buttons.append(b);
    };
    if (save) add(`Continue<small>${escapeHtml(save.name)} · ${escapeHtml(save.mapName || '')} · ${formatPlayTime(save.playTime || 0)}</small>`, 'play', async () => {
      layer.leaving = true;
      await this.fade(true);
      layer.close();
      onContinue();
    }, true);
    add('New Game', save ? 'star' : 'play', async () => {
      if (save && !await this.confirmScreen('Replace your current adventure when you finish creating a new trainer?')) return;
      layer.leaving = true;
      node.hidden = true;
      layer.close();
      const started = await onNewGame();
      if (!started) g.showTitle();
    }, !save);
    add('How to Play', 'book', () => this.guide());
    add('Settings', 'settings', () => this.openSettings());
    layer.setFocusables([...buttons.children]);
    layer.focus = 0;
    return layer.promise;
  }

  guide() {
    const node = el('div', 'panel-screen guide');
    node.innerHTML = `
      <h1>Field guide</h1>
      <div class="box guide-list">
        <p><b>Explore</b>Click or tap a destination, person or building. You can also use WASD, arrows or the D-pad. Shift or B runs. F or Dash bursts forward.</p>
        <p><b>Interact</b>A or Enter to talk, read and select. B or X to go back. M or Esc opens your journal.</p>
        <p><b>Echo</b>After a move lands, use a different damaging move for 30% extra damage. Watch for the gold Echo label.</p>
        <p><b>Guard</b>When a foe attacks, tap or press Enter as the marker crosses the gold zone to halve the damage.</p>
        <p><b>Make friends</b>Weaken a wild monster. Open Bag and throw a Capture Orb. Visit the heart clinic to heal.</p>
        <p><b>Prismfall</b>Follow the gold compass. At a crystal, repeat its notes by color, shape or number. Your first healthy monster walks with you.</p>
      </div><button class="big-btn primary">Back</button>`;
    const layer = this.push(new ScreenLayer(this, node));
    layer.onBack = () => layer.close();
    node.querySelector('button').onclick = layer.onBack;
    layer.setFocusables([node.querySelector('button')]);
    layer.focus = 0;
    layer.onUpdate = (dt, input) => {
      if (input.vec.y) node.scrollTop += input.vec.y * dt * 280;
    };
    return layer.promise;
  }

  confirmScreen(message) {
    const node = el('div', 'panel-screen');
    node.style.justifyContent = 'center';
    node.innerHTML = `<div class="box card" style="position:static;transform:none">
        <p style="margin:0 0 14px">${escapeHtml(message)}</p>
        <div class="screen-actions" style="justify-content:flex-end;margin:0">
          <button class="big-btn" data-v="0">Cancel</button>
          <button class="big-btn primary" data-v="1">Yes</button>
        </div></div>`;
    const layer = this.push(new ScreenLayer(this, node));
    node.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => {
      this.game.audio.sfx(b.dataset.v === '1' ? 'select' : 'back');
      layer.close(b.dataset.v === '1');
    }));
    layer.onBack = () => layer.close(false);
    layer.setFocusables([...node.querySelectorAll('[data-v]')]);
    return layer.promise;
  }

  // ----- new game -----

  newGameFlow() {
    const g = this.game;
    const node = el('div', 'panel-screen creator');
    node.innerHTML = `
      <button class="close-x" aria-label="Back">✕</button>
      <section class="intro-stage">
        <div class="eyebrow">Mossbrook Observatory</div>
        <h1>Choose your trainer</h1>
        <div class="look-grid"></div>
        <div class="name-row"><input aria-label="Trainer name" maxlength="10" autocomplete="off" autocapitalize="words" spellcheck="false">
          <button aria-label="Random name">⤨</button></div>
        <button class="big-btn primary">Begin adventure ${icon('play')}</button>
      </section>`;
    const layer = this.push(new ScreenLayer(this, node));
    const input = node.querySelector('input');
    const roll = () => { input.value = NAMES[Math.floor(Math.random() * NAMES.length)]; };
    roll();
    input.onfocus = () => input.select();
    node.querySelector('.name-row button').onclick = () => { roll(); g.audio.sfx('blip'); };
    let look = 'p1', leaving = false;
    const cards = ['p1', 'p2', 'p3', 'p4'].map(id => {
      const card = el('button', 'look');
      const img = g.sprites.trainer(id, 'down', 0).img;
      const c = el('canvas');
      c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      card.append(c, el('span', '', LOOKS[id].label));
      card.onclick = () => {
        look = id;
        g.audio.sfx('blip');
        cards.forEach(b => b.classList.toggle('on', b === card));
        layer.focus = cards.length;
        layer.renderFocus();
      };
      node.querySelector('.look-grid').append(card);
      return card;
    });
    cards[0].classList.add('on');
    const start = node.querySelector('.primary');
    start.onclick = async () => {
      if (leaving) return;
      const name = input.value.trim().replace(/\s+/g, ' ').slice(0, 10);
      if (!name) { g.audio.sfx('error'); input.focus(); return; }
      leaving = true;
      input.blur();
      g.audio.sfx('start');
      await this.fade(true);
      layer.close({ name, look });
    };
    input.onkeydown = e => { if (e.key === 'Enter') start.click(); };
    layer.setFocusables([...cards, start]);
    layer.focus = cards.length;
    layer.renderFocus();
    layer.onBack = () => { if (!leaving) layer.close(null); };
    node.querySelector('.close-x').onclick = layer.onBack;
    return layer.promise;
  }
}
