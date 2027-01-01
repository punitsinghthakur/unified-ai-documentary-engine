import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse} from '../unified/story.mjs'
import {horrorImage} from '../unified/horror-assets.mjs'
import {captionSegments,activeCaption} from '../unified/horror-captions.mjs'
import {drawHorrorFrame} from '../unified/horror-frame.mjs'
test('Raktvan uses eight verified story-specific assets and ten scenes',()=>{
 const d=parse(fs.readFileSync('inbox/raktvan-ep01.json','utf8'))
 assert.equal(d.scenes.length,10)
 assert.equal(new Set(d.scenes.map(s=>s.horror.plate)).size,8)
 assert.equal(d.requests.length,0)
 for(const s of d.scenes)assert.match(horrorImage(s),/^data:image\/jpeg;base64,/)
 assert.deepEqual(d.scenes.slice(5).map(s=>s.horror.plate),['family','door','warning','reaction','reaction'])
 const old=parse(JSON.stringify({scenes:[{text:'नमस्ते'}]}));assert.equal(old.scenes[0].horror,undefined)
 assert.throws(()=>parse(JSON.stringify({meta:{kind:'fiction'},config:{horrorMode:true,animationMode:'2d'},scenes:[{text:'x',horror:{plate:'bad'}}]})))
})
test('short caption chunks preserve every word and honor measured line intervals',()=>{
 const line={text:'रात को अर्जुन अपनी पत्नी गौरी और बेटे के साथ खाना खा रहा था।',start:1,end:8}
 const parts=captionSegments(line)
 assert.equal(parts.map(x=>x.text).join(' '),line.text)
 assert.equal(parts[0].start,1);assert.equal(parts.at(-1).end,8)
 assert.equal(activeCaption([line],0),undefined)
 assert.equal(activeCaption([line],8),undefined)
 for(let i=1;i<parts.length;i++)assert.equal(parts[i-1].end,parts[i].start)
})
test('native portrait and landscape draw the plate and one short caption, no chapter duplicate',()=>{
 const d=parse(fs.readFileSync('inbox/raktvan-ep01.json','utf8'))
 const s=d.scenes[6];s.frames=120;s.lines=[{text:'अर्जुन बेटा दरवाजा खोल।',start:0,end:4}];s.config.watermark.enabled=false;s.config.subtitles=true
 for(const [width,height] of [[540,960],[640,360]]){
  const calls=[],draws=[]
  const c={save(){},restore(){},fillRect(){},drawImage(...x){draws.push(x)},createLinearGradient(){return{addColorStop(){}}},fillText(x){calls.push(x)},measureText(x){return{width:x.length*8}}}
  const out={width,height,getContext(){return c},toDataURL(){return 'data:image/jpeg;base64,abc'}}
  assert.equal(drawHorrorFrame(out,s,{width:941,height:1672},24,24,d.meta),'abc')
  assert.equal(draws.length,1)
  assert.equal(calls.join(' '),s.lines[0].text)
  calls.length=0;s.config.subtitles=false
  drawHorrorFrame(out,s,{width:941,height:1672},24,24,d.meta)
  assert.equal(calls.length,0)
  s.config.subtitles=true
 }
})

test('subtitles are disabled globally by default, and can be enabled explicitly',()=>{
 const old=parse(JSON.stringify({scenes:[{text:'नमस्ते'}]}));assert.equal(old.scenes[0].config.subtitles,false)
 const enabled=parse(JSON.stringify({config:{subtitles:true},scenes:[{text:'नमस्ते'}]}));assert.equal(enabled.scenes[0].config.subtitles,true)
 assert.throws(()=>parse(JSON.stringify({config:{subtitles:'yes'},scenes:[{text:'नमस्ते'}]})),/Invalid subtitles/)
})
