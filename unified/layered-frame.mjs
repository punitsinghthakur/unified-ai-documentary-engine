// 2.5D renderer: the registered set is rasterized once into four depth plates;
// only the rigged cast and bounded atmosphere are drawn live, between plates.
import * as T from 'three'
import {installRenderBudget} from './render-budget.mjs'
import {installIbl} from './ibl-v4.mjs'
import {loadStylizedModels} from './stylized-model.mjs'
import {buildStylizedWorld} from './stylized-world.mjs'
import {seedRandom} from './environment-resources.mjs'
import {depthSlices,fitDistance,layerTransform,covers,OVERSCAN} from './layered-plan.mjs'
import {stylizedOverlay} from './stylized-frame.mjs'

function contactDisc(){
 const n=32,d=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)d[(y*n+x)*4+3]=Math.round(150*Math.max(0,1-Math.hypot((x+.5)/16-1,(y+.5)/16-1))**1.4)
 const t=new T.DataTexture(d,n,n);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
}
const bounds=a=>{const k=a.look.heightScale,b=a.look.cameraProxy;return {r:(b?.radius??.40)*k,top:(b?.height??(a.action==='sit'?1.7:2.1))*k}}
// Same side and height angle as the authored shot, re-aimed once at all marks.
function frameCast(camera,cast,aspect,strength){
 const box=new T.Box3(),points=[]
 for(const a of cast)for(const [x,z] of [a.position,...(a.to?[a.to]:[])]){
  const {r,top}=bounds(a)
  for(const dx of [-r,r])for(const y of [0,top])points.push(new T.Vector3(x+dx,y,z))
 }
 box.setFromPoints(points)
 const target=box.getCenter(new T.Vector3()),dir=new T.Vector3(0,0,1).applyQuaternion(camera.quaternion)
 dir.x*=.5;dir.y=Math.max(.06,Math.min(.16,dir.y));dir.normalize()
 const right=new T.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right)
 const local=points.map(p=>{const q=p.clone().sub(target);return [q.dot(right),q.dot(up),q.dot(dir)]})
 camera.position.copy(target).addScaledVector(dir,fitDistance(local,camera.fov,aspect,strength));camera.lookAt(target);camera.updateMatrixWorld(true)
}
// Lossless: drop fully transparent margins so each frame composites less area.
function trim(canvas){
 const {width:w,height:h}=canvas,data=canvas.getContext('2d').getImageData(0,0,w,h).data
 let x0=w,y0=h,x1=-1,y1=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}
 if(x1<0)return {canvas:null,box:[0,0,0,0]}
 x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);x1=Math.min(w-1,x1+1);y1=Math.min(h-1,y1+1)
 const box=[x0,y0,x1-x0+1,y1-y0+1],cut=document.createElement('canvas');cut.width=box[2];cut.height=box[3]
 cut.getContext('2d').drawImage(canvas,-x0,-y0);return {canvas:cut,box}
}
export async function makeLayeredFrame({s,w,h,fps,models}){
 const output=document.createElement('canvas');output.width=w;output.height=h
 const c=output.getContext('2d')
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setClearColor(0,0);renderer.shadowMap.enabled=s.config.environment.shadows
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22
 const budget=s.stylized.artRevision==='v5d'?installRenderBudget(renderer):null
 const world=buildStylizedWorld(s,w/h,await loadStylizedModels(models)),{scene,camera}=world
 const ibl=world.atmosphereStats?.features.includes('ibl')?installIbl(renderer,scene,s.lighting==='day',world.atmosphereStats.iblScope??'full'):null
 if(ibl)world.atmosphereStats.ibl=ibl.stats
 // buildStylizedWorld has sampled p=0: keep that exact pose as the fixed 2.5D camera.
 const settings=s.layered,aspect=w/h
 if(settings.framing==='cast')frameCast(camera,s.stylized.cast,aspect,settings.strength)
 const base={position:camera.position.clone(),quaternion:camera.quaternion.clone(),near:camera.near,far:camera.far,fov:camera.fov}
 const cast=world.cast.map(x=>x.model.root),live=new Set(cast)
 for(const o of scene.children)if(o.isLight||o.name==='v4b-atmosphere')live.add(o)
 const set=scene.children.filter(o=>!live.has(o)),moving=scene.children.filter(o=>live.has(o)&&!o.isLight)
 const pin=()=>{camera.position.copy(base.position);camera.quaternion.copy(base.quaternion);camera.updateMatrixWorld(true)}
 pin()
 const depthOf=(x,z)=>-new T.Vector3(x,.9,z).applyMatrix4(camera.matrixWorldInverse).z
 const depths=s.stylized.cast.flatMap(a=>[a.position,...(a.to?[a.to]:[])]).map(([x,z])=>depthOf(x,z))
 if(!depths.length)depths.push(Math.min(base.far*.4,6))
 const slices=depthSlices(Math.min(...depths),Math.max(...depths),base.near,base.far),focus=slices.find(x=>x.id==='stage').depth
 const bakeStarted=performance.now(),sky=scene.background,pw=Math.ceil(w*OVERSCAN/2)*2,ph=Math.ceil(h*OVERSCAN/2)*2
 world.update((s.frames-1)/fps/2,.5);pin()
 for(const o of moving)o.visible=false
 const overscanFov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(base.fov/2))*OVERSCAN))
 renderer.setSize(pw,ph,false)
 const plates=slices.map(slice=>{
  camera.fov=overscanFov;camera.near=slice.near;camera.far=slice.far;camera.updateProjectionMatrix()
  scene.background=slice.background?sky:null
  renderer.render(scene,camera)
  const canvas=document.createElement('canvas');canvas.width=pw;canvas.height=ph
  canvas.getContext('2d').drawImage(renderer.domElement,0,0)
  return {...slice,...trim(canvas),calls:renderer.info.render.calls}
 })
 if(!plates.some(p=>p.calls))throw Error('2.5D set rendered no meshes')
 const bakeMs=performance.now()-bakeStarted
 for(const o of moving)o.visible=true
 for(const o of set)o.visible=false
 scene.background=null;camera.near=base.near;camera.far=base.far;camera.fov=base.fov
 renderer.setSize(w,h,false)
 // Soft authored contact marks replace the ground shadow missing from a flat plate.
 const disc=contactDisc(),discGeometry=new T.PlaneGeometry(1,1),discMaterial=new T.MeshBasicMaterial({map:disc,transparent:true,depthWrite:false,fog:false,toneMapped:false})
 const marks=world.cast.filter(x=>x.a.action!=='sit').map(x=>{
  const m=new T.Mesh(discGeometry,discMaterial);m.rotation.x=-Math.PI/2
  const k=x.a.look.cameraProxy?1.9:1.15;m.scale.set(k*x.a.look.heightScale,k*.7*x.a.look.heightScale,1)
  scene.add(m);return {m,root:x.model.root}
 })
 const random=seedRandom(s.config.seed+5301),fog=s.config.environment.fog&&s.stylized.set!=='devgarh-house'
 const tint=(scene.fog?.color??new T.Color('#21354d')).clone().lerp(new T.Color('#c9d6e0'),.35).getStyle().match(/[\d.]+/g).slice(0,3)
 const mist=Array.from({length:fog?9:0},()=>({x:random()*1.5-.25,y:.53+random()*.14,r:.20+random()*.22,v:(.006+random()*.012)*(random()<.5?-1:1),a:.10+random()*.10}))
 const puff=document.createElement('canvas');puff.width=puff.height=64
 {const q=puff.getContext('2d'),g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba('+tint+',1)');g.addColorStop(.5,'rgba('+tint+',.42)');g.addColorStop(1,'rgba('+tint+',0)');q.fillStyle=g;q.fillRect(0,0,64,64)}
 const stats={mode:'2.5d',...settings,plates:plates.map(({id,near,far,depth,calls,box})=>({id,near,far,depth,calls,box})),plateSize:[pw,ph],bakeMs,focusDepth:focus,maxCastNdc:0,liveFrames:0}
 const probe=new T.Vector3()
 const frame=i=>{
  const t=i/fps,p=i/Math.max(1,s.frames-1),line=s.lines.find(l=>l.start<=t&&t<l.end)
  world.update(t,p,line,s.envelope?.[i]??0,s.familyVisemes?.[i]);pin()
  camera.zoom=layerTransform(settings,p,focus,focus).scale;camera.updateProjectionMatrix()
  for(const {m,root} of marks)m.position.set(root.position.x,.035,root.position.z)
  for(const {a,model} of world.cast){
   const {r,top}=bounds(a)
   for(const x of [-r,r])for(const y of [0,top]){probe.set(model.root.position.x+x,model.root.position.y+y,model.root.position.z).project(camera);stats.maxCastNdc=Math.max(stats.maxCastNdc,Math.abs(probe.x),Math.abs(probe.y))}
  }
  if(settings.framing==='cast'&&stats.maxCastNdc>1)throw Error('2.5D cast framing failed')
  renderer.render(scene,camera)
  for(const plate of plates){
   const k=layerTransform(settings,p,plate.depth,focus)
   if(!covers(k))throw Error('2.5D plate would expose an edge')
   if(plate.id==='front')c.drawImage(renderer.domElement,0,0)
   const [bx,by,bw,bh]=plate.box
   if(plate.canvas)c.drawImage(plate.canvas,(w-pw*k.scale)/2+k.x*w+bx*k.scale,(h-ph*k.scale)/2+by*k.scale,bw*k.scale,bh*k.scale)
   if(plate.id==='stage'){ // after the ground plate: soft edges, still behind the cast
    c.save()
    for(const m of mist){
     const x=((m.x+.25+m.v*((s.startSeconds??0)+t))%1.5+1.5)%1.5-.25
     c.globalAlpha=m.a;c.drawImage(puff,(x-m.r)*w+k.x*w,m.y*h-m.r*w*.28,2*m.r*w,m.r*w*.56)
    }
    c.restore()
   }
  }
  stats.liveFrames++
  return stylizedOverlay(output,c,{s,w,h,t,p,line})
 }
 frame.stats=()=>{
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
  return {render:{...renderer.info.render},memory:{...renderer.info.memory},kit:world.graphicsStats??null,atmosphere:world.atmosphereStats??null,director:null,expressions:world.expressionStats??null,budget,layered:stats,backend:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER)}
 }
 frame.dispose=()=>{for(const {m} of marks)m.removeFromParent();disc.dispose();discGeometry.dispose();discMaterial.dispose();ibl?.dispose();world.dispose();renderer.dispose()}
 return frame
}
