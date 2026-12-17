import { Camera } from './camera.js';
import { roomFloor, drawRoom, paintMeadow, sunlight } from './scenery.js';
import { TILE, VIEW_TILES } from './config.js';
import { makeCanvas, paintGround, hash } from './sprites.js';
import { TILES } from './maps.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Renderer {
  constructor(canvas, sprites, monArt) {
    this.canvas = canvas;
    this.monArt = monArt;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.sprites = sprites;
    this.cam = new Camera();
    this.map = null;
    this.ground = null;
    this.pad = 0;
    this.statics = [];
    this.waterTiles = [];
    this.waterFrame = 0;
    this.waterTimer = 0;
    this.shake = 0;
    this.k = 1;
    this.gw = 1; this.gh = 1;
  }

  resize(cssW, cssH, mode) {
    const rs = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2100000 / Math.max(1,cssW * cssH)));
    this.canvas.width = Math.max(1, Math.round(cssW * rs));
    this.canvas.height = Math.max(1, Math.round(cssH * rs));
    const vt = VIEW_TILES[mode] || VIEW_TILES.landscape;
    const zoom = Math.min(cssW / (vt.w * TILE), cssH / (vt.h * TILE));
    this.k = zoom * rs;
    this.gw = this.canvas.width / this.k;
    this.gh = this.canvas.height / this.k;
    this.X0 = this.gw / 2;
    this.Y0 = this.gh * .55;
  }

  project(wx, wy) {
    const d = this.cam.screen(wx-this.cam.x,wy-this.cam.y);
    return { x:this.X0+d.x*this.cam.zoom, y:this.Y0+d.y*this.cam.zoom, s:this.cam.zoom };
  }

  unproject(x, y) {
    const zoom = this.drawZoom || this.cam.zoom;
    const d = this.cam.world((x-this.X0)/zoom,(y-this.Y0)/zoom);
    return {wx:this.cam.x+d.x,wy:this.cam.y+d.y};
  }

  tileChar(tx, ty) {
    const m = this.map;
    const inside = tx >= 0 && ty >= 0 && tx < m.w && ty < m.h;
    if (!inside && !m.outdoor) return null;
    const cx = clamp(tx, 0, m.w - 1);
    const cy = clamp(ty, 0, m.h - 1);
    return m.tiles[cy][cx];
  }

  groundAt(tx, ty) {
    const ch = this.tileChar(tx, ty);
    return ch && TILES[ch] ? TILES[ch].ground : null;
  }

  setMap(map) {
    this.map = map;
    this.cam.setLens(map.outdoor);
    const P = (this.pad = map.outdoor ? 8 : 3);
    const W = map.w + P * 2;
    const H = map.h + P * 2;
    const buf = makeCanvas(W * TILE, H * TILE);
    const g = buf.getContext('2d');
    this.ground = buf;
    this.groundCtx = g;
    this.waterTiles = [];
    this.statics = [];

    for (let ty = -P; ty < map.h + P; ty++) {
      for (let tx = -P; tx < map.w + P; tx++) {
        const ch = this.tileChar(tx, ty);
        if (!ch || ch === 'V' || ch === 'W') continue;
        const def = TILES[ch];
        if (!def) continue;
        const px = (tx + P) * TILE, py = (ty + P) * TILE;
        paintGround(g, def.ground, px, py, tx, ty, (dx, dy) => this.groundAt(tx + dx, ty + dy), 0);
        if (def.ground === 'water') this.waterTiles.push([tx, ty]);
        if (def.obj) {
          let name = def.obj;
          if (name === 'tree') {
            const r = hash(tx, ty, 11);
            if (r < .26) name = 'tree2';
            else if (r > .72) name = 'pine';
            else if (r < .31) name = 'cherry';
          }

          this.statics.push({ kind: def.obj, name, wx: (tx + 0.5) * TILE, wy: (ty + 1) * TILE, tx, ty });
        }
      }
    }
    if (map.outdoor) paintMeadow(g, map, P);
    else {
      roomFloor(g,map,P);
      const windows = map.id === 'lab' ? [3.5, 8.5] : map.id === 'center' ? [4, 8] : [2, 5, 8];
      for (const x of windows) this.statics.push({kind:'window', name:'window', wx:x*TILE, wy:TILE + 1});
      if (map.id === 'lab') {
        const cx = (P + 6) * TILE, cy = (P + 6) * TILE;
        g.strokeStyle = '#ffdc87';
        for (const r of [53, 50, 24]) {
          g.beginPath(); g.arc(cx,cy,r,0,Math.PI*2); g.stroke();
        }
        g.beginPath();
        for (let i = 0; i <= 16; i++) {
          const a = i * Math.PI / 8, r = i%2 ? 11 : (i%4 ? 29 : 50);
          g.lineTo(cx + r*Math.cos(a), cy + r*Math.sin(a));
        }
        g.stroke();
      }
    }
    // Baked shadows under trees and buildings.
    g.fillStyle = 'rgba(10, 30, 10, 0.16)';
    for (const b of this.statics) {
      if (b.kind === 'tree' || b.kind === 'pine') {
        g.beginPath();
        g.ellipse(b.wx + P * TILE + 3, b.wy + P * TILE - 5, 19, 9, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    for (const o of map.objects) {
      const wx = o.door ? (o.door[0]+.5)*TILE : (o.x+o.w/2)*TILE;
      const wy = (o.y+o.h)*TILE;
      if (o.sprite === 'counter4') {
        for (const dx of [-TILE,TILE]) this.statics.push({kind:'object',name:o.sprite,wx:wx+dx,wy});
      } else this.statics.push({ kind:'object', name:o.sprite, wx, wy, door:o.door });
      g.fillStyle = 'rgba(14,53,64,.22)';
      g.beginPath();
      g.ellipse((o.x+P+o.w/2)*TILE+3,(o.y+o.h+P)*TILE-2, o.w*TILE*.55, o.w>1 ? 9 : 5,0,0,Math.PI*2);
      g.fill();
    }
    this.statics.sort((a, b) => a.wy - b.wy || a.wx - b.wx);
  }

  animateWater(dt) {
    if (!this.waterTiles.length) return;
    this.waterTimer += dt;
    if (this.waterTimer < 0.45) return;
    this.waterTimer = 0;
    this.waterFrame = (this.waterFrame + 1) % 4;
    const P = this.pad;
    for (const [tx, ty] of this.waterTiles) {
      paintGround(this.groundCtx, 'water', (tx + P) * TILE, (ty + P) * TILE, tx, ty,
        (dx, dy) => this.groundAt(tx + dx, ty + dy), this.waterFrame);
    }
  }

  updateCamera(tx, ty, dt, snap = false) {
    if (!this.map) return;
    const c=this.cam;
    if (!this.map.outdoor) {
      const t = clamp((this.gh-215)/105,0,1);
      tx += (this.map.w*TILE/2-tx)*t;
      ty += (this.map.h*TILE/2-ty)*t;
    }
    const f = snap ? 1 : 1-Math.exp(-dt*8);
    c.x += (tx-c.x)*f;
    c.y += (ty-c.y)*f;
  }

  drawGround(ox, oy) {
    const ctx=this.ctx, c=this.cam, k=this.k*c.zoom;
    const d=c.screen(-c.x-this.pad*TILE,-c.y-this.pad*TILE);
    ctx.setTransform(k*c.c,k*c.pitch*c.s,-k*c.s,k*c.pitch*c.c,
      ox+this.k*this.X0+d.x*k,oy+this.k*this.Y0+d.y*k);
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(this.ground,0,0);
  }

  drawSprite(spr, p, bob = 0) {
    const s = p.s * (spr.scale || 1);
    const w = spr.img.width * s, h = spr.img.height * s;
    const x = p.x - spr.ax * s;
    const y = p.y - spr.ay * s - bob * p.s;
    if (x > this.gw || x + w < 0 || y > this.gh || y + h < 0) return;
    this.ctx.drawImage(spr.img, x, y, w, h);
  }

  draw(world, time, dt) {
    const ctx = this.ctx;
    const map = this.map;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = map ? map.bg : '#000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (!map) return;

    this.animateWater(dt);
    let sx = 0, sy = 0;
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      sx = (Math.random() - 0.5) * 8 * this.shake * this.k;
      sy = (Math.random() - 0.5) * 8 * this.shake * this.k;
    }
    const cam = this.cam;
    cam.entry = Math.max(0,cam.entry-dt*1.05);
    const targetZoom = map.outdoor ? (world.player.running ? .88 : 1) : 1.04;
    cam.zoom += (targetZoom-cam.zoom)*(1-Math.exp(-dt*5));
    const normalZoom = cam.zoom;
    cam.zoom *= 1+.24*cam.entry**3;
    this.drawZoom=cam.zoom;
    if (!map.outdoor) {
      ctx.setTransform(this.k,0,0,this.k,sx,sy);
      drawRoom(ctx,this,time);
    }
    this.drawGround(sx, sy);

    ctx.setTransform(this.k, 0, 0, this.k, sx, sy);

    ctx.imageSmoothingEnabled = true;
    if (world.route?.length) {
      const end = world.route.at(-1);
      const a = this.project(end.wx,end.wy);
      ctx.strokeStyle='#fffabd'; ctx.lineWidth=2.5;
      ctx.beginPath();ctx.ellipse(a.x,a.y,13+Math.sin(time*6)*2,8,0,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#fff6ba';
      for (const pt of world.route) {
        const r=this.project(pt.wx,pt.wy);
        ctx.beginPath();ctx.arc(r.x,r.y,2,0,Math.PI*2);ctx.fill();
      }
    }
    const list = [];
    for (const b of [...this.statics,...world.drawables()]) {
      const a=this.project(b.wx,b.wy);
      if (a.y<-14 || a.y>this.gh+225 || a.x<-180 || a.x>this.gw+180) continue;
      b.proj=a;
      list.push(b);
    }
    list.sort((a,b)=>a.proj.y-b.proj.y);
    const sprites = this.sprites;
    const hero = this.project(world.player.wx,world.player.wy);
    for (const b of list) {
      const p = b.proj;
      if (!(p.s > 0)) continue;
      if (b.object) {
        const spr = sprites.get(b.def.sprite);
        if (b.def.stone != null) {
          const active = b.def.stone === (world.game.flags.chimes || 0);
          const off = b.def.stone < (world.game.flags.chimes || 0);
          if (active) {
            const glow = ctx.createRadialGradient(p.x,p.y-24*p.s,0,p.x,p.y-24*p.s,42*p.s);
            glow.addColorStop(0,'#ffffffdf'); glow.addColorStop(.58,'#6cfff99c'); glow.addColorStop(1,'#7499ff00');
            ctx.fillStyle=glow;
            ctx.fillRect(p.x-45*p.s,p.y-70*p.s,90*p.s,90*p.s);
            const y = p.y - (59 + Math.sin(time*3)*3)*p.s;
            ctx.fillStyle='#ffdb64';ctx.strokeStyle='#2c315a';ctx.lineWidth=1.5;
            ctx.beginPath();ctx.moveTo(p.x-6,y-4);ctx.lineTo(p.x+6,y-4);ctx.lineTo(p.x,y+3);ctx.closePath();ctx.fill();ctx.stroke();
          }
          if (off) ctx.globalAlpha=.58;
        }
        this.drawSprite(spr || sprites.get('itemball'), p, Math.abs(Math.sin(time * 2)) * 1.5);
        ctx.globalAlpha=1;
        continue;
      }
      if (b.monster) {
        const spr = this.monArt.overworld(b.species, b.prism);
        if (b.prism && Math.random() < 0.08) {
          world.effects.push({ wx: b.wx + (Math.random() - 0.5) * 24, wy: b.wy, z: 10 + Math.random() * 20, vx: 0, vz: 20, life: 0.5, color: Math.random() < 0.5 ? '#fff6a0' : '#ffffff' });
        }
        const hop = Math.abs(Math.sin(b.hop / 9)) * 5 + Math.abs(Math.sin(time * 2 + b.home.x)) * 1.2;
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 1 * p.s, 12 * p.s, 4.5 * p.s * cam.pitch, 0, 0, Math.PI * 2);
        ctx.fill();
        if (b.dir === 'right' || b.dir === 'up') {
          ctx.save();
          ctx.translate(2*p.x, 0);
          ctx.scale(-1, 1);
          this.drawSprite(spr, p, hop);
          ctx.restore();
        } else this.drawSprite(spr, p, hop);
        continue;
      }
      if (b.character) {
        const spr = sprites.trainer(b.look, b.dir, b.frame);
        ctx.fillStyle = 'rgba(0,0,0,0.24)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 1 * p.s, 11 * p.s, 4.5 * p.s * cam.pitch, 0, 0, Math.PI * 2);
        ctx.fill();
        const stride = b.bob || (b.frame ? 1.6 : 0);
        this.drawSprite(spr,p,stride + .6*Math.sin(time*3+b.wx*.06));
        if (b.emote > 0) {
          const e = sprites.get('emote');
          const pop = b.emote > 1.1 ? 1 : Math.min(1, (1.1 - b.emote) * 8);
          this.drawSprite(e, { x: p.x, y: p.y - 42 * p.s, s: p.s * 1.7 * Math.max(0.3, pop) });
        }
        continue;
      }
      let name = b.name;
      if (b.kind === 'tallgrass') {
        const shaking = world.grassShake.get(b.tx + ',' + b.ty);
        const f = shaking ? Math.floor(time * 14) % 2 : Math.floor(time * 1.4 + b.tx * 0.37 + b.ty * 0.61) % 2;
        name = 'tallgrass' + f;
      }
      const spr = sprites.get(name);
      if (spr) {
        // Reveal the hero while walking behind roofs and dense tree canopies.
        const dx = (hero.x-p.x)/p.s, dy = (p.y-hero.y)/p.s;
        const height = spr.img.height * (spr.scale || 1);
        const span = spr.img.width * (spr.scale || 1);
        if (height >= 44 && dy > 0 && dy < height*.94 && dx > -spr.ax*(spr.scale||1) && dx < span-spr.ax*(spr.scale||1)) ctx.globalAlpha = .29;
        this.drawSprite(spr, p);
        ctx.globalAlpha = 1;
      }
    }

    // Particles (grass rustle, etc.)
    for (const fx of world.effects) {
      const p = this.project(fx.wx, fx.wy);
      if (!(p.s > 0)) continue;
      ctx.fillStyle = fx.color;
      const size = 3 * p.s;
      ctx.fillRect(p.x - size / 2, p.y - fx.z * p.s - size / 2, size, size);
    }

    cam.zoom = normalZoom;
    // Atmospheric haze toward the horizon.
    if (map.outdoor) {
      sunlight(ctx, this.gw, this.gh, time);
      const grad = ctx.createLinearGradient(0, 0, 0, this.gh * 0.35);
      grad.addColorStop(0, 'rgba(205, 239, 255, 0.22)');
      grad.addColorStop(1, 'rgba(190, 225, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.gw, this.gh * 0.35);
    } else {
      const grad = ctx.createLinearGradient(0, this.gh * 0.75, 0, this.gh);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, this.gh * 0.75, this.gw, this.gh * 0.25);
    }
  }
}
