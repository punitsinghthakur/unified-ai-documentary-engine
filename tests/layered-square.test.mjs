import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse} from '../unified/story.mjs'
import {configFor} from '../scripts/config.mjs'
import {renderFormat} from '../unified/portrait.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
import {depthSlices,layerTransform,covers,fitDistance,validateLayered,LAYERED_MOVES} from '../unified/layered-plan.mjs'
import {SQUARE_AREAS} from '../unified/square.mjs'
import {watermarkPosition} from '../unified/watermark.mjs'
import {chapterHtml} from '../unified/editorial-html.mjs'
import {preflight} from '../tools/preflight-studio.mjs'
const file='inbox/raktvan-v2-dev5c-poc.json',raw=()=>JSON.parse(fs.readFileSync(file,'utf8'))
const changed=f=>{const d=raw();f(d);return ()=>parse(JSON.stringify(d))}
test('2.5D is explicit, keeps the 3D story speech and cast, and rejects frozen or fake shots',()=>{
 const d=parse(JSON.stringify(raw())),three=parse(fs.readFileSync('inbox/raktvan-v2-dev5b-poc.json','utf8'))
 assert.ok(d.scenes.every(s=>s.mode==='2.5d'&&s.layered.framing==='cast'))
 assert.ok(three.scenes.every(s=>s.mode==='3d'&&s.layered===undefined))
 const words=x=>x.scenes.map(s=>s.lines.map(l=>[l.speaker,l.text,l.voice])),cast=x=>x.scenes.map(s=>s.stylized.cast.map(a=>[a.id,a.model,a.action]))
 assert.deepEqual(words(d),words(three));assert.deepEqual(cast(d),cast(three))
 assert.throws(changed(d=>{d.scenes[0].stylized.camera='riverside-wide'}),/needs 3d/)
 assert.throws(changed(d=>{d.scenes[0].stylized.director={preset:'riverside-cinematic-v4c'}}),/director/)
 assert.throws(changed(d=>{d.scenes[0].layered.move='orbit'}),/Invalid 2\.5D/)
 assert.throws(changed(d=>{d.scenes[0].layered.depth=3}),/layered object/)
 assert.throws(changed(d=>{d.config.animationMode='3d'}),/require 2\.5d/)
 assert.throws(()=>parse(JSON.stringify({config:{animationMode:'2.5d'},scenes:[{text:'x',environment:'highlands'}]})),/registered stylized_3d/)
 assert.throws(()=>validateLayered({strength:2},{set:'devgarh-house',camera:'dinner'}),/Invalid/)
 assert.throws(()=>configFor({config:{animationMode:'2.5d'}}),/animationMode/) // legacy Remotion has no such renderer
})
test('depth plates cover the range with overlap; every move hides edges and keeps the cast on its marks',()=>{
 for(const [near,far] of [[3.3,3.3],[5,7.5],[8,10]]){
  const slices=depthSlices(near,far),stage=slices.find(s=>s.id==='stage')
  assert.deepEqual(slices.map(s=>s.id),['far','middle','stage','front'])
  for(let i=0;i<3;i++)assert.ok(slices[i].near<slices[i+1].far&&slices[i].depth>slices[i+1].depth)
  assert.ok(slices[3].far<near,'front plate never covers an actor');assert.ok(stage.far>far)
  for(const move of LAYERED_MOVES)for(const strength of [.1,1])for(let p=0;p<=1;p+=.1){
   for(const s of slices)assert.ok(covers(layerTransform({move,strength},p,s.depth,stage.depth)))
   assert.equal(Math.abs(layerTransform({move,strength},p,stage.depth,stage.depth).x),0)
  }
 }
 const k=d=>layerTransform({move:'pan-right',strength:1},1,d,5).x
 assert.ok(k(30)>0&&k(3)<0,'far and near layers move in opposite directions around the cast')
 assert.throws(()=>depthSlices(.05,2),/camera range/)
})
test('cast framing backs away for narrow ratios and never crops marks',()=>{
 const points=[[-2,-1.2,0],[2,1.2,.5]]
 const d=[16/9,1,9/16].map(a=>fitDistance(points,54,a,1));assert.ok(d[0]<d[1]&&d[1]<d[2])
 for(const [i,a] of [16/9,1,9/16].entries())for(const [x,y,z] of points){
  const scale=1/(1-.12),t=Math.tan(27*Math.PI/180),depth=d[i]-z
  assert.ok(Math.abs(x)/(depth*t*a)*scale<=1&&Math.abs(y)/(depth*t)*scale<=1)
 }
})
test('square format, sizes and safe areas are separate from portrait and landscape',()=>{
 assert.equal(renderFormat('preview','1:1').w,540)
 for(const v of ['540x540','720x720','1080x1080'])assert.equal(productionOptions({STUDIO_RESOLUTION:v},'1:1').resolution,v)
 assert.throws(()=>productionOptions({STUDIO_RESOLUTION:'1080x1920'},'1:1'),/RESOLUTION/)
 assert.throws(()=>productionOptions({STUDIO_RESOLUTION:'1080x1080'},'9:16'),/RESOLUTION/)
 const boxes=['title','stage','note','caption'].map(k=>SQUARE_AREAS[k]);let end=0
 for(const [x,y,w,h] of boxes){assert.ok(x>=0&&x+w<=1080&&y>=end&&y+h<=1080);end=y+h}
 const mark={mode:'floating',position:'top-left',period:28}
 for(let t=0;t<120;t+=3){const {x,y}=watermarkPosition(mark,1080,1080,280,40,t);assert.ok(x>=0&&x+280<=1080&&y>=0&&y+40<SQUARE_AREAS.caption[1])}
 assert.match(chapterHtml({type:'chapter',title:'रक्तवन',seconds:3},1080,1080,24),/data-width="1080" data-height="1080"/)
})
test('selected 2.5D must match the authored story; canvas-only output is refused',()=>{
 const d=()=>parse(JSON.stringify(raw()))
 assert.doesNotThrow(()=>applyProductionOptions(d(),productionOptions({STUDIO_MODE:'2.5d',STUDIO_RENDERER:'threejs'},'1:1')))
 for(const env of [{STUDIO_MODE:'3d'},{STUDIO_MODE:'2d'},{STUDIO_RENDERER:'canvas'}])assert.throws(()=>applyProductionOptions(d(),productionOptions(env,'1:1')),/conflicts/)
})
test('preflight accepts the workflow default and rejects bad choices before setup',()=>{
 const env={STORY:file,RATIO:'1:1',QUALITY:'both',REQUESTED_FPS:'preset',VOICE_OVERRIDE:'chatterbox:documentary'}
 assert.deepEqual(preflight(env).sizes,['540x540','1080x1080']);assert.deepEqual(preflight(env).modes,['2.5d'])
 for(const [bad,why] of [[{STORY:'../x.json'},/STORY/],[{RATIO:'4:5'},/ratio/],[{QUALITY:'4k'},/QUALITY/],[{REQUESTED_FPS:'25'},/FPS/],[{STUDIO_RESOLUTION:'1080x1920'},/RESOLUTION/],[{STUDIO_MODE:'3d'},/conflicts/],[{VOICE_OVERRIDE:'chatterbox:angry'},/narrator/],[{RENDER_WORKER_MODE:'8'},/workers/],[{WATERMARK_MODE:'spin'},/WATERMARK/],[{STUDIO_EDITORIAL:'unknown'},/EDITORIAL/]])assert.throws(()=>preflight({...env,...bad}),why)
})
