// For each redesigned room, close the other openings in one partition.
// Run the movement simulator on each map. The same doors must remain
// connected with either the old climb or a new branch as the only crossing.
const assert=require('node:assert/strict');
const {world,routes,rank}=require('./climb.cjs');
const pairs={
  A2:['A1','A3',1], B2:['B1','B3',1], S2:['B3','S3',6],
  F1:['B4','F2',9], F3:['F1','F4',4], L1:['F5','L2',1], L2:['L1','L3',1],
  U1:['D5','U2',1], D2:['D1','D3',1], D3:['D2','D5',1],
  W2:['W1','W3',1], E2:['E1','E3',1]
};
assert.deepEqual(Object.keys(pairs).sort(),Object.values(world.specs).filter(s=>s.expanse&&!s.cache&&s.id!=='R2').map(s=>s.id).sort());
function isolate(r,k,open){
  const surfaces=r.surfaces.slice(),lip=r.floors[k];
  for(const [i,{left,right}] of r.openings[k].entries()){
    if(i===open)continue;
    // A moving platform connects two positions of the same node. Park it
    // below the plug so the graph cannot ride through the closed section.
    for(const [j,q] of surfaces.entries()){
      if(q.kind==='raft'&&q.x>=left&&q.x<right&&q.y>lip&&q.y+q.dy<=lip){
        surfaces[j]={...q,kind:'log'};
      }
    }
    surfaces.push({kind:'slab',x:left-world.cell*3,y:lip,width:right-left+world.cell*6,depth:world.cell*2});
  }
  return {...r,surfaces};
}
const ids=process.argv.length>2?process.argv.slice(2):Object.keys(pairs),failures=[];
for(const id of ids){
  const r=world.rooms[id],[from,to,k]=pairs[id];
  assert(r.openings[k].length>=2);
  const door=name=>r.paths.find(p=>p.to===name).spawn.index;
  for(const open of r.openings[k].keys()){
    const map=isolate(r,k,open);
    const paths=routes(map,id==='S2'?0:rank(id));
    const ok=paths[door(from)].has(door(to));
    if(!ok)failures.push([id,from,to,open]);
    console.log(id,from,to,r.openings[k][open].style,ok?'pass':'blocked');
  }
}
assert.deepEqual(failures,[]);
