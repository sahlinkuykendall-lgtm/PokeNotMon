import { TILE } from './config.js';
import { hash } from './sprites.js';

// Small gardens and lamps flank the town's doors and the main trail.
const gardens = {
  mossbrook: {
    lamp: [[4, 8], [9, 10], [16, 8], [10, 17], [16, 17], [22, 16], [11, 2], [14, 2]],
    cherry: [[3, 6], [9, 7], [16, 5], [22, 7], [3, 15], [8, 16], [17, 15], [18, 21], [22, 21]],
    bush: [[3, 8], [7, 8], [8, 8], [15, 7], [18, 8], [22, 8], [3, 11], [14, 3], [11, 5], [10, 16],
      [11, 17], [15, 17], [16, 16], [16, 15], [19, 16], [21, 16], [22, 17], [10, 19], [15, 19], [4, 18], [3, 18], [6, 22], [8, 21]],
    pine: [[10, 4], [3, 3], [3, 13], [6, 15], [22, 4], [21, 11], [20, 21]],
  },
  route1: {
    lamp: [[11, 36], [14, 36], [6, 29], [13, 17], [11, 7]],
    bush: [[9, 33], [10, 34], [4, 30], [8, 29], [8, 20], [10, 18], [8, 16], [4, 16], [11, 8], [17, 8], [12, 3]],
    cherry: [[8, 33], [16, 29], [4, 24], [10, 17], [3, 17], [11, 13], [12, 5]],
    pine: [[7, 36], [16, 36], [3, 29], [17, 24], [11, 21], [4, 11], [10, 12], [18, 10], [16, 3]],
  },
};
// A garden prop may occupy empty grass only. Maps still own collision.
export function plantGarden(map) {
  const garden = gardens[map.id];
  if (!garden) return;
  for (const [sprite, points] of Object.entries(garden)) {
    for (const [x, y] of points) {
      if (!'.,'.includes(map.tiles[y][x]) || map.npcs.some(n => n.x === x && n.y === y)) continue;
      if (map.objects.some(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)) continue;
      map.objects.push({ sprite, x, y, w: 1, h: 1 });
    }
  }
}

// Low-contrast patches cross tile boundaries. Keep the sunny path easy to read.
export function paintMeadow(g, map, pad) {
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const ch = map.tiles[y][x];
      if (!'.,='.includes(ch)) continue;
      const X = (x + pad) * TILE, Y = (y + pad) * TILE;
      const rnd = seed => hash(x, y, seed);
      if (ch === '=') {
        for (let k = 0; k < 6; k++) {
          const u = X + 4 + ~~(rnd(80+k)*20), v = Y + 4 + ~~(rnd(90+k)*23);
          const w = 3 + ~~(rnd(70+k)*4);
          g.fillStyle = '#c08753a6'; g.fillRect(u-1,v,w+1,3);
          g.fillStyle = '#ffedb0'; g.fillRect(u,v,w,2);
        }
        continue;
      }
      const light = Math.sin(x * .96 + y * 1.63) + Math.cos(y + x * .47);
      for (let k = 0; k < 23; k++) {
        const u = X + ~~(rnd(201+k)*31), v = Y + ~~(rnd(301+k)*31);
        g.fillStyle = light > .35 ? '#eff56b61' : '#1f896553';
        g.fillRect(u, v, 1 + rnd(401+k)*5, 1.4);
        if (k % 4 === 0) {
          g.fillRect(u+1,v-2,1,3);
          g.fillRect(u+3,v-1,1,2);
        }
      }
      if (ch === ',' || rnd(93) > .81) {
        const color = ['#fffddb','#ffbd3a','#fff8be','#ff8973','#ace9ff'][~~(rnd(102)*5)];
        for (let i = 0; i < (ch === ',' ? 15 : 5); i++) {
          const u = X+3+~~(rnd(i+500)*25), v = Y+3+~~(rnd(i+600)*24);
          g.fillStyle='#318659';g.fillRect(u,v,2,4);g.fillRect(u-2,v+3,5,1);
          g.fillStyle=color;g.fillRect(u-1,v,4,2);g.fillRect(u,v-1,2,4);
          g.fillStyle='#ffbd3a';g.fillRect(u,v,1,1);
        }
      }
    }
  }
}

export function sunlight(ctx, width, height, time) {
  const light = ctx.createLinearGradient(0,0,width,height);
  light.addColorStop(0,'#fff48c48');
  light.addColorStop(.48,'#fff39500');
  light.addColorStop(1,'#24446e35');
  ctx.fillStyle = light;
  ctx.fillRect(0,0,width,height);
  for (let i = 0; i < 45; i++) {
    const phase = (i * .431 + time * .065) % 1;
    const x = (i * .618 + phase * .33 + Math.sin(i+phase*7)*.018) % 1 * width;
    const y = (i * .156 + phase * .69) % 1 * height;
    ctx.globalAlpha = .8 * Math.sin(Math.PI * phase);
    ctx.fillStyle = i%3 === 0 ? '#ffb4bb' : '#fff9ac';
    ctx.fillRect(x,y,i%3 ? 1.3 : 2.5,1.5);
  }
  ctx.globalAlpha = 1;
}

// Cutaway rooms with a raised floor, gilded skirting, and a lit rear wall.
export function roomFloor(g, map, pad) {
  const x = (pad+1)*TILE, y = x;
  const w = (map.w-2)*TILE, h = (map.h-2)*TILE;
  const tint = { lab:'#12455d', playerHouse:'#874535', mill:'#703627', center:'#844457' }[map.id];
  g.save();
  g.fillStyle = tint + '70';
  g.fillRect(x,y,w,h);
  for (const [i,color] of [[1,tint],[4,'#ffd47d'],[6,tint],[10,'#ffd47d']]) {
    g.lineWidth = i === 1 ? 6 : 1;
    g.strokeStyle = color;
    g.strokeRect(x+i,y+i,w-i*2,h-i*2);
  }
  for (let j=0;j<map.w-2;j++) {
    const col = x+j*TILE;
    const light = g.createLinearGradient(col,y,col,y+110);
    light.addColorStop(0,'#ffe49890'); light.addColorStop(1,'#ffe49800');
    g.fillStyle = light;
    g.beginPath();g.moveTo(col,y);g.lineTo(col+24,y);g.lineTo(col+58,y+110);g.lineTo(col+34,y+110);g.fill();
  }
  g.restore();
}

export function drawRoom(ctx, renderer, time) {
  const {map,gw,gh,cam} = renderer;
  const x = (map.w-1)*TILE, y = (map.h-1)*TILE;
  const grad = ctx.createRadialGradient(gw*.5,gh*.45,0,gw*.5,gh*.5,gw*.65);
  grad.addColorStop(0,'#32486a');grad.addColorStop(1,'#070f24');
  ctx.fillStyle=grad;ctx.fillRect(0,0,gw,gh);
  for(let i=0;i<90;i++){
    ctx.fillStyle='rgba(250,237,186,'+(.34+.3*Math.sin(i+time*1.4))+')';
    ctx.fillRect(gw*(i*.618%1),gh*((i*.373+time*.012)%1),1,1);
  }
  const line=(ax,ay,bx,by,base,height,color)=>{
    const a=renderer.project(ax,ay), b=renderer.project(bx,by);
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.moveTo(a.x,a.y-base*cam.zoom);ctx.lineTo(b.x,b.y-base*cam.zoom);
    ctx.lineTo(b.x,b.y-(base+height)*cam.zoom);ctx.lineTo(a.x,a.y-(base+height)*cam.zoom);
    ctx.closePath();ctx.fill();
  };
  const wood = map.wallStyle === 'home';
  for(const [a,b,c,d] of [[TILE,TILE,x,TILE],[TILE,TILE,TILE,y]]) {
    line(a,b,c,d,0,64,wood?'#b7643b':'#375777');
    for (const [z,h,col] of [[0,6,'#432337'],[6,2,'#e5ad55'],[15,3,'#693038'],[19,1,'#ffde8e'],[55,9,'#512738'],[60,2,'#ffc85c']]) line(a,b,c,d,z,h,col);
    const n = Math.round(Math.hypot(d-b,c-a)/TILE);
    for(let i=0;i<=n;i+=2){
      const u=a+(c-a)*i/n,v=b+(d-b)*i/n;
      line(u-3,v,u+3,v,0,65,'#452633');line(u-3,v,u-1,v,0,65,'#a95d36');
    }
  }
  for(const [a,b,c,d] of [[x,TILE,x,y],[TILE,y,x,y]]){
    line(a,b,c,d,-13,13,'#281c33');line(a,b,c,d,-4,3,'#e6ac59');
  }
}
