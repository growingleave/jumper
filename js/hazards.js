// Hand-placed encounters. Coordinates are [kind, storey, first column,
// exclusive end column, variant]. Storeys count up from the bottom.
const Hazards=(()=>{
  const names={thorn:'가시밭',rockfall:'낙석',sand:'흐르는 모래',root:'휘어지는 뿌리',
    stalactite:'종유석',gust:'돌풍',worm:'지렁이',web:'거미줄'};
  const layout={
    A2:[['thorn',0,16,19]],                         // Short hop before the first rib.
    B2:[['worm',0,171,174]],
    B5:[['thorn',0,15,19]],
    S1:[['sand',2,60,70,-1]],
    S2:[['rockfall',8,273,276],['sand',5,248,267,-1]],
    S3:[['sand',0,12,23,1]],                        // Toward the funnel.
    S5:[['thorn',0,62,68]],
    F2:[['thorn',0,65,79,'cap']],
    F3:[['thorn',3,164,170]],
    L1:[['thorn',8,211,231,'root']],
    U1:[['thorn',11,96,110,'root']],
    R1:[['thorn',2,70,81,'dash']],                 // Dash across the return gallery.
    // Two sightings of the same burrowing animal in the spiral shaft.
    R2:[['worm',8,95,98],['worm',14,92,95,1.55]],
    R3:[['rockfall',0,125,128]],
    D3:[['thorn',4,399,404]],
    D5:[['stalactite',5,191,193]],
    W1:[['stalactite',5,29,31]],
    W2:[['web',0,180,185],['thorn',12,135,139]],
    W3:[['web',2,22,27]],
    E1:[['gust',0,72,91,-1]],
    E2:[['gust',8,124,146,1]],
    E4:[['thorn',0,32,38]]
  };
  function reserve(id,keep){
    for(const [,k,x,end,variant] of layout[id]||[])if(variant!=='root')keep[k].push([x-3,end+3]);
  }
  function build(r,C){
    r.hazards=[];
    for(const [kind,k,l,h,variant] of layout[r.id]||[]){
      const col=Math.floor((l+h)/2);
      let row=r.floors[k]/C;
      const solid=j=>r.cells[j*r.cols+col];
      while(row>0&&solid(row-1))row--;
      if(!row||!solid(row))return false;
      let ceiling=row;
      while(ceiling>0&&!solid(ceiling-1))ceiling--;
      const x=l*C,w=(h-l)*C,y=row*C,top=ceiling*C;
      r.hazards.push({kind,x,y,w,top,variant});
      // Append footholds after all saved surface indices have been assigned.
      if(variant==='cap')r.surfaces.push({kind:'cap',x:x+w/2-84,y:y-112,width:168,stem:112});
      if(variant==='root'){
        for(const dir of [-1,1]){
          const bank=dir===1?x:x+w;
          r.surfaces.push({kind:'root',bank,dir,x:bank+dir*w*.275-96,width:192,y:y-144});
        }
      }
    }
    return true;
  }
  function update(s,dt){
    const t=s.pressTime,a=s.player;
    for(const h of s.live.hazards){
      if(h.kind==='stalactite'){
        const near=a&&Math.abs(a.x-h.x-h.w/2)<145&&a.y<=h.y+5&&a.y>h.top;
        if(dt&&h.start===undefined&&near)h.start=t;
        if(t-h.start>3&&!near)delete h.start;
        h.age=h.start===undefined?-1:t-h.start;
      }else if(h.kind==='rockfall')h.age=t%3.9-.8;
      else if(h.kind==='worm')h.age=(t+5.6-(h.variant||0))%5.6-.5;
      else if(h.kind==='gust')h.age=t%4.3-1.35;
      else continue;

      if(h.kind==='rockfall'||h.kind==='stalactite'){
        const stone=h.kind==='rockfall';
        const u=(h.age-(stone ? .95 : .57))/.42;
        h.warning=h.age>=0&&u<0;
        h.falling=u>=0&&u<1;
        h.impact=(u-1)*.42;
        const start=h.top+(stone?52:104);
        h.tip=start+(h.y-start)*Math.min(1,Math.max(0,u))**2;
      }else if(h.kind==='worm'){
        h.warning=h.age>=0&&h.age<1;
        const travel=(h.age-1)*(h.y-h.top+500)/1.85;
        h.head=h.y-travel;h.tail=h.head+500;
      }else{
        h.warning=h.age>=0&&h.age<.8;
        h.force=h.age>.8&&h.age<2.25?Math.sin((h.age-.8)*Math.PI/1.45)*h.variant*295:0;
      }
    }
  }
  function inside(h,a,margin=0){
    return a.x>=h.x-margin&&a.x<=h.x+h.w+margin&&a.y>h.top&&a.y<=h.y+4;
  }
  function horizontal(s,a,speed){
    for(const h of s.live.hazards){
      if(!inside(h,a))continue;
      if(h.kind==='web'&&!h.torn){
        if(a.dash||a.rope||a.vy<0){
          h.torn=true;
          s.live.bursts.push({x:a.x,y:a.y-28,t:s.t});
        }else speed*=.27;
      }
      if(a.dash||a.rope)continue;
      if(h.kind==='gust')speed+=h.force;
      if(h.kind==='sand'&&a.floor>=0&&a.y===h.y)speed+=h.variant*168;
    }
    return speed;
  }
  function hit(s,a){
    return s.live.hazards.find(h=>{
      if(!inside(h,a,6))return false;
      if(h.kind==='thorn')return a.y>h.y-31;
      if(h.kind==='worm')return a.y>h.head+5&&a.y-40<h.tail-5;
      if(h.falling)return a.y>h.tip-(h.kind==='rockfall'?75:100)&&a.y-40<h.tip;
      return false;
    });
  }
  function safe(s,a){
    return !s.live.hazards.some(h=>inside(h,a,h.kind==='thorn'?44:112))&&
      !World.rooms[s.id].presses.some(([x,y])=>Math.abs(x-a.x)<132&&Math.abs(y-a.y)<320);
  }
  return {names,reserve,build,update,horizontal,inside,hit,safe};
})();
