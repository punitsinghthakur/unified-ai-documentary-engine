import * as T from 'three'
import {VILLAGE_HUTS,VILLAGE_LAMPS,villageTrees} from './village-layout.mjs'

import {seedRandom,createEnvironmentResources} from './environment-resources.mjs'
export {seedRandom,materialMaps} from './environment-resources.mjs'

export function buildVillageV4(scene,{graphics,seed,textures=true,day=false}){
 const {settings}=graphics,random=seedRandom(seed)
 const {root,mat,part,finish}=createEnvironmentResources(scene,{graphics,seed,textures})
 const stone=mat('stone','#776a52','stone'),wood=mat('timber','#563b24','wood'),dark=mat('door-shadow','#2d2119','wood'),
  ground=mat('earth','#686044','soil'),path=mat('path','#9a7954','soil'),
  bark=mat('bark','#503524','wood'),leaves=mat('foliage','#385634','leaf'),
  grass=mat('grass','#536337','leaf'),clay=mat('clay','#995637','roof'),
  light=mat('lamp','#ffc36e',null,{emissive:'#ff9d32',emissiveIntensity:day?.5:2.8})
 part('box',ground,0,-.09,-3,30,.16,32,0,0,false)
 part('box',path,0,-.018,-3,2.6,.036,28,0,0,false)
 // Cobble shoulders outside the walk corridor, not a new collision surface.
 for(let i=0;i<46;i++)for(const side of [-1,1]){
  const z=-14+i*.53,x=side*(1.45+random()*.16)
  part('box',stone,x,.035,z,.26+random()*.17,.075,.30+random()*.13,0,(random()-.5)*.5,false,.8+random()*.3)
 }
 // Preserve the established hut positions/scales and door centres. Parametric
 // facade pieces and roof tile bands are shared batches, rather than per-house meshes.
 for(const [i,[x,z,k]] of VILLAGE_HUTS.entries()){
  const walls=['#bba07d','#b79773','#a99c83','#beaa88','#a98f73']
  const wall=mat('plaster-'+i,walls[i],'plaster'),roof=mat('roof-'+i,i%2?'#944e32':'#86503b','roof')
  const b=(m,dx,y,dz,w,h,d,a=0,shadow=true,tint=1)=>part('box',m,x+dx*k,y*k,z+dz*k,w*k,h*k,d*k,a,0,shadow,tint)
  b(stone,0,.12,0,2.9,.24,2.7);b(wall,0,1.08,0,2.7,1.92,2.5)
  b(wood,0,2.02,0,2.85,.14,2.65)
  for(const side of [-1,1]){
   b(roof,side*.73,2.24,0,1.68,.19,2.96,-side*.40)
   for(let j=0;j<(settings.detail===0?4:8);j++){
    const a=(j+.5)/(settings.detail===0?4:8),dx=side*(.08+1.38*a),y=2.56-.59*a
    b(roof,dx,y,0,settings.detail===0?.36:.185,.08,3.03,-side*.40,true,.86+random()*.28)
   }
   b(wood,side*1.38,2,0,.11,.15,3.05)
  }
  b(dark,0,.73,1.265,.79,1.43,.08)
  for(let j=0;j<4;j++)b(wood,-.29+j*.19,.73,1.32,.17,1.35,.055,0,true,.86+j*.04)
  for(const dx of [-.43,.43])b(wood,dx,.77,1.34,.10,1.52,.15)
  b(wood,0,1.52,1.34,.96,.13,.15);b(stone,0,.075,1.50,1.15,.15,.42)
  b(dark,.86,1.28,1.28,.55,.57,.07)
  for(const dx of [.55,1.17])b(wood,dx,1.28,1.34,.08,.67,.11)
  for(const y of [.95,1.60])b(wood,.86,y,1.34,.67,.08,.11)
  b(wood,.86,1.28,1.35,.065,.56,.10);b(wood,.86,1.28,1.35,.55,.06,.10)
  // Base stones, lintel and small roof edge accents; no collision in lane.
  if(settings.detail)for(let j=0;j<7;j++)b(stone,-1.18+j*.39,.35,1.27,.35,.17,.075,0,false,.85+random()*.25)
  const lampX=x-.60*k
  part('pot',clay,lampX,.075*k,z+1.51*k,.14*k,.12*k,.14*k)
  part('crown',light,lampX,.19*k,z+1.51*k,.046*k,.10*k,.046*k,0,0,false)
 }
 for(const [x,z] of VILLAGE_LAMPS){
  part('trunk',wood,x,.56,z,.07,1.12,.07)
  part('box',wood,x,1.12,z,.16,.08,.16)
  part('crown',light,x,1.26,z,.085,.14,.085,0,0,false)
 }
 // The same legacy tree plot; avoid overlapping hut envelopes and add a
 // distant seeded row outside the village. Low-detail silhouettes are intentional.
 const trees=villageTrees().filter(({x,z})=>VILLAGE_HUTS.every(([hx,hz,k])=>Math.abs(x-hx)>1.65*k||Math.abs(z-hz)>1.65*k))
 for(let i=0;i<12;i++)trees.push({x:(i%2?-1:1)*(6.3+random()*3.5),z:-14+Math.floor(i/2)*4.0,k:.9+random()*.44})
 for(const {x,z,k} of trees){
  part('trunk',bark,x,1.50*k,z,.26*k,3*k,.26*k)
  for(const side of [-1,1])part('trunk',bark,x+side*.31*k,2.06*k,z,.10*k,.9*k,.10*k,-side*.56)
  const crowns=settings.detail===0?3:5
  for(let j=0;j<crowns;j++){
   const a=j*2.4
   part('crown',leaves,x+Math.cos(a)*.62*k,(3.05+(j%2)*.38)*k,z+Math.sin(a)*.55*k,.91*k,.91*k,.84*k,0,a,true,.69+random()*.38)
  }
 }
 for(let i=0;i<(settings.detail===0?45:100);i++){
  const x=(random()>.5?1:-1)*(2+random()*7),z=-14+random()*23
  if(VILLAGE_HUTS.some(([hx,hz,k])=>Math.abs(x-hx)<1.55*k&&Math.abs(z-hz)<1.65*k))continue
  part('cone',grass,x,.12,z,.13,.24+random()*.15,.11,(random()-.5)*.25,random()*6,false,.75+random()*.35)
 }
 const result=finish()
 if(!day){
  const lamp=new T.PointLight('#ffb360',5,5,2);lamp.position.set(-1.4,1.4,1.7);root.add(lamp)
  const distant=new T.PointLight('#ffb360',4,5,2);distant.position.set(1.4,1.4,-2.5);root.add(distant)
 }
 return result
}
