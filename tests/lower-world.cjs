// Run with node tests/lower-world.cjs. No browser or package install required.
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const {world,atlas,order}=require('./climb.cjs');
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

// Check the excavated space, not only the map outline.
const shaped=all.filter(r=>r.bands.some(([x,,right])=>x>0||right<r.w));
assert(shaped.length>=30);
assert.deepEqual(all.filter(r=>r.floors.length===1).map(r=>r.id).sort(),['L3','R4','U4']);
assert.equal(all.filter(r=>r.vent).length,4);
const solid=q=>['rock','slab','sand'].includes(q.kind);
for(const r of all){
  const spec=world.specs[r.id],C=world.cell;
  for(const [k,y] of r.floors.entries()){
    const [l,t,h,b]=r.bands[k];
    assert(t<y&&y<b);
    const width=r.surfaces.filter(q=>solid(q)&&Math.abs(q.y-y)<=120).reduce((n,q)=>n+q.width,0);
    assert(width>=(h-l)*.34,r.id+' has no broad floor at '+y);
    if(!spec.bands)continue;
    const row=(y/C-3)*r.cols;
    assert(r.cells.slice(row,row+l/C).every(Boolean)&&r.cells.slice(row+h/C,row+r.cols).every(Boolean),r.id+' wall breached');
    if(!k)continue;
    // A solid partition with a single opening forces a turn inside this room.
    const mid=spec.throats[k-1],half=spec.wind===k?11:8;
    const cut=(y/C+1)*r.cols;
    for(let i=0;i<r.cols;i++)assert.equal(r.cells[cut+i],Number(i<mid-half||i>=mid+half),r.id+' partition '+k);
    if(k>1)assert(Math.abs(mid-spec.throats[k-2])>=18,r.id+' straight shaft');
  }
  for(const p of r.paths){
    const [l,,right]=r.bands[p.k];
    assert(l<=p.x&&p.x<=right,r.id+' disconnected entrance');
  }
}
assert(readFileSync(resolve(__dirname,'../docs/metroidvania/lower-rooms.svg'),'utf8')===atlas.layout(),'run tools/export-lower.cjs');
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
