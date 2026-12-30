// Rooms use world pixels. The separate atlas grid packs adjoining chambers together.
// Surfaces: [left, top, width, material]. A missing material is solid ground.
// A marker is [surface index, horizontal offset from its left edge (default: centre)].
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
  const rooms = {};
  // "slab" is a solid overhang (extra value = depth). A raft's extra values
  // describe its horizontal and vertical travel, then its oscillation period.
  // All coordinates are room-local. Dynamic positions live in the running game.
  function room(id, name, grid, w, h, list, extras = {}) {
    const surfaces=list.map(([x,y,width,kind='rock',u=0,v=0,period=6])=>{
      const surface={x,y,width,kind};
      if(kind==='slab')surface.depth=u;
      if(kind==='raft')Object.assign(surface,{dx:u,dy:v,period});
      if(kind==='sand')surface.drift=u;
      return surface;
    });
    rooms[id]={id,zone:id[0],name,grid,w,h,surfaces,paths:[],anchors:[],presses:[],
      vents:[],buds:[],...extras};
  }
  function point(r,mark){
    let [index,offset]=mark,s=r.surfaces[index];
    return {x:s.x+(offset??s.width/2),y:s.y,index};
  }

  // A. A flower makes a causeway. The ravine beneath is a second route.
  room('A1','첫 숨의 굴',[0,18,4,2],2760,1190,[
    [0,738,705],[748,722,688,'bloom'],[1490,715,462,'slab',145],[2310,464,450],
    [685,1045,1640],[263,545,211,'log'],[570,400,194,'ledge'],[918,313,213,'log'],
    [2060,594,164,'log'],[97,285,231,'ledge'],[1104,889,189,'log']
  ],{start:[0,213],buds:[[0,554]],dew:[7],vents:[[821,1045,625,185],[2078,1045,477,224]]});
  room('A2','이끼 계단',[4,17,4,3],2150,1680,[
    [0,1325,410],[519,1182,225,'log'],[845,1045,356,'slab',150],[1711,405,439,'ledge'],
    [1443,1004,216,'raft',0,-609,5],[970,475,284,'log'],[523,335,321,'ledge'],
    [410,1515,1740],[1705,1219,198,'log'],[540,873,179,'ledge'],[296,685,225,'log'],
    [570,571,185,'log'],[1710,1407,246,'log'],[110,1117,205,'ledge'],[1303,321,214,'log']
  ],{dew:[6]});
  room('A3','허물 마당',[8,17,4,3],2450,1080,[
    [0,594,410],[398,775,1671],[2055,600,395],[574,530,197,'log'],
    [1630,531,199,'log'],[940,399,459,'fall'],[1323,228,181,'log']
  ],{boss:'굼벵이',dew:[6]});

  // B. Two galleries sit above the return route. The four-way hub has
  // an open shaft on the left and a hollow trunk on the right.
  room('B1','빈 종자문',[12,17,4,3],2550,1390,[
    [0,974,448],[621,822,547,'slab',151],[1880,1022,670],[1443,678,217,'log'],
    [980,531,245,'log'],[461,378,330,'ledge'],[1847,347,316,'ledge'],
    [423,1197,1474],[2181,789,195,'log'],[1745,850,199,'log'],[1256,1026,217,'log'],
    [207,1178,222,'ledge']
  ],{dew:[6],vents:[[1707,1197,306,210]]});
  room('B2','갈라진 씨앗',[8,15,5,2],3370,1720,[
    [0,1336,497],[664,1204,237,'log'],[1068,1388,945],[2849,1291,521],
    [2258,1163,251,'ledge'],[276,408,370,'ledge'],[2822,463,422,'ledge'],
    [481,1570,2383],[1148,922,1131,'slab',193],[735,643,211,'log'],
    [2341,790,291,'log'],[2027,559,211,'ledge'],[1386,455,254,'log'],
    [936,798,160,'ledge'],[2518,1002,187,'log'],[2840,637,159,'log'],
    [856,1105,158,'log'],[1119,637,235,'log'],[2671,1389,143,'log']
  ],{vents:[[539,1570,371,237]],dew:[12]});
  room('B3','마른 껍질',[8,13,4,2],2880,1190,[
    [0,679,413],[408,870,1522],[1782,681,236,'log'],[1912,760,968],
    [1170,434,290,'log'],[2441,325,373,'ledge'],[2053,499,242,'log'],
    [684,594,239,'ledge'],[1001,658,157,'log'],[1492,543,154,'log']
  ],{nut:[1,1640,890],seal:[603,870],dew:[4]});
  room('B4','포자 걸림턱',[12,13,4,2],2310,1430,[
    [0,984,515],[505,1188,1805],[622,814,255,'log'],[1098,1045,231,'cap'],
    [1853,392,457,'ledge'],[194,671,199,'ledge'],[1525,709,210,'cap'],
    [477,524,201,'log'],[1855,990,236,'log']
  ],{dew:[7]});
  room('B5','알곡 사이',[13,15,3,2],2260,1210,[
    [0,789,383],[530,710,291,'raft',736,0,6],[1084,1040,550],[1826,640,434],
    [892,291,216,'ledge'],[367,1052,727],[1301,449,196,'log'],[1649,874,162,'log'],
    [126,569,196,'log'],[550,413,166,'log']
  ],{dew:[4],vents:[[535,1052,373,211]]});

  // S. Inward currents feed the pit. The return route drops through a crust.
  room('S1','모래 배수로',[1,15,7,2],3780,1060,[
    [0,490,442],[436,632,859,'sand',180],[1280,751,1327,'sand',285],
    [2655,603,510,'log'],[3295,669,485],[920,431,211,'log'],[1484,297,241,'ledge'],
    [2023,486,397,'fall'],[2956,901,255,'ledge'],[2641,906,326],
    [1721,540,167,'log'],[2555,358,188,'log']
  ],{dew:[6]});
  room('S2','기운 모래탑',[4,11,4,4],2160,2020,[
    [0,1760,406],[400,1870,1760],[769,1467,261,'log'],[1300,1276,220,'ledge'],
    [1741,1022,419,'ledge'],[1301,881,283,'log'],[853,702,266,'ledge'],
    [0,338,361,'ledge'],[980,1714,221,'log'],[466,532,207,'log'],
    [0,1240,664,'slab',156],[679,1240,375,'shell'],[1066,1240,185,'slab',145],
    [1594,1098,126,'log'],[276,902,222,'log'],[1538,1580,225,'log'],
    [1342,1785,152,'log'],[754,1023,175,'log']
  ],{dew:[8],vents:[[1862,1870,850,252],[557,1240,442,230]]});
  room('S3','깔때기 바닥',[4,9,4,2],3030,1340,[
    [0,438,399],[395,613,406,'sand',142],[792,811,443,'sand',196],[1223,1014,554],
    [1765,811,464,'sand',-196],[2217,613,421,'sand',-142],[2629,438,401],
    [1011,490,222,'fall'],[1420,337,223,'log'],[1860,489,213,'fall'],
    [578,311,195,'log'],[2288,318,188,'log']
  ],{boss:'개미귀신',dew:[8]});
  room('S4','묻힌 날개',[0,9,4,2],2250,1300,[
    [0,464,395],[505,624,226,'log'],[853,1034,588],[1830,541,420],[378,1144,488],
    [1426,1144,433],[1470,895,249,'log'],[1764,742,186,'ledge'],[814,774,196,'log'],
    [1117,468,246,'fall'],[540,904,190,'log']
  ],{gift:['sting',2]});
  room('S5','사금 웅덩이',[0,11,4,2],2240,1550,[
    [0,396,566,'slab',136],[583,396,440,'shell'],[751,1321,589],[1861,560,379],
    [0,1409,754],[1385,1203,189,'cap'],[1641,857,182,'cap'],[1821,1060,211,'log'],
    [1071,398,388,'slab',116],[406,938,199,'log'],[1261,646,208,'cap']
  ],{dew:[3],vents:[[682,1409,261,197]]});

  // F. Pick the fast cap climb or the underground nursery with two blooms.
  room('F1','뒤집힌 갓',[16,13,3,4],2110,2050,[
    [0,1580,361],[359,1850,1751],[621,1566,239,'cap'],[1023,1255,235,'cap'],
    [1690,423,420,'ledge'],[1448,916,268,'cap'],[257,440,252,'ledge'],
    [1709,1583,401,'ledge'],[1258,596,211,'log'],[920,421,171,'log'],
    [588,615,190,'log'],[144,894,241,'ledge'],[453,1066,178,'cap'],[1722,1731,196,'log'],
    [280,1766,188,'log'],[1117,1713,188,'log']
  ],{dew:[6],vents:[[284,1580,786,186]]});
  room('F2','포자의 다리',[19,13,3,2],3190,1120,[
    [0,787,419],[577,842,204,'cap'],[975,568,211,'cap'],[1449,666,273,'fall'],
    [2760,491,430],[1004,260,212,'log'],[1908,742,236,'cap'],
    [2349,481,243,'fall'],[2441,946,223,'cap'],[1252,946,318]
  ],{dew:[5]});
  room('F3','실뿌리 온실',[19,15,6,2],3350,1700,[
    [0,1013,468],[465,1170,786],[1415,1025,199,'cap'],[1250,1372,1218],
    [926,898,256,'ledge'],[2897,544,453],[478,730,219,'cap'],[881,412,297,'log'],
    [2634,1480,716],[1694,682,243,'ledge'],[2119,672,619,'bloom'],[1963,1187,238,'log'],
    [2337,993,206,'log'],[2461,1198,189,'log'],[675,1040,143,'log'],[2676,1269,202,'log']
  ],{buds:[[4],[11]],dew:[7]});
  room('F4','기생 정원',[22,13,3,2],2460,1180,[
    [0,521,395,'slab',126],[386,871,1678],[2052,525,408],[542,775,244,'cap'],
    [1673,775,237,'cap'],[1101,455,272,'fall']
  ],{boss:'동충하초 딱정벌레'});
  room('F5','바람 든 균사',[25,13,3,2],2570,1270,[
    [0,807,397],[539,653,492],[2103,612,467],[1016,1108,1106],
    [1284,976,212,'cap'],[1534,642,133,'log'],[658,353,235,'log']
  ],{gift:['dash',1],vents:[[1841,1108,636,198]]});

  // L. Slung bridges, freight pods and pressure roots.
  room('L1','뿌리 현수교',[20,11,8,2],4670,1580,[
    [0,738,437],[865,816,432,'fall'],[1488,983,535,'slab',186],[2270,826,261,'log'],
    [4140,985,530],[1477,504,218,'log'],[2553,1310,929],[2950,717,281,'fall'],
    [3662,893,228,'log'],[3219,1157,198,'log'],[1973,651,168,'log'],[627,1307,605,'raft',602,0,7]
  ],{dew:[5],vents:[[805,1307,644,244],[2677,1310,758,233]]});
  room('L2','속 빈 기둥',[24,9,4,2],2790,1960,[
    [0,444,483,'ledge'],[694,584,284,'log'],[1374,785,427,'slab',228],
    [2263,1152,527],[1276,1567,249,'log'],[0,1646,570],[568,1784,1719],
    [2237,397,232,'log'],[880,1447,216,'raft',0,-650,5],[1518,1300,248,'log'],
    [1930,972,199,'log'],[381,1211,232,'log'],[175,854,224,'ledge'],[1845,564,162,'log']
  ],{vents:[[420,1646,397,217],[1999,1784,412,241]],dew:[7]});
  room('L3','멈춘 수액',[20,9,4,2],2510,1180,[
    [0,667,417],[405,984,1662],[1114,605,393,'log'],[2060,738,450],
    [665,806,230,'ledge'],[1708,818,214,'ledge'],[944,354,184,'log']
  ],{gift:['focus',2],presses:[[794,806,.7]]});
  room('L4','조여 오는 뿌리',[16,9,4,4],2870,2010,[
    [0,1780,1804],[1790,1670,1080],[2081,1496,239,'log'],[1571,1375,262,'log'],
    [1204,1167,277,'ledge'],[1612,964,222,'log'],[2413,452,457,'ledge'],
    [2013,712,243,'log'],[377,694,277,'log'],[784,930,212,'log'],[1186,533,241,'log'],
    [1854,364,252,'log'],[77,1380,332,'ledge']
  ],{presses:[[683,1780,0],[1053,1780,.67],[1493,1780,1.4]],dew:[8],
    vents:[[222,1780,750,219],[2570,1670,374,228]]});

  // R. A dive, followed by a much faster route back via air and seed lifts.
  room('R1','뿌리 빗장',[28,9,4,4],2020,2180,[
    [0,432,456,'ledge'],[682,592,277,'log'],[1116,828,501,'slab',168],
    [1724,1010,296,'ledge'],[1260,1223,271,'log'],[647,1542,255,'ledge'],[0,1811,2000],
    [1607,421,212,'log'],[945,1384,198,'fall'],[306,1289,243,'log']
  ],{dew:[7],vents:[[389,1811,379,210],[1631,1811,350,269]]});
  room('R2','나선 갱도',[28,13,4,4],2250,2600,[
    [0,365,521,'ledge'],[745,488,275,'log'],[1225,689,518,'slab',192],
    [1800,893,450,'log'],[1261,1078,230,'log'],[779,1264,381,'fall'],
    [0,2170,485],[478,2389,1772],[1705,1931,237,'log'],[249,1520,252,'log'],
    [592,1741,168,'log'],[924,1964,311,'log'],[1453,2180,215,'log'],
    [135,1326,204,'raft',0,-705,5]
  ],{dew:[8],vents:[[483,2170,1245,227],[1807,2389,797,236]]});
  room('R3','떨어진 잎맥',[21,17,10,2],5100,1290,[
    [0,824,466],[834,665,312,'log'],[1540,775,264,'fall'],[2183,623,571,'slab',157],
    [3176,806,265,'log'],[3807,646,252,'fall'],[4554,786,546],
    [1465,1118,2245],[3864,330,218,'ledge'],[714,1065,439,'raft',447,0,4],
    [3906,1018,257,'log'],[2880,1037,232,'log'],[2130,957,191,'ledge']
  ],{vents:[[3610,1118,306,204],[1880,1118,641,218]],dew:[8]});
  room('R4','뒷문',[16,17,5,2],2500,1080,[
    [0,741,417],[415,875,1689],[1114,532,355,'log'],[2096,711,404],
    [632,691,205,'log'],[1753,686,193,'log']
  ],{vents:[[1243,875,287,218]],dew:[2]});

  // D. The firefly remains in this complex. Only silk reaches the isolated shelf.
  room('D1','맥박 틈새',[8,11,8,2],4080,1320,[
    [0,852,1440],[1430,852,1246],[2668,852,1412],[3614,643,466,'ledge'],
    [632,362,302,'ledge'],[1755,504,396,'fall'],[3238,449,259,'log'],
    [1116,488,212,'log'],[2495,368,272,'log']
  ],{presses:[[773,852,0],[1423,852,.53],[2293,852,1.2],[3096,852,1.83]],
    vents:[[477,852,296,202],[2816,852,403,215]],dew:[4]});
  room('D2','빗물 굴뚝',[8,7,4,4],2180,2390,[
    [0,2105,608],[595,2236,1585],[833,1928,291,'log'],[1760,1338,420,'ledge'],
    [1342,1540,248,'ledge'],[714,1267,339,'log'],[0,1069,427,'ledge'],
    [650,882,260,'log'],[1158,401,431,'log'],[277,1612,266,'ledge'],
    [1362,1712,243,'log'],[1163,1060,208,'log'],[1772,795,260,'log'],[1339,637,178,'log'],
    [593,1823,167,'ledge'],[703,1496,256,'log']
  ],{vents:[[397,2105,750,245],[1656,2236,347,263]],dew:[9]});
  room('D3','빛 끊긴 갈림길',[7,4,5,3],3430,1740,[
    [0,861,551,'slab',131],[543,1379,1717],[1165,529,519,'ledge'],[1805,792,337,'log'],
    [2822,799,608],[475,457,292,'log'],[2247,1468,1183],[665,1212,214,'log'],
    [1128,1045,224,'log'],[2318,918,315,'log'],[1460,898,225,'log'],
    [2677,1162,232,'log'],[846,756,174,'log']
  ],{dew:[5],vents:[[752,1379,351,226],[2493,1468,682,251],[1529,1379,432,211]]});
  room('D4','매달린 샘',[2,4,5,4],2510,1540,[
    [0,1100,795],[773,1263,899],[1658,1055,852],[670,602,535,'ledge'],
    [334,924,190,'log'],[1733,854,259,'log']
  ],{anchors:[[946,469],[1490,711]],gift:['light',3]});
  room('D5','젖은 석주',[12,4,4,3],2920,1590,[
    [0,889,491],[485,1190,848],[1408,1027,215,'raft',0,-432,4.5],[2007,655,255,'ledge'],
    [2475,474,445,'ledge'],[1071,353,251,'log'],[2062,1265,858],
    [826,786,269,'log'],[1660,1331,417],[1867,1130,186,'log'],[2340,926,214,'log']
  ],{vents:[[900,1190,332,210],[2637,1265,389,237]],dew:[5]});
  room('D6','고인 물방울',[12,7,4,2],2410,1350,[
    [0,948,385],[838,832,297,'log'],[1407,655,262,'ledge'],[1952,422,458],
    [1481,1121,288,'ledge'],[451,1110,290,'raft',492,0,5]
  ],{anchors:[[985,629],[1565,462],[2055,257]],dew:[4]});

  room('U1','엉킨 수관',[16,4,4,3],2720,1910,[
    [0,558,482,'ledge'],[666,759,267,'log'],[1103,960,608,'slab',223],[2229,1540,491],
    [0,1696,2249],[1806,467,208,'log'],[170,1238,252,'log'],[968,1504,263,'ledge'],
    [1439,1307,224,'log'],[1798,1104,246,'log'],[2136,884,217,'raft',0,-373,4.7]
  ],{vents:[[446,1696,447,224],[2085,1696,355,244]],anchors:[[1901,301]],dew:[5]});
  room('U2','고치의 요람',[16,7,5,2],3040,1530,[
    [0,1015,515],[705,853,467,'log'],[1570,541,283,'ledge'],[2498,466,542,'ledge'],
    [494,1232,1291],[1795,1363,1245],[1912,1031,233,'log'],[1010,1065,249,'log']
  ],{gift:['silk',1],anchors:[[1667,394],[2155,283],[2635,310]]});
  room('U3','무너진 둥근터',[20,4,4,3],3310,1610,[
    [0,1180,623],[610,1359,2161],[2759,1097,551],[1213,630,363,'log'],
    [2081,731,277,'fall'],[663,944,233,'log'],[1667,1071,219,'log']
  ],{boss:'두더지',anchors:[[817,787],[1388,466],[1814,856],[2201,565],[2756,722]]});
  room('U4','흙먼지 처마',[24,4,4,3],3030,1510,[
    [0,1050,490],[1031,873,296,'log'],[2564,535,466],[1755,670,261,'fall'],
    [907,1348,1155],[2001,1064,204,'log']
  ],{anchors:[[1195,711],[1869,510],[2373,360],[2731,337]],dew:[2]});

  // W and E. Similar height gain, different rhythms: pools of light or open gusts.
  room('W1','검은 종유석',[9,2,4,2],3030,1430,[
    [0,606,490],[724,825,268,'glow'],[1299,1097,519],[2070,877,312,'glow'],
    [2472,646,558],[1328,410,294,'ledge'],[1074,615,227,'glow'],[1775,633,258,'glow']
  ],{anchors:[[818,628],[1462,244],[1935,434],[2225,694]],dew:[5]});
  room('W2','거꾸로 선 숲',[6,1,3,3],2270,2160,[
    [0,434,472],[876,982,282,'glow'],[1478,1446,332,'log'],[1739,1834,531],
    [110,1787,592],[573,1383,262,'glow'],[1387,655,245,'glow'],[689,641,208,'log']
  ],{anchors:[[1633,1289],[1047,824],[435,263],[733,1197],[1503,470],[716,474]],dew:[4]});
  room('W3','흰 그물집',[2,2,4,2],2770,1360,[
    [0,686,459],[444,1028,1875],[2314,683,456],[1170,574,401,'glow'],
    [731,802,217,'glow'],[1782,786,216,'glow']
  ],{boss:'동굴거미',anchors:[[732,448],[1340,356],[1940,459]]});
  room('W4','별빛 우물',[2,0,4,2],2430,1790,[
    [0,1491,558],[821,1108,273,'glow'],[1912,416,518],[1377,681,247,'glow'],
    [1132,1490,255,'log']
  ],{anchors:[[567,1086],[979,915],[1519,505],[2018,268]],exit:['중층 서쪽',2]});
  room('E1','바람이 새는 틈',[18,2,4,2],3290,1490,[
    [0,996,480],[1067,754,261,'log'],[2753,574,537],[1461,1240,539],
    [1992,792,234,'fall'],[2313,1091,207,'log']
  ],{anchors:[[756,675],[1205,582],[1648,589],[2071,639],[2522,427],[2973,348]],dew:[3],
    vents:[[1730,1240,423,229]]});
  room('E2','부러진 잔가지',[22,1,4,3],2910,2030,[
    [0,1661,487],[1010,1290,268,'log'],[1511,898,265,'ledge'],[2412,422,498],
    [462,589,296,'log'],[1997,652,214,'fall'],[1962,1642,371,'log'],[784,1550,215,'log']
  ],{anchors:[[726,1250],[1157,1122],[1661,717],[2149,504],[2591,244],[604,420],[1058,471]],dew:[4],
    vents:[[889,1803,385,248],[2030,1642,542,223]]});
  room('E3','발자국 분지',[26,2,4,2],3170,1250,[
    [0,551,524],[512,809,735],[1235,995,758],[1987,809,689],[2660,569,510],
    [893,468,287,'log'],[1973,462,283,'log']
  ],{boss:'뒤쥐',anchors:[[639,391],[1032,301],[1580,491],[2122,292],[2630,428]]});
  room('E4','첫 볕의 문',[26,0,4,2],2690,1690,[
    [0,1264,498],[1048,955,250,'log'],[2184,418,506],[1746,733,227,'log']
  ],{anchors:[[752,941],[1176,766],[1681,523],[2240,263]],vents:[[1539,1355,448,265]],exit:['중층 동쪽',2]});
  // Passage endpoints sit on the edge of the playable space. Each side of a
  // junction is authored independently, including its approach and return path.
  const edges=[];
  function across(left,i,right,j,profiles,need){
    rooms[left].paths.push({side:'right',i,to:right,need,form:profiles[0]});
    rooms[right].paths.push({side:'left',i:j,to:left,need,form:profiles[1]});
    edges.push([left,right,need]);
  }
  function climb(low,i,high,j,wall,need){
    rooms[low].paths.push({side:'up',i,to:high,need});
    rooms[high].paths.push({side:'down',i:j,to:low,need,wall});
    edges.push([low,high,need]);
  }
  across('A1',3,'A2',0,'rv');
  across('A2',3,'A3',0,'tg');
  across('A3',2,'B1',0,'vr');
  climb('B1',5,'B2',3,'right');
  climb('B2',5,'B3',3,'right');
  across('B2',6,'B5',0,'th');
  climb('B5',3,'B4',1,'right');
  across('S2',4,'B3',0,'vg');
  across('B3',5,'B4',0,'tg');
  across('B4',4,'F1',0,'tr','sting');
  climb('S2',7,'S3',6,'right');
  across('S4',3,'S3',0,'hr');
  climb('S5',0,'S4',0,'left','sting');
  climb('S1',0,'S2',0,'left','sting');
  across('S1',4,'B2',0,'vr','sting');
  across('F1',4,'F2',0,'tf');
  across('F1',7,'F3',0,'rg');
  across('F2',4,'F4',0,'ht');
  climb('F3',5,'F4',1,'left');
  across('F4',2,'F5',0,'fr');
  climb('F5',2,'L1',4,'right','dash');
  climb('L1',0,'L2',5,'left');
  across('L3',3,'L2',0,'bv');
  across('L4',6,'L3',0,'hr');
  across('L2',3,'R1',0,'gt','latch');
  climb('R2',0,'R1',6,'left');
  climb('R3',6,'R2',6,'left');
  across('R4',3,'R3',0,'vh');
  across('B1',2,'R4',0,'rg','latch');
  across('D1',3,'L4',0,'bv','focus');
  climb('D1',0,'D2',0,'left');
  climb('D2',8,'D3',1,'left');
  climb('D3',2,'W1',4,'right','light');
  across('D4',2,'D3',0,'ht');
  across('D3',4,'D5',0,'rv');
  across('D2',3,'D6',0,'rh','silk');
  climb('D6',3,'D5',6,'right');
  across('D5',4,'U1',0,'tg');
  climb('U2',0,'U1',3,'right');
  climb('U2',3,'U3',0,'left','silk');
  across('U3',2,'U4',0,'bv');
  climb('U3',3,'E1',0,'left','silk');
  across('W2',3,'W1',0,'gr','silk');
  across('W3',2,'W2',0,'fh');
  climb('W3',0,'W4',0,'left');
  across('E1',2,'E2',0,'hr');
  across('E2',3,'E3',0,'fg');
  climb('E3',4,'E4',0,'left');

  const widths={r:1630,v:1850,t:1130,g:1390,h:2010,f:1650,b:1440};
  // In a bent shaft, leave the first draft below the overhang, cross the
  // shelf and enter a second draft. The shelf also catches a return drop.
  const bends={B2:720,S2:560,F3:-880,L1:800,R2:660,D2:-730,W3:580,E3:-740};
  function carve(r){
    function margin(side){
      const spans=r.paths.filter(p=>p.side===side).map(p=>widths[p.form]);
      return spans.length?Math.max(...spans):r.paths.some(p=>p.wall===side)?1180:0;
    }
    const left=margin('left'),right=margin('right');
    const top=r.paths.some(p=>p.side==='up')?1350+(+r.id[1]%3)*370:540;
    const bottom=r.paths.some(p=>p.side==='down')?1000:520;
    const limit=left+r.w;
    r.origin=[left,top];r.w+=left+right;r.h+=top+bottom;
    for(const s of r.surfaces){s.x+=left;s.y+=top}
    for(let list of [r.presses,r.vents,r.anchors])for(let a of list){
      a[0]+=left;a[1]+=top;if(list===r.vents)a[2]+=top;
    }
    if(r.nut){r.nut[1]+=left;r.nut[2]+=left;r.seal[0]+=left;r.seal[1]+=top}
    function add(x,y,width,kind='rock',depth){
      return r.surfaces.push({x,y,width,kind,depth})-1;
    }
    for(const p of r.paths){
      const q=r.surfaces[p.i], y=q.y;
      if(p.side==='up'){
        const x=q.x+Math.min(q.width/2,370);
        const dx=bends[r.id];
        if(dx){
          const mid=Math.round(y*.52),upper=x+dx;
          const near=x+Math.sign(dx)*148,far=upper+Math.sign(dx)*190;
          const i=add(Math.min(near,far),mid,Math.abs(far-near),'log');
          add(x-165,0,330,'slab',mid-320);
          add(upper+Math.sign(dx)*202-85,mid-407,170,'ledge');
          r.vents.push([x,y,mid-120,238],[upper,mid,0,242]);
          Object.assign(p,{x:upper,y:0,spawn:point(r,[i,upper-r.surfaces[i].x])});
          continue;
        }
        r.vents.push([x,y,0,256]);
        // Alternating ledges catch a fall without blocking the central updraft.
        for(let v=y-376,n=0;v>195;v-=375,n++){
          let u=x+(n%2?148:-360);
          if(u>=0&&u+211<=r.w)add(u,v,211,'ledge');
        }
        Object.assign(p,{x,y:0,spawn:point(r,[p.i,x-q.x])});
        continue;
      }
      const west=(p.wall||p.side)==='left', edge=west?left:limit;
      const dir=west?-1:1, width=west?left:right;
      const x=u=>edge+dir*u;
      const strip=(a,b,h,kind,depth)=>add(Math.min(x(a),x(b)),y+h,b-a,kind,depth);
      // Connect inset shelves as well as platforms touching the core.
      const gap=west?q.x-edge:edge-q.x-q.width;
      if(gap>0)strip(-gap,0,0,'log');
      if(p.side==='down'){
        const shaft=x(687);
        const i=strip(0,514,0,'rock');
        strip(864,width,0,'rock');
        r.vents.push([shaft,r.h,y-108,331]);
        Object.assign(p,{x:shaft,y:r.h,spawn:point(r,[i,west?157:357]),lip:y});
        continue;
      }
      const double=r.paths.some(other=>other!==p&&(other.wall||other.side)===p.side);
      const surface=double?'slab':'rock';
      const land=(a,b,h)=>strip(a,b,h,surface,138);
      let end=0,idx;
      switch(p.form){
        case 'r': // Climb over a buttress in either direction.
          land(0,590,0);land(590,1000,-394);idx=land(1000,width,0);
          strip(274,513,-193,'log');strip(1084,1304,-196,'ledge');
          break;
        case 'v': // Cut below a hanging tooth. A canopy route would hit its roots.
          land(0,306,0);land(306,592,184);land(592,1300,370);
          strip(726,1165,85-y,'slab',y+5);
          land(1300,1538,184);idx=land(1538,width,0);
          break;
        case 'h': // Ride the updraft, cross a divided crown, drop down the far side.
          land(0,637,0);land(637,1373,-545);idx=land(1373,width,0);
          r.vents.push([x(464),y,y-642,241],[x(1546),y,y-642,241]);
          strip(99,309,-342,'log');strip(1658,1877,-311,'log');
          break;
        case 't': // A high run above a separate lower path.
          strip(0,368,0,'slab',106);strip(511,726,-120,'log');
          idx=strip(834,width,0,'slab',106);
          if(!double){strip(0,width,332,'rock');strip(374,704,171,'log')}
          break;
        case 'f': // A decaying upper bridge and a lower rebound route.
          land(0,336,0);strip(462,771,-60,'fall');strip(881,1212,-109,'fall');
          strip(727,954,241,'cap');idx=land(1337,width,0);
          break;
        case 'b': // A dash breaks the brittle seam. The crack stays open.
          land(0,706,0);strip(706,802,0,'rock');idx=land(802,width,0);
          strip(695,813,0-y,'bark',y);
          break;
        case 'g': // Terraced descent beneath an irregular roof.
          land(0,378,0);land(378,792,151);land(792,1065,0);
          end=-144;idx=land(1065,width,end);
          strip(439,779,65-y,'slab',y-325);
          break;
      }
      Object.assign(p,{x:west?0:r.w,y:y+end,spawn:point(r,[idx,west?105:r.surfaces[idx].width-105])});
    }
  }
  for(const r of Object.values(rooms))carve(r);
  // A saved entry is usable only while its surface is still in the same place.
  function validSpawn(r,loc){
    const q=r.surfaces[loc?.index];
    return !!q&&loc.y===q.y&&loc.x>=q.x&&loc.x<=q.x+q.width;
  }
  return {rooms,zones,edges,skills,point,validSpawn};
})();
