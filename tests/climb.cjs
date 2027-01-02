// Simulate walking, charge jumps, drops, pogo bounces and silk with the game's
// own movement code. The result lists every surface reachable from each surface.
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const load=name=>readFileSync(resolve(__dirname,'../js/'+name+'.js'),'utf8');
const game=require('node:vm').runInThisContext(['hazards','expanses','world','terrain','movement','atlas'].map(load).join('\n')+
  '\n;({world:World,make:createMovement,atlas:Atlas,terrain:Terrain})');
const {world,make,terrain}=game;
const order=['sting','dash','focus','silk','light'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function routes(room,level,{weight=true,dash=false}={}){
  const previous=world.rooms[room.id];world.rooms[room.id]=room;
  const state={id:room.id,skills:new Set(order.slice(0,level)),t:0,pressTime:0};
  terrain.load(state);
  const {step,up,down,place,cancelInput,change}=make(state);
  if(weight&&room.nut)change('weight','',0,0);
  room.surfaces.forEach((q,i)=>{
    if(q.kind==='bark'&&level>=2||q.kind==='shell'&&level>=1)change('broken',i,0,0);
  });
  terrain.load(state);
  const S=room.surfaces,graph=S.map((_,i)=>new Set([i]));
  // One attempt: leave surface i at x, then steer towards goal after a delay.
  function attempt(i,x,mode,goal,delay,phase=0){
    state.pressTime=phase;state.live.falls={};state.live.nut=room.nut?.[weight?2:1];
    terrain.update(state,0);
    const live=state.live.surfaces[i];
    if(live.gone)return;
    state.safe={x,y:live.y,index:i};place(state.safe);cancelInput();
    const p=state.player;
    let hooked=0,side='';
    const steer=dir=>{if(dir===side)return;if(side)up(side);side=dir;if(dir)down(dir)};
    if(mode==='jump'||mode==='dash')down('jump');
    if(mode==='pogo'){down('jump');up('jump');step(1/120);down('sting');step(1/120)}
    if(mode==='drop')down('down');
    if(mode==='silk'){if(goal!==x)steer(goal<x?'left':'right');down('silk');up('silk');if(!p.rope){steer('');return}}
    let air=0;
    for(let t=0;t<420;t++){
      if(p.floor<0&&!p.rope)air++;
      if(p.rope)hooked=1;
      if(mode==='walk'||air>delay){
        const dx=goal-p.x;steer(Math.abs(dx)<5?'':dx<0?'left':'right');
      }else if(mode!=='silk'||p.rope)steer('');
      if(mode==='dash'&&air===45)down('dash');
      step(1/120);
      if(p!==state.player)break;
      if(p.floor>=0&&(p.floor!==i||air>3)){graph[i].add(p.floor);break}
      if(mode==='walk'&&!air&&Math.abs(goal-p.x)<5)break;
    }
    steer('');cancelInput();
  }
  S.forEach((q,i)=>{
    if(q.y<110||q.kind==='bark')return;
    const lo=q.x+11,hi=q.x+q.width-11,mid=(lo+hi)/2;
    const phases=q.kind==='raft'?[0,q.period/2]:[0];
    for(const phase of phases){
      const level0=q.y+(phase?q.dy:0);
      for(const dir of [-1,1])for(const len of [40,130,330])attempt(i,dir<0?lo:hi,'walk',(dir<0?q.x:q.x+q.width)+dir*len,0,phase);
      if(!['rock','slab','sand','shell'].includes(q.kind)){attempt(i,mid,'drop',mid,0,phase)}
      if(level&&q.kind==='cap')for(const [j,d] of S.entries()){
        if(d.y>=q.y||q.y-d.y>470)continue;
        const goal=clamp(mid,d.x+16,d.x+d.width-16);
        if(Math.abs(goal-mid)<600)for(const wait of [0,45,70])if(!graph[i].has(j))attempt(i,mid,'pogo',goal,wait);
      }
      S.forEach((d,j)=>{
        const rise=level0-d.y;
        if(i===j||d.y<110||d.kind==='bark'||rise>262||rise<-620)return;
        if(d.x-q.x-q.width>480+(dash?260:0)||q.x-d.x-d.width>480+(dash?260:0))return;
        const starts=new Set([-26,-75,-150].flatMap(o=>[d.x+o,d.x+d.width-o]).concat((d.x+d.width/2)).map(x=>clamp(x,lo,hi)));
        for(const x of starts)for(const wait of [0,24,46]){
          if(graph[i].has(j))return;
          const goal=clamp(x,d.x+Math.min(26,d.width/2),d.x+d.width-Math.min(26,d.width/2));
          attempt(i,x,'jump',goal,wait,phase);
          if(dash)attempt(i,x,'dash',goal,wait,phase);
        }
      });
    }
    if(level>=4)for(const [ax,ay] of room.anchors){
      if(Math.abs(ay-q.y)>700)continue;
      for(const x of new Set([lo,mid,hi,clamp(ax-90,lo,hi),clamp(ax+90,lo,hi),clamp(ax,lo,hi)])){
        if(Math.hypot(ax-x,ay-q.y)>700)continue;
        for(const o of [0,-130,130,-330,330])attempt(i,x,'silk',ax+o,0);
      }
    }
  });
  const n=S.length;
  // A merged stone can start directly under a bed. Aim past the far
  // bank as well as at the stone's nearest edge.
  for(const h of room.hazards.filter(h=>h.kind==='thorn'&&!h.variant)){
    for(const d of [-1,1]){
      const x=d===1?h.x-60:h.x+h.w+60;
      const i=S.findIndex(q=>q.y===h.y&&x>=q.x&&x<=q.x+q.width);
      if(i>=0)attempt(i,x,'jump',x+d*(h.w+120),0);
    }
  }
  // Transitive closure, one breadth-first walk per surface.
  const full=graph.map((_,i)=>{const seen=new Set([i]);for(const a of seen)for(const b of graph[a])seen.add(b);return seen});
  world.rooms[room.id]=previous;
  return full;
}
function required(r,{floors=true}={}){
  const list=r.paths.map(d=>d.spawn.index);
  for(const m of r.buds)list.push(m[0]);
  for(const v of r.sites)if(v.kind!=='relic')list.push(v.index);
  if(r.gift)list.push(r.gift[1]);
  if(r.exit)list.push(r.exit[1]);
  if(r.dew)list.push(r.dew[0]);
  if(r.start)list.push(r.start[0]);
  // Every broad floor must lead somewhere, not only the marked places.
  if(floors)r.surfaces.forEach((q,i)=>{
    // Ground completely covered by thorns is not a landing.
    if(r.hazards.some(h=>h.kind==='thorn'&&h.y===q.y&&q.x>=h.x&&q.x+q.width<=h.x+h.w))return;
    if(['rock','slab','sand'].includes(q.kind)&&q.width>=200&&q.y>=200)list.push(i);
  });
  return [...new Set(list)];
}
const ranks={A:0,B:0,S:0,F:1,L:2,R:2,D:3,U:3,W:5,E:4};
const late={B4:1,S1:1,S2:1,S5:1,F5:2,L4:3,U2:4,U3:4,U4:4,D4:4,D6:4};
const rank=id=>late[id]??ranks[id[0]];
const door=(r,to)=>r.paths.find(p=>p.to===to).spawn.index;
const both=(g,a,b)=>g[a].has(b)&&g[b].has(a);
// Return every broken promise of one room.
function check(r){
  const bad=[],g=routes(r,rank(r.id)),need=required(r);
  for(const i of need){
    const lost=need.filter(k=>!g[i].has(k));
    if(lost.length)bad.push([r.id,i,lost]);
  }
  if(bad.length)return bad;
  const fail=text=>bad.push([r.id,text]);
  if(r.id==='S2'&&!both(routes(r,0),door(r,'B3'),door(r,'S3')))fail('no way up before the sting');
  if(r.id==='S2'&&routes(r,0)[door(r,'B3')].has(door(r,'S1')))fail('drain open before the sting');
  if(r.id==='B4'){
    const h=routes(r,0);
    if(!both(h,door(r,'B3'),door(r,'B5')))fail('hub closed');
    if(h[door(r,'B5')].has(door(r,'F1')))fail('gate reachable without a bounce');
  }
  if(r.id==='B3'){
    const h=routes(r,0,{weight:false});
    // The seal hangs across one long floor, so push against it directly.
    const s={id:'B3',skills:new Set(order),t:0,pressTime:0},old=world.rooms.B3;
    world.rooms.B3=r;terrain.load(s);
    for(const lift of [0,60,150,250]){
      s.safe={x:r.seal[0]+90,y:r.seal[1],index:r.nut[0]};
      const m=make(s);m.place(s.safe);s.player.y-=lift;m.down('left');m.down('jump');
      for(let i=0;i<240;i++){if(i===45)m.down('dash');m.step(1/120)}
      if(s.player.x<r.seal[0])fail('seal can be passed');
      m.cancelInput();
    }
    world.rooms.B3=old;
    if(!h[door(r,'B2')].has(r.nut[0]))fail('seed out of reach');
  }
  if(r.id==='D4'&&routes(r,3,{dash:true})[door(r,'D3')].has(r.gift[1]))fail('firefly reachable without silk');
  if(r.id==='U2'&&!routes(r,3)[door(r,'U1')].has(r.gift[1]))fail('silk out of reach');
  if(r.id==='F5'&&!routes(r,1)[door(r,'F4')].has(r.gift[1]))fail('dash out of reach');
  return bad;
}
module.exports={...game,routes,required,check,order,rank};
