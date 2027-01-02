// Long routes are drawn as individual galleries. Altitude starts at zero,
// one tier = 13 cells. A gallery is [tier, left, right, headroom in cells].
// Shafts run [from, to, column, climb, radius, lateral bend]. Pits deliberately have no
// stairs. Their bottom gallery catches a missed jump on a separate route.
const Expanses=(()=>{
  const plans={
    A2:{
      name:'이끼 계단',grid:[4,17,4,3],shape:'두 줄기 샘',cols:240,n:8,
      at:{A1:0,A3:7},dew:[4,32],
      halls:[[0,0,194],[2,30,88],[4,15,130,16],[3,135,218,18],[6,87,209],[7,124,240]],
      wells:[[0,2,69,'steps'],[2,4,47,'tower',10,12],[4,6,112,'steps',10,-14],[0,3,171,'lift'],
        [3,6,193,'tower',10,-19],[6,7,148,'steps']],
      ribs:[[0,35,3],[0,104,-5],[0,133,4],[4,77,4],[3,159,-4],[7,204,4]],
      sites:[[0,54,'sign','이끼가 갈라지는 곳','↖ 샘가의 이슬     → 움직이는 꼬투리'],
        [3,146,'lore','물먹은 껍질','물방울이 차오르면 빈 꼬투리가 떠오른다.'],
        [6,130,'rest','새싹 쉼터','두 물줄기가 한 곳에서 만난다.']]
    },
    B2:{
      name:'갈라진 씨앗',grid:[8,15,5,3.5],shape:'갈라진 종피',cols:528,n:16,
      ports:{B1:260,B3:302},at:{B6:3,S1:9,B5:7},dew:[12,64],
      halls:[[0,95,420],[2,178,319],[3,0,193,18],[4,214,337],[4,374,471,20],
        [6,89,262],[7,364,528,19],[8,210,359,17],[9,0,149],[10,305,456],
        [11,158,270],[12,42,198,20],[13,272,404],[15,180,347]],
      wells:[[0,2,213,'steps'],[2,4,289,'tower'],[4,6,242,'steps',10,-19],[6,8,227,'tower'],
        [8,11,251,'steps'],[11,12,177,'tower'],[12,15,182,'steps'],
        [0,3,123,'tower',10,21],[3,6,166,'lift'],[6,9,110,'tower',10,-18],[9,12,81,'steps',10,23],
        [0,4,396,'lift'],[4,7,439,'steps'],[7,10,391,'tower'],[8,10,330,'steps'],
        [10,13,373,'tower',10,-25],[13,15,322,'tower'],[8,13,284,'release',7]],
      ribs:[[0,154,4],[0,312,-4],[0,372,4],[3,66,-4],[3,91,4],[6,196,4],
        [7,469,3],[9,40,-5],[11,211,-4],[12,137,5],[15,241,4]],
      sites:[[0,235,'sign','저장고의 갈림길','← 지렁이 굴     ↑ 씨앗 균열     → 개미 운반로'],
        [3,43,'lore','빈 껍질','벽 안쪽에서 작게 두드리는 소리가 난다.'],
        [6,147,'rest','종자의 심장','서쪽으로는 모래가, 동쪽으로는 포자가 날린다.'],
        [7,412,'sign','개미 행렬','운반꾼이 몸을 낮추면 머리 위로 뛰어넘자.'],
        [8,305,'rest','움푹 팬 씨눈','윗가지에 매인 꼬투리가 보인다.'],
        [10,434,'token','광택 나는 겨','일개미가 남긴 저장고의 흔적'],
        [13,301,'switch','종피의 매듭 풀기','씨앗 중앙의 꼬투리가 5개 층을 잇는다.'],
        [15,202,'lore','새의 부리 자국','껍질을 한 번에 부순 자국이 하늘을 향한다.']],
      beasts:[[7,490,'ant','알곡 운반개미']]
    },
    S2:{
      name:'기운 모래탑',grid:[4,11,4,4],shape:'쏟아진 모래시계',cols:336,n:18,
      ports:{S1:95,S3:167},at:{B3:5,S6:2},dew:[14,52],
      halls:[[0,65,180],[2,0,161],[5,46,336,15],[7,13,102],[8,225,323],
        [10,42,146,20],[11,216,310],[12,102,256,13],[14,29,144,19],
        [15,213,297,16],[17,94,250]],
      wells:[[0,2,138,'shell'],[2,5,84,'steps'],[5,7,62,'steps',10,-17],[7,10,78,'tower'],
        [10,14,120,'steps',10,-23],[14,17,110,'tower'],[5,8,293,'tower'],[8,11,258,'lift'],
        [11,12,240,'steps'],[11,15,279,'tower',10,-13],[15,17,231,'steps'],
        [5,12,174,'spire',15]],
      pits:[[2,5,110,149],[5,12,148,207]],
      spans:[[5,110,149,'fall'],[12,148,207,'stepping']],
      ribs:[[2,44,-4],[5,233,4],[7,33,3],[10,102,-4],[14,87,4],[17,142,-4]],
      sites:[[5,314,'sign','흘러내린 발자국','↖ 낙석 지름길     ← 암반 계단과 매몰굴'],
        [2,61,'lore','벌의 잔해','아래 지층의 흠집과 이 벌침의 폭이 같다.'],
        [7,26,'token','모래 속 화석','한때 물이 흘렀던 흔적'],
        [12,134,'rest','모래 받침','탑 너머로 모래가 규칙적으로 끓어오른다.'],
        [12,197,'token','유리 모래','기둥 사이에서 굳은 결정'],
        [15,236,'look','사냥 흔적','개미귀신은 턱을 다문 뒤 잠시 모래에 박혀 있다.']],
      beasts:[[15,260,'jaw','개미귀신의 턱']]
    },
    F1:{
      name:'뒤집힌 갓',grid:[16,13,3,4],shape:'포자 폭포',cols:432,n:14,
      at:{B4:8,F2:13,F3:3},ports:{F6:159},dew:[6,395],
      halls:[[0,108,244],[3,60,432,20],[5,18,140],[6,307,416,17],
        [8,0,208],[8,274,372],[10,42,148],[10,303,352],[11,314,399],[13,83,432]],
      wells:[[0,3,208,'steps'],[3,5,83,'steps'],[5,8,45,'tower'],[8,10,72,'spring'],
        [10,13,104,'spring'],[3,6,368,'steps',10,22],[6,8,332,'tower'],[8,11,352,'spring'],
        [11,13,383,'steps'],[3,8,124,'lift'],[3,8,295,'spring']],
      pits:[[3,13,138,314],[0,3,128,189]],
      spans:[[3,128,189,'fall'],[8,138,314,'stepping'],[10,138,314,'bridge'],[13,138,314,'caps']],
      ribs:[[3,263,3],[3,398,-5],[5,107,-4],[8,24,3],[13,342,3]],
      sites:[[8,58,'sign','뒤집힌 자실체','↑ 갓을 타고 다리로     ↘ 떨어지면 온실로'],
        [5,68,'switch','잠든 균사 흔들기','공동 중간 높이에 꽃다리가 자란다.'],
        [3,237,'rest','썩은 배양층','포자가 떨어지는 곳에도 출구가 있다.'],
        [3,104,'lore','가느다란 균사','빈 몸속에 낯선 실뿌리가 가득 차 있다.'],
        [13,226,'token','홍옥 포자','갓 위에서만 자라는 작은 결정'],
        [11,332,'look','갈라진 갑옷','포자 덩이가 부풀 때는 한 발 물러서자.']],
      beasts:[[3,312,'beetle','감염된 갑충']]
    },
    L1:{
      name:'뿌리 현수교',grid:[20,11,8,2],shape:'빈 뿌리와 심연',cols:624,n:14,
      ports:{F5:86,L2:547},at:{L6:2},dew:[2,258],
      halls:[[0,36,156],[2,95,624,17],[4,12,121],[5,100,238],[5,409,593],
        [7,197,435],[8,50,570,17],[10,10,136],[10,436,604,18],[13,486,588]],
      wells:[[0,4,65,'tower',10,-19],[0,2,134,'steps'],[4,5,108,'steps'],[4,8,83,'lift'],
        [5,7,218,'steps'],[7,8,423,'steps'],[5,7,418,'tower'],[2,5,457,'tower'],
        [2,3,191,'vent'],[3,5,191,'tower'],[2,5,563,'steps',10,-19],[5,8,501,'steps',10,-31],
        [8,10,99,'steps'],[8,10,528,'tower'],[10,13,567,'steps',10,-16]],
      pits:[[2,8,240,405],[8,10,125,449]],
      spans:[[7,240,405,'bridge'],[8,240,405,'canopy'],[10,125,449,'sky']],
      ribs:[[0,111,3],[2,166,-5],[2,225,4],[2,347,-5],[2,380,4],[2,516,4],[4,34,3],
        [5,159,-4],[5,476,-5],[5,532,3],[8,195,5],[10,563,4]],
      sites:[[0,101,'sign','세 겹의 뿌리','↖ 현수교와 속 빈 뿌리     → 공동 밑바닥'],
        [2,305,'rest','추락한 무리','왼쪽 잎맥에 상승 기류가 모인다.'],
        [2,582,'lore','부러진 뿔 자국','더 깊이 눌린 풀잎이 작은 틈까지 이어진다.'],
        [5,132,'look','뿌리 안쪽','둔탁한 떨림이 두 번. 유충은 그 뒤에 머리를 내민다.'],
        [8,119,'rest','맥을 짚는 자리','↖ 뿌리 고정점     → 유충이 지나가는 길'],
        [10,32,'switch','상단 잔뿌리 끊기','공동에 다리가 내려왔다. 아래 뿌리 안쪽에서 건널 수 있다.'],
        [10,291,'relic','은빛 탈피각','천장에 남겨진 날개의 흔적'],
        [10,494,'rest','수액 방울','위쪽으로 속 빈 기둥이 이어진다.']],
      beasts:[[8,160,'grub','하늘소 유충']]
    },
    L2:{
      name:'속 빈 기둥',grid:[24,9,4,2],shape:'두 겹의 수직동',cols:288,n:22,
      ports:{L1:101,L5:175},at:{L3:16,R1:9},dew:[2,244],
      halls:[[0,62,213],[2,158,270],[4,41,137,18],[6,148,242],[8,32,198],
        [9,189,288,18],[12,141,270],[13,68,160],[16,0,228,16],[18,154,258],[21,90,223]],
      wells:[[0,4,85,'steps'],[4,8,58,'tower',10,25],[8,13,113,'lift'],[13,16,82,'steps',10,-19],
        [0,2,187,'tower'],[2,6,216,'canopy'],[6,8,172,'tower'],[6,9,226,'steps',10,22],
        [9,12,250,'tower'],[12,16,174,'tower',10,-31],[16,18,191,'steps'],[18,21,177,'canopy'],
        [16,21,126,'spire',12]],
      ribs:[[0,141,4],[8,85,-4],[9,210,4],[12,204,4],[16,51,3],[16,146,-4]],
      sites:[[0,121,'sign','두 겹의 기둥','↖ 속길은 집중의 터로     ↗ 외벽은 귀환로로'],
        [8,138,'rest','속 빈 마디','오른편의 바람은 저장고에서 왔다.'],
        [9,265,'look','빗장 너머','오른쪽으로 건너면 씨앗 저장고까지 길이 열린다.'],
        [16,99,'rest','맑은 옹이','← 멈춘 수액     ↑ 기둥 꼭대기의 샘'],
        [18,232,'token','벌집 호박','굳어버린 수액의 단면']]
    },
    D2:{
      name:'빗물 굴뚝',grid:[8,7,4,4],shape:'비 내리는 굴뚝',cols:192,n:26,
      ports:{D1:84,D3:108},at:{D6:14,D7:18},dew:[5,24],
      halls:[[0,24,161],[3,97,190],[5,9,90],[7,53,169],[10,21,95],[11,85,166],
        [14,29,192],[18,0,104],[19,109,185],[22,45,168],[25,16,141]],
      wells:[[0,5,52,'tower',10,-23],[5,7,72,'steps'],[7,10,69,'steps',10,-17],[10,14,43,'tower',10,20],
        [0,3,138,'steps'],[3,7,118,'lift'],[7,8,149,'vent'],[8,11,149,'tower'],
        [11,14,103,'steps'],[14,18,71,'canopy'],[18,22,64,'tower'],[14,19,141,'lift'],
        [19,22,129,'steps',10,24],[22,25,88,'tower'],[22,25,119,'steps']],
      ribs:[[3,165,-4],[14,121,3],[18,29,-5],[25,66,4]],
      sites:[[0,105,'sign','물길이 갈라진다','↖ 바위턱     ↗ 기류가 솟는 물기둥'],
        [7,92,'rest','비를 피하는 자리','오른쪽 물방울은 거꾸로 떨어진다.'],
        [14,83,'look','물방울 너머','오른쪽 고리에 실을 걸면 젖은 석주로 갈 수 있다.'],
        [18,42,'lore','젖은 알껍질','서쪽 벽 속에 알집이 남았다.'],
        [22,104,'rest','마지막 물받이','샘을 지나 위쪽 어둠으로 향한다.']]
    },
    D3:{
      name:'빛 끊긴 갈림길',grid:[7,4,5,3],shape:'검은 호수',cols:528,n:18,
      ports:{D2:231,W1:281},at:{D4:10,D5:12},dew:[6,31],
      halls:[[0,122,368],[3,47,175],[3,168,328],[4,282,469],[6,13,134,17],
        [7,156,338],[8,347,505,17],[10,0,196],[12,304,528],[14,44,192],
        [15,289,464],[17,135,354]],
      wells:[[0,3,148,'tower'],[3,6,88,'tower',10,-24],[6,10,61,'steps'],[10,14,123,'tower',10,25],
        [14,17,160,'steps'],[0,3,264,'steps'],[3,7,225,'lift'],[3,4,303,'tower'],
        [0,4,336,'steps',10,-10],[4,8,429,'lift'],[8,12,394,'steps',10,19],[12,15,440,'tower',10,-18],
        [15,17,317,'steps'],[7,10,170,'silk'],[8,15,366,'silk']],
      pits:[[3,16,182,312]],spans:[[10,182,312,'sky',12],[7,182,312,'stepping']],
      ribs:[[0,292,3],[3,117,4],[4,390,-5],[6,104,-4],[8,459,4],[10,96,-5],
        [12,470,4],[14,81,3],[15,384,-4],[17,228,3]],
      sites:[[0,206,'sign','발광하는 흔적','↖ 희미한 샘     ↗ 젖은 석주     ↑ 위쪽에서 들리는 울음'],
        [4,356,'rest','잔물결','오른편 푸른 물길이 위로 굽는다.'],
        [7,164,'look','어둠 너머의 빛','왼쪽 위에 작은 불빛이 보인다. 고리에 실을 걸 수 있을까?'],
        [10,145,'rest','매달린 불씨','← 반딧불이의 샘     ↗ 빛을 들고 검은 종유석으로'],
        [12,410,'look','맞은편 실 고리','실이 있으면 공동을 건너 샘까지 갈 수 있다.'],
        [14,67,'token','푸른 방해석','어둠 속 작은 광맥에서 떼어낸 결정'],
        [17,256,'look','검은 숨결','앞이 보이지 않는다. 서쪽 샘에서 반딧불의 빛을 찾아보자.']]
    },
    U1:{
      name:'엉킨 수관',grid:[16,4,4,3],shape:'무너지는 수관',cols:320,n:12,
      ports:{U2:93},at:{D5:11},dew:[7,272],
      halls:[[0,50,224],[3,21,165],[4,178,292],[7,56,305],[9,10,147],[11,0,242]],
      wells:[[0,3,121,'steps'],[0,4,203,'tower',10,22],[3,7,86,'canopy',10,-25],[4,7,251,'steps',10,-21],
        [7,9,111,'tower'],[9,11,49,'steps'],[7,11,216,'lift']],
      pits:[[3,9,126,161]],spans:[[7,126,161,'fall']],
      ribs:[[3,59,-4],[4,234,4],[7,186,4],[11,154,-4]],
      sites:[[11,30,'sign','요람의 흔적','↓ 부러진 가지 아래     → 긴 뿌리에 매달린 꼬투리'],
        [4,269,'token','엉킨 금실','고치에서 풀려 나온 실뭉치'],
        [3,98,'rest','비어 있는 요람','아래에서 실 한 올이 흔들린다.']]
    },
    W2:{
      name:'거꾸로 선 숲',grid:[6,1.5,3,2.5],shape:'뒤집힌 석림',cols:384,n:16,
      at:{W1:0,W3:12},ports:{W5:151},dew:[6,49],
      halls:[[0,88,384],[3,28,162],[3,224,345],[6,18,269,15],[8,205,375],
        [10,46,198,20],[12,0,311],[15,93,249]],
      wells:[[0,3,120,'steps'],[3,6,73,'tower',10,25],[0,3,319,'silk'],[3,8,246,'tower',10,25],
        [6,10,142,'steps',10,-24],[8,12,285,'silk'],[10,12,86,'tower'],[12,15,195,'silk'],
        [6,8,227,'tower'],[12,15,116,'spire',15]],
      pits:[[6,12,159,202]],spans:[[12,159,202,'canopy']],
      ribs:[[0,154,4],[0,236,-4],[3,97,4],[6,106,-4],[8,310,-4],[12,47,4]],
      sites:[[0,349,'sign','붙잡힌 날개','← 실을 찢고 지나간 길     ↖ 높은 고리'],
        [3,46,'lore','얇은 그물','진동이 번지면 바위 아래에서 긴 다리가 보인다.'],
        [6,164,'rest','식어 버린 광맥','발아래 가느다란 빛이 서쪽을 가리킨다.'],
        [8,339,'token','흰 눈돌','거미가 숨겨 놓은 작은 돌'],
        [12,259,'look','먹이를 기다리는 흔적','그물이 떨린 뒤 다리가 내려온다. 틈을 지나갈 때는 대시를 쓰자.']],
      beasts:[[12,226,'spider','바위거미']]
    },
    E2:{
      name:'부러진 잔가지',grid:[22,1.5,4,2.5],shape:'엇갈린 바람길',cols:480,n:12,
      at:{E1:0,E3:8},ports:{E5:365},dew:[3,429],
      halls:[[0,0,325],[3,93,466,18],[5,24,156],[6,251,380],[8,62,480],[11,278,430]],
      wells:[[0,3,126,'tower',10,-15],[0,5,60,'silk'],[3,6,351,'steps',10,-22],[5,8,112,'canopy'],
        [6,8,307,'tower'],[8,11,411,'silk'],[8,11,329,'canopy',10,-20],[0,3,280,'steps',10,23]],
      pits:[[0,8,171,259]],spans:[[3,171,259,'stepping'],[8,171,259,'canopy']],
      ribs:[[0,97,-4],[0,238,4],[3,395,4],[6,275,-4],[8,382,4]],
      sites:[[0,38,'sign','휘어진 잎맥','↑ 고리 너머의 돌풍     → 껍질 밑의 바람 그늘'],
        [0,303,'token','주홍 씨앗','바람을 피해 가지 밑에 모인 씨앗'],
        [3,145,'rest','접힌 잎','돌풍이 불 때 위쪽 고리를 노리자.'],
        [8,347,'look','풀숲의 발자국','풀잎이 죽 눕는 쪽으로 뒤쥐가 튀어나온다.']],
      beasts:[[8,443,'shrew','풀숲의 뒤쥐']]
    },
    F3:{
      name:'실뿌리 온실',grid:[19,15,6,2],shape:'두 송이 온실',cols:310,n:10,
      at:{F1:3},ports:{F4:108,F7:178},dew:[6,269],
      halls:[[0,98,230],[3,0,284,17],[6,37,160],[6,185,306],[9,55,266]],
      wells:[[0,3,137,'steps',10,-17],[3,6,75,'spring'],[3,6,252,'tower',10,-26],[6,9,228,'spring'],[6,9,94,'steps',10,20]],
      pits:[[3,9,151,194]],spans:[[9,151,194,'stepping'],[6,151,194,'bloom']],
      ribs:[[3,107,3],[3,223,-4],[9,123,4]],
      buds:[[6,53],[6,284]],
      sites:[[3,41,'sign','두 송이 온실','↑ 양쪽의 꽃망울     ↘ 균사에 잠든 흔적']]
    },
    R2:{
      name:'나선 갱도',grid:[30,11,2,6],shape:'돌아오는 나선',cols:160,n:17,
      ports:{R1:76,R3:80},dew:[8,31],
      halls:[[0,36,139],[3,70,155],[5,21,125],[8,13,145],[11,44,159],[14,23,119],[16,31,152]],
      wells:[[0,3,107,'steps'],[3,5,89,'steps'],[5,8,57,'tower'],[8,11,117,'steps',10,-18],
        [11,12,76,'vent'],[12,14,76,'tower'],[14,16,100,'steps'],[0,16,53,'release',7]],
      sites:[[16,127,'switch','나선 매듭 풀기','굽은 갱도를 바로 오르내릴 수 있다.'],
        [8,83,'rest','고요한 틈','흙이 튀어 오르면 멈추고 기다리자.']]
    }
  };

  // Small, single-purpose cul-de-sacs. Their mouths touch the host directly.
  const caches=[
    ['B6','속빈 도토리','B2',[5,17,3,1.5],'생명력 조각','껍질에 남은 온기가 손끝에 닿는다.'],
    ['S6','묻힌 알집','S2',[1,13,3,2],'호박빛 알','모래 사이로 작은 숨결이 느껴진다.'],
    ['F6','황금 포자실','F1',[16,17,3,1.5],'황금 포자','거꾸로 자랐던 갓의 씨앗이다.'],
    ['F7','잠든 균사','F3',[19,17,4,1.5],'갑충의 기억','등껍질의 갈라진 틈으로 균사가 뻗어 나갔다.'],
    ['L5','수액의 심장','L2',[24,7,4,2],'잠자리의 호박','날개가 멈춘 순간이 투명하게 남아 있다.'],
    ['L6','부러진 뿔','L1',[28,11,2,2],'부러진 큰턱','작은 몸으로 들 수 없는 무게다.'],
    ['U5','버려진 고치','U2',[21,7,3,2],'누에의 은실','잘린 실 끝이 아직도 고리를 향한다.'],
    ['D7','물방울 둥지','D2',[5,7,3,2],'유리 방울','흐르지 않는 물 속에 작은 알이 떠 있다.'],
    ['W5','별가루 틈','W2',[6,0,3,1.5],'별가루 조각','어둠을 가득 채웠던 빛이 손에 남았다.'],
    ['E5','새털 아래','E2',[22,0,4,1.5],'깃털 한 올','천장을 가린 거대한 것이 새의 솜털 한 올이었다.']
  ];
  function install(specs,edges){
    for(const [id,name,host,grid,title,note] of caches){
      edges.push([host,id,host==='U2'?'silk':undefined]);
      const [x,y,w,h]=grid, [u,v,l]=plans[host]?.grid||specs[host].grid;
      const above=y+h===v,below=x<u+l&&x+w>u&&!above;
      const at=above||below?{}:{[host]:0},ports=above||below?{[host]:above?34:15}:{};
      const target=above||x+w===u?12:36;
      const height=10+Number(id[1])%4;
      plans[id]={name,grid,shape:'보상방',cols:48,n:1,halls:[[0,0,48,height]],wells:[],at,ports,
        sites:[[0,target,'cache',title,note]],cache:true};
    }
    // Reserve a row for the three chambers below the storehouse and nursery.
    for(const [id,plan] of Object.entries(plans))specs[id]={...plan,id,expanse:true};
    for(const s of Object.values(specs)){
      if(s.grid[1]>=17&&!s.cache)s.grid[1]+=1.5;
      if(['B5','R2'].includes(s.id))s.grid[3]+=1.5;
    }
  }
  // Carve chambers into solid stone, independently of the atlas rectangles.
  // A shaft may cross several unused tiers between two separate galleries.
  function carve({spec:s,y,W,cut,fill,add,gaps,anchors,paths,spots,C}){
    const tread=s.id[0]==='W'?'glow':s.id[0]==='F'?'ledge':'log';
    const ring=(x,row)=>anchors.push([x*C,row*C]);
    for(const [k,l,r,h=10] of s.halls){
      const a=l+3,b=r-3;
      cut(a,b,y[k]-h,y[k]);
      for(let i=a+4;i<b-8;i+=19){
        const drop=1+(i+k)%4;
        fill(i,i+6,y[k]-h,y[k]-h+drop);
        fill(i-2,i+9,y[k]-h,y[k]-h+1);
      }
    }
    for(const [bottom,top,l,r] of s.pits||[])cut(l,r,y[top]-9,y[bottom]);
    for(const [k,x,h] of s.ribs||[]){
      if(h<0){
        const hall=s.halls.find(([level,l,r])=>level===k&&x>=l&&x<=r);
        fill(x-3,x+3,y[k]-(hall?.[3]||10),y[k]+h);
      }
      else{
        fill(x-5,x+5,y[k]-2,y[k]);
        fill(x-3,x+3,y[k]-h,y[k]);
      }
    }
    let vent;
    for(const [start,end,origin,style,r=9,bend=0] of s.wells){
      // Bow a climb round the mass of a root. Sample the same centreline
      // for the excavation and its footholds, with level landing lips.
      const axis=row=>{
        const u=Math.min(1,Math.max(0,(y[start]-row)/(y[start]-y[end])));
        return origin+Math.round(bend*Math.sin(Math.PI*u));
      };
      for(let j=y[end]-8;j<y[start];j++){
        const mid=axis(j);
        cut(mid-r,mid+r,j,j+1);
      }
      for(let k=start+1;k<=end;k++){
        const lip=y[k],base=y[k-1],x=axis(lip),a=x-r,b=x+r;
        gaps[k].push([a,b,style]);
        if(style==='release'){
          if(s.halls.some(([level,l,r])=>level===k&&l<x&&x<r))add(a,lip,b-a,tread);
          continue;
        }
        // Each landing is also a place to turn around or drop back down.
        if(style==='shell'&&k===end)add(a,lip,b-a,'shell');
        else add(x-3,lip,6,tread);
        if(style==='silk'){
          if(k===end){add(a,lip,r-3,tread);add(x+3,lip,r-3,tread)}
          ring(x,lip-2);
        }else if(style==='spring'){
          add(x-3,base-3,6,'cap',{stem:3*C});
        }else{
          const left=(k+origin)%2===0;
          const d=style==='spire'?5:style==='tower'?4:3;
          const kind=style==='canopy'?'fall':style==='steps'?'ledge':tread;
          const low=base-4,high=lip+4;
          const sign=bend?Math.sign(axis(high)-axis(low)):(left?1:-1);
          const width=bend?7:6;
          add(axis(low)-3+sign*d,low,width,kind);
          add(axis(high)-3-sign*d,high,width,kind);
          if(style==='vent')vent={x:x*C,y:base*C,top:(lip-2)*C};
          if(style==='canopy'&&s.id[0]==='E')ring(x,lip-4);
        }
      }
      if(style==='lift'||style==='release'){
        const dy=(y[end]-y[start])*C;
        add(origin-4,y[start],8,'raft',{dx:0,dy,period:Math.max(5,-dy/320),switchable:style==='release'});
      }
    }
    for(const [k,a,b,kind,to=k] of s.spans||[]){
      const row=y[k];
      if(kind==='bridge'||kind==='bloom'){
        add(a-1,row,b-a+2,'bloom',{switchable:kind==='bridge'});continue;
      }
      if(kind==='caps')add((a+b)/2-4,row,8,'log');
      const count=Math.ceil((b-a)/(kind==='sky'?14:11));
      for(let j=1;j<count;j++){
        const x=Math.round(a+(b-a)*j/count),rise=Math.round(2*Math.sin(j*1.25));
        const height=row+Math.round((y[to]-row)*j/count);
        if(kind==='sky'||kind==='canopy')ring(x,height-4);
        const ledge=kind==='sky'?j%4===0?'log':null:kind==='caps'?'cap':
          kind==='fall'||kind==='canopy'&&j%3?'fall':tread;
        if(ledge)add(x-3,height+rise,6,ledge);
      }
      if(kind==='sky'){
        ring(a+2,row-3);ring(b-2,y[to]-3);
        add(Math.floor((a+b)/2)-5,Math.round((row+y[to])/2),10,tread);
      }
    }
    for(const p of paths){
      if(p.side==='left'||p.side==='right'){
        const x=p.side==='left'?0:W-10;
        cut(x,x+10,y[p.k]-7,y[p.k]);
      }else{
        p.c=s.ports[p.to];
        if(p.side==='down')cut(p.c-13,p.c+13,y[0]-10,y[0]);
      }
    }
    if(s.dew)spots.dew=[s.dew[1],y[s.dew[0]]];
    return vent;
  }
  return {install,carve};
})();
