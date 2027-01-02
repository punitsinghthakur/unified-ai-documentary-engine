import * as T from 'three'
import {resolveGraphics} from './environment-kit.mjs'
import {resolveAtmosphere} from './atmosphere-config.mjs'
import {buildAtmosphere} from './atmosphere-v4.mjs'
import {buildImportedActor} from './stylized-model.mjs'
import {buildExterior,makeSilhouette} from './stylized-exterior.mjs'
import {contactMotion} from './contact-motion.mjs'
import {familyMotion} from './family-motion.mjs'
import {createDirector} from './cinematic-director.mjs'
import {expressionAt,applyExpression} from './expression-cues.mjs'
import {actorMotion,cameraShots,ease} from './stylized-motion.mjs'

const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.83,...extra})
const box=(x,y,z)=>new T.BoxGeometry(x,y,z)
const sphere=(r=1)=>new T.SphereGeometry(r,24,16)
const cyl=(top,bottom,h,n=16)=>new T.CylinderGeometry(top,bottom,h,n)
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
}
function ellipsoid(parent,mat,x,y,z,sx,sy,sz){
 const m=mesh(parent,sphere(),mat,x,y,z);m.scale.set(sx,sy,sz);return m
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function buildPerson(parent,look,revision){
 const root=group(parent);root.name=look.name;root.scale.setScalar(look.heightScale)
 const skin=material(look.skin),cloth=material(look.clothes),pants=material(look.pants),hair=material(look.hair),shoes=material('#342720'),black=material('#151315'),white=material('#f5e5d0')
 const torso=group(root,0,1.20,0)
 ellipsoid(torso,cloth,0,0,0,.29,.37,.20)
 ellipsoid(torso,pants,0,-.33,0,.24,.16,.18)
 mesh(torso,cyl(.105,.115,.17),skin,0,.39,0)
 const head=group(torso,0,.72,0)
 ellipsoid(head,skin,0,0,0,.34,.37,.29)
 for(const d of [-1,1]){
  ellipsoid(head,skin,d*.335,-.015,0,.07,.095,.065)
  ellipsoid(head,white,d*.115,.045,.268,.080,.047,.031)
  ellipsoid(head,black,d*.115,.045,.293,.032,.036,.014)
  ellipsoid(head,white,d*.105,.06,.304,.009,.009,.006)
  const brow=mesh(head,box(.12,.022,.025),hair,d*.115,.124,.274);brow.rotation.z=d*-.06
 }
 ellipsoid(head,skin,0,-.035,.288,.055,.057,.065)
 const mouth=ellipsoid(head,material('#693b32'),0,-.151,.266,.086,.011,.019)
 const cap=mesh(head,new T.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI*.57),hair,0,.041,-.009);cap.scale.set(.350,.36,.305)
 // v5d: tilt the same cap back to a hairline; the original covers the eye line.
 if(revision==='v5d'){cap.rotation.x=-.52;cap.position.set(0,.060,-.030)}
 if(look.style==='bun'){
  ellipsoid(head,hair,0,.025,-.285,.155,.16,.13)
  const drape=mesh(torso,box(.14,.66,.04),material('#637d54'),.10,.025,.192);drape.rotation.z=-.52
  ellipsoid(head,material('#b54336'),0,.16,.274,.021,.021,.01)
 }else{
  const lock=ellipsoid(head,hair,-.08,.20,.21,.22,.10,.105);lock.rotation.z=.13
 }
 if(look.age==='adult'&&look.style==='short'){
  ellipsoid(head,hair,0,-.105,.265,.095,.019,.026)
 }
 const arms=[],legs=[]
 for(const d of [-1,1]){
  const shoulder=group(torso,d*.27,.23,0)
  mesh(shoulder,cyl(.078,.069,.29),cloth,0,-.145,0)
  const elbow=group(shoulder,0,-.29,0)
  mesh(elbow,cyl(.063,.049,.24),skin,0,-.12,0)
  ellipsoid(elbow,skin,0,-.255,0,.065,.085,.055)
  arms.push({shoulder,elbow})
  const hip=group(root,d*.125,.88,0)
  mesh(hip,cyl(.095,.083,.40),pants,0,-.20,0)
  const knee=group(hip,0,-.40,0)
  mesh(knee,cyl(.080,.063,.39),pants,0,-.195,0)
  ellipsoid(knee,shoes,0,-.395,.062,.086,.066,.14)
  legs.push({hip,knee})
 }
 if(look.name==='मजदूर'){
  const e=arms[1].elbow
  mesh(e,cyl(.026,.026,.65),material('#704c2b'),0,-.30,.12).rotation.x=Math.PI/2
  mesh(e,box(.19,.14,.055),material('#8b9295',{metalness:.8}),0,-.30,.42)
 }
 return {root,head,mouth,arms,legs,torso}
}

function buildHouse(scene,revision){
 const sand=material('#927454'),plaster=material('#a98d69'),side=material('#957a5e'),wood=material('#513621'),darkWood=material('#34271d'),iron=material('#554a3a',{metalness:.45,roughness:.65}),clay=material('#784832'),mat=material('#795e43'),blue=material('#243b54'),flame=material('#ffbf56',{emissive:'#ff9b24',emissiveIntensity:3})
 mesh(scene,box(7.2,.14,6.3),sand,0,-.07,0)
 mesh(scene,box(7.2,3.45,.20),plaster,0,1.725,-3.12)
 mesh(scene,box(.2,3.45,6.0),side,-3.5,1.725,0)
 // A partial side wall keeps the camera free while still giving the room depth.
 mesh(scene,box(.20,3.45,3.7),side,3.5,1.725,-1.25)
 for(let i=0;i<5;i++)mesh(scene,box(.16,.20,6.1),darkWood,-2.9+i*1.45,3.34,0)
 mesh(scene,box(7,.22,.23),wood,0,3.22,-2.87)
 if(revision==='v5d'){
  // Board ceiling above the existing beams. It must not block the authored key
  // light, which sits above the room, so it receives but never casts shadow.
  for(let i=0;i<14;i++){const plank=mesh(scene,box(.50,.05,6.3),material(i%2?'#4a3422':'#543b27'),-3.31+i*.51,3.475,0);plank.castShadow=false}
 }
 // Wooden door, frame, iron hinge and latch; all are reusable meshes.
 mesh(scene,box(1.82,2.65,.15),darkWood,.40,1.32,-2.96)
 for(let j=0;j<6;j++)mesh(scene,box(.255,2.38,.09),material(j%2?'#694728':'#765332'),-.24+j*.255,1.26,-2.84)
 for(const y of [.45,1.88])mesh(scene,box(1.55,.13,.12),wood,.40,y,-2.75)
 for(const d of [-1,1])mesh(scene,box(.13,2.73,.20),wood,.40+d*.91,1.37,-2.85)
 mesh(scene,box(2.02,.14,.20),wood,.40,2.70,-2.85)
 mesh(scene,box(.39,.065,.10),iron,.70,1.16,-2.68)
 mesh(scene,cyl(.06,.06,.14),iron,.83,1.16,-2.63).rotation.x=Math.PI/2
 // Window with a visible blue night and timber lattice.
 mesh(scene,box(1.23,1.20,.09),darkWood,-1.82,1.98,-2.96)
 mesh(scene,box(1.06,1.04,.08),blue,-1.82,1.98,-2.89)
 for(let j=0;j<3;j++)mesh(scene,box(.045,1.07,.11),wood,-2.18+j*.36,1.98,-2.82)
 mesh(scene,box(1.1,.05,.11),wood,-1.82,1.97,-2.82)
 // Woven floor mat with border and coarse stripes.
 mesh(scene,box(3.0,.025,2.1),mat,0,.015,.25)
 for(let j=0;j<13;j++)mesh(scene,box(2.84,.009,.021),material(j%2?'#a78a5d':'#4e3b2c'),0,.034,-.66+j*.145)
 // Dinner plates are distinct and sit in front of the three cast members.
 const metal=material('#b7a68e',{metalness:.66,roughness:.40}),rice=material('#d9b775')
 for(const [x,z] of [[-.78,.94],[.78,.94],[0,.04]]){
  mesh(scene,cyl(.20,.18,.04,28),metal,x,.061,z)
  ellipsoid(scene,rice,x,.092,z,.12,.035,.10)
 }
 // Oil lamp and shelf, clay pots, simple wall detail.
 mesh(scene,box(1.10,.13,.43),wood,2.19,1.20,-2.79)
 mesh(scene,cyl(.19,.13,.10),clay,1.92,1.32,-2.67)
 const wick=ellipsoid(scene,flame,1.92,1.48,-2.67,.055,.137,.055)
 for(const [x,z,k] of [[-2.55,-2.12,1],[2.62,-1.85,.85]]){
  ellipsoid(scene,clay,x,.37*k,z,.29*k,.36*k,.29*k)
  mesh(scene,cyl(.125*k,.15*k,.16*k),clay,x,.69*k,z)
 }
 for(let j=0;j<9;j++){
  const x=-3.0+j*.65
  if(x>-.5&&x<1.4)continue
  mesh(scene,box(.18,.027,.012),material('#80664c'),x,.48,-2.995)
 }
 return {wick}
}
export function buildStylizedWorld(s,aspect,models={}){
 const scene=new T.Scene()
 const indoors=s.stylized.set==='devgarh-house',day=s.lighting==='day'
 const riverside=s.stylized.set==='devgarh-riverside'
 const graphics=resolveGraphics(s.stylized)
 const cinematic=['devgarh-village-v5e','raktvan-forest-v5e'].includes(graphics.kit?.id)
 const sky=cinematic?(day?'#9aafbd':'#283d54'):riverside?(day?'#9db5c0':'#14253e'):(day?'#a4b0a0':'#111e31')
 scene.background=new T.Color(sky)
 if(s.config.environment.fog)scene.fog=new T.Fog(indoors?'#21272e':sky,indoors?10:cinematic?7:riverside?(day?20:14):8,indoors?20:cinematic?27:riverside?(day?48:38):25)
 const camera=new T.PerspectiveCamera(indoors?(aspect<1?51:43):riverside?54:48,aspect,.1,riverside?65:45)
 const house=indoors?buildHouse(scene,s.stylized.artRevision):null
 const outside=indoors?null:buildExterior(scene,s.stylized.set,{graphics,seed:s.config.seed,textures:s.config.environment.textures,day,shadowStyle:s.stylized.shadowStyle})
 const shadow=indoors&&s.stylized.shadow?makeSilhouette(scene,-.90,-1.95,1.18,s.stylized.shadowStyle):null
 const hemi=new T.HemisphereLight(day?'#e5efdd':'#b5c9e6',indoors?'#70513c':'#3b4433',indoors?1.25:day?1.60:.70);scene.add(hemi)
 const key=new T.DirectionalLight(day?'#fff1cf':indoors?'#ffdfae':'#8bacde',indoors?1.85:day?2.45:1.30);key.position.set(2.4,5,4);key.castShadow=true
 key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.normalBias=.025;scene.add(key)
 if(graphics.kit){
  key.castShadow=graphics.settings.shadows
  key.shadow.mapSize.set(graphics.settings.shadowSize,graphics.settings.shadowSize)
  key.shadow.camera.left=-9;key.shadow.camera.right=9;key.shadow.camera.top=9;key.shadow.camera.bottom=-9
  key.shadow.camera.far=35;key.shadow.camera.updateProjectionMatrix()
 }
 const cool=new T.DirectionalLight('#8babef',.65);cool.position.set(-4,2,-1);scene.add(cool)
 if(cinematic&&!day){
  // Brighter readable foreground with cool moon/backlight and warm local
  // village lanterns. One bounded shadow map; no change to other environments.
  hemi.color.set('#a8c8ee');hemi.groundColor.set('#55614b');hemi.intensity=1.20
  key.color.set('#9dbae8');key.intensity=2.30;key.position.set(-4,8,2)
  cool.color.set('#8fb8e9');cool.intensity=1.05;cool.position.set(5,5,-7)
 }
 const lamp=new T.PointLight('#ffbc65',11,8,2);lamp.position.set(1.92,1.65,-2.47);if(indoors)scene.add(lamp)
 const atmosphere=buildAtmosphere(scene,outside,{spec:resolveAtmosphere(s.stylized,graphics),graphics,seed:s.config.seed,day,fog:s.config.environment.fog,shadows:s.config.environment.shadows,hemi,key,cool})
 const cast=s.stylized.cast.map(a=>({a,model:a.model?buildImportedActor(scene,a,models[a.model]):buildPerson(scene,a.look,s.stylized.artRevision)}))
 for(const {model} of cast)model.root.userData.v4IblCast=true
 const shot=cameraShots[s.stylized.camera]
 const director=createDirector(s,camera,cast)
 const expressionStats=s.stylized.expressions?{samples:0,actors:{}}:undefined
 function update(t,p,line,volume=0,viseme){
  const q=ease(p)
  camera.position.set(...shot.from.map((v,i)=>v+shot.move[i]*q))
  camera.lookAt(...shot.to)
  if(!director){
   outside?.update?.(t,camera)
   atmosphere?.update((s.startSeconds??0)+t,p,camera)
  }
  if(house){lamp.intensity=11+Math.sin(t*9)*.8+Math.sin(t*17)*.25;house.wick.scale.y=.137*(1+.10*Math.sin(t*12))}
  if(shadow){shadow.visible=p>.63;shadow.position.z=-1.95+.15*ease((p-.63)/.37)}
  if(outside?.shadow){outside.shadow.visible=!!s.stylized.shadow&&p>.50;outside.shadow.position.x=1.2+ease(p)*.85;outside.shadow.rotation.y=-.4}
  if(outside?.crown){
   const cut=s.stylized.camera==='stone'
   outside.crown.rotation.z=cut?-1.30:-1.30*ease((p-.74)/.26)
   outside.stone.rotation.y=cut?.05*Math.sin(t*3):0
   outside.links[0].position.x=.49+(cut?.37*ease(p):0)
  }
  for(const {a,model:m} of cast){
   let pose=m.contactRig&&s.stylized.motionProfile==='contact-v3'?contactMotion(a,t,p,line,volume,s,viseme):m.familyRig?familyMotion(a,t,p,line,volume,s):actorMotion(a,t,p,line?.speaker===a.look.name,volume)
   if(expressionStats){
    const cue=expressionAt(s,a,t);pose=applyExpression(pose,cue)
    if(cue?.weight>0){const e=expressionStats.actors[a.id]??={frames:0,maxWeight:0,types:[]};e.frames++;e.maxWeight=Math.max(e.maxWeight,cue.weight);if(!e.types.includes(cue.type))e.types.push(cue.type)}
   }
   m.root.position.set(pose.x,pose.y*a.look.heightScale,pose.z);m.root.rotation.y=pose.yaw
   if(m.updateImported){m.updateImported(t,pose);continue}
   m.head.rotation.y=pose.headYaw;m.head.rotation.x=pose.headPitch
   m.arms[0].shoulder.rotation.x=pose.armL;m.arms[1].shoulder.rotation.x=pose.armR
   m.arms[0].elbow.rotation.x=pose.elbowL;m.arms[1].elbow.rotation.x=pose.elbowR
   m.legs[0].hip.rotation.x=pose.thighL;m.legs[1].hip.rotation.x=pose.thighR
   m.legs[0].knee.rotation.x=pose.shinL;m.legs[1].knee.rotation.x=pose.shinR
   m.mouth.scale.y=.011+pose.mouth*.045
  }
  if(expressionStats)expressionStats.samples++
  // Evaluate interaction after all cast members have current world transforms.
  if(s.stylized.motionProfile==='contact-v3'&&line){
   scene.updateMatrixWorld(true)
   const lineIndex=s.lines.indexOf(line)
   for(const cue of s.stylized.interactions??[]){
    if(cue.line!==lineIndex)continue
    const source=cast.find(x=>x.a.id===cue.actor)?.model,target=cast.find(x=>x.a.id===cue.target)?.model
    if(!source?.contactRig||!target?.contactRig)continue
    const side=cue.hand==='left'?'L':'R'
    const wrist=source.joint('Hand'+side)
    const shoulders=['UpperArmL','UpperArmR'].map(n=>target.joint(n))
    if(!wrist||shoulders.some(x=>!x))continue
    const shoulder=shoulders.sort((a,b)=>a.distanceToSquared(wrist)-b.distanceToSquared(wrist))[0]
    const weight=ease((t-line.start)/.25)*ease((line.end-t)/.25)
    if(Number.isFinite(weight))source.applyComfort(side,shoulder,weight)
   }
  }
  if(director){
   director.update(t,p)
   // Camera-dependent LOD and shafts must sample the final tracked camera.
   outside?.update?.(t,camera)
   atmosphere?.update((s.startSeconds??0)+t,p,camera)
  }
 }
 update(0,0)
 return {scene,camera,update,cast,expressionStats,directorStats:director?.stats,graphicsStats:outside?.stats,atmosphereStats:atmosphere?.stats,dispose(){atmosphere?.dispose();outside?.dispose?.()}}
}
