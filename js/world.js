// Every chamber is excavated from solid rock on a 40 px grid. A room lists its
// storeys (bottom first), its wells and its features. The seed fixes the
// irregular steps, corbels and wall blocks. tools/find-seeds.cjs picks seeds
// whose every floor can be climbed with the abilities available on arrival.
const World = (() => {
  const zones = {
    A: ['시작 굴', '#78d6ac', '01'], B: ['씨앗 저장고', '#e5ba79', '02'],
    S: ['모래구덩이', '#f29265', '03'], F: ['버섯층', '#f59cbc', '04'],
    L: ['뿌리공동 하부', '#89b9f4', '05'], U: ['뿌리공동 상부', '#89b9f4', '05'],
    D: ['우회굴', '#5fcfdb', '06'], R: ['귀환로', '#b6ca80', '07'],
    W: ['동굴길', '#b296ea', '서'], E: ['바깥길', '#f3d987', '동']
  };
  const skills = {
    sting: ['하단 찌르기', '벌', '공중에서 X를 누르면 버섯을 찍고 높이 튀어 오른다.'],
    dash: ['대시', '길앞잡이', 'Shift로 앞으로 돌진한다. 착지하면 다시 쓸 수 있다.'],
    focus: ['집중', '잠자리', 'C를 누르는 동안 주변의 시간이 느리게 흐른다.'],
    silk: ['실 발사', '누에나방', 'V를 누르고 방향을 골라 놓으면 금빛 고리로 날아간다.'],
    light: ['반딧불이의 빛', '반딧불이', '어둠 속 길을 밝힌다. 우회굴에서 동굴길로 갈 수 있다.']
  };
  const rooms = {}, edges = [], specs = {};
  const C = 40;

  // grid: atlas column, row, columns, rows. n: storeys. void: share of the
  // width left open above the ground floor. tall: height of the lowest storey.
  // wells: special climbs per floor. at: storey used by the door to a room.
  function room(id,name,grid,n,seed,spec={}){specs[id]={id,name,grid,n,seed,...spec}}

  // A. Broad burrow floors around a flower causeway.
  room('A1','첫 숨의 굴',[0,18,4,2],3,10,{start:[1,.16],bloom:[1],buds:[[1,-3]],at:{A2:1}});
  room('A2','이끼 계단',[4,17,4,3],4,7,{raft:2});
  room('A3','허물 마당',[8,17,4,3],3,5,{boss:'굼벵이',tall:16,void:.42,fall:1});

  // B. Storehouse galleries: long shelves stacked over the return route.
  room('B1','빈 종자문',[12,17,4,3],4,1);
  room('B2','갈라진 씨앗',[8,15,5,2],4,1);
  room('B3','마른 껍질',[8,13,4,2],3,5,{cols:104,seal:1,at:{S2:1},x:{B2:.2}});
  room('B4','포자 걸림턱',[12,13,4,2],3,3,{wells:{2:'cap'},at:{F1:2,B3:1}});
  room('B5','알곡 사이',[13,15,3,2],3,1,{raft:1});

  // S. Terraces step down into the pit. A crust closes the way to the drain.
  room('S1','모래 배수로',[1,15,7,2],3,3,{sand:1,fall:1});
  room('S2','기운 모래탑',[4,11,4,4],5,3,{wells:{1:'shell'},at:{B3:2}});
  room('S3','깔때기 바닥',[4,9,4,2],3,5,{boss:'개미귀신',tall:16,void:.46,sand:1,fall:1});
  room('S4','묻힌 날개',[0,9,4,2],3,2,{gift:['sting',0,.68]});
  room('S5','사금 웅덩이',[0,11,4,2],3,9,{wells:{2:'shell'},caps:1});

  // F. Bounce up a cap or take the longer stone steps.
  room('F1','뒤집힌 갓',[16,13,3,4],5,7,{caps:3});
  room('F2','포자의 다리',[19,13,3,2],3,2,{caps:2,void:.4,fall:1});
  room('F3','실뿌리 온실',[19,15,6,2],3,15,{caps:2,bloom:[2],buds:[[2,-3],[1,.3]]});
  room('F4','기생 정원',[22,13,3,2],3,3,{boss:'동충하초 딱정벌레',tall:16,void:.4,caps:1});
  room('F5','바람 든 균사',[25,13,3,2],3,4,{gift:['dash',2,.16],caps:1});

  // L and U. Two halves of the same cavity, split by hanging root masses.
  room('L1','뿌리 현수교',[20,11,8,2],3,2,{raft:1,fall:2,void:.3});
  room('L2','속 빈 기둥',[24,9,4,2],4,1,{raft:2});
  room('L3','멈춘 수액',[20,9,4,2],3,6,{gift:['focus',1,.42],presses:[[1,.58,.7]],bark:'L2'});
  room('L4','조여 오는 뿌리',[16,9,4,4],5,4,{presses:[[0,.34,0],[0,.5,.67],[0,.64,1.4]]});
  room('U1','엉킨 수관',[16,4,4,3],4,2,{raft:2});
  room('U2','고치의 요람',[16,7,5,2],3,7,{gift:['silk',1,.45],silk:1,x:{U1:.24}});
  room('U3','무너진 둥근터',[20,4,4,3],4,1,{boss:'두더지',tall:16,void:.44,silk:2,bark:'U4'});
  room('U4','흙먼지 처마',[24,4,4,3],4,6,{silk:2,fall:1});

  // R. Two climbing shafts and a long hall connect the hub to the roots.
  room('R1','뿌리 빗장',[28,9,4,4],5,2,{fall:1});
  room('R2','나선 갱도',[28,13,4,4],6,1,{raft:2,shaft:1});
  room('R3','떨어진 잎맥',[21,17,10,2],3,3,{fall:2,void:.24});
  room('R4','뒷문',[16,17,5,2],3,4);

  // D. The firefly shelf has no steps. Only silk reaches it.
  room('D1','맥박 틈새',[8,11,8,2],3,3,{presses:[[1,.22,0],[1,.38,.53],[1,.54,1.2],[1,.72,1.83]],bark:'L4',at:{L4:1}});
  room('D2','빗물 굴뚝',[8,7,4,4],6,1,{shaft:1});
  room('D3','빛 끊긴 갈림길',[7,4,5,3],4,2);
  room('D4','매달린 샘',[2,4,5,4],4,1,{wells:{3:'silk'},gift:['light',3,.3],at:{D3:2}});
  room('D5','젖은 석주',[12,4,4,3],4,2,{raft:2});
  room('D6','고인 물방울',[12,7,4,2],3,6,{silk:1});

  // W and E. Glowing seams on one side, wide gaps and silk rings on the other.
  room('W1','검은 종유석',[9,2,4,2],3,4,{silk:1});
  room('W2','거꾸로 선 숲',[6,1,3,3],5,5,{silk:2,shaft:1});
  room('W3','흰 그물집',[2,2,4,2],3,6,{boss:'동굴거미',tall:16,void:.42,silk:1});
  room('W4','별빛 우물',[2,0,4,2],4,2,{silk:2,exit:['중층 서쪽',3,.72]});
  room('E1','바람이 새는 틈',[18,2,4,2],3,1,{silk:1,void:.4,fall:1});
  room('E2','부러진 잔가지',[22,1,4,3],4,9,{silk:2,fall:2});
  room('E3','발자국 분지',[26,2,4,2],3,3,{boss:'뒤쥐',tall:16,void:.42,silk:1});
  room('E4','첫 볕의 문',[26,0,4,2],4,4,{silk:2,exit:['중층 동쪽',3,.72]});

  for(const [a,b,need] of [
    ['A1','A2'],['A2','A3'],['A3','B1'],['B1','B2'],['B2','B3'],['B2','B5'],['B5','B4'],
    ['S2','B3'],['B3','B4'],['B4','F1','sting'],['S2','S3'],['S4','S3'],['S5','S4','sting'],
    ['S1','S2','sting'],['S1','B2','sting'],['F1','F2'],['F1','F3'],['F2','F4'],['F3','F4'],
    ['F4','F5'],['F5','L1','dash'],['L1','L2'],['L3','L2'],['L4','L3'],['L2','R1','latch'],
    ['R2','R1'],['R3','R2'],['R4','R3'],['B1','R4','latch'],['D1','L4','focus'],['D1','D2'],
    ['D2','D3'],['D3','W1','light'],['D4','D3'],['D3','D5'],['D2','D6','silk'],['D6','D5'],
    ['D5','U1'],['U2','U1'],['U2','U3','silk'],['U3','U4'],['U3','E1','silk'],['W2','W1','silk'],
    ['W3','W2'],['W3','W4'],['E1','E2'],['E2','E3'],['E3','E4']
  ])edges.push([a,b,need]);

  // Doors follow the shared border on the atlas, so the room above really is above.
  function doors(spec){
    const [c,r,w,m]=spec.grid,out=[];
    for(const [a,b,need] of edges){
      if(a!==spec.id&&b!==spec.id)continue;
      const to=a===spec.id?b:a,[u,v,l,k]=specs[to].grid;
      const x=(Math.max(c,u)+Math.min(c+w,u+l))/2,y=(Math.max(r,v)+Math.min(r+m,v+k))/2;
      const side=u+l===c?'left':u===c+w?'right':v+k===r?'up':'down';
      const storey=spec.at?.[to]??Math.max(0,Math.min(spec.n-1,Math.floor((r+m-y)/m*spec.n)));
      out.push({to,need,side,k:side==='up'?spec.n-1:side==='down'?0:storey,at:(x-c)/w});
    }
    return out;
  }

  function excavate(spec,seed=spec.seed){
    let state=Math.imul(seed,2654435761)^(spec.id.charCodeAt(0)*7919+Number(spec.id[1])*104729);
    const rnd=()=>{
      state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);
      t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;
    };
    const int=(a,b)=>a+Math.floor(rnd()*(b-a+1)),pick=a=>a[int(0,a.length-1)];
    const zone=spec.id[0],n=spec.n,paths=doors(spec);
    const W=spec.cols??(spec.shaft?74:Math.max(78,Math.min(156,24+spec.grid[2]*14))),TH=3;
    // y[k] is the row of storey k's floor.
    const y=[];
    y[n-1]=int(13,15);
    for(let k=n-2;k>=0;k--)y[k]=y[k+1]+(k===0&&spec.tall||int(11,13));
    const H=y[0]+5,cells=new Uint8Array(W*H).fill(1);
    const set=(a,b,t,u,v)=>{
      for(let j=Math.max(0,t);j<Math.min(H,u);j++)for(let i=Math.max(0,a);i<Math.min(W,b);i++)cells[j*W+i]=v;
    };
    const cut=(a,b,t,u)=>set(a,b,t,u,0),fill=(a,b,t,u)=>set(a,b,t,u,1);
    const filled=(i,j)=>i<0||j<0||i>=W||j>=H||cells[j*W+i]===1;
    const roof=k=>k===n-1?3:y[k+1]+TH;
    const keep=y.map(()=>[]),extra=[],gaps=y.map(()=>[]),anchors=[],presses=[];
    const col=f=>Math.round(10+f*(W-20));
    const clash=(list,a,b)=>list.some(([u,v])=>a<v&&b>u);
    const add=(x,row,w,kind,more={})=>extra.push({x:x*C,y:row*C,width:w*C,kind,...more});

    // Reserve level ground for doors and features.
    const wall={left:y.map(()=>null),right:y.map(()=>null)};
    for(const p of paths){
      if(p.side==='left'||p.side==='right'){
        const long=spec.bark===p.to?14:int(8,11);
        wall[p.side][p.k]=long;
        keep[p.k].push(p.side==='left'?[0,long+4]:[W-long-4,W]);
      }else{
        p.c=Math.max(24,Math.min(W-24,col(spec.x?.[p.to]??p.at)));
        keep[p.k].push([p.c-(p.side==='up'?11:12),p.c+(p.side==='up'?11:12)]);
      }
    }
    const spots={};
    function reserve(k,f,size=4){
      const i=col(f);keep[k].push([i-size,i+size]);return [i,y[k]];
    }
    if(spec.start)spots.start=reserve(...spec.start);
    if(spec.gift)spots.gift=reserve(spec.gift[1],spec.gift[2]);
    if(spec.exit)spots.exit=reserve(spec.exit[1],spec.exit[2],6);
    for(const [k,f,phase] of spec.presses||[]){const s=reserve(k,f,3);presses.push([s[0]*C,s[1]*C,phase])}
    if(spec.seal)keep[1].push([0,42]);

    // Wells. Consecutive floors open at different places, so a climb crosses the room.
    for(let k=1;k<n;k++){
      const special=spec.wells?.[k];
      const count=special||spec.bloom?.includes(k)?1:spec.shaft?1:W>=100?int(2,3):W>=70?2:int(1,2);
      const open=spec.void&&!special?Math.round(W*spec.void/(W>120?2:1)):0;
      for(let q=0;q<count;q++){
        for(let tries=0;tries<90;tries++){
          let size=int(13,16);
          if(open&&q===0)size=open+int(-3,3);
          if(spec.shaft)size=int(14,20);
          const a=open&&q===0&&W<=120?Math.round((W-size)/2)+int(-4,4):int(10,W-10-size),b=a+size;
          if(clash(keep[k],a-1,b+1)||clash(gaps[k],a-9,b+9))continue;
          // The steps need a floor beneath them, except around a shared void.
          if(!open&&clash(gaps[k-1],a-2,b+2)||clash(keep[k-1].filter(([u,v])=>v-u>20),a,b))continue;
          gaps[k].push([a,b]);break;
        }
      }
      if(!gaps[k].length)return null;
    }

    // Excavate each storey in blocks. Roof and floor change level independently.
    for(let k=0;k<n;k++){
      const steps=[];
      for(let i=2;i<W-2;){
        const w=int(5,12),b=Math.min(W-2,i+w);
        const level=clash(keep[k],i,b)||clash(gaps[k],i-1,b+1)||k<n-1&&clash(gaps[k+1],i-1,b+1);
        const lift=level||steps.at(-1)?0:rnd()<.42?-pick([1,2,2,3]):0;
        const sag=clash(keep[k],i,b)?0:pick([-1,0,0,1,1,2,k===n-1?3:2]);
        cut(i,b,roof(k)+sag,y[k]+lift);
        steps.push(lift);i=b;
      }
      // Walls are stacks of blocks with ledges and overhangs, never one slab.
      for(const side of ['left','right']){
        const door=wall[side][k];
        for(let j=roof(k)-1;j<y[k];){
          const u=Math.min(y[k],j+int(2,5)),thick=door?door-int(0,3):int(2,8);
          if(side==='left')fill(0,thick,j,u);else fill(W-thick,W,j,u);
          j=u;
        }
        if(door){
          const T=door+3;
          if(side==='left')cut(0,T,y[k]-7,y[k]);else cut(W-T,W,y[k]-7,y[k]);
          if(spec.bark&&paths.some(p=>p.to===spec.bark&&p.side===side&&p.k===k)){
            // Keep the brittle seam enclosed on both sides.
            if(side==='left')fill(0,door,roof(k)-1,y[k]-7);else fill(W-door,W,roof(k)-1,y[k]-7);
            const i=side==='left'?7:W-10;
            extra.push({x:i*C,y:(y[k]-7)*C,width:3*C,kind:'bark',depth:7*C});
          }
        }
      }
    }
    for(let k=1;k<n;k++)for(const [a,b] of gaps[k])cut(a,b,y[k]-1,y[k]+TH+2);

    // Columns split a long storey. Wells on either side keep both halves open.
    for(let k=0;k<n-1;k++){
      if(W<80||rnd()<.45||spec.tall&&k===0)continue;
      const w=int(4,8),i=int(20,W-28);
      if(clash(keep[k],i-3,i+w+3)||clash(gaps[k],i-3,i+w+3)||clash(gaps[k+1],i-3,i+w+3))continue;
      fill(i,i+w,roof(k)-1,y[k]);fill(i-2,i+w+1,roof(k),roof(k)+2);fill(i-1,i+w+2,y[k]-2,y[k]);
    }

    // Build steps inside a well. d points away from the floor edge being climbed.
    const tread={W:'glow',F:'ledge'}[zone]||'log';
    function climb(k,edge,d,style,steps=99){
      const R=y[k-1]-y[k],m=Math.ceil(R/4.6)-1;
      for(let j=0;j<Math.min(m,steps);j++){
        const row=y[k]+Math.round(R*(j+1)/(m+1)),near=j%2===0;
        const from=near?0:6,w=near?4:int(4,5);
        const a=d>0?edge+from:edge-from-w,b=a+w;
        if(style==='tread'){add(a,row,w,tread);continue}
        if(near&&j===0){
          // A corbel grows out of the floor above it.
          if(d>0)fill(a-3,b,row,row+2);else fill(a,b+3,row,row+2);
          if(d>0)fill(a-3,a+1,row-2,row+3);else fill(b-1,b+3,row-2,row+3);
          if(d>0)cut(a,b,y[k],row);else cut(a,b,y[k],row);
        }else if(j===m-1){
          let base=row;while(base<H&&!filled(a+1,base))base++;
          if(base-row<=6){
            fill(a,b,row,base);
            const c=d>0?b:a-2;if(base-row>2)fill(c,c+2,row+2,base);
          }else{fill(a,b,row,row+1);fill(a+1,b-1,row,row+2)}
        }else{fill(a,b,row,row+1);fill(a+1,b-1,row,row+2)}
      }
    }
    const budget={raft:spec.raft||0,caps:spec.caps||0,silk:spec.silk||0,fall:spec.fall||0};
    for(let k=1;k<n;k++)gaps[k].forEach(([a,b],q)=>{
      const kind=spec.wells?.[k],R=y[k-1]-y[k],d=rnd()<.5?1:-1,edge=d>0?a:b;
      const ring=()=>anchors.push([(edge+d*2)*C,(y[k]-3)*C]);
      const cap=x=>add(x,y[k-1]-2,5,'cap',{stem:2*C});
      if(kind==='silk'){ring();anchors.push([((d>0?b:a)-d*2)*C,(y[k]-4)*C]);return}
      if(kind==='cap'){cap(Math.round((a+b)/2)-2);return}
      climb(k,edge,d,(zone==='W'?rnd()<.6:rnd()<.3)?'tread':'stone');
      if(kind==='shell')add(a,y[k],b-a,'shell');
      if(spec.bloom?.includes(k))add(a,y[k],b-a,'bloom');
      const far=d>0?b:a;
      if(b-a>20){
        // Both balconies can be climbed. Stepped islands cross the open middle.
        climb(k,far,-d,rnd()<.35?'tread':'stone');
        for(let i=a+12+int(0,2);i<b-15;i+=int(10,12)){
          const w=int(4,6),row=y[k]+int(-1,2);
          if(budget.fall>0&&rnd()<.6){budget.fall--;add(i,row,w,'fall');continue}
          fill(i,i+w,row,row+1);fill(i+1,i+w-1,row+1,row+2);if(w>4)fill(i+2,i+w-2,row+2,row+3);
        }
        if(budget.silk>0){budget.silk--;anchors.push([Math.round((a+b)/2)*C,(y[k]-5)*C]);}
      }else{
        const x=d>0?b-4:a;
        // The gap is wider than a jump. Bridge it with a stone or a second corbel.
        const plain=!budget.raft&&!budget.caps&&!budget.silk&&!budget.fall;
        if(kind==='shell'||spec.bloom?.includes(k)||plain&&rnd()<.55)climb(k,far,-d,'stone',1);
        else{
          const u=d>0?a+6:b-9;
          fill(u,u+3,y[k],y[k]+1);if(rnd()<.6)fill(u+1,u+(rnd()<.5?2:3),y[k]+1,y[k]+2);
        }
        if(budget.raft>0&&b-a>=14){budget.raft--;add(x+(d>0?0:0),y[k-1]-2,4,'raft',{dx:0,dy:-(R-2)*C,period:5});}
        else if(budget.caps>0&&b-a>=14&&!clash(keep[k-1],x-1,x+5)){budget.caps--;add(x,y[k-1]-2,4,'cap',{stem:2*C});}
        else if(budget.silk>0){budget.silk--;ring();}
        else if(budget.fall>0){budget.fall--;add(x,y[k]+Math.round(R/2),4,'fall');}
      }
    });
    if(spec.caps&&zone==='S'&&budget.caps)return null;

    // Vertical doors pierce the outer rock.
    for(const p of paths){
      if(p.side==='up'){
        cut(p.c-4,p.c+4,0,6);
        const R=y[n-1]-5,m=Math.ceil(R/4.6);
        cut(p.c-11,p.c+11,4,y[n-1]);
        for(let j=0;j<m;j++){
          const row=5+Math.round(R*j/m);
          if(!j)add(p.c-3,row,6,tread);
          else if(j%2)fill(p.c-9,p.c-4,row,row+(j===m-1?y[n-1]-row:2));
          else fill(p.c+3,p.c+8,row,row+2);
        }
        Object.assign(p,{x:p.c*C,y:0,mark:[p.c,5]});
      }else if(p.side==='down'){
        const c=p.c*C,s=p.at<.5?1:-1;
        cut(p.c-4,p.c+5,y[0],H);
        Object.assign(p,{x:c+C/2,y:H*C,lip:y[0]*C,mark:[p.c+s*8,y[0]]});
      }else{
        const west=p.side==='left';
        Object.assign(p,{x:west?0:W*C,y:y[p.k]*C,mark:[west?2.625:W-2.625,y[p.k]]});
      }
    }

    // Merge equal columns. Each block's whole top is then exposed.
    const surfaces=[],open=new Map();
    for(let i=0;i<=W;i++){
      const runs=new Set();
      if(i<W)for(let j=0;j<H;){
        if(!cells[j*W+i]){j++;continue}
        let u=j;while(u<H&&cells[u*W+i])u++;
        runs.add(j+','+u);j=u;
      }
      for(const [key,from] of [...open])if(!runs.has(key)){
        const [t,u]=key.split(',').map(Number);
        const s={x:from*C,y:t*C,width:(i-from)*C,kind:u===H?'rock':'slab'};
        if(u!==H)s.depth=(u-t)*C;
        surfaces.push(s);open.delete(key);
      }
      for(const key of runs)if(!open.has(key))open.set(key,i);
    }
    if(spec.sand)for(const s of surfaces){
      if(s.kind==='rock'&&s.width>=5*C&&s.y>=(y[0]-3)*C&&
        !paths.some(p=>p.mark[0]*C>=s.x&&p.mark[0]*C<=s.x+s.width&&p.mark[1]*C===s.y)){
        s.kind='sand';s.drift=s.x+s.width/2<W*C/2?90:-90;
      }
    }
    surfaces.push(...extra);
    const r={id:spec.id,zone,name:spec.name,grid:spec.grid,w:W*C,h:H*C,surfaces,paths,anchors,presses,
      buds:[],cells,cols:W,rows:H,floors:y.map(v=>v*C)};
    const mark=([i,row])=>{
      const x=i*C,index=surfaces.findIndex(s=>s.y===row*C&&x>=s.x&&x<=s.x+s.width&&s.kind!=='bark');
      return index<0?null:[index,x-surfaces[index].x];
    };
    for(const p of paths){
      const m=mark(p.mark);if(!m)return null;
      p.spawn=point(r,m);delete p.mark;delete p.c;delete p.at;
    }
    for(const key of ['start','exit','gift']){
      if(!spots[key])continue;
      const m=mark(spots[key]);if(!m)return null;
      r[key]=key==='start'?m:[spec[key][0],...m];
    }
    for(const [k,f] of spec.buds||[]){
      const m=mark(f<0?[gaps[k][0][0]+f,y[k]]:[col(f),y[k]]);if(!m)return null;
      r.buds.push(m);
    }
    if(spec.boss)r.boss=spec.boss;
    if(spec.seal){
      const m=mark([37,y[1]]);if(!m)return null;
      r.nut=[m[0],37*C,24*C];r.seal=[17*C,y[1]*C,roof(1)*C];
    }
    // Dew waits on a step away from the doors.
    if(!spec.gift&&!spec.boss&&!spec.exit){
      const quiet=surfaces.map((s,i)=>[s,i]).filter(([s])=>['slab','rock','log','ledge','glow'].includes(s.kind)&&
        s.y>5*C&&s.width>=3*C&&s.x>3*C&&s.x+s.width<(W-3)*C&&
        !paths.some(p=>Math.hypot(p.spawn.x-s.x-s.width/2,p.spawn.y-s.y)<760)&&
        !filled(Math.floor((s.x+s.width/2)/C),s.y/C-2));
      if(!quiet.length)return null;
      r.dew=[pick(quiet)[1]];
    }
    return r;
  }
  function point(r,mark){
    let [index,offset]=mark,s=r.surfaces[index];
    return {x:s.x+(offset??s.width/2),y:s.y,index};
  }
  for(const spec of Object.values(specs))rooms[spec.id]=excavate(spec);
  // A saved entry is usable only while its surface is still in the same place.
  function validSpawn(r,loc){
    const q=r.surfaces[loc?.index];
    return !!q&&loc.y===q.y&&loc.x>=q.x&&loc.x<=q.x+q.width;
  }
  return {rooms,zones,edges,skills,point,validSpawn,specs,excavate,cell:C};
})();
