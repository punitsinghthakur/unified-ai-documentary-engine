import {test} from 'node:test'
import assert from 'node:assert/strict'
import {configFor} from '../scripts/config.mjs'
import {watermarkPosition,watermarkOverride,drawWatermark} from '../unified/watermark.mjs'

test('default brand and per-story overrides merge without disabling floating motion',()=>{
 const w=configFor().watermark
 assert.equal(w.text,'untoldstory1657')
 assert.equal(w.mode,'floating')
 assert.equal(w.enabled,true)
 assert.equal(configFor({config:{watermark:{opacity:.2}}}).watermark.opacity,.2)
 assert.equal(configFor({}, {config:{watermark:{enabled:false}}}).watermark.enabled,false)
 assert.throws(()=>configFor({config:{watermark:{opacity:1.1}}}))
 assert.throws(()=>configFor({config:{watermark:{text:'\n'}}}))
})
test('absolute-time movement stays inside the subtitle-safe area at every resolution',()=>{
 const w=configFor().watermark
 for(const [width,height] of [[540,960],[1080,1920],[640,360],[1280,720]]){
  const tw=width*.35,th=width*.035
  const a=watermarkPosition(w,width,height,tw,th,0)
  const b=watermarkPosition(w,width,height,tw,th,4)
  assert.notDeepEqual(a,b)
  for(let t=0;t<120;t+=.25){
   const {x,y}=watermarkPosition(w,width,height,tw,th,t)
   assert.ok(x>=0&&x+tw<=width)
   assert.ok(y>=0&&y+th<=height*(height>width?.60:.66)+1e-8)
  }
  assert.deepEqual(watermarkPosition(w,width,height,tw,th,12+2),watermarkPosition(w,width,height,tw,th,14))
 }
})
test('manual override and disabled mode',()=>{
 const w=configFor().watermark
 assert.equal(watermarkOverride(w,{mode:'off'}).enabled,false)
 assert.equal(watermarkOverride(w,{mode:'fixed',name:'other'}).text,'other')
 assert.throws(()=>watermarkOverride(w,{mode:'invalid'}))
 let calls=0
 const canvas={width:540,height:960,getContext:()=>({save(){},restore(){},measureText(){return{width:100}},fillText(){calls++}})}
 drawWatermark(canvas,{...w,enabled:false},2)
 assert.equal(calls,0)
 drawWatermark(canvas,w,2)
 assert.equal(calls,1)
})
