import test from 'node:test'
import assert from 'node:assert/strict'
import {renderFormat,stageSize,imageRect,wrapLines} from '../unified/portrait.mjs'
test('portrait and landscape presets keep exact ratios and even H264 dimensions',()=>{
 assert.deepEqual(renderFormat('full','9:16'),{w:1080,h:1920,fps:24,portrait:true})
 assert.deepEqual(renderFormat('preview','9:16'),{w:540,h:960,fps:12,portrait:true})
 assert.deepEqual(renderFormat('full'),{w:1280,h:720,fps:24,portrait:false})
 assert.deepEqual(renderFormat('preview'),{w:640,h:360,fps:12,portrait:false})
 assert.deepEqual(stageSize(1080,1920),{w:1920,h:1080})
 assert.deepEqual(stageSize(1280,720),{w:1280,h:720})
 assert.deepEqual(renderFormat('full','1:1'),{w:1080,h:1080,fps:24,portrait:false,square:true})
 assert.deepEqual(stageSize(1080,1080),{w:1920,h:1080})
 assert.throws(()=>renderFormat('full','4:5'),/Screen ratio/)
})
test('contain keeps the full original and cover preserves proportions',()=>{
 const a=imageRect(1280,720,0,0,1080,1920)
 assert.equal(a[2],1080);assert.equal(a[2]/a[3],1280/720)
 const b=imageRect(1280,720,0,0,1080,1920,true)
 assert.equal(b[3],1920);assert.equal(b[2]/b[3],1280/720)
})
test('Hindi wrapping preserves words and splits only overly wide tokens',()=>{
 const input='इतिहास कई महत्वपूर्ण बातें सिखाता है।'
 const result=wrapLines(input,16,s=>s.length)
 assert.equal(result.join(' '),input)
 assert.ok(result.every(s=>s.length<=16))
 assert.equal(wrapLines('abcdefghijklmnop',4,s=>s.length).join(''),'abcdefghijklmnop')
})
