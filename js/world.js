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

  // Plans use 40 px columns. Each band is a [left, right) gallery, bottom
  // first. Each throat is the only cut through the next partition. Ports
  // position vertical exits. Forks are [upper floor, centre column, climb].
  // Piers close a stretch of gallery between forks. The same openings drive
  // collision, the detailed atlas and the route checks.
  // Ribs are [floor, column, height] with negative
  // heights indicating clearance under an overhang.
  function plan(id,name,grid,shape,bands,throats,options){
    const cols=Math.max(...bands.map(b=>b[1]));
    room(id,name,grid,bands.length,1,{shape,bands,throats,cols,...options});
  }

  // A. Broad burrow floors around a flower causeway.
  plan('A1','첫 숨의 굴',[0,18,4,2],'ㄴ',[[0,70],[0,144],[72,144],[72,144]],[36,96,126],
    {start:[1,0.025],bloom:[1],buds:[[1,0.11]],at:{A2:3},high:[1],dew:[0,0.36],
     ribs:[[1,62,3],[1,80,-5]]});
  plan('A2','이끼 계단',[4,17,4,3],'이중 계단',[[0,116],[26,116],[16,116],[16,112],[16,140]],[99,76,58,33],
    {forks:[[1,44,'steps'],[2,42,'tower'],[3,95,'tower'],[4,95,'lift']],
     dew:[2,0.14],
     raft:2,at:{A1:0,A3:4},
     ribs:[[0,31,3],[0,55,-4],[0,73,4],[4,62,4],[4,84,-4],[4,111,3]]});
  room('A3','허물 마당',[8,17,4,3],3,5,{boss:'굼벵이',tall:16,void:.42,fall:1});

  // B. Storehouse galleries: long shelves stacked over the return route.
  plan('B1','빈 종자문',[12,17,4,3],'ㅗ',[[0,138],[31,115],[31,84],[0,84]],[97,68,47],
    {at:{A3:3,R4:0},ports:{B2:21},dew:[0,0.17],
     ribs:[[0,31,4],[0,59,-4]]});
  plan('B2','갈라진 씨앗',[8,15,5,2],'씨앗 고리',[[31,146],[24,143],[0,162],[23,143],[23,106]],[81,103,64,39],
    {forks:[[1,49,'lift'],[2,64,'tower'],[3,119,'vault'],[4,89,'steps']],
     piers:[[2,82]],dew:[1,0.19],
     at:{B5:2,S1:2},ports:{B1:122,B3:61},high:[2],
     ribs:[[2,31,5],[2,132,4]]});
  room('B3','마른 껍질',[8,13,4,2],3,5,{cols:104,seal:1,at:{S2:1},x:{B2:.2}});
  room('B4','포자 걸림턱',[12,13,4,2],3,3,{wells:{2:'cap'},at:{F1:2,B3:1}});
  plan('B5','알곡 사이',[13,15,3,2],'ㄴ',[[0,90],[18,90]],[36],
    {raft:1,ports:{B4:68},at:{B2:0},short:true});

  // S. Terraces step down into the pit. A crust closes the way to the drain.
  plan('S1','모래 배수로',[1,15,7,2],'ㄱ',[[116,166],[116,166],[0,166]],[151,131],
    {fall:1,at:{B2:0},ports:{S2:40},
     ribs:[[2,76,-4],[2,99,4]]});
  plan('S2','기운 모래탑',[4,11,4,4],'두 모래탑',[[0,77],[0,77],[0,126],[12,126],[12,126],[12,105]],[55,30,82,109,79],
    {forks:[[3,51,'steps'],[4,29,'lift'],[4,68,'chute'],[5,29,'tower']],
     piers:[[3,62]],dew:[4,0.34],
     wells:{1:'shell'},at:{B3:2},ports:{S1:22,S3:53}});
  room('S3','깔때기 바닥',[4,9,4,2],3,5,{boss:'개미귀신',tall:16,void:.46,fall:1});
  plan('S4','묻힌 날개',[0,9,4,2],'ㄱ',[[0,72],[0,104]],[49],
    {gift:['sting',0,0.22],ports:{S5:17},at:{S3:1}});
  plan('S5','사금 웅덩이',[0,11,4,2],'ㄷ',[[0,114],[0,61],[0,61],[0,114]],[18,44,18],
    {wells:{3:'shell'},caps:2,ports:{S4:85},dew:[0,0.9]});

  // F. Bounce up a cap or take the longer stone steps.
  plan('F1','뒤집힌 갓',[16,13,3,4],'포자 미로',[[0,95],[8,131],[8,121],[0,119],[0,131]],[77,105,61,26],
    {forks:[[1,46,'spring'],[2,30,'vault'],[3,42,'spring'],[3,85,'steps'],[4,107,'spring']],
     piers:[[2,76],[3,74]],dew:[1,0.97],
     caps:4,at:{B4:3,F2:4,F3:1}});
  plan('F2','포자의 다리',[19,13,3,2],'ㄹ',[[0,120],[12,120],[12,148]],[99,34],
    {caps:2,at:{F1:0,F4:2},
     ribs:[[0,47,4],[2,70,-4],[2,95,5]]});
  plan('F3','실뿌리 온실',[19,15,6,2],'ㄷ',[[0,163],[102,163],[102,163],[20,163]],[146,120,146],
    {caps:2,bloom:[3],buds:[[3,0.66],[1,0.72]],at:{F1:0},ports:{F4:44},
     ribs:[[0,37,-4],[0,62,4],[0,88,-5],[0,113,3],[3,73,4]]});
  room('F4','기생 정원',[22,13,3,2],3,3,{boss:'동충하초 딱정벌레',tall:16,void:.4,caps:1});
  plan('F5','바람 든 균사',[25,13,3,2],'계단',[[0,72],[0,122],[62,122],[62,122]],[41,105,79],
    {gift:['dash',1,0.55],caps:1,at:{F4:0},ports:{L1:106}});

  // L and U. Two halves of the same cavity, split by hanging root masses.
  plan('L1','뿌리 현수교',[20,11,8,2],'엇갈린 현수교',[[67,185],[36,185],[36,176],[0,165],[55,165]],[103,54,78,126],
    {forks:[[1,166,'tower'],[2,158,'steps'],[2,82,'tower'],[3,132,'canopy'],[4,79,'lift']],
     piers:[[1,123],[2,110]],dew:[3,0.16],
     raft:1,fall:2,ports:{F5:155,L2:151},wind:2,
     ribs:[[1,140,4],[3,102,3]]});
  plan('L2','속 빈 기둥',[24,9,4,2],'갈래 기둥',[[0,135],[28,135],[28,150],[0,150],[37,150]],[68,44,119,96],
    {forks:[[1,107,'steps'],[2,96,'vault'],[3,69,'tower'],[4,54,'steps']],
     piers:[[3,81]],dew:[4,0.9],
     raft:2,at:{L3:3,R1:2},ports:{L1:28}});
  plan('L3','멈춘 수액',[20,9,4,2],'외길',[[0,76]],[],
    {gift:['focus',0,0.48],presses:[[0,0.7,0.7]],bark:'L2',short:true});
  plan('L4','조여 오는 뿌리',[16,9,4,4],'ㄹ',[[0,142],[85,142],[85,142],[19,142],[19,81],[19,148]],[126,100,126,61,37],
    {presses:[[0,0.34,0],[0,0.5,0.67],[0,0.64,1.4]],at:{D1:0,L3:5},high:[0],
     ribs:[[3,88,4],[5,68,-4],[5,98,4]]});
  plan('U1','엉킨 수관',[16,4,4,3],'감긴 수관',[[15,140],[34,140],[5,140],[0,140]],[122,98,123],
    {forks:[[1,55,'steps'],[2,51,'tower'],[3,20,'steps'],[3,80,'chute']],
     piers:[[1,87]],dew:[2,0.52],
     raft:2,at:{D5:3},ports:{U2:38},
     ribs:[[0,72,3],[3,37,4],[3,65,-4],[3,92,5]]});
  plan('U2','고치의 요람',[16,7,5,2],'고치방',[[0,160],[0,160],[0,160]],[45,114],
    {gift:['silk',0,0.63],ports:{U1:20,U3:140},wells:{2:'silk'}});
  room('U3','무너진 둥근터',[20,4,4,3],4,1,{boss:'두더지',tall:16,void:.44,silk:2,bark:'U4'});
  plan('U4','흙먼지 처마',[24,4,4,3],'외길',[[0,47]],[],
    {short:true,dew:[0,0.96]});

  // R. Two climbing shafts and a long hall connect the hub to the roots.
  plan('R1','뿌리 빗장',[28,9,4,4],'ㄱ',[[56,137],[56,137],[0,137],[0,61]],[81,112,33],
    {fall:1,at:{L2:3},ports:{R2:113}});
  plan('R2','나선 갱도',[28,13,4,4],'S',[[0,78],[0,78],[0,124],[64,124],[64,124],[24,124],[24,83]],[57,30,81,108,82,42],
    {raft:2,ports:{R3:22,R1:65},wind:4});
  plan('R3','떨어진 잎맥',[21,17,10,2],'ㄴ',[[0,190],[130,190],[130,190]],[146,173],
    {fall:2,at:{R4:0},ports:{R2:150},high:[0],
     ribs:[[0,34,5],[0,63,-4],[0,88,4],[0,112,3]]});
  plan('R4','뒷문',[16,17,5,2],'외길',[[0,52]],[],
    {short:true});

  // D. The firefly shelf has no steps. Only silk reaches it.
  plan('D1','맥박 틈새',[8,11,8,2],'ㄱ',[[104,181],[104,181],[0,181]],[154,127],
    {presses:[[2,0.24,0],[2,0.37,0.53],[2,0.51,1.2],[2,0.65,1.83]],bark:'L4',at:{L4:0},ports:{D2:31},high:[2]});
  plan('D2','빗물 굴뚝',[8,7,4,4],'쌍굴뚝',[[0,70],[0,70],[0,117],[7,117],[7,117],[7,117],[7,64]],[21,46,78,102,75,24],
    {forks:[[2,21,'tower'],[3,21,'tower'],[4,43,'vault'],[5,25,'lift']],
     piers:[[3,61]],dew:[4,0.62],
     ports:{D1:47,D3:48},at:{D6:4},wind:3});
  plan('D3','빛 끊긴 갈림길',[7,4,5,3],'세 갈래 암반',[[12,135],[12,142],[0,157],[14,157],[54,141]],[83,55,128,99],
    {forks:[[1,35,'steps'],[1,112,'lift'],[2,112,'tower'],[3,36,'vault'],[3,68,'silk'],[4,69,'steps']],
     piers:[[1,70],[3,82]],dew:[2,0.12],
     at:{D4:2,D5:3},ports:{D2:57,W1:119},high:[2]});
  plan('D4','매달린 샘',[2,4,5,4],'ㄱ',[[0,64],[0,64],[0,141],[0,85]],[18,42,68],
    {wells:{3:'silk'},gift:['light',3,0.18],at:{D3:2}});
  plan('D5','젖은 석주',[12,4,4,3],'ㄹ',[[0,109],[0,109],[20,110],[20,147]],[32,87,52],
    {raft:2,at:{D3:0,U1:3},ports:{D6:80},
     ribs:[[1,60,4],[3,86,-4],[3,112,3]]});
  plan('D6','고인 물방울',[12,7,4,2],'ㄴ',[[0,88],[12,88]],[32],
    {silk:1,at:{D2:0},ports:{D5:61},short:true});

  // W and E. Glowing seams on one side, wide gaps and silk rings on the other.
  plan('W1','검은 종유석',[9,2,4,2],'ㄱ',[[48,130],[48,130],[0,130]],[71,100],
    {silk:1,ports:{D3:107},at:{W2:2},
     ribs:[[2,41,-4],[2,65,3]]});
  plan('W2','거꾸로 선 숲',[6,1,3,3],'겹친 석림',[[8,122],[8,109],[8,100],[5,96],[0,100]],[32,79,58,81],
    {forks:[[1,94,'silk'],[2,51,'steps'],[3,27,'vault'],[4,27,'silk']],
     piers:[[3,45]],dew:[2,0.27],
     silk:2,at:{W1:0,W3:4}});
  room('W3','흰 그물집',[2,2,4,2],3,6,{boss:'동굴거미',tall:16,void:.42,silk:1});
  plan('W4','별빛 우물',[2,0,4,2],'계단',[[0,63],[0,104],[51,104],[51,141],[85,141]],[43,89,67,114],
    {silk:2,exit:['중층 서쪽',4,0.77],ports:{W3:19}});
  plan('E1','바람이 새는 틈',[18,2,4,2],'ㄴ',[[0,144],[83,144],[83,144]],[105,124],
    {silk:1,ports:{U3:30},at:{E2:2},wind:1,
     ribs:[[0,63,4]]});
  plan('E2','부러진 잔가지',[22,1,4,3],'갈라진 수관',[[0,125],[8,125],[22,125],[22,125],[22,150]],[84,110,39,68],
    {forks:[[1,49,'steps'],[2,36,'silk'],[3,93,'canopy'],[4,91,'silk']],
     piers:[[1,68]],dew:[3,0.43],
     silk:2,fall:2,at:{E1:0,E3:4},
     ribs:[[0,33,4],[2,72,4],[4,106,-4]]});
  room('E3','발자국 분지',[26,2,4,2],3,3,{boss:'뒤쥐',tall:16,void:.42,silk:1});
  plan('E4','첫 볕의 문',[26,0,4,2],'ㄷ',[[0,130],[0,56],[0,56],[0,130]],[17,40,17],
    {silk:2,exit:['중층 동쪽',3,0.85],ports:{E3:102},
     ribs:[[0,54,4],[0,79,-4],[3,46,-4],[3,73,5]]});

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
    y[n-1]=spec.short?15:int(13,15);
    for(let k=n-2;k>=0;k--)y[k]=y[k+1]+(spec.bands?(spec.high?.includes(k)?15:13):(k===0&&spec.tall||int(11,13)));
    const H=y[0]+5,cells=new Uint8Array(W*H).fill(1);
    const set=(a,b,t,u,v)=>{
      for(let j=Math.max(0,t);j<Math.min(H,u);j++)for(let i=Math.max(0,a);i<Math.min(W,b);i++)cells[j*W+i]=v;
    };
    const cut=(a,b,t,u)=>set(a,b,t,u,0),fill=(a,b,t,u)=>set(a,b,t,u,1);
    const filled=(i,j)=>i<0||j<0||i>=W||j>=H||cells[j*W+i]===1;
    const roof=k=>{
      if(!spec.bands)return k===n-1?3:y[k+1]+TH;
      const clearance=spec.high?.includes(k)?12:spec.short?7:9;
      return y[k]-clearance;
    };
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
        p.c=spec.ports?.[p.to]??Math.max(24,Math.min(W-24,col(spec.x?.[p.to]??p.at)));
        keep[p.k].push([p.c-(p.side==='up'?11:12),p.c+(p.side==='up'?11:12)]);
      }
    }
    const spots={};
    function reserve(k,f,size=4){
      const i=col(f);keep[k].push([i-size,i+size]);return [i,y[k]];
    }
    if(spec.dew)spots.dew=reserve(...spec.dew);
    for(const [k,f] of spec.buds||[])if(f>=0)reserve(k,f);
    if(spec.start)spots.start=reserve(...spec.start);
    if(spec.gift)spots.gift=reserve(spec.gift[1],spec.gift[2]);
    if(spec.exit)spots.exit=reserve(spec.exit[1],spec.exit[2],6);
    for(const [k,f,phase] of spec.presses||[]){const s=reserve(k,f,3);presses.push([s[0]*C,s[1]*C,phase])}
    if(spec.seal)keep[1].push([0,42]);

    if(spec.forks)Hazards.reserve(spec.id,keep);

    // Wells. Consecutive floors open at different places, so a climb crosses the room.
    for(let k=1;k<n;k++){
      if(spec.bands){
        const mid=spec.throats[k-1],half=spec.wind===k?11:8;
        gaps[k].push([mid-half,mid+half]);continue;
      }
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

    // A second well can serve two or more storeys, or give a way around
    // a solid pier. Reserve both landings before varying the floor heights.
    const spans={steps:12,tower:14,lift:12,vault:26,canopy:26,spring:12,chute:8,silk:14};
    for(const [k,x,kind] of spec.forks||[]){
      const half=spans[kind]/2;
      gaps[k].push([x-half,x+half,kind]);
    }

    // Excavate each storey in blocks. Roof and floor change level independently.
    for(let k=0;k<n;k++){
      const [left,right]=spec.bands?.[k]||[0,W];
      const steps=[];
      for(let i=left+2;i<right-2;){
        const w=int(5,12),b=Math.min(right-2,i+w);
        const level=clash(keep[k],i,b)||clash(gaps[k],i-1,b+1)||k<n-1&&clash(gaps[k+1],i-1,b+1);
        const lift=spec.bands?(level||steps.at(-1)||rnd()<.59?0:-1):level||steps.at(-1)?0:rnd()<.42?-pick([1,2,2,3]):0;
        const sag=spec.bands?(level?0:int(-1,1)):clash(keep[k],i,b)?0:pick([-1,0,0,1,1,2,k===n-1?3:2]);
        cut(i,b,roof(k)+sag,y[k]+lift);
        steps.push(lift);i=b;
      }
      // Walls are stacks of blocks with ledges and overhangs, never one slab.
      for(const side of ['left','right']){
        const door=wall[side][k];
        for(let j=roof(k)-1;j<y[k];){
          const u=Math.min(y[k],j+int(2,5)),thick=door?door-int(0,3):int(2,spec.bands?6:8);
          if(side==='left')fill(left,left+thick,j,u);else fill(right-thick,right,j,u);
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
    for(let k=1;k<n;k++)for(const [a,b] of gaps[k])cut(a,b,y[k]-1,spec.bands?roof(k-1)+2:y[k]+TH+2);

    // Columns split a long storey. Wells on either side keep both halves open.
    for(let k=0;k<n-1;k++){
      if(spec.bands||W<80||rnd()<.45||spec.tall&&k===0)continue;
      const w=int(4,8),i=int(20,W-28);
      if(clash(keep[k],i-3,i+w+3)||clash(gaps[k],i-3,i+w+3)||clash(gaps[k+1],i-3,i+w+3))continue;
      fill(i,i+w,roof(k)-1,y[k]);fill(i-2,i+w+1,roof(k),roof(k)+2);fill(i-1,i+w+2,y[k]-2,y[k]);
    }

    // Solid piers split intermediate floors into distinct galleries.
    for(const [k,x] of spec.piers||[]){
      fill(x-2,x+2,roof(k)-1,y[k]);
      fill(x-4,x+4,roof(k)-1,roof(k)+2);
      fill(x-3,x+3,y[k]-2,y[k]);
    }

    // A rib rises out of the floor. A pendant leaves a low passage under it.
    // Keep these separate from wells so a failed jump lands on the same route.
    for(const [k,x,height] of spec.ribs||[]){
      if(height>0){
        fill(x-3,x+4,y[k]-height,y[k]);
        fill(x-5,x+6,y[k]-2,y[k]);
      }else{
        fill(x-4,x+4,roof(k)-1,y[k]+height-1);
        fill(x-2,x+3,y[k]+height-1,y[k]+height);
      }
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
    function fork(k,a,b,kind){
      const x=(a+b)/2,lip=y[k],base=y[k-1],step=Math.round((base-lip)/3);
      if(kind==='silk'){
        anchors.push([(a+2)*C,(lip-3)*C],[(b-2)*C,(lip-3)*C]);
        add(x-2,lip,4,tread);
      }else if(kind==='spring'){
        add(x-3,base-3,6,'cap',{stem:3*C});
      }else if(kind==='chute'){
        add(a,lip,b-a,'fall');
      }else if(kind==='lift'){
        add(x-3,base-1,6,'raft',{dx:0,dy:(lip-base+1)*C,period:4.2});
      }else if(kind==='canopy'){
        // Two crowns at different heights. A dash or silk can take the high
        // line across the gap. Miss the crumbling perch and land on the
        // lower branches, still connected to both sides.
        add(x-5,lip-1,5,'fall');
        add(x+2,lip+2,5,tread);
        add(a,lip+step,5,tread);
        add(a+4,base-step,6,tread);
        add(b-7,base-step-1,6,tread);
        if(zone==='E')anchors.push([(x+2)*C,(lip-4)*C]);
      }else if(kind==='vault'){
        // A hanging rock island flanked by two climbs. Leave the underside
        // clear to let a runner change sides without climbing first.
        cut(a+3,b-3,roof(k)-2,lip);
        fill(x-4,x+4,lip,lip+2);
        fill(x-2,x+3,lip+2,lip+3);
        add(a,lip+step,5,tread);
        add(b-5,lip+step,5,tread);
        add(a+4,base-step,5,tread);
        add(b-10,base-step,5,tread);
        if(zone==='W')anchors.push([x*C,(lip-4)*C]);
      }else if(kind==='tower'){
        // Staggered branches in a continuous open shaft.
        const left=k%2===0;
        add(left?a:b-6,base-step,6,tread);
        add(left?b-6:a,lip+step,6,tread);
        add(x-2,lip,4,tread);
      }else{
        const left=k%2===1;
        add(left?b-5:a,base-step,5,tread);
        const edge=left?a:b-4;
        fill(edge,edge+4,lip+step,lip+step+2);
        fill(edge+1,edge+3,lip+step+2,lip+step+3);
      }
    }
    const budget={raft:spec.raft||0,caps:spec.caps||0,silk:spec.silk||0,fall:spec.fall||0};
    for(let k=1;k<n;k++)gaps[k].forEach(([a,b,style])=>{
      if(style){fork(k,a,b,style);return}
      const kind=spec.wells?.[k],R=y[k-1]-y[k],d=rnd()<.5?1:-1,edge=d>0?a:b;
      const ring=()=>anchors.push([(edge+d*2)*C,(y[k]-3)*C]);
      const cap=x=>add(x,y[k-1]-2,5,'cap',{stem:2*C});
      if(kind==='silk'){ring();anchors.push([((d>0?b:a)-d*2)*C,(y[k]-4)*C]);return}
      if(kind==='cap'){cap(Math.round((a+b)/2)-2);return}
      if(spec.bands){
        // Staggered take-offs inside the rock cut. The centre sometimes
        // carries a short optional thermal, always beside a jump route.
        const mid=(a+b)/2;
        const step=Math.round(R/3);
        const upper=y[k]+step,lower=y[k-1]-step;
        if(spec.wind===k){
          add(a+1,upper,5,tread);
          add(b-6,upper,5,tread);
          add(mid-2,lower,4,tread);
          add(mid-3,y[k],6,tread);
        }else if(k%2===0&&zone!=='F'){
          // Two low take-offs converge on a single high branch.
          add(a+1,lower,4,tread);
          add(b-5,lower,4,tread);
          add(mid-3,upper,6,tread);
        }else{
          // A stone lip on one side and a drop-through ledge opposite.
          const ledge=d>0?a:b-4;
          fill(ledge,ledge+4,upper,upper+2);
          add(d>0?b-5:a,upper,5,tread);
          add(mid-2,lower,4,tread);
        }
        if(kind==='shell')add(a,y[k],b-a,'shell');
        if(spec.bloom?.includes(k))add(a,y[k],b-a,'bloom');
        else if(spec.wind!==k){
          if(budget.raft>0){budget.raft--;add(mid-2,y[k-1]-2,4,'raft',{dx:0,dy:-(R-2)*C,period:5})}
          else if(budget.caps>0){budget.caps--;cap(mid-2)}
          else if(budget.fall>0){budget.fall--;add(mid-2,y[k],4,'fall')}
          else if(budget.silk>0){budget.silk--;ring()}
        }
        return;
      }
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
    surfaces.push(...extra);
    const r={id:spec.id,zone,name:spec.name,grid:spec.grid,w:W*C,h:H*C,surfaces,paths,anchors,presses,
      buds:[],cells,cols:W,rows:H,floors:y.map(v=>v*C)};
    r.openings=gaps.map(row=>row.map(([a,b,style])=>({left:a*C,right:b*C,style:style||'main'})));
    r.shape=spec.shape||(spec.boss?'공동':'복층');
    r.bands=y.map((row,k)=>{
      const [a,b]=spec.bands?.[k]||[0,W];
      return [a*C,(k===n-1?0:Math.floor((roof(k)+y[k+1])/2))*C,b*C,(k===0?H:Math.floor((roof(k-1)+row)/2))*C];
    });
    if(spec.wind){
      const k=spec.wind;
      r.vent={x:spec.throats[k-1]*C,y:y[k-1]*C,top:(y[k]-2)*C};
    }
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
    if(spots.dew)r.dew=mark(spots.dew);
    // Dew waits on a step away from the doors.
    if(!r.dew&&!spec.gift&&!spec.boss&&!spec.exit&&!spec.short){
      const quiet=surfaces.map((s,i)=>[s,i]).filter(([s])=>['slab','rock','log','ledge','glow'].includes(s.kind)&&
        s.y>5*C&&s.width>=3*C&&s.x>3*C&&s.x+s.width<(W-3)*C&&
        !paths.some(p=>Math.hypot(p.spawn.x-s.x-s.width/2,p.spawn.y-s.y)<760)&&
        !filled(Math.floor((s.x+s.width/2)/C),s.y/C-2));
      if(!quiet.length)return null;
      r.dew=[pick(quiet)[1]];
    }
    return Hazards.build(r,C)?r:null;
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
