// Run with node tests/lower-world.cjs. No browser or package install required.
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const load=name=>readFileSync(resolve(__dirname,'../js/'+name+'.js'),'utf8');
const {world,make,atlas,terrain}=vm.runInThisContext(['world','terrain','movement','atlas'].map(load).join('\n')+
  '\n;({world:World,make:createMovement,atlas:Atlas,terrain:Terrain})');
const {rooms,point,edges}=world;
const all=Object.values(rooms);
const overlap=([x,y,w,h],[u,v,l,k])=>[
  Math.min(x+w,u+l)-Math.max(x,u),Math.min(y+h,v+k)-Math.max(y,v)];
for(let a of all){
  for(let b of all){
    if(a!==b)assert(overlap(a.grid,b.grid).some(n=>n<=0),'overlap '+a.id+' '+b.id);
  }
  assert(a.paths.length);
  for(let d of a.paths){
    const r=rooms[d.to], [x,y]=overlap(a.grid,r.grid);
    assert(x*y===0&&x+y>0,a.id+' borders '+r.id);
    assert(r.paths.some(o=>o.to===a.id&&d.need===o.need));
    assert(d.x===0||d.x===a.w||d.y===0||d.y===a.h);
    const sides={left:'right',right:'left',up:'down',down:'up'};
    assert(r.paths.some(o=>o.to===a.id&&o.side===sides[d.side]));
    assert.equal(a.surfaces[d.spawn.index].y,d.spawn.y);
  }
  for(let q of a.surfaces)assert(q.x>=0&&q.x+q.width<=a.w&&q.y>=0&&q.y<a.h,a.id);
}
function accessible(abilities,blocked=''){
  const seen=new Set(['A1']);
  for(let id of seen)for(let d of rooms[id].paths){
    if(d.to[0]!==blocked&&(!d.need||abilities.includes(d.need)))seen.add(d.to);
  }
  return seen;
}
const order=['sting','dash','focus','silk','light'];
for(let n=0;n<5;n++){
  const seen=accessible(order.slice(0,n));
  assert(seen.has(all.find(r=>r.gift?.[0]===order[n]).id));
  assert(!seen.has(['F1','L1','D1','E1','W1'][n]));
}
assert(!accessible(order,'D').has('U1'));
assert(accessible(order.slice(0,4)).has('E4'));
assert(!accessible(order).has('R1'));
assert.equal(accessible([...order,'latch']).size,all.length);
assert.equal(all.filter(r=>r.boss).length,6);

// Sample actual landings at 120 Hz. Walking to another launch point on the
// same surface is free. A respawn never counts as a successful landing.
function routes(room,level){
  const state={id:room.id,skills:new Set(order.slice(0,level)),t:0,pressTime:0};
  terrain.load(state);
  const {step,up,down,place,cancelInput,change}=make(state);
  room.buds.forEach((_,i)=>change('bud',i,0,0));
  if(room.nut)change('weight','',0,0);
  room.surfaces.forEach((q,i)=>{if(q.kind==='bark'&&level>=2)change('broken',i,0,0)});
  terrain.load(state);
  const graph=room.surfaces.map((_,i)=>new Set([i]));
  const count=graph.length;
  for(let i=0;i<count;i++){
    const q=room.surfaces[i];
    if(state.live.surfaces[i].gone||q.y<110)continue;
    const styles=['walk','jump'];
    if(!['slab','rock','sand'].includes(q.kind))styles.push('drop');
    if(level&&q.kind==='cap')styles.push('pogo');
    if(level>=2)styles.push('dash');
    if(level>=4&&room.anchors.length)styles.push('rope','chain','air');
    // Test releases from the air columns reachable on this surface.
    for(const [x,bottom,top,w] of room.vents){
      const sx=Math.max(q.x+7,Math.min(x,q.x+q.width-7));
      if(Math.abs(sx-x)>w/2||q.y>bottom+24||q.y<top-18)continue;
      for(let j=0;j<count;j++){
        const dest=room.surfaces[j];
        if(dest.y<top-85||dest.y>=q.y||dest.kind==='bark'||dest.y<110)continue;
        const endX=Math.max(dest.x+10,Math.min(sx,dest.x+dest.width-10));
        if(Math.abs(endX-sx)>350)continue;
        state.safe=point(room,[i,sx-q.x]);state.pressTime=0;
        place(state.safe);cancelInput();const pilot=state.player;
        down('jump');
        for(let t=0;t<720&&pilot.y>dest.y+50&&pilot===state.player;t++)step(1/120);
        up('jump');
        const side=endX>sx?'right':'left';
        down(side);
        for(let t=0;t<160&&pilot===state.player;t++){
          if(Math.abs(pilot.x-endX)<4)up(side);
          step(1/120);
          if(pilot.floor>=0&&pilot===state.player){graph[i].add(pilot.floor);break}
        }
      }
    }
    for(let offset of [26,q.width/2,q.width-26]){
      for(let kind of styles)for(let side of ['left','right']){
        for(let len of [0,32,63,103,195]){
          state.safe=point(room,[i,offset]);state.pressTime=0;
          state.live.falls={};place(state.safe);cancelInput();
          const p=state.player;
          if(level>=3)down('focus');
          if(['jump','dash','air','far'].includes(kind)){
            down('jump');
            for(let j=0;j<41;j++)step(1/120);
            up('jump');
          }
          if(['tap','quick','pogo'].includes(kind)){
            down('jump');up('jump');
            if(kind==='pogo'){step(1/120);down('sting');step(1/120)}
          }
          if(kind==='drop')down('down');
          for(let t=0;t<300;t++){
            if(t===0)down(side);
            if(t===len)up(side);
            if(t===42&&['quick','dash'].includes(kind))down('dash');
            if(t===0&&['rope','chain','late','up'].includes(kind)||
               t===57&&kind==='chain'||t===86&&kind==='late'||
               t===53&&kind==='air'||t===97&&kind==='far'){
              if(kind==='up')up(side);
              down('silk');up('silk');
            }
            step(1/120);
            if(p!==state.player)break;
            if(p.floor>=0&&p.floor!==i){graph[i].add(p.floor);break}
            if(t>=len&&p.floor>=0)break;
          }
        }
      }
    }
  }
  if(process.env.DETAIL===room.id)console.log(room.surfaces.map((q,i)=>[i,q.kind,q.x,q.y,q.width,[...graph[i]].join(',')]));
  for(let i=0;i<count;i++)for(let j=0;j<count;j++){
    if(graph[j].has(i))for(let k of graph[i])graph[j].add(k);
  }
  return graph;
}
const failures=[];
for(let r of all){
  if(process.env.DETAIL&&r.id!==process.env.DETAIL)continue;
  let rank=({A:0,B:0,S:0,F:1,L:2,R:2,D:3,U:3,W:5,E:4})[r.zone];
  if(['B4','S1','S5'].includes(r.id))rank=1;
  if(r.id==='F5')rank=2;
  if(r.id==='L4')rank=3;
  if(['U2','U3','U4','D4','D6'].includes(r.id))rank=4;
  const graph=routes(r,rank);
  let required=r.paths.map(d=>d.spawn.index);
  for(let m of r.buds)required.push(m[0]);
  if(r.gift)required.push(r.gift[1]);
  if(r.exit)required.push(r.exit[1]);
  if(r.dew)required.push(r.dew[0]);
  if(r.start)required.push(r.start[0]);
  for(let i of required){
    if(!required.every(k=>graph[i].has(k)))failures.push([r.id,i,required.filter(k=>!graph[i].has(k))]);
  }
}
if(failures.length)console.log(JSON.stringify(failures));
if(process.env.DETAIL)process.exit(0);
assert(!routes(rooms.D4,3)[2].has(3),'Firefly shelf reachable without silk');
assert(!routes(rooms.B4,0)[0].has(4),'Gate reachable without a mushroom bounce');
assert(routes(rooms.U2,3)[0].has(1),'Cannot reach the silk pickup before learning silk');
assert(routes(rooms.F5,1)[0].has(1),'Cannot reach dash before learning dash');
assert.deepEqual(failures,[]);
assert.equal(readFileSync(resolve(__dirname,'../docs/metroidvania/lower-rooms.svg'),'utf8'),atlas.layout());
// Saved entries must survive map edits without pointing at a missing surface.
for(const r of Object.values(world.rooms)){
  const entries=r.paths.map(p=>p.spawn);
  if(r.start)entries.push(world.point(r,r.start));
  for(const loc of entries){
    assert(world.validSpawn(r,loc),r.id+' rejects its own entry');
    assert(!world.validSpawn(r,{...loc,index:r.surfaces.length}));
    assert(!world.validSpawn(r,{...loc,y:loc.y+1}));
  }
  assert(!world.validSpawn(r,undefined));
}
console.log(all.length,'rooms,',edges.length,'edges,',all.reduce((n,r)=>n+r.surfaces.length,0),'surfaces passed');
