import * as T from 'three'
import {seedRandom} from './environment-resources.mjs'
import {wetnessAt} from './atmosphere-config.mjs'
import {leafPool,shaftPool,shadowBudget} from './air-effects-v4.mjs'
import {STRUCTURES} from './riverside-v4.mjs'

const cycle=(v,n)=>((v%n)+n)%n
const surfaceWeight=name=>name==='riverbank'||name==='earth'||name==='path'?1:
 /^(sandstone|trim|stone|roof-|plaster-)/.test(name)?.82:name==='timber'?.48:0
// Use an analytical world-space wetness mask without another texture sample.
// Instanced geometry coordinates are transformed into the same fixed world
// space as the terrain; motion/seek cannot slide the mask with the camera.
export function wetMaterials(root){
 const seen=new Set(),uniforms=[]
 root.traverse(o=>{
  const m=o.material
  if(!m?.isMeshStandardMaterial||seen.has(m))return
  seen.add(m)
  const weight=surfaceWeight(m.name)
  if(!weight)return // foliage, interior door, flame and water stay unchanged
  const u={value:0},old=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=function(shader,renderer){
   old.call(this,shader,renderer)
   shader.uniforms.v4Wetness=u
   shader.vertexShader='varying vec3 v4WetWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     vec4 wetPosition=vec4(transformed,1.0);
     #ifdef USE_INSTANCING
       wetPosition=instanceMatrix*wetPosition;
     #endif
     v4WetWorld=(modelMatrix*wetPosition).xyz;
     #include <project_vertex>`)
   shader.fragmentShader='uniform float v4Wetness; varying vec3 v4WetWorld;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float wetPattern=0.50+0.26*sin(v4WetWorld.x*1.7+v4WetWorld.z*1.2)+0.24*cos(v4WetWorld.z*2.1+v4WetWorld.y*2.5);
     float wetAmount=v4Wetness*smoothstep(0.15,0.75,wetPattern);
     diffuseColor.rgb*=mix(1.0,0.55,wetAmount);`).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=mix(roughnessFactor,0.22,wetAmount);`)
  }
  m.customProgramCacheKey=()=>key+'|v4b-wet-mask-1'
  m.needsUpdate=true
  uniforms.push({u,weight,material:m})
 })
 return uniforms
}
function rainPool(root,seed,detail,height){
 const count=[600,1000,1400][detail],random=seedRandom(seed+2201),data=new Float32Array(count*6)
 const drops=Array.from({length:count},()=>({x:random()*24-12,z:random()*32-19,y:random()*9,speed:6+random()*5}))
 const g=new T.BufferGeometry(),attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',attr)
 const mat=new T.LineBasicMaterial({color:'#b7d4e8',transparent:true,opacity:.58,depthWrite:false})
 const mesh=new T.LineSegments(g,mat);mesh.name='v4b-rain';mesh.frustumCulled=false;root.add(mesh)
 return {count,update(t){
  for(let i=0;i<count;i++){
   const {x,z,y,speed}=drops[i],a=cycle(y-t*speed,9),floor=Math.max(0,height?.(x,z)??0),py=floor+a,k=i*6
   data[k]=x;data[k+1]=py;data[k+2]=z;data[k+3]=x-.13;data[k+4]=py+.46;data[k+5]=z+.03
  }
  attr.needsUpdate=true
 },dispose(){g.dispose();mat.dispose()}}
}
// Shared fixed-capacity particle implementation for the existing shrine
// lamps. One transparent draw call per type, no physics or light shadows.
function pointPool(root,seed,detail,type,texture,height){
 const dust=type==='dust',smoke=type==='smoke',count=dust?[72,110,160][detail]:smoke?[18,28,40][detail]:[22,34,50][detail],random=seedRandom(seed+(dust?3673:smoke?931:1223))
 const data=new Float32Array(count*3),g=new T.BufferGeometry(),attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',attr)
 const p=STRUCTURES.shrine
 const initial=Array.from({length:count},(_,i)=>dust?{x:random()*13-6.5,z:random()*17-10,y:.17+random()*2.8,phase:random(),vx:.10+random()*.13,vz:random()*.17,life:2+random()*5}:({x:p.x+(i%2?-.77:.77),z:p.z+1.25,y:p.y+.67,phase:random(),vx:(random()-.5)*.30,vz:(random()-.5)*.30,life:1.6+random()*2}))
 const mat=new T.PointsMaterial({color:dust?'#e8d6a8':smoke?'#a4b0be':'#ffc26a',map:texture,size:dust?.075:smoke?.21:.055,transparent:true,opacity:dust?.56:smoke?.22:.92,depthWrite:false,blending:dust||smoke?T.NormalBlending:T.AdditiveBlending})
 const mesh=new T.Points(g,mat);mesh.name='v4b-'+type;mesh.frustumCulled=false;root.add(mesh)
 return {count,update(t){
  for(let i=0;i<count;i++){
   const d=initial[i],age=cycle(d.phase+t/d.life,1),n=age*d.life,k=i*3
   if(dust){const x=cycle(d.x+6.5+t*d.vx,13)-6.5,z=d.z+Math.sin(t*.6+i)*d.vz;data[k]=x;data[k+1]=Math.max(0,height?.(x,z)??0)+d.y+.10*Math.sin(t+i);data[k+2]=z;continue}
   data[k]=d.x+d.vx*n+(smoke?.10:.035)*Math.sin(n*3+i)
   data[k+1]=d.y+n*(smoke?.37:.48);data[k+2]=d.z+d.vz*n
  }
  attr.needsUpdate=true
 },dispose(){g.dispose();mat.dispose()}}
}
function softDisc(){
 const n=16,p=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=Math.max(0,1-Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2))),k=(y*n+x)*4
  p[k]=p[k+1]=p[k+2]=255;p[k+3]=Math.round(255*a*a)
 }
 const t=new T.DataTexture(p,n,n);t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
}
export function buildAtmosphere(scene,outside,{spec,graphics,seed,day,fog,shadows,hemi,key,cool}){
 if(!spec)return null
 const active=new Set(spec.features),detail=graphics.settings.detail,root=new T.Group();root.name='v4b-atmosphere';scene.add(root)
 const monsoon=spec.id==='monsoon-v4b',sunbreak=spec.id==='sunbreak-v4b2',moonlight=spec.id==='moonlight-v4b2',disposables=[]
 const stats={...(spec.iblScope===undefined?{}:{iblScope:spec.iblScope}),preset:spec.id,revision:spec.revision,features:spec.features,wetness:0,wetMaterials:0,particles:{},fog:false,lights:0}
 if(active.has('lighting')){
  const sky=new T.Color(sunbreak?'#c2c9b2':moonlight?'#21354d':monsoon?(day?'#788b98':'#253746'):(day?'#9daeb4':'#25364b'))
  scene.background=sky
  if(fog){scene.fog=new T.Fog(sky,sunbreak?14:moonlight?11:monsoon?9:7,sunbreak?38:moonlight?34:monsoon?31:27);stats.fog=true}
  hemi.color.set(sunbreak?'#e7dec1':monsoon?'#c6d8df':'#c4d1e2');hemi.intensity*=sunbreak?.92:monsoon?.84:.86
  key.color.set(sunbreak?'#ffe0a6':monsoon?'#b5c8da':'#a8bde4');key.intensity*=sunbreak?.90:monsoon?.46:.78
  cool.intensity*=.9
 }
 const uniforms=active.has('wetness')?wetMaterials(outside.root):[]
 stats.wetMaterials=uniforms.length
 const rain=active.has('rain')?rainPool(root,seed,detail,outside.terrainHeight):null
 if(rain){stats.particles.rain=rain.count;disposables.push(rain)}
 let smoke,embers,disc,lamps=[],flame
 if(active.has('lamp')||active.has('dust'))disc=softDisc()
 if(active.has('lamp')){
  smoke=pointPool(root,seed,detail,'smoke',disc);embers=pointPool(root,seed,detail,'embers',disc)
  stats.particles.smoke=smoke.count;stats.particles.embers=embers.count;disposables.push(smoke,embers)
  outside.root.traverse(o=>{
   if(o.isPointLight)lamps.push({light:o,intensity:o.intensity})
   if(o.material?.name==='shrine-lamp')flame=o.material
  })
  stats.lights=lamps.length
 }
 const dust=active.has('dust')?pointPool(root,seed,detail,'dust',disc,outside.terrainHeight):null
 const leaves=active.has('leaves')?leafPool(root,seed,detail,outside.terrainHeight):null
 const shafts=active.has('shafts')?shaftPool(root,day):null
 if(dust){stats.particles.dust=dust.count;disposables.push(dust)}
 if(leaves){stats.particles.leaves=leaves.count;disposables.push(leaves)}
 if(shafts){stats.shafts=shafts.count;disposables.push(shafts)}
 if(active.has('shadow'))stats.shadowBudget=shadowBudget(key,graphics,shadows)
 return {stats,update(absoluteTime,p,camera){
  const wet=active.has('wetness')?wetnessAt(spec.wetness,p):0;stats.wetness=wet
  for(const {u,weight} of uniforms)u.value=wet*weight
  rain?.update(absoluteTime);smoke?.update(absoluteTime);embers?.update(absoluteTime);dust?.update(absoluteTime);leaves?.update(absoluteTime);shafts?.update(absoluteTime,camera)
  if(active.has('lamp')){
   const flicker=1+.15*Math.sin(absoluteTime*8.9)+.09*Math.sin(absoluteTime*17.3+.5)
   for(const {light,intensity} of lamps)light.intensity=intensity*flicker
   if(flame)flame.emissiveIntensity=(day?.4:2.8)*flicker
  }
 },dispose(){root.removeFromParent();for(const d of disposables)d.dispose();disc?.dispose()}}
}
