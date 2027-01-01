import test from 'node:test';
import assert from 'node:assert/strict';
import {balanceDialogue} from '../unified/dialogue-level.mjs';
function tone(amplitude,spikes=false){
 const b=Buffer.alloc(24000*2);
 for(let i=4800;i<19200;i++)b.writeInt16LE(Math.round(amplitude*Math.sin(i*.1)),i*2);
 if(spikes)b.writeInt16LE(32000,16000);
 return b;
}
test('quiet and loud character voices match actual narrator, with silence and timing unchanged',()=>{
 const narrator=tone(8000),quiet=tone(900,true),loud=tone(22000);
 const entries=[{line:{},data:narrator},{line:{speaker:'गौरी'},data:quiet},{line:{speaker:'किशन'},data:loud}];
 const out=balanceDialogue(entries);
 assert.strictEqual(out[0].data,narrator);
 for(let i=1;i<out.length;i++){
  assert.equal(out[i].data.length,entries[i].data.length);
  assert.equal(out[i].data.readInt16LE(0),0);
  assert.ok(out[i].line.audioLevel.matched);
  assert.ok(Math.abs(out[i].line.audioLevel.afterDb-out[0].line.audioLevel.afterDb)<.2);
  for(let j=0;j<out[i].data.length;j+=2)assert.ok(Math.abs(out[i].data.readInt16LE(j))<=29205);
 }
 assert.ok(out[1].line.audioLevel.gainDb>0);
 assert.ok(out[2].line.audioLevel.gainDb<0);
});
test('narrator-only PCM remains bit-identical; no narrator means no inferred reference',()=>{
 const data=tone(4000);
 assert.strictEqual(balanceDialogue([{line:{},data}])[0].data,data);
 assert.strictEqual(balanceDialogue([{line:{speaker:'गौरी'},data}])[0].data,data);
});
