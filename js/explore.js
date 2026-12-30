const Expedition=(()=>{
  const {rooms,point,skills,zones}=World;
  const $=id=>document.getElementById(id);
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const storage='below-roots-v1';
  const s={id:'A1',skills:new Set(),seen:new Set(),dew:new Set(),ends:new Set(),
    cam:{x:0,y:0},t:0,pressTime:0,player:null,aim:false,target:null};
  let room, start, saved, noticeTime=0, previousPrompt='',resetConfirm=false;
  const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ArrowUp:'use',
    KeyW:'use',KeyE:'use',Enter:'use',KeyS:'down',ArrowDown:'down',Space:'jump',KeyZ:'jump',
    KeyX:'sting',ShiftLeft:'dash',ShiftRight:'dash',KeyC:'focus',KeyV:'silk',KeyR:'retry'};
  const paused=()=>$('guide').open||$('atlas').open;
  const touch=matchMedia('(pointer:coarse),(max-width:750px)').matches;
  function notify(str,seconds=2.5){
    $('notice').textContent=str;noticeTime=seconds;
  }
  function snapshot(){
    return {id:s.id,skills:[...s.skills],seen:[...s.seen],dew:[...s.dew],ends:[...s.ends],start};
  }
  function save(){
    if(!saved)try{localStorage.setItem(storage,JSON.stringify(snapshot()))}catch{}
  }
  function restore(data){
    for(let k of ['seen','skills','dew','ends'])s[k]=new Set(data?.[k]||[]);
    if(!rooms[data?.id]||!data.start)enter('A1',point(rooms.A1,rooms.A1.start));
    else enter(data.id,data.start);
  }
  function hud(){
    $('zone').textContent=zones[room.zone][0];
    $('room').textContent=room.name;
    $('inventory').textContent=s.dew.size?'♢ '+s.dew.size:'';
    $('resume').hidden=!saved;
    const tips=[['← →','이동'],['Space','길게 눌러 차지 점프'],['↑','문 통과']];
    for(let [key,k,name] of [['sting','X','찌르기'],['dash','Shift','대시'],['focus','C','집중'],['silk','V','실 발사']]){
      const active=s.skills.has(key);
      if(active)tips.push([k,name]);
      document.querySelector('[data-key="'+key+'"]').hidden=!active;
    }
    if(tips.length>5)tips[1][1]='점프';
    $('keys').innerHTML=tips.map(([k,t])=>'<span><kbd>'+k+'</kbd>'+t+'</span>').join('');
  }
  function enter(id,spawn){
    s.target=null;
    room=rooms[id];s.id=id;s.seen.add(id);s.pressTime=0;
    start={x:spawn.x,y:spawn.y,index:spawn.index};
    s.safe=start;
    Paint.prepare(room,s.skills);hud();place(start);cancelInput();save();
    notify(saved?'답사 중  ·  '+room.name+(room.boss?'  /  '+room.boss+'의 터':''):room.boss?room.boss+'의 터':'',1.65);
    prompt();
  }
  function camera(k){
    let a=s.player;
    // Leave space above the hero to plan the next jump in a shaft.
    s.cam.x=Math.round(s.cam.x+(clamp(a.x-640,0,room.w-1280)-s.cam.x)*k);
    s.cam.y=Math.round(s.cam.y+(clamp(a.y-460,0,room.h-720)-s.cam.y)*k);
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
    return room.doors.find(close);
  }
  function locked(d){
    return d.need&&!s.skills.has(d.need)&&!(d.need==='latch'&&s.id==='L2');
  }
  function prompt(){
    const a=s.player, d=nearby();let hint='',x,y;
    if(d){
      const key=touch?'입장  ':'↑  ';
      if(d.gift)hint=key+skills[d.gift][1]+'의 흔적 · '+skills[d.gift][0];
      else if(d.exit)hint=key+d.exit+(s.ends.has(s.id)?'  ✓':'');
      else if(locked(d)){
        hint=d.need==='latch'?'건너편에서 잠긴 빗장':d.need==='light'?'앞이 너무 어두워…':skills[d.need][0]+' 필요';
      }else {
        const dest=rooms[d.to];
        const name=dest.zone!==room.zone?zones[dest.zone][0]:dest.name;
        hint=key+(d.need==='latch'&&!s.skills.has('latch')?'빗장 열기 · ':'')+name;
      }
      x=d.x;y=d.y-(d.gift?106:187);
    }else if(a.floor>=0&&room.surfaces[a.floor].kind==='cap'&&s.skills.has('sting')){
      hint=touch?'점프 후 찌르기':'점프 후 X  ·  버섯 반동';x=a.x;y=a.y-87;
    }else if(s.id==='D4'&&!s.skills.has('silk')){
      hint='높은 고리에 실을 걸 수 있을 것 같다';x=485;y=131;
    }
    if(hint!==previousPrompt){
      $('prompt').textContent=hint;previousPrompt=hint;
    }
    if(hint){
      $('prompt').style.left=clamp((x-s.cam.x)/12.8,15,85)+'%';
      $('prompt').style.top=clamp((y-s.cam.y)/7.2,21,85)+'%';
    }
  }
  function use(){
    const d=nearby(); if(!d)return;
    if(d.gift){
      s.skills.add(d.gift);Paint.prepare(room,s.skills);hud();save();
      notify('◆  '+skills[d.gift][0]+'   ·   '+skills[d.gift][2],4);
    }else if(d.exit){
      s.ends.add(s.id);save();
      notify(d.exit+'에 도달했어.  '+(s.ends.size===2?'두 관문을 모두 찾았어!':'여기까지가 하층의 끝이야.'),4);
    }else if(!locked(d)){
      if(d.need==='latch')s.skills.add('latch');
      enter(d.to,rooms[d.to].doors.find(e=>e.to===s.id));
    }else if(d.need==='light')notify('빛을 품은 곤충이 왼쪽 높은 발판에 있다.',3);
    else if(d.need==='latch')notify('뿌리공동 하부에서 열 수 있다.');
    else notify(skills[d.need][0]+' 능력을 먼저 찾아야 해.');
  }
  const motion=createMovement(s,{notify,recenter:()=>camera(1)});
  const {place,step,cancelInput,up}=motion;
  function down(k){
    if(k==='use')use();
    else if(k==='retry'){s.safe=start;place(start)}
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
      for(let i=0;i<n;i++)step(dt/n);
      if(noticeTime>0&&(noticeTime-=dt)<=0)notify('',0);
      collect();
      camera(1-Math.exp(-dt*12));
      prompt(); Paint.draw(ctx,s);
    }
    last=time;requestAnimationFrame(frame);
  }
  function inspect(id) {
    if(!saved)saved={...snapshot(),player:{...s.player,charge:0},safe:s.safe,pressTime:s.pressTime};
    s.skills=new Set([...Object.keys(skills),'latch']);
    $('atlas').close();
    const dest=rooms[id]; enter(id,dest.start?point(dest,dest.start):dest.doors[0]);
  }
  function stopInspect(){
    if(!saved)return;
    const data=saved;saved=null;restore(data);
    s.player=data.player;s.safe=data.safe;s.pressTime=data.pressTime;camera(1);
    notify('원래 탐험으로 돌아왔어.',1.4);
  }
  function showMap(){
    if(paused())return;
    cancelInput();
    $('stats').textContent=(saved?'답사 중   ·   ':'')+'방 '+s.seen.size+' / '+Object.keys(rooms).length+'　·　이슬 '+s.dew.size;
    $('chart').innerHTML=Atlas.layout(s);
    $('inspect').textContent='방을 선택해 답사하기';
    $('atlas').showModal();
  }
  $('map').onclick=showMap;
  $('resume').onclick=stopInspect;
  $('help').onclick=()=>{
    cancelInput();resetConfirm=false;$('reset').textContent='처음부터';$('guide').showModal()
  };
  $('respawn').onclick=()=>{$('guide').close();place(start);s.safe=start};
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
    if(r)$('inspect').textContent=zones[r.zone][0]+'  /  '+r.name+'  ·  답사하기';
  });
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
