import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {chooseVoice,runWithVoice} from '../scripts/voice-choice.mjs';
import {localHindiNarrator} from '../scripts/local-hindi.mjs';
import {validateAutoStory,readRawStory} from '../scripts/validate.mjs';
import {verifyVisualAssets} from '../scripts/visual-assets.mjs';
test('native CPU voices are explicit, do not silently swap engines',async()=>{
 let choice=chooseVoice({voiceMode:'mithi-charvi'},'config');
 assert.equal(choice.speaker,'charvi');assert.equal(choice.engine,'mithi');
 assert.equal(chooseVoice({voiceMode:'indic-female'},'config').gender,'female');
 await assert.rejects(runWithVoice(choice,async()=>{throw Error('model missing')}),/model missing/);
});
test('local Hindi bridge measures actual line lengths and preserves gaps',async()=>{
 const c=chooseVoice({voiceMode:'mithi-satvik'},'config');
 const r=await localHindiNarrator(c,async()=>[new Float32Array(24000).fill(.1),new Float32Array(12000).fill(.2)]).renderStorytelling(['आज।','कल।']);
 assert.equal(r.statements[0].start,.1);assert.equal(r.statements[0].end,1.1);
 assert.equal(r.statements[1].start,1.34);assert.equal(r.audio.length,47040);
 await assert.rejects(localHindiNarrator(c,async()=>[new Float32Array(100)]).renderStorytelling(['आज।']),/silent/);
});
const pilot=()=>readRawStory('stories/kargil-visual-pilot.json');
test('historical visual pilot validates with independent 2D and 3D scenes',()=>{validateAutoStory(pilot())});
test('highland scenery rejects unrelated actor and flood simulations',()=>{
 const s=pilot();s.scenes[0].flood=.4;assert.throws(()=>validateAutoStory(s),/highlands/);
});
test('reviewed artwork only in 2D mode',()=>{
 const s=pilot();s.scenes[0].backgroundId='bg_test';assert.throws(()=>validateAutoStory(s),/reviewed media/);
 s.scenes[0].animationMode='2d';validateAutoStory(s);
});
test('reviewed media hash and clip length fail closed',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'untold-review-'));try{
  const dir=path.join(root,'clips');fs.mkdirSync(dir);const f=path.join(dir,'clip_test.mp4');fs.writeFileSync(f,'fixture');
  const sha256=createHash('sha256').update('fixture').digest('hex');
  fs.writeFileSync(path.join(dir,'clip_test.json'),JSON.stringify({sha256,review:'Explicit visual test review'}));
  const scene={characterClip:'clip_test',duration:5};
  verifyVisualAssets(scene,root,()=>6);assert.throws(()=>verifyVisualAssets(scene,root,()=>2),/shorter/);
  fs.writeFileSync(f,'changed');assert.throws(()=>verifyVisualAssets(scene,root,()=>6),/hash mismatch/);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
