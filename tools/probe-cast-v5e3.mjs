// Browser-side actual skinned GLB QA, including embedded textures. No render or
// TTS needed for this deterministic contact/morph check.
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {parse} from '../unified/story.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
const doc=parse(fs.readFileSync('inbox/raktvan-ep01-v5e3-candidate.json','utf8'))
const input=[4,9].map(i=>{
 const s=doc.scenes[i];s.renderDuration=5
 s.lines.forEach((l,j)=>{l.start=.1+j*(4.5/s.lines.length);l.end=(j+1)*(4.5/s.lines.length)})
 return {s,models:readRegisteredModels(s).models}
})
const js=buildSync({stdin:{contents:`
import {loadStylizedModels} from './unified/stylized-model.mjs'
import {buildStylizedWorld} from './unified/stylized-world.mjs'
window.probe=async entries=>{
 const [walk,dialogue]=await Promise.all(entries.map(async ({s,models})=>buildStylizedWorld(s,9/16,await loadStylizedModels(models))))
 const actor=walk.cast[0].model
 let maxError=0,planted=0,unreachable=0,textureMeshes=0
 actor.root.traverse(o=>{if(o.isSkinnedMesh&&o.material.map?.image)textureMeshes++})
 for(let i=0;i<=120;i++){
  walk.update(i/24,i/120)
  for(const q of actor.contactQA){maxError=Math.max(maxError,q.error);if(q.planted)planted++;if(!q.reachable)unreachable++}
 }
 walk.update(1.25,.25);const a=actor.joint('FootL').toArray();walk.update(4.7,.94);walk.update(1.25,.25)
 const seekError=Math.max(...actor.joint('FootL').toArray().map((x,i)=>Math.abs(x-a[i])))
 const line=entries[1].s.lines[0]
 dialogue.update(1,.2,line,.8,[.4,-.65])
 const morphs=dialogue.cast.map(({a,model})=>{
  const round=[];model.root.traverse(o=>{const i=o.morphTargetDictionary?.SpeechRound;if(Number.isInteger(i))round.push(o.morphTargetInfluences[i])})
  return {id:a.id,round}
 })
 walk.dispose();dialogue.dispose()
 return {maxError,planted,unreachable,textureMeshes,seekError,morphs}
}
`,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage();await page.addScriptTag({content:js})
 const result=await page.evaluate(input=>window.probe(input),input)
 if(result.maxError>.002||result.unreachable||result.planted<120||result.textureMeshes<2||result.seekError>1e-5||result.morphs.some(a=>!a.round.length||a.round.some(v=>Math.abs(v-(a.id==='gauri'?.65:0))>1e-5)))throw Error(JSON.stringify(result))
 fs.mkdirSync('out/dev5e3-cast',{recursive:true});fs.writeFileSync('out/dev5e3-cast/rig-qa.json',JSON.stringify(result,null,2))
 console.log(result)
}finally{await browser.close()}
