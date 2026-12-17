import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../js/world.js';
import {Camera} from '../js/camera.js';
import {MAPS} from '../js/maps.js';
import {planRoute} from '../js/travel.js';
import {Battle} from '../js/battle.js';
import {starterSequence} from '../js/story.js';
import {createMonster,reviveMonster,serializeMonster,healFully} from '../js/monster.js';
import {DEX_ORDER,STARTERS,COUNTER_STARTER} from '../js/data/monsters.js';
import {MOVES} from '../js/data/moves.js';
import {TILE} from '../js/config.js';
import {objective} from '../js/prism.js';
import {readFileSync,existsSync} from 'node:fs';

function fixture(){
  const g={ flags:{hasStarter:true,kaiLeft:true}, data:{party:[createMonster('sproutle',5)]},
    renderer:{cam:new Camera(),setMap(){},updateCamera(){}}, audio:{sfx(){}}, ui:{dialog(){}},
    warp(id){g.entered=id;g.transitioning=true;}, canBattle(){return false;} };
  g.world=new World(g);
  return g;
}
const input={vec:{x:0,y:0},held:{},just:{},consume(){return false;}};

test('camera projects and inverts indoor and outdoor coordinates',()=>{
  const c=new Camera();
  for (const setting of [true,false]) {
    c.setLens(setting);
    for (const [x,y] of [[-175,130],[0,1],[400,-374]]) {
      const p=c.screen(x,y),d=c.world(p.x,p.y);
      assert.ok(Math.hypot(x-d.x,y-d.y)<1e-8);
    }
  }
});

test('each door and both town connections can be entered on foot',()=>{
  for(const [id,m] of Object.entries(MAPS)){
    for(const to of m.warps) {
      const g=fixture(),w=g.world;
      w.load(id,...(id==='mossbrook'?[13.5,18.5]:id==='route1'?[12.5,30.5]:[5,5.5]),'down');
      w.npcs.forEach(n=>n.timer=Infinity);
      w.route=planRoute(w,(to.x+.5)*TILE,(to.y+.7)*TILE);
      for(let i=0;i<1500 && !g.transitioning && w.route.length;i++) w.update(.016,input);
      assert.equal(g.entered,to.to,id+' to '+to.to);
    }
  }
});

test('navigation reaches every singing crystal in order',()=>{
  const g=fixture(),w=g.world;
  for(let i=0;i<3;i++) {
    g.flags.chimes=i;
    w.load(i?'route1':'mossbrook',i?12.5:13.5,i?38.4:18.5,'up');
    w.npcs.forEach(n=>n.timer=Infinity);
    const [x,y]=objective(g);
    w.route=planRoute(w,x*TILE,y*TILE,true);
    for(let j=0;j<1300 && w.route.length;j++) w.update(.016,input);
    assert.ok(Math.hypot(w.player.wx-x*TILE,w.player.wy-y*TILE)<=46,'crystal '+i);
  }
});

test('an old save among new flowers resumes on free ground',()=>{
  const w=fixture().world;
  w.load('mossbrook',10.5,19.7,'up');
  assert.ok(!w.blocked(w.player,w.player.wx,w.player.wy));
  assert.ok(Math.hypot(w.player.wx/TILE-10.5,w.player.wy/TILE-19.7)<2);
});

test('dash gets a longer range and shorter cooldown from the mill',async()=>{
  const results=[];
  for (const equipped of [false,true]){
    const g=fixture(), w=g.world;
    w.load('mill',5,6.5,'up');
    g.flags.chimes=1; g.saveGame=()=>{};
    if (equipped) await w.npcs[0].def.script(g);
    w.load('mossbrook',12.5,10.7,'up');
    const y=w.player.wy;
    w.update(.016,{...input,consume:k=>k==='dash'});
    for(let i=0;i<18;i++) w.update(.016,input);
    results.push([y-w.player.wy,w.cooldown]);
  }
  assert.ok(results[1][0]>results[0][0] && results[1][1]<results[0][1]);
});

for(const id of STARTERS) test('introduction with '+id,async()=>{
  const g=fixture();
  g.flags={};
  const bag={};
  g.giveMonster=m=>g.data.party=[m];
  g.addItem=(k,n)=>bag[k]=n;
  g.ui.starterScreen=()=>id;
  g.saveGame=()=>{};
  g.startBattle=async opts=>{
    assert.equal(opts.foes[0].species,COUNTER_STARTER[id]);
    g.data.party[0].hp=0;
    return {result:'lose'};
  };
  g.healParty=()=>healFully(g.data.party[0]);
  await starterSequence(g);
  assert.deepEqual(bag,{orb:5,potion:3});
  assert.equal(g.data.party[0].species,id);
  assert.ok(g.data.party[0].hp>0);
  assert.equal(g.entered,'mossbrook');
  assert.ok(g.flags.kaiLeft);
});

test('Echo requires a different attack and Guard halves incoming hits',async()=>{
  const b=Object.create(Battle.prototype);
  const side=name=>({name,mon:createMonster('emberpup',5)});
  b.me=side('me'); b.foe=side('foe');
  b.me.mon.moves=[{id:'tackle',pp:10},{id:'scratch',pp:10}];
  b.foe.mon.moves=[{id:'tackle',pp:10}];
  const hits=[];
  Object.assign(b,{say(){},sfx(){},burst(){},center(){},moveAnim(){},guardBeat:()=>true,calcDamage:()=>10,takeHit:(_,n)=>hits.push(n)});
  for(const i of [0,0,1]) await b.useMove(b.me,b.foe,i);
  await b.useMove(b.foe,b.me,0);
  assert.deepEqual(hits,[10,10,13,5]);
});

test('guard timing handles a hit, an early tap, and no input',async()=>{
  for(const [dt,press,ok] of [[.71,true,true],[.2,true,false],[1.2,false,false]]) {
    const b=Object.assign(Object.create(Battle.prototype),{time:0,tweens:[],particles:[],guardBar:{querySelector:()=>({style:{}})}});
    const promise=b.guardBeat();
    b.update(dt,{consume:()=>press});
    assert.equal(await promise,ok);
  }
});

test('all species support a Prism save round trip and valid moves',()=>{
  assert.equal(DEX_ORDER.length,29);
  for(const id of DEX_ORDER){
    const m=reviveMonster(JSON.parse(JSON.stringify(serializeMonster(createMonster(id,5,{prism:true})))));
    assert.ok(m.prism && m.species===id && m.moves.every(slot=>MOVES[slot.id]));
  }
});

test('offline cache includes all local module imports and art',()=>{
  const sw=readFileSync('sw.js','utf8');
  for(const [,path] of sw.matchAll(/'\.\/(.+?)',/g)) assert.ok(existsSync(path),path);
  const seen=new Set();
  function check(file){
    if(seen.has(file.href)) return;
    seen.add(file.href);
    assert.ok(sw.includes('./js/'+file.pathname.split('/js/').at(-1)));
    for(const [,dep] of readFileSync(file,'utf8').matchAll(/from '(.+?\.js)'/g)) check(new URL(dep,file));
  }
  check(new URL('../js/main.js',import.meta.url));
  for(const id of ['people','valley','interiors','arenas','bestiary','prismfall','landmarks','rangers']) assert.ok(sw.includes('./art/'+id+'.webp'));
});
