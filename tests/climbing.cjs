// Climb every room with the game's movement code. Pass zone letters or room ids
// to run a part: node tests/climbing.cjs A B S
const assert=require('node:assert/strict');
const {world,check}=require('./climb.cjs');
const only=process.argv.slice(2),failures=[];
const list=Object.values(world.rooms).filter(r=>!only.length||only.includes(r.zone)||only.includes(r.id));
for(const r of list)failures.push(...check(r));
assert.deepEqual(failures,[]);
assert(list.length);
console.log(list.length,'rooms climbed between every door, feature and broad floor');
