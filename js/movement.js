function pressHeight(time,phase) {
    const v=(time+phase)%2.8;
    return v<1.78?272 : v<1.94?272*(1.94-v)/.16 : v<2.27?0 : 272*(v-2.27)/.53;
  }

function createMovement(s, {notify=()=>{},recenter=()=>{},onChange=()=>{},onCross=()=>{}}={}) {
  const held=new Set();
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const pressed=k=>held.has(k);
  const horizontal=()=>Number(pressed('right'))-Number(pressed('left'));
  function change(kind,i,x,y){
    const id=Terrain.key(World.rooms[s.id],kind,i);
    if(s.changes.has(id))return;
    s.changes.add(id);s.live.bursts.push({t:s.t,x,y});onChange();
  }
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
      // A landing often sits immediately below its own ring. Prefer
      // the next reachable ring in the selected direction.
      const behind=dir?dx*dir<-35:pressed('down')?dy<-35:dy>35;
      const here=len<180||a.lastHook===anchor&&len<330;
      const score=len+(behind?740:0)+(here?840:0);
      return {anchor,len,score};
    }).filter(item=>item.len<=705).sort((a,b)=>a.score-b.score);
    return candidates[0]?.anchor;
  }
  function ride(){
    const a=s.player;
    if(!Terrain.inVent(World.rooms[s.id],a)||a.rope||a.dash||a.sting)return;
    a.lift=true;a.floor=-1;a.charge=0;a.coyote=0;a.buffer=0;a.drop=-1;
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
    if(k==='down'&&a.floor>=0&&!['rock','slab','shell','sand'].includes(room.surfaces[a.floor].kind)){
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
  const solid=q=>q.kind==='rock'||q.kind==='sand'||q.kind==='slab'||q.kind==='bark';
  function move(dt){
    const room=World.rooms[s.id];
    let a=s.player,dir=horizontal();
    const {surfaces,falls,bins}=s.live;
    const nearby=bins[Math.floor(a.x/320)];
    if(a.depart>0){
      a.depart-=dt;
      if(!dir)dir=a.dir;
    }
    if(a.floor>=0){
      const support=surfaces[a.floor];
      if(support.gone){a.floor=-1;a.charge=0}
      else if(support.kind==='raft'||support.kind==='root'){
        a.x+=support.x-support.prevX;a.y+=support.y-support.prevY;
      }
    }
    if(a.lift&&(a.rope||a.dash||a.sting))a.lift=false;
    if(a.rope){
      Hazards.horizontal(s,a,0);
      const [x,y]=a.rope, dx=x-a.x,dy=y-a.y,dist=Math.hypot(dx,dy),mult=1350*dt;
      const nextX=a.x+dx*Math.min(1,mult/(dist||1)),nextY=a.y+dy*Math.min(1,mult/(dist||1));
      if(surfaces.some(q=>!q.gone&&solid(q)&&nextX>q.x&&nextX<q.x+q.width&&
        nextY>q.y&&nextY-40<q.y+(q.depth||room.h))){
        a.rope=null;a.vy=0;return;
      }
      a.x=nextX;a.y=nextY;
      if(dist<=mult){
        a.lastHook=a.rope;a.rope=null;a.vy=-178;a.canDash=true;a.drop=-1;
      }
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
    a.vx=Hazards.horizontal(s,a,a.dash?a.dir*1310:dir*435);
    const prevX=a.x;
    a.x=clamp(a.x+a.vx*dt,14,room.w-14);
    // Hit the sides of rock and the undersides of overhangs, even during a dash.
    for(const i of nearby){
      const q=surfaces[i];
      if(q.gone||!solid(q)||a.y<=q.y+.5||a.y-45>=q.y+(q.depth||room.h))continue;
      const fromLeft=prevX<=q.x-10&&a.x>q.x-10;
      const fromRight=prevX>=q.x+q.width+10&&a.x<q.x+q.width+10;
      if(!fromLeft&&!fromRight)continue;
      if(a.dash&&q.kind==='bark'){change('broken',i,a.x,a.y-55);q.gone=true;continue}
      a.x=fromLeft?q.x-10:q.x+q.width+10;
    }
    if(room.nut&&!Terrain.has(s,'weight')){
      const [index,origin,goal]=room.nut,ground=surfaces[index].y;
      const push=Math.sign(goal-origin);
      if(Math.abs(a.y-ground)<52&&a.vx*push>0&&
         (a.x-s.live.nut)*push>=-66&&(prevX-s.live.nut)*push<0){
        s.live.nut+=push*219*dt;
        a.x=s.live.nut-push*66;
        if((s.live.nut-goal)*push>=0){
          s.live.nut=goal;change('weight','',goal,ground-42);notify('씨앗의 무게로 뿌리벽이 올라갔다.');
        }
      }
      const [wall,base,top]=room.seal;
      if(a.y>top&&a.y<=base+1&&(a.x-wall)*push>-50&&(prevX-wall)*push<=-50)a.x=wall-50*push;
    }
    if(a.lift){
      a.lift=Terrain.inVent(room,a);
      a.vy=a.lift?-560:-210;
    }else if(a.dash)a.dash=Math.max(0,a.dash-dt);
    else a.vy=Math.min(1210,a.vy+1920*dt);
    const prevY=a.y;
    a.y+=a.vy*dt;
    let floor=-1;
    for(const i of nearby){
      const q=surfaces[i];
      if(q.gone||i===a.drop)continue;
      const hitX=a.x>=q.x-10&&a.x<=q.x+q.width+10;
      if(!hitX)continue;
      if(q.depth&&a.vy<0&&prevY-45>=q.y+q.depth-.1&&a.y-45<=q.y+q.depth){
        a.y=q.y+q.depth+45;a.vy=0;continue;
      }
      const riding=(q.kind==='raft'||q.kind==='root')&&i===a.floor;
      if(a.vy<0||prevY>(riding?q.y:q.prevY)+.1||a.y<q.y)continue;
      if(a.sting&&q.kind==='shell'){
        change('broken',i,a.x,q.y);q.gone=true;continue
      }
      floor=i;a.y=q.y;
    }
    if(floor>=0){
      let q=surfaces[floor];
      if(q.kind==='fall')falls[floor]??=s.pressTime;
      a.vy=0;a.canDash=!a.dash;a.drop=-1;a.lastHook=null;
      if(a.sting&&q.kind==='cap'){
        a.vy=-1310;floor=-1;a.coyote=0;
      }else {
        a.coyote=.102;
        // Follow a long gallery up to a hazard, but never save on a moving
        // platform or in the path of the next strike.
        if(!['fall','raft','shell','root'].includes(q.kind)&&
           (floor!==a.floor||Math.abs(a.x-s.safe.x)>40)&&Hazards.safe(s,a)&&
           !s.live.beasts.some(v=>Terrain.nearBeast(v,a,70))){
          const inset=Math.min(28,q.width/2);
          s.safe={index:floor,x:clamp(a.x,q.x+inset,q.x+q.width-inset),y:q.y};
        }
      }
      a.sting=false;
    }else {
      a.coyote=Math.max(0,a.coyote-dt);
      if(!a.coyote)a.charge=0;
    }
    a.floor=floor;
    const path=Terrain.passage(room,a);
    const open=path&&!Terrain.closed(s,path);
    if(open){
      const crossing=path.side==='up'?a.y<=25&&a.vy<0:path.side==='down'?a.y>=room.h-5:
        path.side==='left'?a.x<=15&&a.vx<0:a.x>=room.w-15&&a.vx>0;
      if(crossing){onCross(path);return}
    }
    if(path?.side==='down'&&!open&&a.y>=path.lip){
      a.y=path.lip;a.vy=0;a.coyote=.1;a.canDash=true;
    }
    if(a.y<53&&(!open||path.side!=='up')){a.y=53;a.vy=Math.max(0,a.vy)}
    const hit=room.presses.some(([x,y,p])=>Math.abs(x-a.x)<54&&a.y>y-310&&a.y-54<y-pressHeight(s.pressTime,p));
    if(a.y>=room.h+6||hit){
      place(s.safe);held.clear();if(hit)notify('뿌리가 움직일 때 C로 집중',1.5);return;
    }
  }
  function step(dt){
    s.slow=s.aim||s.skills.has('focus')&&pressed('focus');
    s.t+=dt;s.pressTime+=dt*(s.slow?.16:1);
    Terrain.update(s,dt);
    if(s.aim)s.target=aim();
    move(s.aim?dt*.16:dt);
    const beast=s.live.beasts.find(v=>v.strike&&Terrain.nearBeast(v,s.player));
    if(beast){
      place(s.safe);held.clear();
      notify(beast.name+'  ·  붉은 흔적이 사라질 때 건너자',1.5);
      return;
    }
    const hazard=Hazards.hit(s,s.player);
    if(hazard){
      const {x,y}=s.player;
      s.live.bursts.push({x,y:y-16,t:s.t});
      place(s.safe);held.clear();
      notify(hazard.kind==='thorn'?'가시를 뛰어넘어 보자':Hazards.names[hazard.kind]+' · 흔들림이 멎으면 건너자',1.15);
    }

  }
  function cancelInput(){
    held.clear();s.aim=false;s.player.charge=0;s.player.buffer=0;
  }
  return {place,ride,down,up,step,cancelInput,change};
}
