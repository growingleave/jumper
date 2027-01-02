const Expedition=(()=>{
  const {rooms,point,skills,zones,validSpawn}=World;
  const $=id=>document.getElementById(id);
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const view=Paint.view;
  const storage='below-roots-v1';
  const s={id:'A1',skills:new Set(),seen:new Set(),dew:new Set(),ends:new Set(),
    cam:{x:0,y:0},t:0,pressTime:0,player:null,aim:false,target:null};
  let room, start, checkpoint, saved, transition, noticeTime=0, previousPrompt='',resetConfirm=false;
  const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ArrowUp:'use',
    KeyW:'use',KeyE:'use',Enter:'use',KeyS:'down',ArrowDown:'down',Space:'jump',KeyZ:'jump',
    KeyX:'sting',ShiftLeft:'dash',ShiftRight:'dash',KeyC:'focus',KeyV:'silk',KeyR:'retry'};
  const paused=()=>$('guide').open||$('atlas').open;
  const touch=matchMedia('(pointer:coarse),(max-width:750px)').matches;
  function notify(str,seconds=2.5){
    $('notice').textContent=str;noticeTime=seconds;
  }
  function snapshot(){
    return {id:s.id,skills:[...s.skills],seen:[...s.seen],dew:[...s.dew],ends:[...s.ends],changes:[...s.changes],start,checkpoint,version:5};
  }
  function save(){
    if(!saved)try{localStorage.setItem(storage,JSON.stringify(snapshot()))}catch{}
  }
  function restore(data){
    for(let k of ['seen','skills','dew','ends','changes'])s[k]=new Set(data?.[k]||[]);
    // Each older room had only one breakable wall. Rebind it after excavation.
    if(data&&data.version!==5)for(const key of [...s.changes]){
      const match=/^(\w+):broken\d+$/.exec(key);
      if(!match)continue;
      s.changes.delete(key);
      const r=rooms[match[1]],i=r?.surfaces.findIndex(q=>q.kind==='shell'||q.kind==='bark');
      if(i>=0)s.changes.add(Terrain.key(r,'broken',i));
    }
    if(!rooms[data?.id]||!data.start)enter('A1',point(rooms.A1,rooms.A1.start));
    else {
      const r=rooms[data.id];
      // A redesigned room can keep the same doorway at a new surface index.
      const door=r.paths.find(p=>p.spawn.x===data.start.x&&p.spawn.y===data.start.y);
      const entry=data.version===5&&validSpawn(r,data.start)?data.start:
        door?.spawn??(r.start?point(r,r.start):r.paths[0].spawn);
      const rest=r.sites.find(v=>v.kind==='rest'&&v.i===data.checkpoint);
      enter(data.id,entry,null,rest);
    }
  }
  function lootCount(){
    return [...s.changes].filter(key=>{
      const [id,mark]=key.split(':site');
      return mark!==undefined&&rooms[id]?.sites[mark]&&Terrain.loot(rooms[id].sites[mark]);
    }).length;
  }
  function hud(){
    $('zone').textContent=zones[room.zone][0];
    $('room').textContent=room.name;
    const found=lootCount();
    $('inventory').textContent=[s.dew.size?'♢ '+s.dew.size:'',found?'✧ '+found:''].filter(Boolean).join('　');
    $('resume').hidden=!saved;
    const tips=[['← →','이동'],['Space','길게 눌러 차지 점프'],['↑','상호작용']];
    for(let [key,k,name] of [['sting','X','찌르기'],['dash','Shift','대시'],['focus','C','집중'],['silk','V','실 발사']]){
      const active=s.skills.has(key);
      if(active)tips.push([k,name]);
      document.querySelector('[data-key="'+key+'"]').hidden=!active;
    }
    if(tips.length>5)tips[1][1]='점프';
    $('keys').innerHTML=tips.map(([k,t])=>'<span><kbd>'+k+'</kbd>'+t+'</span>').join('');
  }
  function enter(id,spawn,arrival,rest){
    s.target=null;s.aim=false;
    room=rooms[id];s.id=id;s.seen.add(id);s.pressTime=0;
    start={x:spawn.x,y:spawn.y,index:spawn.index};
    checkpoint=rest?.i;
    s.safe=rest||start;
    Terrain.load(s);Paint.prepare(room);hud();place(s.safe);
    if(!arrival)cancelInput();
    else {
      let a=s.player;
      if(arrival.side==='up'){
        a.x=arrival.x;a.y=98;a.floor=-1;a.vy=310;a.coyote=0;
      }else if(arrival.side==='down'){
        a.x=arrival.x;a.y=arrival.lip-105;a.floor=-1;a.vy=-214;
        a.dir=Math.sign(start.x-a.x);a.depart=.53;
      }else{
        a.dir=arrival.side==='left'?1:-1;
        a.x=arrival.x+61*a.dir;a.depart=.14;
      }
      camera(1);
    }
    save();
    notify(room.boss?room.boss+'의 터':'',1.65);prompt();
  }
  // Freeze only during the short exit fade. Carry held movement keys across.
  function cross(exit){
    if(transition)return;
    transition={exit,time:0,entered:false};
  }
  function fade(dt){
    if(!transition)return;
    const tr=transition;
    tr.time+=dt;
    if(!tr.entered&&tr.time>=.135){
      tr.entered=true;
      const next=rooms[tr.exit.to],arrival=next.paths.find(p=>p.to===s.id);
      if(tr.exit.need==='latch')s.skills.add('latch');
      enter(next.id,arrival.spawn,arrival);
    }
    $('curtain').style.opacity=tr.entered?Math.max(0,1-(tr.time-.135)/.185):tr.time/.135;
    if(tr.time>=.32)transition=null;
  }
  function camera(k){
    let a=s.player;
    // Keep ledges above and below in view. Centre the short tunnels.
    const follow=(value,span)=>span<=0?span/2:clamp(value,0,span);
    s.cam.x+=(follow(a.x-view.w/2,room.w-view.w)-s.cam.x)*k;
    s.cam.y+=(follow(a.y-view.h*.57,room.h-view.h)-s.cam.y)*k;
  }
  function nearby(){
    const a=s.player;
    function close(p){return Math.abs(p.x-a.x)<90&&Math.abs(p.y-a.y)<61}
    if(room.gift&&!s.skills.has(room.gift[0])){
      let loc=point(room,room.gift.slice(1));
      if(close(loc))return {...loc,gift:room.gift[0]};
    }
    if(room.exit){
      let loc=point(room,room.exit.slice(1));
      if(close(loc))return {...loc,exit:room.exit[0]};
    }
    for(const site of room.sites){
      if((Terrain.loot(site)||site.kind==='switch')&&Terrain.found(s,site))continue;
      if(Math.abs(site.x-a.x)<126&&Math.abs(site.y-a.y)<85)return {...site,site};
    }
    for(let i=0;i<room.buds.length;i++){
      let loc=point(room,room.buds[i]);
      if(close(loc)&&!Terrain.has(s,'bud',i))return {...loc,bud:i};
    }
  }
  const directions={left:'←',right:'→',up:'↑',down:'↓'};
  function prompt(){
    const a=s.player,d=nearby(),path=Terrain.passage(room,a),q=s.live.surfaces[a.floor];
    let hint='',x=a.x,y=a.y-94;
    const action=touch?'사용  ':'↑  ';
    if(d){
      if(d.gift)hint=action+skills[d.gift][1]+'의 흔적 · '+skills[d.gift][0];
      else if(d.exit)hint=action+d.exit+(s.ends.has(s.id)?'  ✓':'');
      else if(d.site){
        const v=d.site;
        const verb=Terrain.loot(v)?' 줍기':v.kind==='rest'?(checkpoint===v.i?'  ✓':' · 쉬기'):v.kind==='switch'?'':' · 살펴보기';
        hint=action+v.title+verb;
      }else hint=action+'꽃 피우기';
      x=d.x;y=d.y-(d.exit?190:123);
    }else if(path){
      if(Terrain.closed(s,path)){
        hint=path.need==='latch'?'건너편에서 잠긴 빗장':path.need==='light'?'앞이 너무 어두워…':skills[path.need][0]+' 필요';
      }else{
        const dest=rooms[path.to];
        hint=directions[path.side]+'  '+(room.zone===dest.zone?dest.name:zones[dest.zone][0]);
        if(path.side==='down')hint+='  ·  아래로 낙하';
      }
    }else if(Terrain.inVent(room,a)&&!a.lift&&a.y>room.vent.top+80){
      hint=action+'기류 타기';
    }else if(room.nut&&!Terrain.has(s,'weight')&&Math.abs(a.x-s.live.nut)<240&&Math.abs(a.y-room.seal[1])<135){
      hint='← 씨앗을 밀어 저울에 올리기';
    }else if(q?.kind==='cap'&&s.skills.has('sting'))hint=touch?'점프 후 찌르기':'점프 후 X  ·  버섯 반동';
    else if(q?.kind==='shell')hint=s.skills.has('sting')?'점프 후 '+(touch?'찌르기':'X')+'  ·  지층 깨기':'갈라진 바닥';
    else if(s.live.surfaces.some(v=>v.kind==='bark'&&!v.gone&&Math.abs(a.x-v.x-v.width/2)<245&&a.y<v.depth+60))hint=(touch?'대시':'Shift')+'  ·  껍질 돌파';
    else if(s.id==='D4'&&!s.skills.has('silk'))hint='높은 고리에 실을 걸 수 있을 것 같다';
    else if(room.buds.length&&!Terrain.active(s)&&room.surfaces.some(v=>v.kind==='bloom'&&Math.abs(a.x-v.x)<230&&Math.abs(v.y-a.y)<220)){
      hint='주변의 꽃망울을 피워 보자';
    }
    if(!hint){
      const hazard=s.live.hazards.find(h=>Hazards.inside(h,a,100)&&!h.torn);
      if(q?.kind==='root')hint='뿌리가 휘어지기 전에 점프';
      else if(hazard?.variant==='dash')hint='점프 후 공중 대시';
      else if(hazard?.kind==='web')hint='거미줄 · 점프나 대시로 찢기';
      else if(hazard?.kind==='sand')hint='흐르는 모래 · 뛰어 건너기';
      else if(hazard?.kind==='gust'&&hazard.warning)hint=hazard.variant>0?'돌풍  →':'←  돌풍';
    }
    if(!hint){
      const v=s.live.beasts.find(v=>Math.abs(v.x-a.x)<550&&Math.abs(v.y-a.y)<260);
      if(v)hint=v.name+'  ·  '+(v.kind==='jaw'?'사냥 관찰':v.warning?'움츠리는 중':v.strike?'위험':'건널 틈');
      const sign=room.sites.find(v=>v.kind==='sign'&&Math.abs(v.x-a.x)<365&&Math.abs(v.y-a.y)<105);
      if(sign)hint=sign.note;
    }
    if(hint!==previousPrompt){
      $('prompt').textContent=hint;previousPrompt=hint;
    }
    if(hint){
      $('prompt').style.left=clamp((x-s.cam.x)*100/view.w,15,85)+'%';
      $('prompt').style.top=clamp((y-s.cam.y)*100/view.h,21,85)+'%';
    }
  }
  function use(){
    const d=nearby(); if(!d)return motion.ride();
    if(d.gift){
      s.skills.add(d.gift);hud();save();
      notify('◆  '+skills[d.gift][0]+'   ·   '+skills[d.gift][2],4);
    }else if(d.exit){
      s.ends.add(s.id);save();
      notify(d.exit+'에 도달했어.  '+(s.ends.size===2?'두 관문을 모두 찾았어!':'여기까지가 하층의 끝이야.'),4);
    }else if(d.site){
      const v=d.site;
      if(v.kind==='rest'){
        checkpoint=v.i;s.safe=v;
      }
      motion.change(v.kind==='switch'?'switch':'site',v.kind==='switch'?'':v.i,v.x,v.y-64);
      if(Terrain.loot(v))notify('✧  '+v.title+'  ·  '+v.note,4);
      else if(v.kind==='rest')notify(v.title+'  ·  이 방에서 R을 누르면 여기로 돌아온다.',3);
      else if(v.title==='검은 숨결'&&s.skills.has('light'))notify('반딧불이 앞을 밝힌다. 위로 올라가자.');
      else notify(v.note,4);
      hud();save();
    }else if(d.bud!==undefined){
      motion.change('bud',d.bud,d.x,d.y-58);
      const count=room.buds.filter((_,i)=>Terrain.has(s,'bud',i)).length;
      notify(Terrain.active(s)?'꽃이 피어 다리가 자라났다.':'피어난 꽃   '+count+' / '+room.buds.length,1.9);
    }
  }
  const motion=createMovement(s,{notify,recenter:()=>camera(1),onChange:save,onCross:cross});
  const {place,step,cancelInput,up}=motion;
  function down(k){
    if(transition&&['use','retry'].includes(k))return;
    if(k==='use')use();
    else if(k==='retry'){s.safe=room.sites[checkpoint]||start;place(s.safe)}
    else motion.down(k);
  }
  function collect(){
    const a=s.player;
    if(room.dew&&!s.dew.has(s.id)){
      const loc=point(room,room.dew);
      if(Math.hypot(loc.x-a.x,loc.y-a.y)<42){
        s.dew.add(s.id);hud();save();notify('이슬을 모았어   ·   '+s.dew.size+' / '+Object.values(rooms).filter(r=>r.dew).length,1.4);
      }
    }
  }
  let last=0;
  function frame(time){
    if(!paused()){
      const dt=Math.min((time-last)/1000,.065),n=Math.max(1,Math.ceil(dt*120));
      fade(dt);
      for(let i=0;i<n&&!transition;i++)step(dt/n);
      if(noticeTime>0&&(noticeTime-=dt)<=0)notify('',0);
      collect();
      camera(1-Math.exp(-dt*12));
      prompt(); Paint.draw(ctx,s);
    }
    last=time;requestAnimationFrame(frame);
  }
  function inspect(id) {
    if(!saved)saved={...snapshot(),player:{...s.player,charge:0},safe:s.safe,live:s.live,pressTime:s.pressTime};
    s.skills=new Set([...Object.keys(skills),'latch']);
    s.changes=new Set();
    $('atlas').close();
    const dest=rooms[id]; enter(id,dest.start?point(dest,dest.start):dest.paths[0].spawn);
  }
  function stopInspect(){
    if(!saved||transition)return;
    const data=saved;saved=null;restore(data);
    s.player=data.player;s.live=data.live;s.safe=data.safe;s.pressTime=data.pressTime;camera(1);
    notify('원래 탐험으로 돌아왔어.',1.4);
  }
  function mapMode(detail){
    $('map-title').textContent=detail?room.id+'  '+room.name:'하층 지도';
    $('detail').textContent=detail?'전체 지도':'현재 방 확대';
    $('detail').setAttribute('aria-pressed',String(detail));
    $('chart').classList.toggle('local',detail);
    $('chart').innerHTML=detail?Atlas.chamber(s):Atlas.layout(s);
    $('stats').textContent=detail?room.shape+'  ·  '+(room.w/view.w).toFixed(1)+' × '+(room.h/view.h).toFixed(1)+' 화면':
      (saved?'답사 중   ·   ':'')+'방 '+s.seen.size+' / '+Object.keys(rooms).length+'　·　이슬 '+s.dew.size+'　·　발견 '+lootCount();
    $('inspect').textContent=detail?'현재 위치　·　✧ 보상　♧ 쉼터　◇ 장치　! 가상 적':'방을 선택해 답사하기　·　✧ 보상방';
    $('inspect').classList.toggle('position',detail);
    $('legend').innerHTML=detail?'<i>◆</i> 능력　<b>◆</b> 이슬　<em>▲</em> 가시밭':'<i>◆</i> 능력　<b>♢</b> 이슬　<em>◎</em> 보스 터';
    $('atlas').scrollLeft=0;
  }
  $('detail').onclick=()=>mapMode(!$('chart').classList.contains('local'));
  function showMap(){
    if(paused()||transition)return;
    cancelInput();
    mapMode(false);
    $('atlas').showModal();
  }
  $('map').onclick=showMap;
  $('resume').onclick=stopInspect;
  $('help').onclick=()=>{
    if(transition)return;
    cancelInput();resetConfirm=false;$('reset').textContent='처음부터';$('guide').showModal()
  };
  $('respawn').onclick=()=>{$('guide').close();place(start);s.safe=start;checkpoint=undefined;save()};
  $('reset').onclick=()=>{
    if(!resetConfirm){resetConfirm=true;$('reset').textContent='진행을 지우고 다시 시작';return}
    $('guide').close();saved=null;restore(null);
  };
  $('fullscreen').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{notify('이 창에서는 전체 화면이 지원되지 않아.')}
  };
  for(let el of document.querySelectorAll('.close'))el.onclick=()=>el.closest('dialog').close();
  for(let d of document.querySelectorAll('dialog'))d.onclick=e=>{
    const b=d.getBoundingClientRect();
    if(e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))d.close()
  };
  $('chart').onclick=e=>{let id=e.target.closest('[data-id]')?.dataset.id;if(id)inspect(id)};
  for(let k of ['pointerover','focusin'])$('chart').addEventListener(k,e=>{
    const r=rooms[e.target.closest('[data-id]')?.dataset.id];
    if(r)$('inspect').textContent=zones[r.zone][0]+'  /  '+r.name+'  ·  '+r.shape+'  ·  '+(Terrain.label(r).split(' · ')[0]||'답사하기');
  });
  // Mouse clicks leave focus on the game, so Space still jumps afterwards.
  document.querySelector('nav').onmousedown=e=>e.preventDefault();
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyM'){
      if(!e.repeat)$('atlas').open?$('atlas').close():showMap();
      return;
    }
    if(paused()){
      if(e.code==='Enter'&&e.target.dataset.id)inspect(e.target.dataset.id);
      return;
    }
    if(e.code==='Escape'){if(saved)stopInspect();else $('help').click();return}
    if(!keys[e.code]||e.metaKey||e.ctrlKey||e.altKey)return;
    const button=e.target.closest?.('nav button');
    if(button){
      if(e.code==='Enter'||e.code==='Space')return;
      button.blur();
    }
    e.preventDefault();if(!e.repeat)down(keys[e.code]);
  });
  window.addEventListener('keyup',e=>{if(keys[e.code])up(keys[e.code])});
  window.addEventListener('blur',cancelInput);
  for(let el of document.querySelectorAll('[data-key]')){
    el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);down(el.dataset.key)};
    el.onlostpointercapture=()=>up(el.dataset.key);
  }
  let data;
  try{data=JSON.parse(localStorage.getItem(storage))}catch{}
  restore(data); requestAnimationFrame(frame);
})();
