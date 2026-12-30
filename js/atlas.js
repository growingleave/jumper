// The overview and the print plan share the same boundaries, surfaces and locks.
const Atlas = (() => {
  const {rooms,edges,zones,skills,point}=World;
  const X=80,Y=69;
  const lockNames={sting:'찌르기',focus:'집중',silk:'실',dash:'대시',light:'빛',latch:'빗장'};
  const box=(x,y,w,h,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+extra+'/>';
  const text=(x,y,content,size,color='#e6eff4',align='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+align+'">'+content+'</text>';
  const path=(d,color,stroke='none',width=1)=>'<path d="'+d+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const circle=(x,y,r,fill,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="3"/>';
  function layout(state) {
    const print=!state;
    const top=print?170:0;
    const height=print?1715:1390;
    let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -5 2600 '+height+'" width="3900" height="'+height*1.5+'" style="height:auto;font-family:Noto Sans CJK KR,Malgun Gothic,sans-serif;font-weight:600">';
    if(print){
      out+=box(-20,-5,2600,height,'#091322');
      out+=text(20,61,'뿌리 아래   /   하층 상세도',45,'#fff1ca');
      out+=text(2533,58,'44개 방    ·    ◆  능력 계승      ♢  이슬      ◎  보스 터      ●  출구      ▣  통과 조건',27,'#d2dfed','end');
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
      // Trace the left wall upwards and the right wall downwards.
      const left=r.bands.map(([a,t,,b])=>[tx(a),ty(b),tx(a),ty(t)]);
      const right=r.bands.map(([,t,a,b])=>[tx(a),ty(t),tx(a),ty(b)]).reverse();
      const outline='M'+left.concat(right).flat().join(' ')+'Z';
      const clip='room-'+r.id;
      out+=box(2,2,w-4,h-4,'transparent');
      out+='<clipPath id="'+clip+'">'+path(outline,'white')+'</clipPath>';
      out+='<path class="tile" d="'+outline+'" stroke="'+(here?'#fff3ad':color)+'" stroke-width="'+(here?5:2)+'" fill="'+color+'" fill-opacity="'+(here?.46:visited?.28:.14)+'"/>';
      out+=text(14,35,r.id,22,color);
      out+=text(57,35,r.name,22,here?'#fff7a3':'#f2f6fd');
      if(here)out+=circle(w-19,23,8,'#ffeb8b','#fff');
      // Rock is one silhouette. Bright lines mark the places to stand.
      out+='<g clip-path="url(#'+clip+')">';
      let rock='',floors='';
      for(let s of r.surfaces){
        const l=tx(s.x),u=ty(s.y),len=tx(s.x+s.width)-l,wall=s.kind==='bark';
        if(['slab','rock','sand'].includes(s.kind)){
          rock+='M'+l+' '+u+'h'+len+'V'+(s.depth?ty(s.y+s.depth):h-6)+'h'+-len+'z';
          if(s.y)floors+='M'+l+' '+u+'h'+len;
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
      for(let a of r.anchors)out+=circle(tx(a[0]),ty(a[1]),6,'#252743','#ffe496');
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
      let x=770+(i%5)*215,y=34+Math.floor(i/5)*48;
      out+=text(x,y,code+'  '+title,24,tint);
    });
    out+='</g>';
    if(print){
      out+=text(25,1615,'01  시작 굴    →    02  씨앗 저장고    →    03  모래구덩이    →    02    →    04  버섯층    →    05  뿌리공동 하부    →    06  우회굴    →    05  뿌리공동 상부',28,'#f1e5c2');
      out+=text(25,1670,'서쪽    D4에서 빛 계승 후 D3으로 복귀     /     동쪽    U3에서 실 발사로 진입     /     귀환로    L2에서 빗장을 열면 B1과 양방향 연결',26,'#acc1cf');
    }
    return out+'</svg>';
  }
  return {layout};
})();
