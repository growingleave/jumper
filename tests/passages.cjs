// Drive each approach with the same input and collision functions as the game.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {world,terrain,make}=require('node:vm').runInThisContext(
  ['world','terrain','movement'].map(f=>readFileSync(resolve(__dirname,'../js/'+f+'.js'),'utf8')).join('\n')+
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
      run(810);
      assert.equal(s.crossed?.to,locked?undefined:e.to,room.id+' to '+e.to+' '+s.player.x+' '+s.player.y);
      if(!locked)tested++;
    }
  }
}
function at(id,i,offset){
  const r=world.rooms[id];return visit(r,world.point(r,[i,offset]));
}
{
  const {m,s,run}=at('A1',0,554);
  assert(s.live.surfaces[1].gone);
  m.change('bud',0,554,0);run(80);assert(!s.live.surfaces[1].gone);
  terrain.load(s);assert(!s.live.surfaces[1].gone);
}
{
  const {m,s,run}=at('B3',1,1350);m.down('left');run(520);assert(terrain.has(s,'weight'));
}
{
  const {m,s,run}=at('S2',11);m.down('jump');run(7);m.up('jump');run(10);m.down('sting');run(30);
  assert(terrain.has(s,'broken',11));assert(s.player.y>world.rooms.S2.surfaces[11].y);
}
{
  const {s,run}=at('A2',4);run(300);assert(s.player.y<world.rooms.A2.surfaces[4].y-500);
}
{
  const {s,run}=at('A3',5);run(90);assert(s.live.surfaces[5].gone);
  run(320);assert(!s.live.surfaces[5].gone);
}
for(const r of Object.values(world.rooms)){
  const i=r.surfaces.findIndex(q=>q.kind==='bark');
  if(i<0)continue;
  const shelf=r.surfaces.findIndex(q=>q.kind==="rock"&&q.x+q.width===r.surfaces[i].x+11);
  const {s,m,run}=at(r.id,shelf,r.surfaces[shelf].width-100);
  m.down('right');m.down('dash');run(35);assert(terrain.has(s,'broken',i),r.id);
}
console.log(tested,'passage directions, locks, blossoms, counterweight, breakable floors, lifts, crumbling ledges and dash walls passed');
