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
            poly([x-86,0,x-19,y-70,x+226,y-186,x+255,0],vgrad(y-176,0,p[3],p[2],p[1]));
            poly([x-86,0,x-19,y-70,x+226,y-186,x+46,y-38],p[1]+'71');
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
  function ledge({x,y,width:w,kind,depth:height}){
    let h=room.h;
    if(kind==='cap'){
      // The luminous, slightly concave rim is the pogo surface.
      let u=x+w*.5;
      root([u,h+80,u+67,y+127,u-27,y+146,u,y-8],39,p[1],p[3]+'59');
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
      const ground=kind==='rock'||kind==='sand'||kind==='slab';
      const depth=height|| (ground?Math.min(h-y+120,362):70);
      if(ground&&!height){c.fillStyle=p[0];c.fillRect(x+4,y+13,w-8,h-y+18)}
      c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);
      for(let i=10;i<=depth;i+=29)c.lineTo(x+w-rand()*14,i+y);
      if(ground)c.lineTo(x,y+depth);
      else c.lineTo(x+w*.44,y+depth*1.4);
      for(let i=depth;i>=10;i-=29)c.lineTo(x+rand()*14,i+y);
      c.closePath();shape(vgrad(y,y+144,p[1],p[0]),p[0],6);
      c.save();c.clip();
      for(let j=0;j<depth;j+=40){
        for(let i=x-rand()*85;i<x+w;i+=51+rand()*35){
          let end=i+53+rand()*40,mid=y+j+rand()*21;
          poly([i,mid,i+24,mid-8,end,mid+3,end-17,mid+35,i+24,mid+50,i+4,mid+21],p[0]+'af');
          poly([i,mid,i+24,mid-8,end,mid+3,i+22,mid+8],p[2]+'54');
          poly([i+22,mid+8,end,mid+3,end-17,mid+35,i+24,mid+50],p[1]+'66')
        }
      }
      c.fillStyle=vgrad(y,y+175,p[0]+'00',p[0]+'ee');c.fillRect(x,y,w,depth);
      if(height>300){
        // Leave a jagged, illuminated underside on long hanging buttresses.
        const bottom=y+height;
        c.fillStyle=vgrad(bottom-234,bottom,p[1]+'00',p[1],p[2]);
        c.fillRect(x,bottom-234,w,235);
        for(let u=x;u<x+w;u+=38+rand()*42){
          const len=49+rand()*100;
          poly([u,bottom-211,u+41,bottom-len,u+28,bottom-16,u+15,bottom,u-14,bottom-41],p[0]+'ab');
          poly([u-14,bottom-41,u+15,bottom,u+1,bottom-14],p[3]+'69');
          root([u+118,y,u-115,y+height*.58,u+205,bottom-216,u+6,bottom-17],40,p[1],p[2]+'84');
        }
        for(let j=y+110;j<bottom-160;j+=98){
          for(let dir of [-1,1]){
            let u=dir===1?x:x+w;
            poly([u,j-70,u+dir*47,j-7,u+dir*25,j+43,u,j+65],p[1]);
            poly([u,j-11,u+dir*47,j-7,u+dir*27,j+9],p[2]);
          }
        }
      }
      for(let u=x+5;u<x+w;u+=37+rand()*130){
        root([u,y,u+rand()*91,y+48,u-74,y+85,u+53,y+153],14,p[0],p[2]+'5b')
      }
      c.restore();
      if(height>300){
        for(let u=x+20;u<x+w-20;u+=29+rand()*25){
          const b=y+height;
          ellipse(u,b-5,25,12+rand()*10,p[1],0,p[2],1);
          vine(u,b-6,28+rand()*73,p[1],p[5]);
          if(rand()<.5)ellipse(u,b+10,3,5,p[4]);
        }
      }
    }
    if(room.zone==='S'){
      c.fillStyle=vgrad(y-5,y+28,p[4],p[3],p[2]);c.fillRect(x,y-4,w,30);
      for(let a=0;a<w;a+=5)ellipse(x+a,y+rand()*12,2,1,p[2]);
    }else moss(x,y,w);
  }
  // Cache nearby terrain tiles, not a bitmap the size of the whole level.
  const tiles=new Map(),size=768;
  const fixed=['ledge','log','sand','rock','slab','cap'];
  function tile(tx,ty){
    const id=tx+ty*100;
    if(tiles.has(id))return tiles.get(id);
    const ctx=c, layerCanvas=layer(size,size),x=tx*size,y=ty*size;
    c.translate(-x,-y);
    const visible=room.surfaces.filter(s=>fixed.includes(s.kind)&&
      s.x<x+size+176&&s.x+s.width>x-176&&s.y<y+size+163&&
      (['rock','sand','cap'].includes(s.kind)||s.y+(s.depth||0)>y-192));
    for(let s of visible){
      if(s.kind==='cap'||s.y<y-28)continue;
      seedAt(s.x*167+s.y);
      for(let u=s.x+12;u<s.x+s.width;u+=27+rand()*64){
        let large=rand()>.58;
        tuft(u,s.y+5,large?65:26,p[1],p[2]);
        if(large)frond(u,s.y+3,53+rand()*67,rand()*1.75-.77,p[1],p[3]+'9a');
        if(rand()<.34)mushroom(u,s.y,.13+rand()*.21,p[1],p[4],true);
      }
    }
    if(room.id==='A1'){
      for(let [u,v,k] of [[50,738,1.13],[134,738,.64],[23,738,.51],[1003,1045,.91],[1064,1045,.55]])
        mushroom(u,v+room.origin[1],k,p[1],p[3],true);
    }
    for(let s of visible.sort((a,b)=>b.y-a.y)){
      seedAt(s.x*55+s.y*301);
      if(['rock','sand'].includes(s.kind)&&s.y<y-233){
        c.fillStyle=p[0];c.fillRect(s.x,s.y,s.width,room.h);continue;
      }
      ledge(s);
    }
    seedAt(118);
    if(room.exit){
      let m=World.point(room,room.exit.slice(1));arch(m.x,m.y,false,true);
    }
    const h=room.h;
    if(y+size>h-121)for(let u=0;u<room.w;u+=16){
      if(room.paths.some(q=>q.side==='down'&&Math.abs(u-q.x)<189)||
        room.surfaces.some(q=>['rock','sand'].includes(q.kind)&&u>=q.x&&u<=q.x+q.width))continue;
      poly([u-13,h+4,u+rand()*15-10,h-42-rand()*39,u+14,h+4],p[0],p[2],1);
    }
    c=ctx;
    if(tiles.size>=16)tiles.delete(tiles.keys().next().value);
    tiles.set(id,layerCanvas);
    return layerCanvas;
  }
  function seedAt(seed){
    rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  }
  function column(x,y,top,w,t){
    const h=y-top;
    c.save();
    c.translate(x,y);
    c.fillStyle=gradient(c.createLinearGradient(-w*.5,0,w*.5,0),['#98ffeb00','#94ffef35','#89ffe900']);
    c.fillRect(-w*.5,-h,w,h);
    for(let i=0;i<Math.max(17,h/25);i++){
      const dy=(i*157+t*(79+i%4*35))%h,u=sin(i*7.73+dy*.004)*w*.36;
      c.globalAlpha=.28+.45*sin(PI*dy/h);
      c.beginPath();c.moveTo(u,-dy);c.quadraticCurveTo(u+8,-dy-36,u-2,-dy-74);
      shape(null,'#afffe7',i%4===0?2.3:1);
      if(i%3===0)leaf(u,-dy,14,7,sin(i*73+t*4),'#d4ffab');
    }
    c.globalAlpha=.86;
    for(let v=57;v<h-5;v+=305)for(let j=0;j<2;j++){
      const b=v+j*14+sin(t*3)*5;
      poly([-13,-b,0,-b-9,13,-b],null,'#ccffde',3);
    }
    c.restore();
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
      if(x+w<cam.x-66||x>cam.x+1346||y>cam.y+815||y+(q.depth||0)<cam.y-130)continue;
      if(kind==='sand'){
        const span=w-56;
        for(let i=0;i<w/78;i++){
          let u=x+26+((i*113+pressTime*q.drift*.7)%span+span)%span;
          poly([u-11*Math.sign(q.drift),y+5,u,y+11,u-11*Math.sign(q.drift),y+17],null,'#fff1ac',2);
        }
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
        for(let i=-2;i<=2;i++)root([u+12*i,0,u-120,482,u+i*62,h-154,u+i*14,h+10],42,p[0],p[2]);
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
      c.save();c.translate(x,y);
      if(side==='left'||side==='right'){
        if(side==='right')c.scale(-1,1);
        c.fillStyle=gradient(c.createLinearGradient(0,0,295,0),['#030812','#04091397','#04091300']);
        c.fillRect(0,-624,295,635);
        for(let j=0;j<5;j++){
          root([339+j*21,-661,103,-541,177,-377,-27,-290-j*15],86,p[0],p[1]);
        }
        if(lock)for(let i=0;i<5;i++)poly([21+i*19,3,68-i*6,-157,38+i*15,-322],null,p[2],15);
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
  function scene(ctx,state){
    const {cam}=state;
    c.drawImage(scenery,-cam.x/(room.w-1280)*(scenery.width-1280),-cam.y/(room.h-720)*(scenery.height-720));
    c.translate(-cam.x,-cam.y);
    for(const v of room.vents)column(...v,state.pressTime);
    for(let i=Math.floor(cam.x/size);i*size<cam.x+1280;i++){
      for(let j=Math.floor(cam.y/size);j*size<cam.y+720;j++)ctx.drawImage(tile(i,j),i*size,j*size);
    }
    liveTerrain(state);
    openings(state);
  }

  function layer(w,h){
    let l=document.createElement('canvas'); l.width=w;l.height=h;
    c=l.getContext('2d');c.lineJoin=c.lineCap='round';
    return l;
  }
  function prepare(r) {
    room=r;p=palettes[r.zone];
    let seed=r.zone.charCodeAt(0)*97+Number(r.id[1])*71;
    rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    tiles.clear();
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
      poly([x,-1,x,y-17],null,'#ffeaab85',2);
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
    motes(t,cam.x,cam.y);
    c.globalAlpha=1-Math.max(0,Math.min(.85,(a.y-cam.y-563)/100));
    c.drawImage(foreground,0,0);c.globalAlpha=1;
    if(state.slow){
      c.fillStyle=gradient(c.createRadialGradient(640,360,110,640,360,720),['#56bcff00','#4083ed59']);
      c.fillRect(0,0,1280,720)
    }
  }
  return {prepare,draw};
})();
