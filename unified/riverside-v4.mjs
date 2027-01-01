import * as T from 'three'
import {createEnvironmentResources,seedRandom} from './environment-resources.mjs'

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)}
const blend=(a,b,w)=>a+(b-a)*w
export const WATER_LEVEL=-.32
export const TERRAIN_SIZE=Object.freeze({width:32,depth:40,z:-5})
// Original fictional site. Keep the actor corridor clear and the architecture
// away from river banks: all authored actor coordinates remain on a flat pad.
export const STRUCTURES=Object.freeze({
 shrine:Object.freeze({x:3.95,z:-6.9,w:3.2,d:3.0,y:.28}),
 ruin:Object.freeze({x:.45,z:-9.5,w:2.7,d:2.8,y:.18})
})
export function riverCenter(z){return -5.6+.65*Math.sin(z*.22)+.28*Math.sin(z*.49)}
export function riverHalfWidth(z){return 1.3+.16*Math.cos(z*.27)}
export function riverDistance(x,z){return Math.abs(x-riverCenter(z))/riverHalfWidth(z)}
function flatPad(x,z,p){
 const dx=Math.max(0,Math.abs(x-p.x)-p.w/2),dz=Math.max(0,Math.abs(z-p.z)-p.d/2)
 return 1-smooth(0,1.0,Math.max(dx,dz))
}
// The exact seeded field is shared by authored props and terrain mesh.
// Preserve a generous flat walkable rectangle at center for Dev.3's flat-floor
// foot IK. Sloped contact is deliberately not enabled in this checkpoint.
export function terrainHeight(x,z,seed=291){
 const phase=(seed>>>0)%1021*.01
 const ripple=.16*Math.sin(.55*x+phase)*Math.cos(.48*z-phase)+.10*Math.sin(1.23*x+.68*z+phase)
 const hills=.045*Math.pow(Math.max(0,Math.abs(x)-6),1.42)+.045*Math.max(0,-z-9)
 let y=.18+ripple+hills
 y=blend(y,0,flatPad(x,z,{x:0,z:0,w:6.6,d:7.2}))
 for(const p of Object.values(STRUCTURES))y=blend(y,p.y,flatPad(x,z,p))
 const d=riverDistance(x,z)
 y=blend(-.76+.10*d*d,y,smooth(.77,1.35,d))
 return y
}
export function waterHeight(x,z,t){
 return WATER_LEVEL+.018*Math.sin(x*8+z*2.1-t*3)+.013*Math.sin(z*4.4+t*2.2)
}
export function makeTerrain(seed,detail){
 const n=[40,64,88][detail]??64
 const g=new T.PlaneGeometry(TERRAIN_SIZE.width,TERRAIN_SIZE.depth,n,n)
 g.rotateX(-Math.PI/2);g.translate(0,0,TERRAIN_SIZE.z)
 const pos=g.attributes.position,uv=g.attributes.uv,colors=[]
 const soil=new T.Color('#9b8a64'),grass=new T.Color('#5a7241'),bank=new T.Color('#82755a'),stone=new T.Color('#695b49')
 const c=new T.Color()
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),y=terrainHeight(x,z,seed),d=riverDistance(x,z)
  pos.setY(i,y)
  const w=.42+.29*Math.sin(x*.67+z*.34)+.12*Math.cos(x*1.5-z*.8)
  c.copy(soil).lerp(grass,clamp(w))
  c.lerp(bank,1-smooth(1.28,1.85,d))
  c.lerp(stone,smooth(.7,1.8,y)*.52)
  if(Math.abs(x)<1.05&&z>-4&&z<8)c.lerp(soil,.75)
  colors.push(c.r,c.g,c.b);uv.setXY(i,uv.getX(i)*8,uv.getY(i)*10)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
function makeWater(root,detail,material){
 const rows=[28,40,52][detail]??40,cols=[5,8,10][detail]??8
 const g=new T.BufferGeometry(),count=(rows+1)*(cols+1),base=new Float32Array(count*3),uv=new Float32Array(count*2),idx=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const at=j*(cols+1)+i,z=-24+38*j/rows,x=riverCenter(z)+(2*i/cols-1)*riverHalfWidth(z)*1.18
  base.set([x,WATER_LEVEL,z],at*3);uv.set([i/cols,j/rows],at*2)
  if(j<rows&&i<cols){const a=at,b=at+cols+1;idx.push(a,b,a+1,b,b+1,a+1)}
 }
 g.setAttribute('position',new T.BufferAttribute(base.slice(),3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx)
 const mesh=new T.Mesh(g,material);mesh.name='animated-river';mesh.receiveShadow=true;root.add(mesh)
 const streakCount=detail===0?10:22,streak=new T.BufferGeometry(),streakData=new Float32Array(streakCount*6)
 streak.setAttribute('position',new T.BufferAttribute(streakData,3).setUsage(T.DynamicDrawUsage))
 const lines=new T.LineSegments(streak,new T.LineBasicMaterial({color:'#c2dfd4',transparent:true,opacity:.32,depthWrite:false}));lines.frustumCulled=false;root.add(lines)
 function update(t){
  const attr=g.attributes.position
  for(let i=0;i<count;i++)attr.setY(i,waterHeight(base[i*3],base[i*3+2],t))
  attr.needsUpdate=true;g.computeVertexNormals()
  for(let i=0;i<streakCount;i++){
   const z=-22+((i*2.37+t*.66)%35+35)%35,side=Math.sin(i*5.33)*.80,x=riverCenter(z)+riverHalfWidth(z)*side
   const xx=x+.17+.09*Math.sin(i),zz=z+.32
   streakData.set([x,waterHeight(x,z,t)+.018,z,xx,waterHeight(xx,zz,t)+.018,zz],i*6)
  }
  streak.attributes.position.needsUpdate=true
 }
 update(0);g.computeBoundingBox();g.boundingBox.min.y=WATER_LEVEL-.032;g.boundingBox.max.y=WATER_LEVEL+.032;g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
 return {mesh,update,vertexCount:count,dispose(){g.dispose();streak.dispose();lines.material.dispose()}}
}

export function buildRiversideV4(scene,{graphics,seed,textures=true,day=false}){
 const {settings}=graphics,detail=settings.detail,rand=seedRandom(seed)
 const {root,geom,mat,part,finish}=createEnvironmentResources(scene,{graphics,seed,textures,spatialXY:true})
 // Higher-cost texture samples only on nearer architecture/terrain. Foliage
 // color tint plus geometric silhouettes intentionally cost less per pixel.
 const terrainMat=mat('riverbank','#ffffff',detail===0?null:'soil',{vertexColors:true,roughness:1})
 terrainMat.normalScale.setScalar(.20)
 const stone=mat('sandstone','#a69572','stone'),trim=mat('trim','#776b50','stone'),dark=mat('door-dark','#342a21',null),
  foliage=mat('river-leaf','#4b643c',null),trunk=mat('river-trunk','#604731',null),grass=mat('river-grass','#6b7b4a',null),
  waterMat=mat('river-water',day?'#487f7d':'#244e64',null,{roughness:.29,metalness:.08,side:T.DoubleSide}),
  amber=mat('shrine-lamp','#ffb967',null,{emissive:'#ff9328',emissiveIntensity:day?.4:2.8})
 const groundGeometry=makeTerrain(seed,detail),ground=new T.Mesh(groundGeometry,terrainMat);ground.receiveShadow=true;root.add(ground)
 const water=makeWater(root,detail,waterMat)
 const {shrine:p,ruin:q}=STRUCTURES
 // Stepped foundation, real solids with shadow and silhouette; generic,
 // original stone shrine, no assertion of historical accuracy or copied site.
 const at=(m,x,y,z,w,h,d,rot=0,tint=1)=>part('box',m,p.x+x,p.y+y,p.z+z,w,h,d,0,rot,true,tint)
 at(trim,0,.13,0,3.08,.26,2.95);at(stone,0,.32,0,2.88,.14,2.75)
 at(stone,0,1.12,-.28,2.10,1.45,1.95)
 // Real recessed dark entrance face framed in stone; front stairs clear.
 at(dark,0,.96,.71,.67,1.13,.06)
 for(const side of [-1,1]){
  at(trim,side*.43,1.05,.78,.15,1.36,.16)
  at(stone,side*.97,.97,1.05,.25,1.45,.25)
  at(trim,side*.97,.27,1.05,.40,.12,.40)
  at(trim,side*.97,1.70,1.05,.42,.15,.42)
 }
 at(stone,0,1.74,.92,2.28,.20,.66);at(trim,0,1.58,.78,.97,.12,.16)
 at(trim,0,.05,1.58,1.45,.10,.54);at(stone,0,.17,1.39,1.45,.14,.54);at(stone,0,.28,1.21,1.45,.11,.50)
 for(let i=0;i<7;i++){
  const w=2.22-i*.23
  at(i%2?trim:stone,0,1.96+i*.22,-.24,w,.24,w*.90,0,.92+i*.014)
 }
 geom.finial=new T.ConeGeometry(.25,.46,12)
 part('finial',trim,p.x,p.y+3.56,p.z-.24,1,1,1)
 for(const side of [-1,1]){
  at(trim,side*1.05,1.15,.70,.11,.55,.12)
  part('pot',trim,p.x+side*.77,p.y+.49,p.z+1.25,.18,.13,.18)
  part('crown',amber,p.x+side*.77,p.y+.61,p.z+1.25,.044,.10,.044,0,0,false)
 }
 // Ruined wall with missing blocks, remaining lintel and scattered masonry.
 const r=(m,x,y,z,w,h,d,ry=0,tint=1)=>part('box',m,q.x+x,q.y+y,q.z+z,w,h,d,0,ry,true,tint)
 r(trim,0,.10,0,2.6,.2,2.4)
 const heights=[3,4,2,3,1]
 for(let col=0;col<heights.length;col++)for(let row=0;row<heights[col];row++)
  r(row%2?stone:trim,-1.03+col*.51,.35+row*.29,-.97,.49,.28,.38,0,.8+rand()*.25)
 for(const side of [-1,1]){r(stone,side*.91,.72,.75,.33,1.20,.33);r(trim,side*.91,1.38,.75,.49,.15,.46)}
 r(stone,-.42,1.51,.75,1.28,.23,.36)
 for(let i=0;i<13;i++){
  const x=q.x+(rand()-.5)*2.8,z=q.z+(rand()-.5)*2.4
  part('box',trim,x,terrainHeight(x,z,seed)+.10,z,.17+rand()*.26,.20,.22+rand()*.24,rand()*.26,rand()*6,true,.8+rand()*.25)
 }
 // Stable seeded vegetation outside corridor, river and structure clearances.
 const blocked=(x,z)=>(Math.abs(x)<3.25&&Math.abs(z)<4.0)||(Math.abs(x+.8)<2.1&&z>4)||riverDistance(x,z)<1.52||
  Object.values(STRUCTURES).some(a=>Math.abs(x-a.x)<a.w/2+.95&&Math.abs(z-a.z)<a.d/2+.95)
 const trees=[],layoutRandom=seedRandom(seed+7901)
 for(let i=0;i<160&&trees.length<42;i++){
  const x=(layoutRandom()-.5)*28,z=-22+layoutRandom()*34
  if(blocked(x,z))continue
  const k=.65+layoutRandom()*.85,y=terrainHeight(x,z,seed)
  trees.push({x,z,k})
 }
 for(const {x,z,k} of trees){
  const y=terrainHeight(x,z,seed)
  part('trunk',trunk,x,y+1.24*k,z,.20*k,2.48*k,.20*k,0,rand()*6)
  for(let j=0;j<3;j++){
   const a=j*2.4
   part('crown',foliage,x+Math.cos(a)*.44*k,y+(2.7+j*.14)*k,z+Math.sin(a)*.39*k,.8*k,.93*k,.80*k,0,a,true,.72+rand()*.43)
  }
 }
 for(let i=0;i<(detail===0?80:130);i++){
  const x=(rand()-.5)*24,z=-20+rand()*29
  if(blocked(x,z))continue
  const y=terrainHeight(x,z,seed)
  part('cone',grass,x,y+.12,z,.09+rand()*.08,.24,.10,rand()*.4,rand()*6,false,.74+rand()*.4)
 }
 if(detail>0)geom.crownFar=new T.IcosahedronGeometry(1,0)
 const result=finish(detail>0?{crown:{far:'crownFar',distance:13}}:{})
 // Single warm accent in night only; no second shadow map or heavy reflection.
 if(!day){const lamp=new T.PointLight('#ffb468',8,5.5,2);lamp.position.set(p.x,p.y+1.15,p.z+1.7);root.add(lamp)}
 Object.assign(result.stats,{terrainVertices:groundGeometry.attributes.position.count,waterVertices:water.vertexCount,trees:trees.length,
  terrainModel:'seeded-heightfield',waterModel:'animated-vertices',structures:['shrine','ruin'],actorSurface:'flat-central-corridor'})
 const dispose=result.dispose
 return {...result,terrainHeight:(x,z)=>terrainHeight(x,z,seed),update(t,camera){water.update(t);result.updateLOD(camera)},dispose(){groundGeometry.dispose();water.dispose();dispose()}}
}
