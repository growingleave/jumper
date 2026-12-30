function pressHeight(time,phase) {
    const v=(time+phase)%2.8;
    return v<1.78?272 : v<1.94?272*(1.94-v)/.16 : v<2.27?0 : 272*(v-2.27)/.53;
  }

function createMovement(s, {notify=()=>{},recenter=()=>{}}={}) {
  const held=new Set();
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const pressed=k=>held.has(k);
  const horizontal=()=>Number(pressed('right'))-Number(pressed('left'));
  function place(loc){
    const room=World.rooms[s.id];
    s.player={x:loc.x,y:loc.y,vx:0,vy:0,floor:loc.index,dir:loc.x<room.w/2?1:-1,charge:0,
      dash:0,canDash:true,sting:false,rope:null,coyote:.1,drop:-1,buffer:0};
    s.aim=false;recenter();
  }
  function aim(){
    const room=World.rooms[s.id];
    const a=s.player, dir=horizontal();
    const candidates=room.anchors.map(anchor=>{
      const [x,y]=anchor, dx=x-a.x,dy=y-a.y+20;
      const len=Math.hypot(dx,dy);
      const score=len+(dir&&dx*dir<-35?710:0)+(dy>0?80:0)+(a.lastHook===anchor&&len<200?800:0);
      return {anchor,len,score};
    }).filter(item=>item.len<=705).sort((a,b)=>a.score-b.score);
    return candidates[0]?.anchor;
  }
  function down(k){
    const room=World.rooms[s.id];
    if(pressed(k))return;
    held.add(k);
    const a=s.player;
    if(k==='jump'&&!a.rope){
      if(a.floor>=0||a.coyote>0)a.charge=.001;
      else a.buffer=.12;
    }
    if(k==='down'&&a.floor>=0&&room.surfaces[a.floor].kind!=='rock'){
      a.drop=a.floor;a.floor=-1;a.coyote=0;a.vy=100;a.charge=0;
    }
    if(k==='dash'&&s.skills.has('dash')&&a.canDash&&!a.rope){
      a.dir=horizontal()||a.dir;a.dash=.19;a.canDash=false;a.sting=false;
      a.vy=0;a.charge=0;a.coyote=0;
    }
    if(k==='sting'&&s.skills.has('sting')&&a.floor<0&&!a.rope){
      a.dash=0;a.sting=true;a.vy=1080;
    }
    if(k==='silk'&&s.skills.has('silk')&&!a.rope){
      s.aim=true;s.target=aim();
      if(!s.target)notify('실이 닿는 고리가 없다.',1.4);
    }
  }
  function up(k){
    held.delete(k);let a=s.player;
    if(k==='jump'&&a.charge>0)jump(a);
    if(k==='silk'&&s.aim){
      s.target=aim();
      if(s.target){a.rope=s.target;a.floor=-1;a.dash=0;a.sting=false;a.charge=0;a.coyote=0}
      s.aim=false;
    }
  }
  function jump(a){
    a.vy=-680-310*Math.min(a.charge/.34,1);
    a.floor=-1;a.coyote=0;a.charge=0;a.buffer=0;a.drop=-1;
  }
  function move(dt){
    const room=World.rooms[s.id];
    let a=s.player,dir=horizontal();
    if(a.rope){
      const [x,y]=a.rope, dx=x-a.x,dy=y-a.y,dist=Math.hypot(dx,dy),mult=1350*dt;
      if(dist<=mult){
        a.x=x;a.y=y;a.lastHook=a.rope;a.rope=null;a.vy=-178;a.canDash=true;a.drop=-1;
      }else{a.x+=dx/dist*mult;a.y+=dy/dist*mult}
      return;
    }
    if(a.buffer>0){
      a.buffer-=dt;
      if(a.floor>=0){a.charge=.001;a.buffer=0;if(!pressed('jump'))jump(a)}
    }
    if(a.charge>0){
      a.charge+=dt;
      if(a.charge>=.34||!pressed('jump'))jump(a);
    }
    if(dir&&!a.dash)a.dir=dir;
    a.vx=a.dash?a.dir*1310:dir*414;
    const prevX=a.x;
    a.x=clamp(a.x+a.vx*dt,20,room.w-20);
    // Earth has solid sides. Suspended branches can be crossed from below.
    for(const q of room.surfaces){
      if(q.kind!=='rock'||a.y<=q.y+.5)continue;
      if(prevX<=q.x-9&&a.x>q.x-9)a.x=q.x-9;
      if(prevX>=q.x+q.width+9&&a.x<q.x+q.width+9)a.x=q.x+q.width+9;
    }
    if(a.dash)a.dash=Math.max(0,a.dash-dt);
    else a.vy=Math.min(1350,a.vy+1920*dt);
    const prevY=a.y;
    a.y+=a.vy*dt;
    let floor=-1;
    if(a.vy>=0){
      for(let i=0;i<room.surfaces.length;i++){
        let q=room.surfaces[i];
        if(i===a.drop||a.x<q.x-9||a.x>q.x+q.width+9||prevY>q.y+.01||a.y<q.y)continue;
        floor=i;a.y=q.y;
      }
    }
    if(floor>=0){
      let q=room.surfaces[floor];
      a.vy=0;a.canDash=!a.dash;a.drop=-1;a.lastHook=null;
      if(a.sting&&q.kind==='cap'){
        a.vy=-1310;floor=-1;a.coyote=0;
      }else {
        a.coyote=.102;
        if(floor!==a.floor&&!room.presses.some(([x])=>Math.abs(x-a.x)<132)){
          s.safe={index:floor,x:clamp(a.x,q.x+28,q.x+q.width-28),y:q.y};
        }
      }
      a.sting=false;
    }else {
      a.coyote=Math.max(0,a.coyote-dt);
      if(!a.coyote)a.charge=0;
    }
    a.floor=floor;
    if(a.y<53){a.y=53;a.vy=Math.max(0,a.vy)}
    const hit=room.presses.some(([x,y,p])=>Math.abs(x-a.x)<54&&a.y>y-310&&a.y-54<y-pressHeight(s.pressTime,p));
    if(a.y>=room.h+6||hit){
      place(s.safe);held.clear();if(hit)notify('뿌리가 움직일 때 C로 집중',1.5);return;
    }
  }
  function step(dt){
    s.slow=s.aim||s.skills.has('focus')&&pressed('focus');
    s.t+=dt;s.pressTime+=dt*(s.slow?.16:1);
    if(s.aim)s.target=aim();
    move(s.aim?dt*.16:dt);

  }
  function cancelInput(){
    held.clear();s.aim=false;s.player.charge=0;s.player.buffer=0;
  }
  return {place,down,up,step,cancelInput};
}
