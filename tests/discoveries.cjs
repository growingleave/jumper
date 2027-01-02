// Exercise the new route choices with no DOM, clock or save file.
const assert=require('node:assert/strict');
const {world,make,terrain,order}=require('./climb.cjs');
function visit(r,loc,skills=order){
  const s={id:r.id,t:0,pressTime:0,skills:new Set(skills),safe:loc};
  terrain.load(s);
  const m=make(s);
  m.place(loc);
  const tick=n=>{for(let i=0;i<n;i++)m.step(1/120)};
  return {s,m,tick};
}
const all=Object.values(world.rooms);
let rewards=0,changes=0,animals=0;
for(const r of all){
  for(const site of r.sites){
    const {m,s,tick}=visit(r,site);
    tick(24);
    assert.equal(s.player.y,site.y,site.title+' has no footing');
    assert(!terrain.found(s,site));
    if(site.kind==='switch'){
      changes++;
      const works=s.live.surfaces.filter(q=>q.switchable);
      assert(works.length&&works.every(q=>q.gone));
      m.change('switch','',site.x,site.y);tick(120);
      assert(works.every(q=>!q.gone));
    }else m.change('site',site.i,site.x,site.y);
    if(terrain.loot(site))rewards++;
    terrain.load(s);
    assert(terrain.found(s,site));
    if(site.kind==='switch')assert(!s.live.surfaces.some(q=>q.switchable&&q.gone));
    assert.equal(s.skills.size,order.length);
  }
  for(const v of r.beasts){
    const index=r.surfaces.findIndex(q=>v.x>=q.x&&v.x<=q.x+q.width&&q.y===v.y);
    assert(index>=0,v.name+' missing ground');
    const {s,tick}=visit(r,{index,x:v.x,y:v.y});
    const original=s.player;
    s.safe=r.paths[0].spawn;
    tick(150);assert(s.live.beasts[0].warning);
    assert.equal(s.player,original);
    tick(130);assert(s.live.beasts[0].strike);
    if(v.kind==='jaw')assert.equal(s.player,original);
    else assert.notEqual(s.player,original);
    tick(125);assert(s.live.beasts[0].rest);
    animals++;
  }
}
assert.equal(changes,4);
assert.equal(animals,6);
assert(rewards>=17);
// Cross both long silk lines from bank to bank without respawning. The
// end rings give enough drift to walk off safely without a dash.
for(const id of ['D3','L1']){
  const r=world.rooms[id];
  const [k,a,b,,to=k]=world.specs[id].spans.find(p=>p[3]==='sky');
  for(const dir of [-1,1]){
    const x=(dir>0?a-1:b+1)*40,y=r.floors[dir>0?k:to];
    const index=r.surfaces.findIndex(q=>x>=q.x&&x<=q.x+q.width&&y===q.y);
    assert(index>=0,id+' missing bank');
    const {s,m,tick}=visit(r,{x,y,index});
    const p=s.player;
    m.down(dir>0?'right':'left');
    for(let j=1;j<Math.ceil((b-a)/14)+1;j++){
      const before=p.x;
      m.down('silk');m.up('silk');
      assert(p.rope&&dir*(p.rope[0]-before)>0,id+' wrong target at '+before);
      tick(62);
      assert(!p.rope&&dir*(p.x-before)>0,id+' blocked line');
    }
    tick(80);
    assert(p===s.player&&(dir>0?p.x>b*40:p.x<a*40)&&p.floor>=0,id+' missed bank at '+p.x+' '+p.y);
  }
}
console.log(rewards,'collectibles,',changes,'permanent shortcuts,',animals,'warnings and both silk crossings passed');
