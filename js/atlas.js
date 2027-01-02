// The overview and the print plan share the same boundaries, surfaces and locks.
const Atlas = (() => {
  const {rooms,edges,zones,skills,point}=World;
  const X=80,Y=64;
  const lockNames={sting:'찌르기',focus:'집중',silk:'실',dash:'대시',light:'빛',latch:'빗장'};
  const box=(x,y,w,h,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+extra+'/>';
  const text=(x,y,content,size,color='#e6eff4',align='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+align+'">'+content+'</text>';
  const path=(d,color,stroke='none',width=1)=>'<path d="'+d+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const circle=(x,y,r,fill,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="3"/>';
  function outline(r,tx,ty){
    const left=r.bands.map(([a,t,,b])=>[tx(a),ty(b),tx(a),ty(t)]);
    const right=r.bands.map(([,t,a,b])=>[tx(a),ty(t),tx(a),ty(b)]).reverse();
    return 'M'+left.concat(right).flat().join(' ')+'Z';
  }
  function layout(state) {
    const print=!state;
    const top=print?170:0;
    const height=print?1715:1390;
    let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -5 2600 '+height+'" width="3900" height="'+height*1.5+'" style="height:auto;font-family:Noto Sans CJK KR,Malgun Gothic,sans-serif;font-weight:600">';
    if(print){
      out+=box(-20,-5,2600,height,'#091322');
      out+=text(20,61,'뿌리 아래   /   하층 상세도',45,'#fff1ca');
      out+=text(2533,58,'54개 방    ·    ◆  능력     ♢  이슬     ✧  보상방     ◎  보스 터     ●  출구     ▣  통과 조건',27,'#d2dfed','end');
      out+=text(24,118,'흰 표시는 이웃 방으로 통하는 길이다.   05 하부에서 06을 돌아 05 상부로 올라간다.',25,'#acc1cf');
      out+=text(2533,118,'밝은 선은 바닥   /   붉은 빗살은 가시밭   /   민트색 화살표는 기류   /   금색 고리는 실 고리',25,'#acc1cf','end');
    }
    out+='<g transform="translate(0 '+top+')">';
    for(let r of Object.values(rooms)){
      let [col,row,n,m]=r.grid, x=col*X,y=row*Y,w=n*X,h=m*Y;
      const [,color]=zones[r.zone], here=state?.id===r.id;
      const visited=state?.seen.has(r.id);
      const tx=v=>Math.round(10+v/r.w*(w-20)),ty=v=>Math.round(40+v/r.h*(h-47));
      out+='<g transform="translate('+x+' '+y+')" '+(print?'':'role="button" tabindex="0" data-id="'+r.id+'" aria-label="'+r.name+' 답사"')+'>';
      const boundary=outline(r,tx,ty);
      const clip='room-'+r.id;
      out+=box(2,2,w-4,h-4,'transparent');
      out+='<clipPath id="'+clip+'">'+path(boundary,'white')+'</clipPath>';
      out+='<path class="tile" d="'+boundary+'" stroke="'+(here?'#fff3ad':color)+'" stroke-width="'+(here?5:2)+'" fill="'+color+'" fill-opacity="'+(here?.46:visited?.28:.14)+'"/>';
      out+=text(14,35,r.id,22,color);
      const size=Math.min(22,(w-62)/r.name.length);
      out+=text(53,35,r.name,size,here?'#fff7a3':'#f2f6fd');
      if(here)out+=circle(w-19,23,8,'#ffeb8b','#fff');
      // Rock is one silhouette. Bright lines mark the places to stand.
      out+='<g clip-path="url(#'+clip+')">';
      let rock='',floors='';
      for(let s of r.surfaces){
        const l=tx(s.x),u=ty(s.y),len=tx(s.x+s.width)-l,wall=s.kind==='bark';
        if(['slab','rock','sand'].includes(s.kind)){
          rock+='M'+l+' '+u+'h'+len+'V'+(s.depth?ty(s.y+s.depth):h-6)+'h'+-len+'z';
          if(s.y&&len)floors+='M'+l+' '+u+'h'+len;
        }else if(wall)out+=box(l,u,len,ty(s.y+s.depth)-u,'#ffba6b');
        else out+=box(l,u-1,len,3,s.kind==='cap'?'#ff817e':s.kind==='shell'?'#ffba6b':color);
      }
      out+=path(rock,color).replace('/>',' opacity=".34"/>')+path(floors,'none',color,2);
      out+='</g>';
      if(r.vent){
        const x=tx(r.vent.x),y=ty(r.vent.top);
        out+=path('M'+x+' '+ty(r.vent.y)+'V'+y+'m-6 6l6 -6 6 6','none','#77ffde',3);
      }
      for(const h of r.hazards){
        if(h.kind!=='thorn')continue;
        const l=tx(h.x),right=tx(h.x+h.w),y=ty(h.y);
        let teeth='M'+l+' '+y;
        for(let i=l;i<right;i+=5)teeth+='l2 -6 3 6';
        out+=path(teeth,'#ff675d','#ff9482',1.3);
      }
      for(let a of r.anchors)out+=circle(tx(a[0]),ty(a[1]),r.anchors.length>5?2:5,'#252743','#ffe496');
      if(r.cache){
        const done=state?.changes.has(Terrain.key(r,'site',0));
        out+=text(w/2,(h+56)/2,done?'✓':'✧',34,done?'#8cddbb':'#ffdf80','middle');
      }
      for(let a of r.presses)out+=path('M'+tx(a[0])+' '+(ty(a[1])-9)+'l-8 -16h16Z','#ff896e');
      for(let d of r.paths)out+=circle(tx(d.x),ty(d.y)-4,5,'#fff4ce');
      for(let mark of r.buds){
        let loc=point(r,mark);
        out+=circle(tx(loc.x),ty(loc.y)-9,6,'#ffb37c');
      }
      if(r.nut)out+=circle(tx(r.nut[1]),ty(r.surfaces[r.nut[0]].y)-8,6,'#ffe093');
      if(here&&state.player)out+=circle(tx(state.player.x),ty(state.player.y)-4,8,'#ff634f','#fff7e8');
      if(r.dew&&!state?.dew.has(r.id)){
        let q=point(r,r.dew);out+=path('M'+tx(q.x)+' '+(ty(q.y)-4)+'l-7 -11 7 -11 7 11Z','#82edee');
      }
      if(r.gift||r.boss||r.exit){
        let label=r.boss?'◎ '+r.boss:r.gift?'◆ '+skills[r.gift[0]][0]:'↑ '+r.exit[0];
        const sw=label.length*19+8;
        out+=box((w-sw)/2,40,sw,27,'#091322','rx="5" opacity=".9"');
        out+=text(w/2,61,label,20,r.boss?'#ffafa0':r.gift?'#ffe093':'#9ef4c7','middle');
        if(r.gift){
          let pos=point(r,r.gift.slice(1));
          out+=path('M'+tx(pos.x)+' '+(ty(pos.y)-1)+'l-9 -13 9 -13 9 13Z','#ffdd7e','#332c27',2)
        }
      }
      out+='</g>';
    }
    for(let [a,b,need] of edges){
      const [x,y,w,h]=rooms[a].grid,[u,v,l,k]=rooms[b].grid;
      const x1=Math.max(x,u),x2=Math.min(x+w,u+l),y1=Math.max(y,v),y2=Math.min(y+h,v+k);
      const mx=(x1+x2)/2*X,my=(y1+y2)/2*Y;
      let locked=need&&!state?.skills.has(need);
      let color=locked?'#ffe1a1':'#e1fffb';
      if(need) {
        let t=lockNames[need],width=t.length*19+17;
        out+=box(mx-width/2,my-15,width,30,'#07131e','rx="6" stroke="'+color+'" stroke-width="2"');
        out+=text(mx,my+7,t,19,color,'middle');
      }else out+=x1===x2?box(mx-5,my-14,10,28,color,'rx="2"'):box(mx-17,my-5,34,10,color,'rx="2"');
    }
    // Zone key occupies the space between the two exits.
    Object.keys(zones).forEach((code,i)=>{
      let [title,tint]=zones[code];
      let x=741+(i%5)*197,y=34+Math.floor(i/5)*48;
      out+=text(x,y,code+'  '+title,24,tint);
    });
    out+='</g>';
    if(print){
      out+=text(25,1615,'01  시작 굴    →    02  씨앗 저장고    →    03  모래구덩이    →    02    →    04  버섯층    →    05  뿌리공동 하부    →    06  우회굴    →    05  뿌리공동 상부',28,'#f1e5c2');
      out+=text(25,1670,'서쪽    D4에서 빛 계승 후 D3으로 복귀     /     동쪽    U3에서 실 발사로 진입     /     귀환로    L2에서 빗장을 열면 B1과 양방향 연결',26,'#acc1cf');
    }
    return out+'</svg>';
  }
  // Draw the current chamber at one scale so a slim shaft and a broad
  // gallery stay distinguishable. Use the actual moving and broken surfaces.
  function chamber(state){
    const r=rooms[state.id],color=zones[r.zone][1];
    const scale=Math.min(942/r.w,514/r.h);
    const X=x=>600+(x-r.w/2)*scale,Y=y=>306+(y-r.h/2)*scale;
    let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 620" role="img" aria-label="'+r.name+' 내부 지도">';
    const walls=[],tops=[],ledges=[];
    for(const [i,q] of state.live.surfaces.entries()){
      if(q.gone)continue;
      const x=X(q.x),y=Y(q.y),w=q.width*scale;
      if(q.kind==='rock'||q.kind==='slab'){
        walls.push('M'+x+' '+y+'h'+w+'V'+Y(q.y+(q.depth||r.h-q.y))+'h'+(-w)+'Z');
        if(q.y)tops.push('M'+x+' '+y+'h'+w);
        continue;
      }
      if(q.kind==='raft'){
        const start=r.surfaces[i],cx=X(start.x)+w/2;
        ledges.push('<path d="M'+cx+' '+Y(start.y)+'v'+start.dy*scale+'" stroke="#fce4a4" stroke-dasharray="4 4" stroke-width="2"/>');
      }
      const tint={cap:'#ff918e',raft:'#ffdb8b',bark:'#f59560',shell:'#f59560',fall:'#d69e7a',root:'#daba99'}[q.kind]||color;
      ledges.push(box(x,y-1,w,q.depth?q.depth*scale:4,tint,'rx="2"'));
    }
    const boundary=outline(r,X,Y);
    out+='<clipPath id="chamber-outline">'+path(boundary,'white')+'</clipPath>';
    out+=path(boundary,'#101e2e',color,1).replace('/>',' stroke-opacity=".48"/>');
    out+='<g clip-path="url(#chamber-outline)">';
    out+=path(walls.join(''),color).replace('/>',' opacity=".24"/>');
    out+=path(tops.join(''),'none',color,2.5)+ledges.join('')+'</g>';
    for(const h of state.live.hazards){
      if(h.torn)continue;
      const x=X(h.x),w=h.w*scale,y=Y(h.y);
      if(h.kind==='thorn'){
        const n=Math.ceil(w/9),dx=w/n/2;
        out+=path('M'+x+' '+y+('l'+dx+' -9 '+dx+' 9').repeat(n)+'Z','#ff706c');
      }else if(h.kind==='gust'||h.kind==='sand'){
        out+=text(x+w/2,y-6,h.variant>0?'→ →':'← ←',17,'#f4d895','middle');
      }else{
        out+=box(x,Y(h.top),w,y-Y(h.top),h.kind==='web'?'#bbb0ff':'#ff8166','opacity=".25"');
      }
    }
    for(const [x,y] of r.presses)out+=path('M'+X(x)+' '+(Y(y)-20)+'l-7 -14h14Z','#ff896e');
    if(r.vent)out+=path('M'+X(r.vent.x)+' '+Y(r.vent.y)+'V'+Y(r.vent.top)+'m-6 6l6 -6 6 6','none','#77ffde',3);
    for(const [x,y] of r.anchors)out+=circle(X(x),Y(y),5,'#202343','#ffda80');
    for(const d of r.paths){
      const locked=Terrain.closed(state,d),tint=locked?'#ffcc8c':'#d1faee';
      const side=d.side,dx=side==='left'?-1:side==='right'?1:0,dy=side==='up'?-1:side==='down'?1:0;
      const x=X(d.x),y=Y(d.y)-(dx?12:0);
      out+=circle(x,y,5,tint);
      const label=rooms[d.to].name;
      out+=text(x+dx*13,y+dy*25+5,label,Math.min(16,110/label.length),tint,dx<0?'end':dx>0?'start':'middle');
      if(locked)out+=text(x+dx*49,y+(dy?dy*44:24)+4,lockNames[d.need]+' 필요',13,'#ffb064','middle');
    }
    const gem=(mark,tint)=>{
      const pos=point(r,mark);
      return path('M'+X(pos.x)+' '+(Y(pos.y)-4)+'l-7 -10 7 -10 7 10Z',tint,'#071727',2);
    };
    if(r.dew&&!state.dew.has(r.id))out+=gem(r.dew,'#82edee');
    if(r.gift&&!state.skills.has(r.gift[0]))out+=gem(r.gift.slice(1),'#ffe19a');
    if(r.exit)out+=gem(r.exit.slice(1),'#b0ffb6');
    for(const [i,bud] of r.buds.entries())if(!Terrain.has(state,'bud',i))out+=gem(bud,'#ff9c73');
    if(r.nut&&!Terrain.has(state,'weight')){
      const [x,y,top]=r.seal;
      out+=path('M'+X(x)+' '+Y(y)+'V'+Y(top),'none','#f59658',6);
      out+=circle(X(state.live.nut),Y(y-62),8,'#ffce75');
    }
    for(const v of [...r.sites,...r.beasts]){
      const x=X(v.x),y=Y(v.y)-10;
      const done=v.title&&Terrain.found(state,v);
      const icon=v.name?'!':Terrain.loot(v)?'✧':v.kind==='rest'?'♧':v.kind==='switch'?'◇':v.kind==='sign'?'↔':'◉';
      const tint=v.name?'#ff8878':Terrain.loot(v)?'#ffe690':v.kind==='rest'?'#80ffba':v.kind==='switch'?'#ffa586':'#93d9f0';
      out+='<g><title>'+(v.title||v.name)+(v.kind==='sign'?' · '+v.note:'')+'</title>';
      out+=circle(x,y,9,'#071423');
      out+=text(x,y+6,done&&v.kind!=='rest'?'✓':icon,17,done?'#87bdab':tint,'middle')+'</g>';
    }
    const x=X(state.player.x),y=Y(state.player.y)-9;
    out+=circle(x,y,17,'#ff715f55')+circle(x,y,7,'#ff6559','#fff5d7');
    return out+'</svg>';
  }

  return {layout,chamber};
})();
