// Build the standalone game, scalable plan and searchable room list from the source data.
const fs=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const root=resolve(__dirname,'..');
const read=file=>fs.readFileSync(resolve(root,file),'utf8');
const write=(file,data)=>fs.writeFileSync(resolve(root,'docs/metroidvania',file),data);
const {world,atlas,terrain}=vm.runInThisContext(read('js/hazards.js')+'\n'+read('js/expanses.js')+'\n'+read('js/world.js')+'\n'+read('js/terrain.js')+'\n'+read('js/atlas.js')+
  '\n;({world:World,atlas:Atlas,terrain:Terrain})');
write('lower-rooms.svg',atlas.layout());
let html=read('index.html').replace(/\?v=\d+(?=")/g,'')
  .replace('<link rel="stylesheet" href="css/grotto.css">',()=>'<style>'+read('css/grotto.css')+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
  .replace('href="docs/metroidvania/lower-rooms.svg"','id="open-plan"')
  .replace('</body>',`<script>
document.getElementById('open-plan').href=URL.createObjectURL(new Blob([Atlas.layout()],{type:'image/svg+xml;charset=utf-8'}));
</script>
</body>`);
write('below-roots.html',html);
const rows=[['방 ID','지역','방 이름','형태','층수','너비 px','높이 px','지면과 발판','인접 방과 관문','계승','보스 터','이슬','실 고리','버섯 갓','압착 뿌리','종점','기믹','가로 화면','세로 화면','가상 적','발견과 개입']];
for(let r of Object.values(world.rooms)){
  const paths=r.paths.map(d=>{
    const requirement=d.need==='latch'?'L2 빗장 해제':world.skills[d.need]?.[0];
    return d.to+(requirement?' ('+requirement+')':'');
  });
  rows.push([r.id,world.zones[r.zone][0],r.name,r.shape,r.floors.length,r.w,r.h,r.surfaces.length,paths.join(' / '),
    r.gift?world.skills[r.gift[0]][0]:'',r.boss||'',Number(!!r.dew),r.anchors.length,
    r.surfaces.filter(q=>q.kind==='cap').length,r.presses.length,r.exit?.[0]||'',terrain.label(r),
    (r.w/1920).toFixed(1),(r.h/1080).toFixed(1),r.beasts.map(v=>v.name).join(' / '),
    r.sites.map(v=>v.title).join(' / ')]);
}
write('lower-rooms.csv','\ufeff'+rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
