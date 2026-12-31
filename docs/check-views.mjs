import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {parse} from '../unified/story.mjs'
import {createHash} from 'node:crypto'
const story=parse(fs.readFileSync('examples/raniganj-1989-2d.json','utf8'))
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
const page=await browser.newPage()
await page.addScriptTag({content:buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text})
const report={}
fs.mkdirSync('out/views',{recursive:true})
try{
 for(const [index,s] of story.scenes.entries()){
  s.frames=49;s.cues=[{action:'mine_event',at:0,duration:3}]
  await page.evaluate(obj=>window.init(obj),{s,w:640,h:360,fps:12,meta:story.meta})
  const frames=[]
  for(const i of [0,28]){
   const jpeg=Buffer.from(await page.evaluate(n=>window.frame(n),i),'base64')
   frames.push(createHash('sha256').update(jpeg).digest('hex'))
   if(i)fs.writeFileSync('out/views/'+String(index).padStart(2,'0')+'.jpg',jpeg)
  }
  report[s.mineView]=frames
 }
}finally{await browser.close()}
if(new Set(Object.values(report).map(x=>x[1])).size!==19)throw Error('View duplication')
fs.writeFileSync('out/mine-frames.json',JSON.stringify(report,null,2))
console.log(Object.keys(report).length,'unique views')
