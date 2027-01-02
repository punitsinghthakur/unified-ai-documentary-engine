import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {parse} from '../unified/story.mjs'
import {speechSignature} from '../unified/voice-cache.mjs'
import {validateEditorial,editorialSceneInput,planEditorial} from '../unified/editorial-plan.mjs'
import {chapterHtml} from '../unified/editorial-html.mjs'
import {filterGraph,renderEditorial} from '../unified/editorial-render.mjs'
const card={type:'chapter',title:'रक्तवन',detail:'वन का प्रहरी',seconds:2}
test('editorial-only story keeps exact original visuals, timing inputs and speech cache identity',()=>{
 const old=fs.readFileSync('inbox/raktvan-v2-dev4c3-poc.json','utf8'),next=fs.readFileSync('inbox/raktvan-v2-dev5a-poc.json','utf8')
 const a=parse(old),b=parse(next)
 assert.equal(speechSignature(old),speechSignature(next))
 assert.deepEqual(a,{...b,scenes:b.scenes.map(editorialSceneInput)})
 assert.equal(editorialSceneInput(a.scenes[0]),a.scenes[0])
 assert.equal(b.scenes[0].editorial.title,'रक्तवन')
})
test('editorial schema fails closed for unsupported type, missing or unsafe data and arbitrary fields',()=>{
 assert.deepEqual(validateEditorial(card),card)
 for(const c of [null,[],{...card,type:'video'},{...card,seconds:1},{...card,seconds:4.5},{...card,seconds:5},{...card,title:' '},{...card,title:'x'.repeat(65)},{...card,detail:'foo\nbar'},{...card,html:'<script>'}])assert.throws(()=>validateEditorial(c),/editorial/i)
})
test('actual frame clock preserves scene lengths and non-zero offsets; rejects shortened/mismatched timeline',()=>{
 const doc={scenes:[{frames:13,startSeconds:0},{frames:24,startSeconds:13/12,editorial:card},{frames:7,startSeconds:37/12}]}
 const cards=planEditorial(doc,12,44)
 assert.deepEqual(cards,[{...card,index:1,startFrame:13,frames:24}])
 assert.match(filterGraph(cards,12),/setpts=N\+13/)
 assert.throws(()=>planEditorial(doc,12,43),/source frame count/)
 assert.throws(()=>planEditorial({...doc,scenes:[...doc.scenes.slice(0,1),{frames:23,startSeconds:13/12,editorial:card}]},12,36),/exceeds/)
 assert.throws(()=>planEditorial({scenes:[{frames:24,startSeconds:.5,editorial:card}]},12,24),/timeline/)
})
test('chapter composition is bounded, HTML-escaped, locally fonted and seekable in both orientations',()=>{
 for(const [w,h] of [[540,960],[1920,1080],[1080,1080]]){
  const html=chapterHtml({...card,title:'<script> & "x"'},w,h,24)
  assert.ok(html.includes('data-width="'+w+'" data-height="'+h+'"'))
  assert.ok(html.includes('&lt;script&gt; &amp; &quot;x&quot;'))
  assert.ok(html.includes('window.__timelines={chapter:timeline}'))
  assert.ok(html.includes('hindi-bold.ttf'))
  assert.ok(!/https?:\/\//.test(html))
 }
})
test('missing optional CLI fails closed; only explicit fallback copies source bytes and verified exact audio',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'editorial-test-'))
 try{
  const source=path.join(dir,'source.mp4'),planFile=path.join(dir,'source.plan.json'),output=path.join(dir,'output.mp4')
  execFileSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','color=c=blue:s=320x320:r=12:d=2','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t','2','-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-c:a','aac',source])
  fs.writeFileSync(planFile,JSON.stringify({scenes:[{frames:24,startSeconds:0,editorial:card}]}))
  const options={source,planFile,output,cli:path.join(dir,'missing-cli')}
  const unsafe={scenes:[{frames:24,startSeconds:0,editorial:card,config:{watermark:{enabled:true,mode:'fixed',position:'top-left',fontSize:56}}}]}
  fs.writeFileSync(planFile,JSON.stringify(unsafe))
  await assert.rejects(renderEditorial({...options,fallback:'original'}),/fixed top watermark/)
  fs.writeFileSync(planFile,JSON.stringify({scenes:[{frames:24,startSeconds:0,editorial:card}]}))
  await assert.rejects(renderEditorial(options),/ENOENT/)
  assert.ok(!fs.existsSync(output))
  const report=await renderEditorial({...options,fallback:'original'})
  assert.equal(report.backend,'original');assert.equal(report.audioUnchanged,true)
  assert.equal(report.frames,24);assert.deepEqual(fs.readFileSync(source),fs.readFileSync(output))
  await assert.rejects(renderEditorial({...options,output:source}),/fresh separate/)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
