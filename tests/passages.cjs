// Drive each approach with the same input and collision functions as the game.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {world,terrain,make}=require('node:vm').runInThisContext(
  ['hazards','expanses','world','terrain','movement'].map(f=>readFileSync(resolve(__dirname,'../js/'+f+'.js'),'utf8')).join('\n')+
  ';({world:World,terrain:Terrain,make:createMovement})');
function visit(r,start){
  let s={id:r.id,t:0,pressTime:0,skills:new Set([...Object.keys(world.skills),'latch']),safe:start};
  terrain.load(s);
  const m=make(s,{onCross:path=>s.crossed=path});
  m.place(start);
  function run(n){for(let j=0;j<n&&!s.crossed;j++)m.step(1/120)}
  return {s,m,run};
}
let tested=0;
for(let room of Object.values(world.rooms)){
  for(let e of room.paths){
    for(const locked of [false,true]){
      if(locked&&(!e.need||e.need==='latch'&&room.id==='L2'))continue;
      const {s,m,run}=visit(room,e.spawn);
      if(locked)s.skills.delete(e.need);
      if(e.side==='up')m.down('jump');
      else if(e.side==='down'){
        const dir=e.x>e.spawn.x?'right':'left';
        m.down(dir);run(91);m.up(dir);
      }else m.down(e.side);
      if(e.side!=='up'&&e.side!=='down')m.down('dash');
      run(810);
      assert.equal(s.crossed?.to,locked?undefined:e.to,room.id+' to '+e.to+' '+s.player.x+' '+s.player.y);
      if(!locked)tested++;
    }
  }
}
function at(id,i,offset){
  const r=world.rooms[id];return visit(r,world.point(r,[i,offset]));
}
const find=(id,kind)=>world.rooms[id].surfaces.findIndex(q=>q.kind===kind);
{
  const r=world.rooms.A1,i=find('A1','bloom');
  const {m,s,run}=at('A1',...r.buds[0]);
  assert(s.live.surfaces[i].gone);
  m.change('bud',0,554,0);run(80);assert(!s.live.surfaces[i].gone);
  terrain.load(s);assert(!s.live.surfaces[i].gone);
}
{
  const r=world.rooms.B3,q=r.surfaces[r.nut[0]];
  const {m,s,run}=at('B3',r.nut[0],r.nut[1]+90-q.x);m.down('left');run(620);assert(terrain.has(s,'weight'));
}
for(const id of ['S2','S5']){
  const i=find(id,'shell');
  const {m,s,run}=at(id,i);m.down('jump');run(7);m.up('jump');run(10);m.down('sting');run(30);
  assert(terrain.has(s,'broken',i));assert(s.player.y>world.rooms[id].surfaces[i].y);
}
{
  const i=find('A2','raft');
  const {s,run}=at('A2',i);run(300);assert(s.player.y<world.rooms.A2.surfaces[i].y-350);
}
{
  const i=find('A3','fall');
  const {s,run}=at('A3',i);run(90);assert(s.live.surfaces[i].gone);
  run(320);assert(!s.live.surfaces[i].gone);
}
for(const r of Object.values(world.rooms)){
  const i=r.surfaces.findIndex(q=>q.kind==='bark');
  if(i<0)continue;
  const q=r.surfaces[i],y=q.y+q.depth;
  const floor=r.surfaces.findIndex(f=>f.y===y&&f.x<q.x-150&&f.x+f.width>q.x-150&&f.kind!=='bark');
  const {s,m,run}=at(r.id,floor,q.x-150-r.surfaces[floor].x);
  m.down('right');run(60);assert(s.player.x<q.x,r.id+' seam is open');
  m.down('dash');run(45);assert(terrain.has(s,'broken',i),r.id);
}
// The updraft is opt-in. Ordinary climbing is checked without ride() in climbing.cjs.
for(const r of Object.values(world.rooms)){
  if(!r.vent)continue;
  const {x,y,top}=r.vent;
  const index=r.surfaces.findIndex(q=>q.y===y&&q.x<=x&&q.x+q.width>=x);
  assert(index>=0,r.id+' vent base');
  const {s,m,run}=visit(r,{index,x,y});
  run(20);assert.equal(s.player.y,y);
  m.ride();run(200);
  assert.equal(s.player.y,top+80,r.id+' missed upper landing');
  assert(s.player.floor>=0);
}
console.log(tested,'passage directions, locks, blossoms, counterweight, breakable floors, rafts, crumbling ledges, dash walls and updrafts passed');
