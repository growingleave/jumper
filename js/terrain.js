// Persistent changes belong to the expedition, temporary motion to one visit.
const Terrain=(()=>{
  const key=(r,kind,i='')=>r.id+':'+kind+i;
  const has=(s,kind,i='')=>s.changes.has(key(World.rooms[s.id],kind,i));
  function active(s) {
    const r=World.rooms[s.id];
    return (!r.sites.some(v=>v.kind==='switch')||has(s,'switch'))&&r.buds.every((_,i)=>has(s,'bud',i));
  }
  function closed(s,p) {
    if(p.need==='latch'&&s.id==='L2')return false;
    return !!p.need&&!s.skills.has(p.need);
  }
  function load(s){
    const r=World.rooms[s.id];
    s.changes??=new Set();
    s.live={nut:r.nut?.[has(s,'weight')?2:1],falls:{},opening:active(s)?1:0,
      beasts:r.beasts.map(v=>({...v})),
      hazards:r.hazards.map(h=>({...h})),
      surfaces:r.surfaces.map(q=>({...q,prevX:q.x,prevY:q.y})),bursts:[]};
    // A dash moves at most 11 px per physics tick. Pad each bin for
    // movement and the player's radius, preserving collision order.
    const bins=Array.from({length:Math.ceil(r.w/320)},()=>[]);
    const changing=[];
    for(const [i,q] of r.surfaces.entries()){
      if(['raft','fall','root','shell','bark','bloom','glow'].includes(q.kind))changing.push(i);
      const lo=Math.max(0,Math.floor((q.x-40)/320)),hi=Math.floor((q.x+q.width+40)/320);
      for(let j=lo;j<=hi&&j<bins.length;j++)bins[j].push(i);
    }
    Object.assign(s.live,{bins,changing});
    update(s,0);
  }
  function update(s,dt){
    const r=World.rooms[s.id],live=s.live;
    if(active(s))live.opening=Math.min(1,live.opening+dt*1.55);
    for(const i of live.changing){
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
          q.gone=q.switchable&&!active(s);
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
    // Preview a footprint and a repeating opening, without an HP system.
    for(const v of live.beasts){
      const phase=s.pressTime%5;
      v.warning=phase>=1&&phase<2.2;
      v.strike=phase>=2.2&&phase<2.8;
      v.windup=v.warning?(phase-1)/1.2:0;
      v.extension=v.strike?Math.min(1,(phase-2.2)*10,(2.8-phase)*8):0;
      v.rest=phase>=2.8;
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
    if(r.cache)result.push('보상방');
    if(r.sites.some(v=>v.kind==='switch'))result.push('지름길 개방');
    if(r.beasts.length)result.push('가상 적');
    result.push(r.floors.length+'층 구조');
    return result.join(' · ');
  }
  const loot=v=>['token','cache','relic'].includes(v.kind);
  const found=(s,v)=>has(s,v.kind==='switch'?'switch':'site',v.kind==='switch'?'':v.i);
  const nearBeast=(v,a,margin=0)=>v.kind!=='jaw'&&Math.abs(a.x-v.x)<124+margin&&a.y<=v.y+4&&a.y>v.y-138;
  return {loot,found,nearBeast,load,update,has,key,active,closed,passage,inVent,label};
})();
