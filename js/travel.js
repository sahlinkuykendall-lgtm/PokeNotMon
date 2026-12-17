import { TILE } from './config.js';

// Walk to the closest reachable tile, including the approach to a person or door.
// Use the same collision checks as walking, so solid garden props also block paths.
export function planRoute(world, wx, wy, interact = false) {
  const p = world.player, m = world.map;
  const index = (x,y) => y*m.w+x;
  const point = i => ({ wx:(i%m.w+.5)*TILE, wy:(Math.floor(i/m.w)+.7)*TILE });
  const start = index(Math.floor(p.wx/TILE),Math.floor((p.wy-4)/TILE));
  const queue = [start];
  const prev = new Map([[start,null]]);
  let closest = start, best = Infinity;
  for (let n=0; n<queue.length; n++) {
    const i = queue[n], q = point(i);
    const distance = Math.hypot(wx-q.wx,wy-q.wy);
    if (distance < best) { closest=i; best=distance; }
    if (best < (interact ? 35 : 8)) break;
    for (const [dx,dy] of [[1,0],[-1,0],[0,-1],[0,1]]) {
      const x = i%m.w+dx, y = Math.floor(i/m.w)+dy;
      if (x<0 || y<0 || x>=m.w || y>=m.h) continue;
      const k=index(x,y);
      if (prev.has(k)) continue;
      const next=point(k);
      if (world.blocked(p,next.wx,next.wy)) continue;
      prev.set(k,i);
      queue.push(k);
    }
  }
  const steps=[];
  for(let i=closest;i!==null;i=prev.get(i)) steps.push(point(i));
  steps.reverse();
  if (Math.hypot(p.wx-steps[0].wx,p.wy-steps[0].wy)<4) steps.shift();
  return steps;
}

export function pointAt(world, x, y) {
  const renderer = world.game.renderer;
  const ground = renderer.unproject(x,y);
  let wx=ground.wx, wy=ground.wy;
  let target=null;
  const candidates = [...world.npcs,...world.roamers].map(n=>({n,a:renderer.project(n.wx,n.wy)}));
  candidates.sort((a,b)=>b.a.y-a.a.y);
  const hit = candidates.find(({a,n})=>Math.abs(a.x-x)<18*a.s && y<a.y+5 && y>a.y-(n.monster?28:42)*a.s);
  if (hit) {
    wx=hit.n.wx; wy=hit.n.wy;
    if (!hit.n.monster) target=hit.n;
  } else {
    const building = renderer.statics.filter(b=>b.door).find(b=>{
      const a=renderer.project(b.wx,b.wy);
      return x>a.x-48*a.s && x<a.x+70*a.s && y<a.y+3 && y>a.y-106*a.s;
    });
    if (building) {
      wx=(building.door[0]+.5)*TILE;
      wy=(building.door[1]+.7)*TILE;
    } else {
      const tx=Math.floor(wx/TILE),ty=Math.floor(wy/TILE);
      const key=tx+','+ty, o=world.map.objectAt.get(key);
      if (world.map.texts[key] || o?.script || o?.text) {
        wx=(tx+.5)*TILE; wy=(ty+.7)*TILE;
        target={wx,wy};
      }
    }
  }
  world.route = planRoute(world,wx,wy,!!target);
  world.destination = target;
  world.game.audio.sfx('blip');
}

export function steer(world, input) {
  const p = world.player, cam = world.game.renderer.cam;
  if (Math.hypot(input.vec.x,input.vec.y)>.22 || input.just.a || input.just.dash) {
    world.route=[]; world.destination=null;
  }
  while (world.route.length) {
    const step=world.route[0];
    const x=step.wx-p.wx,y=step.wy-p.wy,m=Math.hypot(x,y);
    if(m>2) return { x:x/m,y:y/m,limit:m };
    world.route.shift();
  }
  if(world.destination) {
    const {wx,wy}=world.destination;
    world.destination=null;
    const dx=wx-p.wx,dy=wy-p.wy;
    p.dir = Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up');
    if (Math.hypot(dx,dy)<72) world.interact();
  }
  return cam.direction(input.vec);
}

export function freeSpawn(world) {
  const p=world.player, m=world.map;
  if (!world.blocked(p,p.wx,p.wy)) return;
  let best=Infinity, dest;
  for (let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){
    const wx=(x+.5)*TILE, wy=(y+.7)*TILE;
    const d=Math.hypot(wx-p.wx,wy-p.wy);
    if (d<best && !world.blocked(p,wx,wy)) { best=d; dest={wx,wy}; }
  }
  if (dest) Object.assign(p,dest);
}
