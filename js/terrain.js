// Persistent changes belong to the expedition, temporary motion to one visit.
const Terrain=(()=>{
  const key=(r,kind,i='')=>r.id+':'+kind+i;
  const has=(s,kind,i='')=>s.changes.has(key(World.rooms[s.id],kind,i));
  function active(s) {
    const r=World.rooms[s.id];
    return r.buds.every((_,i)=>has(s,'bud',i));
  }
  function closed(s,p) {
    if(p.need==='latch'&&s.id==='L2')return false;
    return !!p.need&&!s.skills.has(p.need);
  }
  function load(s){
    const r=World.rooms[s.id];
    s.changes??=new Set();
    s.live={nut:r.nut?.[has(s,'weight')?2:1],falls:{},opening:active(s)?1:0,
      hazards:r.hazards.map(h=>({...h})),
      surfaces:r.surfaces.map(q=>({...q,prevX:q.x,prevY:q.y})),bursts:[]};
    update(s,0);
  }
  function update(s,dt){
    const r=World.rooms[s.id],live=s.live;
    if(active(s))live.opening=Math.min(1,live.opening+dt*1.55);
    for(let i=0;i<live.surfaces.length;i++){
      const q=live.surfaces[i];
      switch(q.kind){
        case 'root': {
          q.prevY=q.y;
          // The tip bows under load. Focus gives more time to jump off.
          const load=s.player?.floor===i,elapsed=dt*(s.slow?.16:1);
          q.load=load?(q.load||0)+elapsed:0;
          const sag=load?Math.min(136,50+q.load*40):0;
          q.y+=(r.surfaces[i].y+sag-q.y)*(1-Math.exp(-elapsed*5));
          break;
        }
        case 'raft': {
          q.prevX=q.x;q.prevY=q.y;
          const ratio=.5-.5*Math.cos(s.pressTime*Math.PI*2/q.period);
          q.x=r.surfaces[i].x+q.dx*ratio;q.y=r.surfaces[i].y+q.dy*ratio;
          break;
        }
        case 'fall': {
          const start=live.falls[i],age=s.pressTime-start;
          if(age>3.25)delete live.falls[i];
          q.gone=age>.66&&age<=3.25;
          q.shake=age<.66?Math.sin(age*60)*4:0;
          break;
        }
        case 'shell':case 'bark':q.gone=has(s,'broken',i);break;
        case 'bloom':q.gone=live.opening<.75;break;
        case 'glow':q.gone=!s.skills.has('light');break;
      }
    }
    Hazards.update(s,dt);
    while(live.bursts.length&&s.t-live.bursts[0].t>1)live.bursts.shift();
  }
  function passage(r,a){
    return r.paths.find(p=>{
      if(p.side==='down')return Math.abs(a.x-p.x)<180&&a.y>=p.lip-133;
      if(p.side==='up')return Math.abs(a.x-p.x)<160&&a.y<255;
      return Math.abs(a.x-p.x)<228&&a.y<=p.y+20&&a.y>p.y-305;
    });
  }
  function inVent(r,a){
    const v=r.vent;
    return v&&Math.abs(a.x-v.x)<108&&a.y<=v.y+1&&a.y>v.top;
  }
  function label(r){
    const result=[...new Set(r.hazards.map(h=>Hazards.names[h.kind]))];
    const any=kind=>r.surfaces.some(q=>q.kind===kind);
    if(r.vent)result.push('상승 기류');
    if(r.buds.length)result.push('꽃다리');
    if(r.nut)result.push('씨앗 저울');
    if(any('shell'))result.push('깨지는 지층');
    if(any('bark'))result.push('갈라진 껍질');
    if(any('raft'))result.push('움직이는 꼬투리');
    if(any('cap'))result.push('버섯 반동');
    if(any('glow'))result.push('빛나는 광맥');
    if(any('root'))result.push(Hazards.names.root);
    if(any('fall'))result.push('부서지는 가지');
    if(r.presses.length)result.push('압착 뿌리');
    if(r.anchors.length)result.push('실 고리');
    result.push(r.floors.length+'층 구조');
    return result.join(' · ');
  }
  return {load,update,has,key,active,closed,passage,inVent,label};
})();
