import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAutoStory,readRawStory} from '../scripts/validate.mjs';
import {timedScene} from '../scripts/prepare-story.mjs';
import {cueProgress} from '../scripts/cues.mjs';
const load=()=>readRawStory('examples/raniganj-1989-2d.json');
test('all Raniganj scenes use dedicated 2D views',()=>{
 const doc=validateAutoStory(load());
 const parts=[1,2,3].flatMap(i=>validateAutoStory(readRawStory('stories/raniganj-part-0'+i+'.json')).scenes);
 assert.deepEqual(parts,doc.scenes);
 assert.equal(new Set(parts.map(s=>s.mineView)).size,19);
 assert.ok(parts.every(s=>s.environment==='coal_mine'&&s.animationMode==='2d'));
});
test('mine supports only 2D, refuses missing views and unrelated actions',()=>{
 for(const change of [{mineView:'city'},{animationMode:'3d'},{mineView:null}]){
  const s=load();Object.assign(s.scenes[0],change);assert.throws(()=>validateAutoStory(s));
 }
 const s=load();s.scenes[1].narration.actions[0].action='gas_visual';assert.throws(()=>validateAutoStory(s));
});
test('all mine actions begin after the specified narration and fit in the shot',()=>{
 for(const sc of load().scenes.filter(x=>x.narration.actions)){
  const i=sc.narration.actions[0].lineIndex,end=3.123;
  const scene=timedScene(sc,{audio:new Float32Array(96000),statements:[{lineIndex:i,end}]},24,'clip.wav');
  assert.equal(cueProgress(scene,'mine_event',end),0);
  assert.equal(cueProgress(scene,'mine_event',scene.duration),1);
 }
});
