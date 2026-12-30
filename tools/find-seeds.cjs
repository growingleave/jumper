// Find excavation seeds that pass every climbing check. Prefer broken silhouettes.
// node tools/find-seeds.cjs [room ids]   Prints the seeds to paste into js/world.js.
const {world,check}=require('../tests/climb.cjs');
const ids=process.argv.slice(2);
for(const id of ids.length?ids:Object.keys(world.specs)){
  const found=[],reasons={};
  const until=Date.now()+Number(process.env.SECONDS||12)*1000;
  let seed=0;
  while(found.length<4&&seed<4000&&Date.now()<until){
    const r=world.excavate(world.specs[id],++seed);
    if(!r)continue;
    const bad=check(r);
    if(bad.length){const k=typeof bad[0][1]==='string'?bad[0][1]:'unreachable';reasons[k]=(reasons[k]||0)+1;continue}
    const blocks=r.surfaces.filter(q=>['rock','slab','sand'].includes(q.kind)).length;
    found.push([blocks,seed]);
  }
  found.sort((a,b)=>b[0]-a[0]);
  console.log(id,found[0]?.[1]??'NONE','from',found.length,'of',seed,JSON.stringify(reasons));
}
