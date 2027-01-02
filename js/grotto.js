// Silhouette layers, walkable surfaces and character are drawn independently.
// Only the actors and particles are redrawn each frame.
const Paint = (() => {
  const palettes = {
    A:['#061220','#113948','#287375','#7ed8bd','#e2ffbd','#6fcc86'],
    B:['#161324','#382839','#8b5545','#efac62','#fff0a7','#d5ac56'],
    S:['#1b1020','#472039','#9a433a','#f39752','#ffefae','#d47d4b'],
    F:['#100f27','#312044','#713762','#ed818e','#ffe0ab','#fb829b'],
    L:['#080f23','#162d4b','#375b84','#7dc8dd','#e9ffc9','#77a9be'],
    U:['#090e23','#1d2b50','#3b5995','#77b9ed','#eddaf3','#90a9e7'],
    D:['#061122','#152b4c','#235473','#51b5c6','#a4fff9','#40bbae'],
    W:['#08081b','#181439','#403071','#966bc4','#dfdcff','#ad8ee3'],
    R:['#101829','#233c3b','#516940','#adc36b','#f4f4ad','#93b766'],
    E:['#141526','#393042','#94534e','#ee9a58','#fff5bc','#e2b568']
  };
  const tau=Math.PI*2, {sin,cos,PI}=Math;
  // World coordinates stay in 40px blocks. Only the scenery and HUD are
  // drawn in screen space, so zoom does not change reach or hit boxes.
  const view={w:1920,h:1080,scale:2/3};
  let c, p, rand, room, scenery, foreground;
  function gradient(g,colors) {
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function vgrad(y,b,...cols){return gradient(c.createLinearGradient(0,y,0,b),cols)}
  function glow(x,y,r,color) {
    const g=gradient(c.createRadialGradient(x,y,0,x,y,r),[color+'af',color+'48',color+'00']);
    c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
  }
  function shape(fill,stroke,width) {
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function ellipse(x,y,w,h,fill,a=0,line,width=1) {
    c.beginPath(); c.ellipse(x,y,Math.abs(w),Math.abs(h),a,0,tau);shape(fill,line,width);
  }
  function poly(coords,fill,stroke,width=1){
    c.beginPath(); for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
    if(fill)c.closePath(); shape(fill,stroke,width);
  }
  function leaf(x,y,len,w,angle,color,lit){
    c.save();c.translate(x,y);c.rotate(angle); c.beginPath(); c.moveTo(0,0);
    c.quadraticCurveTo(-w,-len*.44,0,-len);
    c.quadraticCurveTo(w,-len*.36,0,0); shape(color);
    if(lit){c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(w,-len*.36,0,-len);shape(lit)}
    c.restore();
  }
  function tuft(x,y,size,color,lit,n=9) {
    for(let i=0;i<n;i++)leaf(x,y,(.28+rand()*.72)*size,size*(.07+rand()*.24),rand()*2.85-1.45,color,lit);
  }
  function frond(x,y,size,a,color,lit){
    c.save(); c.translate(x,y); c.rotate(a);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(0,-size*.7,size*.34,-size);shape(null,color,size*.018);
    for(let i=0;i<10;i++){
      let k=i/11, xx=k*k*size*.34, yy=-size*k*(1.4-.4*k), len=size*(.3-.2*k);
      leaf(xx,yy,len,len*.2,1.28,color,lit);
      leaf(xx,yy,len,len*.22,-1+.92*k,color,lit);
    }
    c.restore()
  }
  function vine(x,y,len,color,accent){
    let X=x,Y=y,phase=rand()*tau;
    for(let i=10;i<=len;i+=10){
      let xx=x+sin(i*.022+phase)*7;
      poly([X,Y,xx,y+i],null,color,1.6);
      X=xx;Y=y+i;
      if(rand()>.47)leaf(X,Y,11+rand()*18,7,PI+(rand()>.5?1:-1)*.77,color,accent)
    }
    if(accent && rand()>.35)ellipse(X,Y+1,2.5,5,accent);
  }
  function root(points,width,color,light){
    // Construct a tapering, fluted root along a cubic Bezier.
    const [a,b,d,e,f,g,h,i]=points;
    const curve=[];
    for(let n=0;n<=60;n++){
      const t=n/60,k=1-t;
      const x=k**3*a+3*k*k*t*d+3*k*t*t*f+t**3*h;
      const y=k**3*b+3*k*k*t*e+3*k*t*t*g+t**3*i;
      const u=k*k*(d-a)+2*k*t*(f-d)+t*t*(h-f),v=k*k*(e-b)+2*k*t*(g-e)+t*t*(i-g);
      const r=width*(k**1.5+.014)*(1+sin(21*t)*.05)/(Math.hypot(u,v)||1);
      curve.push([x,y,-v*r,u*r]);
    }
    const offset=(s,z=0)=>curve.map(([x,y,u,v],n)=>{
      const t=s+sin(n*.25+z)*.045;return [x+t*u,y+t*v]
    });
    poly([...offset(-1).flat(),...offset(1).reverse().flat()],color);
    if(light)for(let n=-.93;n<1;n+=.26){
      poly([...offset(n,n).flat(),...offset(n+.09,n+1).reverse().flat()],light);
    }
  }
  function mushroom(x,y,size,color,rim,lit){
    c.save(); c.translate(x,y);c.scale(size,size);
    c.beginPath();c.moveTo(-19,1);c.bezierCurveTo(7,-36,-14,-61,-5,-99);
    c.lineTo(10,-99);c.bezierCurveTo(0,-61,24,-27,12,0);shape(vgrad(-94,0,rim,color));
    ellipse(0,-96,58,14,rim);
    if(lit)for(let i=-53;i<=53;i+=6)poly([i,-96,i*.16,-85],null,color,1.5);
    c.beginPath();c.moveTo(-59,-97);c.bezierCurveTo(-35,-132,24,-164,59,-97);
    c.quadraticCurveTo(1,-88,-59,-97);shape(lit?vgrad(-138,-90,p[4],p[5],color):color);
    if(lit){
      for(let i=0;i<6;i++){
        const a=(rand()-.5)*72;
        ellipse(a,-102-rand()*(21-Math.abs(a)*.4),rand()*5+2,2.5,rim)
      }
      glow(0,-95,77,rim);
    }
    c.restore();
  }
  function acorn(x,y,s,a){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
    ellipse(0,0,85,133,vgrad(-117,133,p[3],p[2],p[1]));
    for(let i=-4;i<=4;i++){
      c.beginPath();c.moveTo(i*18,-47);c.quadraticCurveTo(i*24,70,0,137);shape(null,p[3]+'39',3);
    }
    ellipse(0,-76,97,58,p[1]);
    for(let j=0;j<4;j++)for(let i=-6;i<7;i++){
      ellipse(i*14+(j%2)*6,-48-16*j-i*i*.67,8,11,p[1],0,p[2],1.6);
    }
    root([0,-109,0,-149,-14,-163,38,-179],14,p[1],p[3]+'55');
    c.restore();
  }
  function habitat(x,y,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha=.76;
    if(room.zone==='B') {
      acorn(-142,-174,1.6,-.41);acorn(117,-123,1.25,.64);acorn(-14,-38,.79,-1.09);
    }else if(room.zone==='F'||room.zone==='A'){
      let s=room.zone==='A'?.63:1.3;
      for(let [x,h] of [[-114,2.1],[36,2.85],[139,1.34],[0,1.12]])mushroom(x,0,h*s,p[1],p[2],false);
    }else if(room.zone==='S') {
      for(let j=0;j<4;j++){
        ellipse((j%2?1:-1)*230,j*47,380,135,vgrad(j*47-139,88,p[3],p[2],p[1]),j%2?-.19:.19)
      }
      for(let d of [-1,1])root([d*172,36,d*87,-172,d*191,-195,d*164,-354],49,p[1],p[3]+'44');
    }else if(['D','W'].includes(room.zone)){
      for(let i=-3;i<4;i++){
        const u=i*55,r=rand()*185+82;
        poly([u-53,0,u-19,-r*.68,u+15,-r,u+39,-r*.57,u+58,8],vgrad(-r,0,p[3],p[1]));
        poly([u-53,0,u+15,-r,u+30,1],p[1]+'aa')
      }
    }else{
      for(let j=-2;j<3;j++){
        root([0,100,j*248,-205,-j*89,-341,j*241,-852],102,p[1],p[3]+'32');
      }
    }
    c.restore();
  }
  // Landmarks use the room coordinates, so each return to the junction has
  // the same sight line even when approached from the other entrance.
  function landmark(){
    c.save();
    switch(room.id){
      case 'A3':
        for(let i=0;i<8;i++){
          let t=i/7;
          let x=439+94*i, y=524-137*sin(t*PI);
          ellipse(x,y,99,127,p[1]+'ad',t-.5,p[3]+'83',4);
          ellipse(x-20,y-80,37,13,p[3]+'56',t-.6);
        }
        break;
      case 'B2':
        glow(812,467,317,p[3]);
        for(let d of [-1,1]){
          c.save();c.translate(812,662);c.scale(d,1);c.rotate(.11);
          c.beginPath();c.moveTo(0,-6);c.bezierCurveTo(312,-34,274,-346,34,-521);
          c.lineTo(93,-340);c.lineTo(61,-301);c.lineTo(109,-245);c.lineTo(37,-210);
          c.lineTo(74,-115);c.closePath();
          shape(vgrad(-470,-16,p[2],p[1],p[0]),p[3],4);
          for(let j=0;j<9;j++){
            c.beginPath();c.moveTo(45,-486);
            c.bezierCurveTo(235,-193,57+j*28,-184,33,-61);
            shape(null,p[3]+'39',3);
          }
          c.restore()
        }
        root([815,624,676,368,987,258,824,136],16,p[2],p[4]+'69');
        for(let i=0;i<4;i++)leaf(843,192,78+i*12,66,i%2?-.77+i*.13:1+i*.12,p[2],p[3]);
        break;
      case 'S3':
        for(let d of [-1,1]){
          c.save(); c.translate(864,688);c.scale(d,1);
          for(let i=0;i<10;i++){
            const x=120+i*66,y=-17-i*38;
            poly([x-86,360,x-19,y-70,x+226,y-186,x+255,360],vgrad(y-176,300,p[3],p[2],p[1]));
            poly([x-86,360,x-19,y-70,x+226,y-186,x+46,y-38],p[1]+'71');
          }
          for(let j=0;j<3;j++)root([56+j*61,10,206+j*42,-112,170+j*93,-254,64+j*141,-289],32+j*4,p[1],p[3]+'6a');
          c.restore();
        }
        break;
      case 'F4':
        for(let i=0;i<21;i++){
          let x=811+rand()*482-241, y=134+rand()*403;
          let hue=i%3?'#ffa34f':'#ee6750';
          c.beginPath();c.moveTo(796+(x-811)*.5,650);
          c.bezierCurveTo(x+169,518,x-162,y+80,x,y);
          shape(null,p[1],18);shape(null,hue,8);
          ellipse(x,y,18,36,vgrad(y-34,y+34,'#ffdfa1',hue,p[2]),.31,p[1],4);
          for(let j=0;j<9;j++)ellipse(x+rand()*16-6,y+rand()*33-26,2,3,p[2]);
        }
        break;
      case 'D4':
        for(let i=0;i<31;i++){
          const x=246+rand()*373;
          poly([x,0,x+rand()*43,670],null,p[4]+'28',1+rand()*3);
        }
        glow(452,230,173,'#9de6b0');
        break;
      case 'U3':
        ellipse(914,473,407,346,p[1]);
        for(let i=0;i<5;i++){
          const x=645+i*96;
          root([x,578,x+149,456,x+61,289,x+248,142],34,p[0],p[2]);
          root([x+16,577,x+161,456,x+74,289,x+266,142],10,p[3]+'63');
        }
        break;
      case 'E3':
        for(let i=0;i<8;i++){
          let x=441+i*138;
          root([x,706,x-67,461,x-210,493,x-133,209+i*18],46,p[1],p[3]+'60');
        }
        break;
    }
    c.restore()
  }
  function backdrop(){
    let {w,h}=room;
    c.fillStyle=vgrad(0,h,p[0],p[2],p[3],p[1]);c.fillRect(0,0,w,h);
    // Distant openings and a ridge of much larger plant silhouettes.
    for(let y=h-340;y>-40;y-=660)for(let x=0;x<w;x+=850){
      const xx=Math.min(x+644,w-190);
      glow(xx,y-36,470,p[3]); glow(xx,y,262,p[4]);
      for(let i=0;i<15;i++){
        let u=x+rand()*884;
        root([u,y+446,u-130,y+169,u+270,y+82,u+rand()*271-70,y-524],29+rand()*102,p[1]+'33');
        tuft(u,y+196,127,p[1]+'4a');
      }
    }
    for(let i=-120;i<w+240;i+=210+rand()*200){
      let r=61+rand()*84;
      c.globalAlpha=.37;
      root([i,-310,i-283,240,i+214,h*.59,i-102,h+240],r,p[1],p[2]);
      for(let k=0;k<4;k++)vine(i+rand()*160,0,rand()*(h-110),p[1],p[2]);
    }
    c.globalAlpha=1;
    for(let y=h-99;y>120;y-=690){
      for(let x=0;x<w;x+=850){
        if(y===h-99&&room.id!=='B2')habitat(x+245,y,1+rand()*.49);
        for(let j=0;j<24;j++){
          let ax=x+rand()*930;tuft(ax,y+25,70+rand()*99,p[1]+'93',p[2]+'28');
          if(j%3===0)frond(ax,y+33,72+rand()*174,rand()*1.9-1,p[1]+'92');
        }
      }
      if(y===h-99){
        c.fillStyle=vgrad(y-70,y+117,p[1]+'00',p[1]+'eb');c.fillRect(0,y-70,w,187);
      }
    }
    landmark();
    // Soft shafts of light cut through the suspended dust.
    c.save();c.globalCompositeOperation='screen';
    for(let x=417;x<w+480;x+=531+rand()*270){
      let y=-20;
      for(let i=0;i<15;i++){
        let top=x+rand()*199,l=rand()**2*103+3;
        poly([top,y,top+l,y,top+l-403,h,top-449,h],vgrad(0,h,p[4]+'14',p[3]+'10',p[3]+'00'))
      }
    }
    c.restore();
    for(let i=0;i<w*h/2430;i++){
      let x=rand()*w,y=rand()*h;ellipse(x,y,rand()*2,rand()*2,p[4]+'66');
    }
    for(let d of [-1,1]){
      c.save();if(d>0){c.translate(w,0);c.scale(-1,1)}
      root([-134,-102,434,23,-168,h*.47,324,h*.87],179,p[0]+'f4',p[1]+'93');
      root([-160,107,40,290,389,-94,652,-103],113,p[0],p[1]+'b0');
      root([-28,11,249,83,287,22,482,332],39,p[1],p[3]+'24');
      for(let i=0;i<19;i++){
        const x=rand()*w*.47;
        vine(x,-20,(1-x/w)*(75+rand()**2*360),p[0],p[2]);
        tuft(x,5,67+rand()*110,p[0]);
      }
      for(let i=0;i<15;i++)tuft(rand()*90,rand()*h,157,p[0],p[1]);
      c.restore()
    }
    for(let i=0;i<w;i+=37){
      let h=rand()*62+87*(.5+.5*cos(11*i/w));
      ellipse(i,-26,95,h,p[0]);
      if(room.zone==='D'||room.zone==='W')poly([i-27,0,i+27,0,i+12,53+rand()*179],p[0]);
    }
    if(room.id==='W3'){
      for(let i=0;i<18;i++){
        let a=tau*i/18,b=tau*(i+1)/18;
        poly([830,226,830+cos(a)*1153,226+sin(a)*1153],null,p[4]+'66',1.4);
        for(let j=1;j<12;j++) {
          let x=j*59; c.beginPath(); c.moveTo(830+cos(a)*x,226+sin(a)*x);
          c.quadraticCurveTo(830+cos(a+.175)*x*.9,226+sin(a+.175)*x*.9,830+cos(b)*x,226+sin(b)*x);shape(null,p[4]+'55',1);
        }
      }
    }
  }
  function arch(x,y,closed,final=false) {
    c.save();c.translate(x,y); if(final)c.scale(1.3,1.3);
    let rim=closed?p[2]:'#fbe6a1';
    if(!closed)glow(0,-79,136,'#ffcb71');
    c.beginPath();c.moveTo(-63,0);c.lineTo(-59,-78);c.bezierCurveTo(-57,-170,57,-170,59,-78);
    c.lineTo(62,0);shape(vgrad(-140,0,p[0],p[1],closed?p[0]:'#b17949'),p[0],12);
    for(let d of [-1,1]){
      root([d*70,9,d*40,-25,d*92,-134,-d*23,-150],22,p[1],p[3]+'4f');
      root([d*68,0,d*84,-74,d*49,-151,d*3,-123],13,p[0],p[2]);
      tuft(d*66,-2,69,p[1],p[3]);
      for(let i=0;i<6;i++)leaf(d*(25+i*5),-136+i*7,32-i*2,12,d*.91,p[1],p[5]);
    }
    c.beginPath(); c.moveTo(-43,0);c.lineTo(-43,-82);c.arc(0,-82,43,PI,tau);c.lineTo(43,0);shape(null,rim,2);
    if(closed) {
      for(let i=0;i<3;i++)root([-48,-34*i-12,19,-12-i*38,-17,-49-i*20,53,-24-i*39],7,p[1],p[2]);
    }else{
      for(let i=0;i<18;i++)ellipse(rand()*74-37,-rand()*105,1,1.5,rim);
      glow(0,-6,46,'#ffc461');
    }
    poly([0,-173,12,-153,0,-133,-12,-153],p[0],rim,2);
    poly([0,-162,4,-153,0,-144,-4,-153],rim);
    c.restore();
  }
  function moss(x,y,width){
    for(let i=0;i<width;i+=8){
      let j=x+i,h=rand()*12;
      ellipse(j,y+4,rand()*13+5,h,p[2]);
      if(rand()<.39)vine(j,y+7,rand()*91,p[1],p[5]);
    }
    for(let i=0;i<width;i+=4){
      let j=x+i,h=rand()*6;
      ellipse(j,y+1,rand()*6+4,4+h,p[5]);
      ellipse(j,y-2,rand()*6+3,2+h*.53,p[4]+'bc');
      if(rand()<.39)tuft(j,y-2,rand()*17+4,p[5],p[4],5);
    }
  }
  function ledge({x,y,width:w,kind,stem=80}){
    if(kind==='cap'){
      // The luminous, slightly concave rim is the pogo surface.
      let u=x+w*.5;
      root([u,y+stem+18,u+27,y+stem*.8,u-17,y+stem*.6,u,y-8],39,p[1],p[3]+'59');
      ellipse(u,y+32,w*.49,31,p[4]);
      for(let i=0;i<=20;i++){
        let q=PI*i/20;
        poly([u,y+63,u+cos(q)*w*.47,y+24+sin(q)*16],null,p[2],2)
      }
      c.beginPath();c.moveTo(x-6,y+29);c.quadraticCurveTo(x+5,y-3,x+28,y-3);c.lineTo(x+w-28,y-3);
      c.quadraticCurveTo(x+w,y,x+w+6,y+29);c.quadraticCurveTo(u,y+43,x-6,y+29);
      shape(vgrad(y,y+38,'#ffdaab','#fc686c','#9a293d'),p[0],3);
      for(let i=0;i<8;i++)ellipse(x+w*(i+.5)/8,y+11+rand()*11,rand()*6+4,4,'#ffe9b8');
      for(let i=-1;i<=1;i++)poly([u-6+i*17,y-14,u+i*17,y-21,u+6+i*17,y-14],null,'#fff1af',2.6);
      return;
    }
    if(kind==='log'){
      root([x,y+9,x+w*.58,y+5,x+w*.75,y+19,x+w+6,y+1],27,p[0],p[2]);
      root([x+w,y+16,x+w*.66,y+36,x+w*.67,y+6,x,y+6],19,p[1],p[2]);
      for(let u=x+13;u<x+w;u+=41)vine(u,y+4,rand()*131,p[1],p[3]);
    }else{
      c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-9,y+25);
      c.lineTo(x+w*.7,y+41);c.lineTo(x+w*.44,y+66);c.lineTo(x+w*.2,y+38);c.lineTo(x+7,y+22);
      c.closePath();shape(vgrad(y,y+70,p[2],p[1],p[0]),p[0],5);
      for(let u=x+13;u<x+w;u+=41)vine(u,y+12,rand()*91,p[1],p[3]);
    }
    ground(x,y,w);
  }
  function ground(x,y,w){
    if(room.zone==='S'){
      c.fillStyle=vgrad(y-5,y+28,p[4],p[3],p[2]);c.fillRect(x,y-4,w,30);
      for(let a=0;a<w;a+=5)ellipse(x+a,y+rand()*12,2,1,p[2]);
    }else moss(x,y,w);
  }
  // Cache nearby terrain tiles, not a bitmap the size of the whole level.
  const tiles=new Map(),size=768;
  const mass=['rock','slab','sand'];
  // Neighbouring blocks share one face. Only the outline of the union is lit.
  function rockface(x,y,solids){
    c.save();c.beginPath();
    for(const s of solids)c.rect(s.x,s.y,s.width,s.depth||room.h-s.y);
    c.fillStyle=p[0];c.fill();c.clip();
    for(let v=Math.floor(y/88)-1;v*88<y+size+88;v++)for(let u=Math.floor(x/104)-1;u*104<x+size+104;u++){
      seedAt(u*7919+v*104729+11);
      const a=u*104+(v%2?48:0)+rand()*30,b=v*88+rand()*26,w=66+rand()*46,k=46+rand()*34;
      poly([a,b+12,a+w*.4,b,a+w,b+10,a+w*.86,b+k*.8,a+w*.42,b+k,a+7,b+k*.6],p[1]+'3d');
      poly([a,b+12,a+w*.4,b,a+w,b+10,a+w*.45,b+20],p[2]+'2e');
      if(rand()<.16)root([a,b,a+90,b+40,a-60,b+90,a+50,b+170],9,p[1]+'7a');
    }
    for(const s of solids){
      if(s.y>0){c.fillStyle=vgrad(s.y,s.y+118,p[2]+'d0',p[1]+'92',p[0]+'00');c.fillRect(s.x,s.y,s.width,118)}
      if(s.depth){const b=s.y+s.depth;c.fillStyle=vgrad(b-64,b,p[1]+'00',p[1]+'c8');c.fillRect(s.x,b-64,s.width,64)}
    }
    for(const e of room.sides){
      const far=e.x-e.dir*62;
      c.fillStyle=gradient(c.createLinearGradient(e.x,0,far,0),[p[2]+'a0',p[1]+'70',p[0]+'00']);
      c.fillRect(Math.min(e.x,far),e.y,62,e.h);
    }
    c.restore();
  }
  // Chipped blocks along a wall stay within the collision margin.
  function cliff({x,y,h,dir}){
    seedAt(x*31+y*577);
    for(let v=y+4;v<y+h-8;){
      const len=Math.min(y+h-v,24+rand()*46),out=3+rand()*8;
      poly([x-dir*16,v,x+dir*out*.6,v+3,x+dir*out,v+len*.35,x+dir*out*.5,v+len-2,x-dir*16,v+len],p[1],p[0],2);
      poly([x-dir*12,v+2,x+dir*out*.6,v+3,x+dir*out,v+len*.35,x-dir*7,v+len*.3],p[2]);
      if(rand()<.12)tuft(x,v+len*.5,30,p[1],p[5],6);
      v+=len+rand()*9;
    }
  }
  function ceiling(x,y,w){
    seedAt(x*89+y*211);
    for(let u=x+9;u<x+w-6;u+=22+rand()*24){
      const k=8+rand()*15;
      poly([u-15,y-6,u+15,y-6,u+8,y+k*.4,u+rand()*6-3,y+k],p[1],p[0],2);
      if(rand()<.2)vine(u,y+3,24+rand()*66,p[1],p[5]);
      else if(room.zone==='D'||room.zone==='W')if(rand()<.3)poly([u-9,y,u+9,y,u+2,y+30+rand()*34],p[1],p[2],1);
    }
  }
  function tile(tx,ty){
    const id=tx+ty*100;
    if(tiles.has(id))return tiles.get(id);
    const ctx=c, layerCanvas=layer(size,size),x=tx*size,y=ty*size;
    c.translate(-x,-y);
    const near=(u,v,w,h,pad=170)=>u<x+size+pad&&u+w>x-pad&&v<y+size+pad&&v+h>y-pad;
    const solids=room.surfaces.filter(s=>mass.includes(s.kind)&&near(s.x,s.y,s.width,s.depth||room.h-s.y));
    const tops=[];
    for(const s of solids)if(s.y>0)for(let u=0;u<s.width;u+=320){
      const w=Math.min(320,s.width-u);if(near(s.x+u,s.y,w,1))tops.push([s.x+u,s.y,w]);
    }
    for(const [u0,v,w] of tops){
      seedAt(u0*167+v);
      for(let u=u0+12;u<u0+w-8;u+=27+rand()*64){
        let large=rand()>.58;
        tuft(u,v+5,large?58:26,p[1],p[2]);
        if(large)frond(u,v+3,46+rand()*60,rand()*1.75-.77,p[1],p[3]+'9a');
        if(rand()<.3)mushroom(u,v,.13+rand()*.21,p[1],p[4],true);
      }
    }
    rockface(x,y,solids);
    for(const e of room.sides)if(near(e.x,e.y,1,e.h))cliff(e);
    for(const s of solids)if(s.depth&&near(s.x,s.y+s.depth,s.width,1))ceiling(s.x,s.y+s.depth,s.width);
    for(const [u,v,w] of tops){seedAt(u*55+v*301);ground(u,v,w)}
    for(const s of room.surfaces)if(['ledge','log','cap'].includes(s.kind)&&near(s.x,s.y,s.width,90)){
      seedAt(s.x*55+s.y*301);ledge(s);
    }
    seedAt(118);
    if(room.exit){
      let m=World.point(room,room.exit.slice(1));arch(m.x,m.y,false,true);
    }
    c=ctx;
    if(tiles.size>=16)tiles.delete(tiles.keys().next().value);
    tiles.set(id,layerCanvas);
    return layerCanvas;
  }
  function seedAt(seed){
    rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  }
  function bud(x,y,t,on){
    c.save();c.translate(x,y);const sw=sin(t*2)*6;
    glow(0,-71,92,on?'#ffe77c':'#ff8542');
    poly([0,0,sw,-67],null,'#b0d88d',6);
    for(const d of [-1,1])leaf(0,-8,52,25,d*1.02,'#3b8c67','#8bc66e');
    for(let i=0;i<9;i++)leaf(sw,-68,on?39:45,23,on?tau*i/9:(i-4)*.19,
      on?'#ffb458':'#fd6747',on?'#fff1a8':'#ffc06f');
    ellipse(sw,-68,14,14,'#632e35',0,'#ffe19c',2);
    ellipse(sw,-68,8+sin(t*4),8+sin(t*4),'#fff3a5');
    if(!on)poly([sw-9,-133,sw,-122,sw+9,-133],null,'#fff3c4',3);
    c.restore()
  }
  function thornBed(x,y,w){
    // Two layers of crossed vines, with a bright tip at the contact edge.
    c.fillStyle=vgrad(y-54,y+25,'#ed593900','#f04d4b65','#37152d00');
    c.fillRect(x,y-54,w,79);
    for(let row=0;row<2;row++){
      const count=Math.ceil(w/(row?28:20)),step=w/count;
      for(let i=0;i<count;i++){
        const u=x+(i+.5)*step,v=y+(row?8:0);
        const tip=u+8*sin(i*18+row),h=(row?42:26)+8*cos(i*4);
        poly([u-17,v+10,u-10,v-13,tip,v-h,u+8,v-14,u+19,v+10],
          row?'#941e45':'#601539','#370e2a',3);
        poly([tip,v-h,u+9,v-11,u,v-6],row?'#fe674f':'#dd354b');
        if(row)poly([u-4,v-23,tip,v-h,u+5,v-21], '#ffdeb0');
      }
    }
    for(let j=0;j<2;j++){
      const pts=[];
      for(let i=0;i<=w;i+=5)pts.push(x+i,y+7+6*sin(i*.1+j*PI));
      poly(pts,null,'#461331',9);poly(pts,null,j?'#ba3751':'#eb7058',3);
    }
  }
  function bentRoot(q,base){
    const {bank,dir,y,width:w}=q;
    const end=Math.abs(q.x+w/2-bank),sag=y-base;
    c.save();c.translate(bank,base);c.scale(dir,1);
    const pts=[];
    for(let i=0;i<=20;i++){
      const f=i/20;
      pts.push(-64+(end-w/2+64)*f,145*(1-f)**3+sag*f*f+12);
    }
    pts.push(end+w/2,sag+12,end+w/2+26,sag+27,end+w/2+31,sag+48,end+w/2+15,sag+56);
    poly(pts,null,p[0],29);poly(pts,null,'#784834',22);poly(pts,null,'#ca8053',7);
    poly([end-w/2,sag,end+w/2,sag],null,'#ffdfa0',6);
    for(let i=0;i<6;i++)leaf(end-80+i*31,sag+15,20+i%3*10,12,2.3+i%2,p[2],p[3]);
    leaf(end+w/2-12,sag,33,18,.95,'#80cc95','#d3ffb5');
    c.restore();
  }
  function cobweb(x,top,w,y,t){
    const cx=x+w*.52+3*sin(t*3),cy=y-95;
    const ring=(i,r)=>{
      const a=i*tau/12,dx=cos(a),dy=sin(a);
      const len=Math.min(w*.49/Math.abs(dx),(dy<0?cy-top:y-cy)/Math.abs(dy));
      return [cx+r*dx*len,cy+r*dy*len];
    };
    for(let i=0;i<12;i++){
      poly([cx,cy,...ring(i,1)],null,'#dddfffaa',2);
      for(const r of [.18,.34,.55,.8,1]){
        c.beginPath();c.moveTo(...ring(i,r));
        c.quadraticCurveTo(...ring(i+.5,r*.76),...ring(i+1,r));
        shape(null,'#ceeaff90',1.6);
      }
      if(i%2)ellipse(...ring(i,.55),3,4,'#eeffff');
    }
  }
  function hazards(state){
    const t=state.pressTime;
    for(const h of state.live.hazards){
      const {x,y,top,w,kind,warning}=h,m=x+w/2;
      if(x+w<state.cam.x-70||x>state.cam.x+view.w+70||top>state.cam.y+view.h+10||y<state.cam.y)continue;
      if(kind==='thorn'){thornBed(x,y,w);continue}
      if(kind==='web'){if(!h.torn)cobweb(x,top,w,y,t);continue}
      if(kind==='sand'){
        c.fillStyle=vgrad(y-6,y+42,'#ffdb82','#d88533','#be531c00');c.fillRect(x,y-6,w,48);
        for(let i=0;i<65;i++){
          const u=x+((i*79+h.variant*t*168)%w+w)%w;
          ellipse(u,y-6+i%23,2+i%5,1.6,i%3?'#90472b':'#fff9ae');
        }
        for(let i=0;i<4;i++){
          const u=x+w*(i+.5)/4;
          poly([u-11*h.variant,y,u,y+8,u-11*h.variant,y+16],null,'#fff7ce',3);
        }
        continue;
      }
      if(kind==='gust'){
        c.save();c.beginPath();c.rect(x,top,w,y-top);c.clip();
        const d=h.variant,strength=Math.abs(h.force);
        for(let i=0;i<24;i++){
          const u=x+((i*131+d*(t*65+Math.max(0,h.age-.8)*530))%w+w)%w;
          const v=top+20+i*47%(y-top-40)+9*sin(i+t*4);
          c.globalAlpha=strength?.86:warning?.67:.24;
          leaf(u,v,17,9,d*1.5+.32*cos(t*6+i),'#d0ea83','#fffcd8');
          if(strength)poly([u,v,u-d*40,v+4,u-d*(55+strength*.24),v+2],null,'#fffdcd99',2);
        }
        c.restore();continue;
      }
      const worm=kind==='worm',stone=kind==='rockfall';
      if(worm){
        ellipse(m,y,w*.64,15,'#3c2124',0,'#9d6447',5);
        ellipse(m,top,w*.6,10,'#321d22');
      }
      if(warning){
        glow(m,y-6,76,'#ea5740');
        for(let i=0;i<13;i++){
          const f=(i*.37+t*2.65)%1;
          const v=worm?y-50*sin(PI*f):top+f*f*(y-top);
          ellipse(m+(42+7*sin(73*t))*sin(i*81),v,3+i%4,3,'#ffcc83',t+i);
        }
        for(const d of [-1,1]){
          const u=m+d*(62+6*cos(25*t));
          poly([u+9*d,y-24,u,y-15,u+9*d,y-6],null,'#ffb785',3);
        }
      }
      if(worm){
        if(h.head>=y||h.tail<=top)continue;
        c.save();c.beginPath();c.rect(x-25,top,w+50,y-top);c.clip();
        for(let i=19;i>=0;i--){
          const v=h.head+24+i*24,phase=v*.021+5*t;
          const r=49+4*sin(i*.65+10*t)-Math.max(0,3-Math.min(i,19-i))*4;
          c.save();c.translate(m+12*sin(phase),v);c.rotate(-.24*cos(phase));
          const band=i===5||i===6;
          ellipse(0,0,r,29,band?'#ef9961':'#af4756',0,'#713045',3);
          ellipse(7,-3,r*.76,23,band?'#ffbd80':'#e4746a');
          ellipse(21,-4,8,6,'#ffdec3aa',-.3);
          c.restore();
        }
        c.restore();continue;
      }
      if(h.impact>=0&&(!stone||h.impact<.5)){
        if(h.impact<.42)for(let i=0;i<14;i++){
          const f=h.impact/.42;
          ellipse(m+f*126*cos(i*42),y-(30+7*i)*4*f*(1-f),7*(1-f),5*(1-f),stone?'#feb473':'#aeeffc',f*8);
        }
        continue;
      }
      const u=m+(warning?4*sin(55*t):0),v=h.falling?h.tip:top+(stone?52:104);
      if(stone){
        poly([u-46,v-58,u-21,v-83,u+25,v-78,u+50,v-39,u+21,v,u-23,v-5],'#804430','#422133',5);
        poly([u-46,v-58,u+17,v-52,u+21,v,u-23,v-5],'#bd7150');
        poly([u-46,v-58,u-21,v-83,u+25,v-78,u+17,v-52],'#e6a665');
        poly([u-23,v-5,u+21,v,u+50,v-39],null,warning?'#ffeded':'#ffb45b',4);
      }else{
        poly([u-40,v-106,u+38,v-107,u+19,v-48,u,v],'#4f779a','#183854',4);
        poly([u-12,v-106,u+22,v-90,u,v],'#9bddea');
        poly([u-9,v-42,u,v,u+11,v-26],null,warning?'#ff937d':'#efffff',5);
      }
    }
  }

  function liveTerrain(state){
    const {live,cam,t,pressTime}=state;
    for(const [i,q] of live.surfaces.entries()){
      const {x,y,width:w,kind}=q;
      if(q.gone&&kind!=='bloom')continue;
      if(kind==='raft'){
        const r=room.surfaces[i],mx=r.x+w/2;
        c.save();c.setLineDash([6,12]);
        poly([mx,r.y,mx+q.dx,r.y+q.dy],null,p[4]+'83',2);c.restore();
      }
      if(x+w<cam.x-66||x>cam.x+view.w+66||y>cam.y+view.h+95||y+(q.depth||0)<cam.y-130)continue;
      if(kind==='root'){
        bentRoot(q,room.surfaces[i].y);
      }else if(kind==='bloom'){
        let v=live.opening;
        for(let i=0;i<w;i+=26)ellipse(x+i,y+sin(t*3+i)*4,2,2,'#ffdf9b');
        if(!v)continue;
        c.save();c.translate(x,y);c.scale(v,1);
        poly([0,2,w,2],null,'#b3de7b',9);
        for(let i=14;i<w;i+=23)leaf(i,1,37+sin(i+t*2)*11,26,2.31+.4*sin(i),'#428b59','#b9eb80');
        for(let i=24;i<w;i+=81){
          for(let j=0;j<5;j++)leaf(i,-4,11,10,j*tau/5,'#ff9371','#ffb87f');
          ellipse(i,-4,4,4,'#ffec9e');
        }
        c.restore();
      }else if(kind==='raft'){
        ellipse(x+w*.5,y+22,w*.5,26,p[1],0,'#ffcf91',2);
        for(let i=19;i<w-9;i+=27)leaf(x+i,y,39,20,2.64,'#9d5f33','#ffa64b');
        poly([x,y,x+w,y],null,'#ffdc88',6);
        for(let u of [x+26,x+w-26])glow(u,y+14,21,'#ffb044');
      }else if(kind==='fall'||kind==='shell'){
        const h=y+(q.shake||0);
        c.fillStyle=kind==='shell'?'#984e2d':'#81503d';c.fillRect(x,h,w,27);
        poly([x,h,x+w,h],null,q.shake?'#ff654e':'#fed3a0',5);
        for(let j=23;j<w-9;j+=34)poly([x+j,h,x+j-11,h+9,x+j+5,h+16,x+j+1,h+28],null,'#160f1c',3);
        if(kind==='shell')for(let i=-1;i<2;i++){
          let u=x+w/2+i*40;poly([u-12,y-28,u,y-17,u+12,y-28],null,'#ffd87f',4)
        }
      }else if(kind==='glow'){
        const v=Math.max(.15,1-Math.hypot(x+w/2-state.player.x,y-state.player.y)/587);
        c.globalAlpha=v;
        poly([x,y,x+w,y,x+w*.82,y+33,x+w*.3,y+44],p[2],'#cceeff',2);
        for(let u=x+12;u<x+w;u+=38)glow(u,y,39,'#7cf1ff');
        c.globalAlpha=1;
      }else if(kind==='bark'){
        c.fillStyle=p[0];c.fillRect(x,y,w,q.depth);
        for(let i=0;i<5;i++){
          let u=x+i*23;poly([u,y+q.depth,u+18,y+q.depth-179,u+6,y+q.depth-312,u,y],null,p[2],11);
        }
        let h=y+q.depth;
        poly([x,h-83,x+65,h-136,x+53,h-67,x+w,h-116],null,'#ffba6b',6);
        poly([x+53,h-67,x+34,h-23],null,'#ffc77b',4);
        glow(x+w*.5,h-92,68,'#ff904a');
      }
    }
    room.buds.forEach((mark,i)=>{
      const a=World.point(room,mark);bud(a.x,a.y,t,Terrain.has(state,'bud',i));
    });
    if(room.nut){
      const [index,from,goal]=room.nut,y=room.surfaces[index].y,open=Terrain.has(state,'weight');
      if(!open){
        const [u,h]=room.seal;
        const top=room.seal[2];
        for(let i=-2;i<=2;i++)root([u+20*i,top-30,u-70,top+90,u+i*32,h-120,u+i*14,h+10],30,p[0],p[2]);
        poly([u-53,y-155,u+58,y-105,u-46,y-71,u+45,y-35],null,'#ffc675',4);
      }
      ellipse(goal,y-4,91,12,open?'#bdfa99':'#f5b469',0,p[0],3);
      const u=live.nut;
      c.save();c.translate(u,y-61);c.rotate((u-from)/60);
      ellipse(0,0,62,62,vgrad(-65,62,'#ffdc82','#c66b2e','#492139'),0,'#402236',5);
      for(let i=0;i<8;i++)leaf(0,0,56,20,i*tau/8,'#714135','#ffc67b');
      ellipse(0,0,21,21,'#482236',0,'#ffeaa6',3);c.restore();
      if(!open){
        for(let i=0;i<3;i++)poly([u-78-i*17,y-73,u-90-i*17,y-63,u-78-i*17,y-53],null,'#ffefc5',3)
      }
    }
    for(let {t:start,x,y} of live.bursts){
      const dt=t-start;c.globalAlpha=Math.max(0,1-dt);
      for(let i=0;i<27;i++)leaf(x+cos(i*7)*210*dt,y-sin(i)*135*dt+198*dt*dt,14,8,i+dt*4,'#ffe7a2');
      c.globalAlpha=1;
    }
  }
  function openings(state){
    for(let e of room.paths){
      const lock=Terrain.closed(state,e),color=lock?'#eca275':'#fff3af';
      let {x,y,side}=e;
      if(side==='down')y=e.lip;
      if(side==='up')y=113;
      if(lock&&e.need==='light'){
        const black=c.createRadialGradient(x,y,48,x,y,460);
        black.addColorStop(0,'#01010a');black.addColorStop(.55,'#020413ed');black.addColorStop(1,'#04051600');
        c.fillStyle=black;c.fillRect(x-460,y-460,920,920);
      }
      c.save();c.translate(x,y);
      if(side==='left'||side==='right'){
        if(side==='right')c.scale(-1,1);
        c.fillStyle=gradient(c.createLinearGradient(0,0,295,0),['#030812','#04091397','#04091300']);
        c.fillRect(0,-280,295,280);
        if(lock)for(let i=0;i<5;i++)poly([21+i*19,3,68-i*6,-140,38+i*15,-284],null,p[2],15);
        c.translate(87,-76);c.rotate(PI);
      }else if(side==='up')c.rotate(-PI/2);
      else {
        if(lock)poly([-176,y-e.lip,175,0],null,p[3],17);
        c.translate(0,-66);c.rotate(PI/2);
      }
      glow(0,0,46,lock?'#ec6638':'#fae283');
      if(lock)poly([0,-16,14,0,0,16,-14,0,0,-16],p[0],color,3);
      else for(let i=0;i<2;i++){
        let d=i*14+5*sin(state.t*4);poly([d-11,-11,d,0,d-11,11],null,color,3)
      }
      c.restore()
    }
  }
  function updraft({x,y,top},time){
    c.save();
    const span=y-top;
    c.fillStyle=gradient(c.createLinearGradient(x-108,y,x+108,y),['#62efdc00','#62efdc27','#62efdc00']);
    c.fillRect(x-108,top,216,span);
    for(let i=0;i<26;i++){
      const t=(time*(.43+.09*(i%4))+i*.618)%1;
      const u=x+sin(i*17)*80+sin(t*tau+i)*16,v=y-span*t;
      c.globalAlpha=.85*sin(PI*t);
      if(i%4===0)leaf(u,v,17,7,sin(i+7*t),'#8af9d1','#dcfff7');
      else poly([u,v,u-3,v+14,u+1,v+35],null,'#b3fff2',1.4);
    }
    c.globalAlpha=.8;
    for(let i=0;i<2;i++){
      const v=y-54-i*17-6*sin(4*time);
      poly([x-18,v,x,v-11,x+18,v],null,'#bdfff5',3);
    }
    c.restore();
  }
  // Silhouettes stay behind the footing. A pulsing line shows the exact
  // danger zone, even for an animal whose body fills most of the tunnel.
  function animal(v,t){
    c.save();c.translate(v.x,v.y);
    const hit=v.extension,wind=v.windup;
    const rim=v.strike?'#fff3b6':v.warning?'#ff9078':p[3];
    const dark=p[0],body=vgrad(-210,-22,p[2],p[1],dark);
    const bob=sin(t*3)*5+wind*19-hit*11;
    const limb=(a,b,x,y,u,z,w=9)=>{
      poly([a,b,x,y,u,z],null,dark,w+4);
      poly([a,b,x,y,u,z],null,p[2],w);
      poly([x,y,u,z],null,rim,2);
    };
    const eye=(x,y)=>{
      ellipse(x,y,10,12,dark);ellipse(x-1,y,6,7,rim);ellipse(x-3,y-3,2,3,'#fff');
      if(v.warning)glow(x,y,32,'#ff5a35');
    };
    if(v.kind==='shrew'){
      const x=15+wind*36-hit*115;
      c.translate(x,bob-15);
      ellipse(63,-95,103,86,body,-.22,rim,3);
      ellipse(92,-164,38,46,dark,.25,p[2],6);
      ellipse(93,-161,23,30,p[1]);
      poly([-26,-141,-130,-39,-12,-31,70,-65,35,-138],body);
      ellipse(-126,-38,16,12,dark,0,rim,2);eye(-12,-99);
      for(let i=-2;i<=2;i++)poly([-93,-42,-140,-53+i*6,-187,-46+i*19],null,p[4]+'b0',1.5);
    }else if(v.kind==='jaw'){
      for(let i=-7;i<=7;i++)ellipse(i*21,-9,32,14+6*cos(i),p[2]);
      for(const d of [-1,1]){
        c.save();c.scale(d,1);c.rotate(.1+wind*.16-hit*.48);
        poly([22,-5,95,-12,118,-101,92,-177,72,-196,83,-109,53,-120,67,-73],dark,rim,4);
        c.restore();
      }
    }else if(v.kind==='spider'){
      const h=-188+119*hit-23*wind+sin(t*2)*6;
      poly([0,-430,0,h],null,'#fef7ffbd',3);
      for(const d of [-1,1])for(let i=0;i<4;i++){
        const z=94+i*24;
        limb(d*24,h,d*z,h-100+i*38,d*(z+46),Math.min(-2,h+105+i*9),7);
      }
      ellipse(0,h-72,66,76,body,0,rim,3);ellipse(0,h,55,47,dark,0,p[2],4);
      for(const d of [-1,1]){
        eye(16*d,h+8);ellipse(35*d,h-5,4,6,rim);
        poly([12*d,h+34,19*d,h+63,27*d,h+36],rim);
      }
    }else{
      const x=wind*26-hit*57+sin(t*2)*10;
      c.translate(x,bob);
      for(let i=-1;i<=1;i++){
        const b=i*41;
        limb(b,-85,b-39,-118+sin(t*5+i)*7,b-72,-6-bob);
        limb(b+30,-78,b+63,-115,b+76,-6-bob);
      }
      if(v.kind==='grub'){
        for(let i=6;i>=0;i--){
          const y=-69-i*3+sin(t*3+i)*10;
          ellipse(29+i*31,y,45,64-i*2,vgrad(y-58,y+40,p[3],p[2],p[0]),-.24,p[1],5);
          ellipse(28+i*31,y+2,5,8,p[1]);
        }
      }else if(v.kind==='ant'){
        ellipse(103,-99,78,59,body,-.48,rim,3);ellipse(13,-80,54,43,body,0,rim,3);
        ellipse(-95,-169,34,64,vgrad(-224,-109,'#ffe39b','#bc7846'),.58,p[1],4);
        poly([-74,-215,-110,-122],null,'#fff1a780',3);
      }else{
        ellipse(42,-116,118,87,body,.12,rim,4);
        for(let j=0;j<5;j++){
          const h=208+45*cos(j*4),u=26+j*17;
          poly([u,-144,u+j*7,-h],null,'#de8169',6);
          ellipse(u+j*7,-h,14,23,'#fb9264',j*.19,'#ffd397',2);
        }
      }
      ellipse(-67,-81,61,57,body,-.21,rim,3);
      for(const d of [-1,1]){
        poly([-80+d*13,-119,-110+d*45,-162,-148+d*70,-173+sin(t*4)*9],null,dark,5);
        poly([-88,-70,-146,-31,-189-hit*18,-71,-153,-54,-108,-90],p[1],rim,3);
      }
      eye(-93,-91);
    }
    c.restore();
    if(v.warning||v.strike){
      const x=v.x,y=v.y,u=v.strike?1:v.windup;
      c.fillStyle=vgrad(y-138,y,'#ff4d3700',v.strike?'#ff5244c0':'#ff795343');
      c.fillRect(x-124,y-138,248,138);
      poly([x-124,y-5,x+124,y-5],null,'#ff6649',5);
      for(let d of [-1,1]){
        const a=x+d*(124-u*115);
        poly([a+11*d,y-43,a,y-31,a+11*d,y-19],null,'#fff3c5',4);
      }
    }
  }
  function discoveries(state){
    const {cam,t}=state;
    const visible=v=>v.x>=cam.x-330&&v.x<=cam.x+view.w+330&&v.y>=cam.y-80&&v.y<=cam.y+view.h+380;
    for(const v of state.live.beasts)if(visible(v))animal(v,state.pressTime);
    for(const v of room.sites){
      if(!visible(v))continue;
      c.save();c.translate(v.x,v.y);
      const done=Terrain.found(state,v),treasure=Terrain.loot(v),rest=v.kind==='rest';
      const tint=rest?'#94ffc7':treasure?'#ffe699':v.kind==='switch'?'#ffa77e':'#adf6ff';
      if(!done||rest)glow(0,-75,treasure?120:78,tint);
      if(treasure){
        for(const d of [-1,1]){
          leaf(0,1,85,32,d*1.06,p[1],p[3]);
          leaf(0,0,62,24,d*.7,p[2],p[4]);
        }
        if(!done){
          const h=-102+8*sin(t*3);
          for(let i=0;i<9;i++)ellipse(45*cos(i*23+t),h+42*sin(i-t*1.4),2,3,'#fffbc9');
          poly([0,h-34,9,h-9,30,h,9,h+9,0,h+34,-9,h+9,-30,h,-9,h-9],p[1],tint,3);
          poly([0,h-21,6,h-5,17,h,6,h+5,0,h+21,-6,h+5,-17,h,-6,h-5],'#fff6bf');
        }
      }else if(rest){
        for(let i=-2;i<=2;i++)leaf(0,0,90-12*Math.abs(i),33,i*.68,p[1],tint);
        poly([0,-24,0,-106],null,tint,3);
        leaf(0,-89,45,27,.91,p[3],tint);leaf(0,-89,42,23,-1.13,p[3],tint);
        if(done)ellipse(0,-128,8,8,'#eeffce');
      }else if(v.kind==='switch'){
        for(let i=-1;i<=1;i++)poly([i*28,0,0,-62,i*22,done?-90:-172],null,p[2],11);
        ellipse(0,-64,30,30,p[1],0,done?p[2]:tint,6);
        if(!done)poly([0,-81,13,-64,0,-47,-13,-64,0,-81],null,tint,4);
      }else{
        poly([0,0,0,-93],null,p[0],12);
        for(const d of [-1,1])leaf(0,0,64,22,d*1.2,p[2],p[3]);
        if(v.kind==='sign'){
          for(const d of [-1,1]){
            const h=-70+16*d;
            poly([-29*d,h-11,27*d,h-11,44*d,h,27*d,h+11,-29*d,h+11],p[1],tint,2.5);
          }
        }else{
          ellipse(0,-84,30,32,p[0],0,tint,2);
          ellipse(0,-84,21,12,null,tint,2.5);ellipse(0,-84,7,8,tint);
        }
      }
      c.restore();
    }
  }
  function scene(ctx,state){
    const {cam}=state;
    const {w,h,scale}=view;
    const pan=(offset,range)=>range>0?Math.min(1,Math.max(0,offset/range)):.5;
    c.drawImage(scenery,-pan(cam.x,room.w-w)*(scenery.width-1280),-pan(cam.y,room.h-h)*(scenery.height-720));
    // Snap the tile grid in screen pixels to avoid seams at fractional scale.
    c.translate(-Math.round(cam.x*scale),-Math.round(cam.y*scale));
    c.scale(scale,scale);
    c.fillStyle=p[0];
    if(room.h<h){
      c.fillRect(-w,-h,room.w+2*w,h);
      c.fillRect(-w,room.h,room.w+2*w,h);
    }
    if(room.w<w){
      c.fillRect(-w,0,w,room.h);
      c.fillRect(room.w,0,w,room.h);
    }
    if(room.vent)updraft(room.vent,state.t);
    for(let i=Math.max(0,Math.floor(cam.x/size));i*size<Math.min(room.w,cam.x+w);i++){
      for(let j=Math.max(0,Math.floor(cam.y/size));j*size<Math.min(room.h,cam.y+h);j++){
        ctx.drawImage(tile(i,j),i*size,j*size);
      }
    }
    hazards(state);
    liveTerrain(state);
    openings(state);
    discoveries(state);
  }

  function layer(w,h){
    let l=document.createElement('canvas'); l.width=w;l.height=h;
    c=l.getContext('2d');c.lineJoin=c.lineCap='round';
    return l;
  }
  // Vertical outline of the merged rock, with the direction of the open side.
  function outline(r){
    r.sides=[];
    const at=(i,j)=>r.cells[j*r.cols+i],k=World.cell;
    for(let i=1;i<r.cols;i++)for(let j=0;j<r.rows;){
      const dir=at(i,j)-at(i-1,j);
      if(!dir){j++;continue}
      let u=j;while(u<r.rows&&at(i,u)-at(i-1,u)===dir)u++;
      r.sides.push({x:i*k,y:j*k,h:(u-j)*k,dir:-dir});j=u;
    }
  }
  function prepare(r) {
    room=r;p=palettes[r.zone];
    let seed=r.zone.charCodeAt(0)*97+Number(r.id[1])*71;
    rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    tiles.clear();outline(r);
    room={...r,w:1930,h:1030};
    scenery=layer(room.w,room.h);
    backdrop();
    room=r;
    foreground=layer(1280,720);
    c.fillStyle=gradient(c.createRadialGradient(640,344,195,640,360,763),['#02071600','#040b1412','#020612b8']);
    c.fillRect(0,0,1280,720);
    c.fillStyle=vgrad(609,720,p[0]+'00',p[0]); c.fillRect(0,609,1280,111);
    for(let d of [-1,1]){
      c.save();
      if(d===1){c.translate(1280,0);c.scale(-1,1)}
      for(let i=0;i<36;i++){
        let x=rand()*629,hh=185*(1-x/635)**3;
        tuft(x,743,rand()*85+55+hh,'#030916',p[1]+'4a');
        if(i%5===0)frond(x,745,rand()*69+82+hh,rand()*1.5-.65,'#030916');
      }
      c.restore()
    }
    c.fillStyle=vgrad(0,117,'#020613ab','#050b1600');c.fillRect(0,0,1280,117);
  }
  function hero(a,t){
    const run=a.floor>=0&&Math.abs(a.vx)>50;
    const bounce=run?sin(t*23):0,k=a.charge/.34;
    c.save();c.translate(a.x,a.y);c.scale(a.dir*(1+.18*k),1-.23*k);
    if(a.floor>=0)ellipse(0,0,22,4,'#00122085');
    if(k)glow(0,-18,42+24*k,'#ffd46b');
    // Legs and two folded wing cases.
    for(let i of [-1,1]){
      poly([i*4,-12,i*(5+6*bounce),-2,i*(9+6*bounce),-2],null,'#091121',4);
    }
    c.translate(0,Math.abs(bounce)*-3+sin(t*3)*1.25);
    ellipse(0,-16,10,14,'#152638',0,'#050b1a',2);
    ellipse(-10,-14,8,14,'#39707b',.49,'#080e1b',2.6);
    ellipse(-12,-15,3,10,'#87c8b5',.43);
    // Long, windblown saffron neck ribbon.
    let w=sin(t*5)*4;
    poly([-6,-25,-25,-23+w,-43,-29-w,-36,-20,-44,-17,-26,-14+w,-4,-19],'#ec652f','#220e20',2);
    poly([-6,-25,-25,-23+w,-43,-29-w,-27,-19+w],'#ffc051');
    ellipse(0,-23,15,6,'#fa862f',-.04,'#301622',2);
    ellipse(1,-25,13,2,'#ffe48b');
    c.translate(2,-39);c.rotate(a.sting?.38:0);
    for(let i of [-1,1]){
      c.beginPath();c.moveTo(i*7,-8);c.quadraticCurveTo(i*9,-22,i*18-5,-25+sin(t*3+i)*2);
      shape(null,'#091327',3);ellipse(i*18-5,-25+sin(t*3+i)*2,3.3,3.3,'#ffd989',0,'#161424',1.6);
    }
    ellipse(0,0,18,16,vgrad(-15,16,'#ffffed','#ffefbe','#e5ad66'),0,'#101426',2.6);
    for(let i of [-1,1]){
      let x=4+i*8;
      ellipse(x,1,3.5, t%4<.12?1:6.9,'#10182c');
      if(t%4>=.12)ellipse(x,0,1.4,1.6,'#fffbe7');
    }
    ellipse(-6,-9,6,2.5,'#ffffff',-.49);
    if(a.sting)poly([1,38,15,38,14,78],'#fff4b6','#ff9f47',2);
    c.restore();
    if(k){
      c.beginPath();c.arc(a.x,a.y-31,39,-PI*.5,-PI*.5+tau*k);shape(null,'#ffde8e',3);
    }
  }
  function motes(t,x,y){
    for(let i=1;i<=61;i++){
      let xx=(i*9313%1349)-30+sin(t*.53+i*9)*26-x*.04,yy=(i*313.3%780)-24+sin(t*.35+i*7)*43-y*.05;
      c.globalAlpha=.53+.45*sin(t*1.5+i);
      if(i%4===0)glow(xx,yy,11+i%13,'#ffdc69');
      ellipse(xx,yy,i%4?1.35:2.55,i%4?1.35:2.55,i%4?p[4]:'#fff293');
    }
    c.globalAlpha=1;
  }
  function draw(ctx,state) {
    c=ctx;
    let {cam,player:a,t,skills,dew,target,aim,pressTime}=state;
    c.save(); c.lineJoin=c.lineCap='round';
    scene(ctx,state);
    for(let [x,y,phase] of room.presses){
      let dy=pressHeight(pressTime,phase);
      c.save();
      c.beginPath();c.rect(x-115,y-314,230,332);c.clip();
      c.translate(x,y-dy);
      const warning=(pressTime+phase)%2.8>1.26&&(pressTime+phase)%2.8<1.94;
      if(warning)glow(0,dy-30,97,'#ff6735');
      for(let i=-1;i<=1;i++){
        root([i*23,-446,i*33,-323,i*15,-165,i*31,1],61,p[1],p[3]+'80');
        poly([i*31-23,-104,i*31+23,-104,i*31,0],p[1],warning?'#ff8357':p[3],2)
      }
      c.restore()
    }
    for(let a of room.anchors){
      let [x,y]=a,active=target===a&&aim;
      // Hang the ring from the first rock above it.
      const k=World.cell;let row=Math.floor(y/k);
      while(row>0&&!room.cells[row*room.cols+Math.min(room.cols-1,Math.floor(x/k))])row--;
      poly([x,(row+1)*k,x,y-17],null,'#ffeaab85',2);
      glow(x,y,active?61:36,'#ffcb65');
      ellipse(x,y,17,17,p[0],0,'#ffeaab',2);
      poly([x,y-10,x+7,y,x,y+10,x-7,y],'#ffcf67');
      if(active)ellipse(x,y,26,26,null,0,'#fff9bf',2)
    }
    if(room.dew&&!dew.has(room.id)){
      const {x,y}=World.point(room,room.dew),dy=y-41+sin(t*3)*5;
      glow(x,dy,37,'#60fcf6');
      c.beginPath();c.moveTo(x,dy-17);c.bezierCurveTo(x-22,dy+17,x+22,dy+17,x,dy-17);
      shape('#59e2ec','#eaffff',2);ellipse(x-3,dy,2,3,'#fff');
    }
    if(room.gift){
      const taken=skills.has(room.gift[0]);
      c.save();if(taken)c.globalAlpha=.48;
      let {x,y}=World.point(room,room.gift.slice(1));
      if(!taken)glow(x,y-51,91,'#ffdc81');
      for(let i of [-1,1]) {
        ellipse(x+i*16,y-19,22,9,'#fff3cf9c',i*-.7,'#fff3bc',1);
        ellipse(x+i*12,y-13,17,8,'#fff5d18f',i*-.43,'#fff',1)
      }
      ellipse(x,y-9,21,9,p[1]);ellipse(x+14,y-12,11,10,p[3]);
      c.restore();
      if(!taken){
      let h=y-68+sin(t*3)*8;
      poly([x,h-19,x+13,h,x,h+19,x-13,h],p[0],'#ffea92',2);
      poly([x,h-10,x+7,h,x,h+10,x-7,h],'#ffea92');
      }
    }
    if(a.rope||aim&&target){
      poly([a.x,a.y-22,...(a.rope||target)],null,'#fff8cd',a.rope?3:1.3);
    }
    if(a.dash)for(let i=1;i<=4;i++){c.globalAlpha=.38-i*.08;hero({...a,x:a.x-i*26*a.dir},t)}
    c.globalAlpha=1;
    if(skills.has('light')){
      glow(a.x,a.y-28,144,'#fff392');ellipse(a.x-34*a.dir,a.y-43+sin(t*4)*11,5,5,'#fffcb1')
    }
    hero(a,t);
    c.restore();
    motes(t,cam.x*view.scale,cam.y*view.scale);
    c.globalAlpha=1-Math.max(0,Math.min(.85,((a.y-cam.y)*view.scale-525)/95));
    c.drawImage(foreground,0,0);c.globalAlpha=1;
    if(state.slow){
      c.fillStyle=gradient(c.createRadialGradient(640,360,110,640,360,720),['#56bcff00','#4083ed59']);
      c.fillRect(0,0,1280,720)
    }
  }
  return {prepare,draw,view};
})();
