// Run with node tests/lower-world.cjs. No browser or package install required.
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const load=name=>readFileSync(resolve(__dirname,'../js/'+name+'.js'),'utf8');
const {world,make,atlas}=vm.runInThisContext(['world','movement','atlas'].map(load).join('\n')+
  '\n;({world:World,make:createMovement,atlas:Atlas})');
const {rooms,point,edges}=world;
const all=Object.values(rooms);
const overlap=([x,y,w,h],[u,v,l,k])=>[
  Math.min(x+w,u+l)-Math.max(x,u),Math.min(y+h,v+k)-Math.max(y,v)];
for(let a of all){
  for(let b of all){
    if(a!==b)assert(overlap(a.grid,b.grid).some(n=>n<=0),'overlap '+a.id+' '+b.id);
  }
  assert(a.doors.length);
  for(let d of a.doors){
    const r=rooms[d.to], [x,y]=overlap(a.grid,r.grid);
    assert(x*y===0&&x+y>0,a.id+' borders '+r.id);
    assert(r.doors.some(o=>o.to===a.id&&d.need===o.need));
    assert(d.x>20&&d.x<a.w-20&&d.y>180&&d.y<a.h);
  }
  for(let q of a.surfaces)assert(q.x>=0&&q.x+q.width<=a.w&&q.y>0&&q.y<a.h,a.id);
}
function accessible(abilities,blocked=''){
  const seen=new Set(['A1']);
  for(let id of seen)for(let d of rooms[id].doors){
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
  const {step,up,down,place,cancelInput}=make(state);
  const graph=room.surfaces.map((_,i)=>new Set([i]));
  const count=graph.length;
  for(let i=0;i<count;i++){
    const q=room.surfaces[i];
    const styles=['walk','tap','jump','drop'];
    if(level&&q.kind==='cap')styles.push('pogo');
    if(level>=2)styles.push('dash','quick');
    if(level>=4&&room.anchors.length)styles.push('rope','chain','late','air','far','up');
    for(let offset of [24,q.width/2,q.width-24]){
      for(let kind of styles)for(let side of ['left','right']){
        for(let len of [0,24,49,72,97,133,265]){
          state.safe=point(room,[i,offset]);state.pressTime=0;
          place(state.safe);cancelInput();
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
  for(let i=0;i<count;i++)for(let j=0;j<count;j++){
    if(graph[j].has(i))for(let k of graph[i])graph[j].add(k);
  }
  return graph;
}
const failures=[];
for(let r of all){
  let rank=({A:0,B:0,S:0,F:1,L:2,R:2,D:3,U:3,W:5,E:4})[r.zone];
  if(['B4','S1','S5'].includes(r.id))rank=1;
  if(r.id==='F5')rank=2;
  if(r.id==='L4')rank=3;
  if(['U2','U3','U4','D4','D6'].includes(r.id))rank=4;
  const graph=routes(r,rank);
  let required=r.doors.map(d=>d.index);
  if(r.gift)required.push(r.gift[1]);
  if(r.exit)required.push(r.exit[1]);
  if(r.dew)required.push(r.dew[0]);
  if(r.start)required.push(r.start[0]);
  for(let i=0;i<graph.length;i++){
    if(!required.every(k=>graph[i].has(k)))failures.push([r.id,i,required.filter(k=>!graph[i].has(k))]);
  }
}
assert(!routes(rooms.D4,3)[2].has(3),'Firefly shelf reachable without silk');
assert(!routes(rooms.B4,0)[0].has(4),'Gate reachable without a mushroom bounce');
assert(routes(rooms.U2,3)[0].has(1),'Cannot reach the silk pickup before learning silk');
assert(routes(rooms.F5,1)[0].has(1),'Cannot reach dash before learning dash');
assert.deepEqual(failures,[]);
assert.equal(readFileSync(resolve(__dirname,'../docs/metroidvania/lower-rooms.svg'),'utf8'),atlas.layout());
console.log(all.length,'rooms,',edges.length,'edges,',all.reduce((n,r)=>n+r.surfaces.length,0),'surfaces passed');
