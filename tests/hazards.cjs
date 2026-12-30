// Exercise each marked stretch in the live physics, including both banks of
// every thorn bed. The general climbing test treats a broad floor as one node.
const assert=require('node:assert/strict');
const {world,terrain,make}=require('./climb.cjs');
const all=Object.values(world.rooms);
function visit(r,x,y){
  const index=r.surfaces.findIndex(q=>q.y===y&&x>=q.x&&x<=q.x+q.width);
  assert(index>=0,r.id+' missing floor near '+x);
  const s={id:r.id,t:0,pressTime:0,skills:new Set(Object.keys(world.skills)),safe:{x,y,index}};
  terrain.load(s);
  const m=make(s);
  m.place(s.safe);
  const run=n=>{for(let j=0;j<n;j++)m.step(1/120)};
  return {s,m,run};
}
function cross(r,h,dir){
  const left=h.x,right=h.x+h.w;
  const start=dir>0?left-60:right+60,end=dir>0?right+60:left-60;
  const {s,m,run}=visit(r,start,h.y),a=s.player;
  const footholds=r.surfaces.filter(q=>['root','cap'].includes(q.kind)&&q.x>=left&&q.x+q.width<=right&&Math.abs(q.y-h.y)<160)
    .map(q=>q.x+q.width/2).sort((a,b)=>dir*(a-b));
  assert.equal(footholds.length,h.variant==='root'?2:h.variant==='cap'?1:0);
  const key=dir>0?'right':'left';
  for(const x of [...footholds,end]){
    m.down('jump');run(41);m.up('jump');m.down(key);
    for(let i=0;i<180&&a.floor<0;i++){
      if(h.variant==='dash'&&i===52)m.down('dash');
      if((x-a.x)*dir<3)m.up(key);
      run(1);
      assert(s.player===a,r.id+' hit going '+dir+' at '+a.x);
    }
    m.up(key);
    assert(a.floor>=0&&Math.abs(a.x-x)<12,r.id+' missed '+x+' at '+a.x);
  }
  const before=s.player;
  m.down(dir>0?'left':'right');run(32);
  assert.notEqual(s.player,before,r.id+' should hit thorns');
  const restored=s.player;
  run(180);
  assert(s.player===restored&&Math.abs(restored.x-(left+right)/2)>h.w/2,r.id+' unsafe retry');
}
let crossings=0;
const counts={};
for(const r of all)for(const [i,h] of r.hazards.entries()){
  counts[h.kind]=(counts[h.kind]||0)+1;
  const {x,y,w}=h,mid=x+w/2;
  for(let col=x/40;col<(x+w)/40;col++){
    const at=y/40*r.cols+col;
    assert(r.cells[at]&&!r.cells[at-r.cols],r.id+' uneven bed');
  }
  for(const loc of [...r.paths.map(p=>p.spawn),r.gift&&world.point(r,r.gift.slice(1)),r.dew&&world.point(r,r.dew)].filter(Boolean)){
    assert(loc.x<x-64||loc.x>x+w+64||loc.y<=h.top||loc.y>y+10,r.id+' overlaps an entry or pickup');
  }
  if(h.kind==='thorn'){
    for(const dir of [-1,1]){cross(r,h,dir);crossings++}
    if(h.variant==='root'){
      const q=r.surfaces.find(q=>q.kind==='root');
      const {s,run,m}=visit(r,q.x+70,q.y),index=s.player.floor;
      s.safe=r.paths[0].spawn;
      run(60);assert(s.player.y>q.y+30);
      m.down('jump');run(15);m.up('jump');run(60);
      assert(s.live.surfaces[index].y<q.y+15);
      const idle=visit(r,q.x+70,q.y),before=idle.s.player;
      idle.s.safe=r.paths[0].spawn;
      idle.run(300);
      assert(idle.s.player!==before,r.id+' loaded root should reach thorns');
    }
    continue;
  }
  const {s,m,run}=visit(r,mid,y),a=s.player,v=s.live.hazards[i];
  if(h.kind==='sand'){
    run(60);assert((a.x-mid)*h.variant>70);
    m.down('jump');run(50);assert(a.y<y&&a.vx===0);
  }else if(h.kind==='web'){
    m.down('right');run(10);assert(a.vx<150);
    m.down('jump');m.up('jump');run(2);assert(v.torn&&a.vx>400);
  }else if(h.kind==='gust'){
    run(210);assert(v.warning&&a.x===mid);
    run(130);assert((a.x-mid)*h.variant>120);
  }else{
    // Run through during a clear interval. A stalactite is triggered by
    // proximity, so this also verifies the escape time after it shakes.
    for(const dir of [-1,1]){
      const from=dir===1?x-75:x+w+75;
      const pass=visit(r,from,y),player=pass.s.player;
      pass.m.down(dir===1?'right':'left');
      pass.run(73);
      assert(pass.s.player===player&&(player.x-mid)*dir>w/2,r.id+' blocked crossing');
    }
    s.safe=r.paths[0].spawn;
    let warned=0;
    for(let n=0;n<720&&s.player===a;n++){run(1);if(v.warning)warned++}
    assert(warned>=60&&s.player!==a,r.id+' missing warning or impact');
    const restored=s.player;
    run(720);assert(s.player===restored,r.id+' repeated hit');
  }
}
assert.equal(Object.keys(counts).length,7);
assert(counts.thorn===11&&all.filter(r=>!r.hazards.length).length>=20);
console.log(crossings,'thorn crossings, root recovery, warnings, impacts, safe retries, webs, sand and gusts passed');
