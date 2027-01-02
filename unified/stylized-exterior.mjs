import * as T from 'three'
import {VILLAGE_HUTS,VILLAGE_LAMPS,villageTrees} from './village-layout.mjs'
import {buildVillageV4} from './village-v4.mjs'
import {buildRiversideV4} from './riverside-v4.mjs'
import {buildCinematicExterior} from './cinematic-exterior-v5e.mjs'
const m=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.9,...extra})
const B=(x,y,z)=>new T.BoxGeometry(x,y,z), C=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n), S=()=>new T.SphereGeometry(1,12,8)
function mesh(p,g,mat,x,y,z,shadow=true){
 const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o
}
function ell(p,mat,x,y,z,a,b,c,shadow=true){const o=mesh(p,S(),mat,x,y,z,shadow);o.scale.set(a,b,c);return o}
function branch(p,mat,a,b,r){
 const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=mesh(p,C(r*.6,r,v.length()),mat,...a.map((x,i)=>(x+b[i])/2));
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
}
const bark=m('#483327'),leaf=m('#233b29'),leaf2=m('#3b5232'),dirt=m('#67543b'),grass=m('#31442e'),roof=m('#6f422d'),wall=m('#ae8c5e'),wood=m('#3e2a20'),lamp=m('#ffb24b',{emissive:'#ff9b36',emissiveIntensity:3}),black=m('#151919'),iron=m('#5f6260',{metalness:.75}),stone=m('#24282a');
function tree(p,x,z,k=1){
 mesh(p,C(.13*k,.28*k,2.9*k),bark,x,1.45*k,z);
 ell(p,leaf,x,3.15*k,z,1.05*k,1.22*k,.96*k);
 ell(p,leaf2,x-.55*k,2.65*k,z+.1*k,.75*k,.80*k,.74*k);
 ell(p,leaf,x+.6*k,2.95*k,z-.12*k,.82*k,.85*k,.78*k);
}
function hut(p,x,z,k=1){
 const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(k);p.add(g)
 mesh(g,B(2.7,2.0,2.5),wall,0,1,0)
 // Two pitched, thick roof planes rather than a flat graphic.
 for(const d of [-1,1]){
  const r=mesh(g,B(1.66,.17,2.88),roof,d*.73,2.24,0);r.rotation.z=-d*.40;
  for(let j=0;j<5;j++){const rib=mesh(g,B(.07,.055,2.91),wood,d*(.15+j*.28),2.55-j*.12,0);rib.rotation.z=-d*.4}
 }
 mesh(g,B(.72,1.32,.07),wood,0,.66,1.28)
 mesh(g,B(.52,.53,.08),wood,.84,1.25,1.28)
 mesh(g,B(.08,.53,.10),wall,.84,1.25,1.34)
 mesh(g,C(.12,.09,.06,12),m('#855035'),-.48,.08,1.46);
 ell(g,lamp,-.48,.19,1.46,.045,.10,.045,false)
}
function ground(p){
 mesh(p,B(30,.16,32),grass,0,-.09,-3,false);
 mesh(p,B(2.6,.025,28),dirt,0,.005,-3,false);
 for(const {x,z,k} of villageTrees())tree(p,x,z,k)
}
// Original six-mesh silhouette stays byte-for-byte equivalent in the default path.
 // The charcoal variant uses the same marks/reveal and only local materials.
function charcoalMaterial(color){
 const mat=m(color,{roughness:.88,emissive:'#20252b',emissiveIntensity:.12})
 // A bounded view-dependent rim on this character only; no additional shadow
 // map, global light, postprocess or change to surrounding cast exposure.
 mat.onBeforeCompile=shader=>{
  const token='#include <opaque_fragment>'
  if(!shader.fragmentShader.includes(token))throw Error('Pinned Three rim shader changed')
  shader.fragmentShader=shader.fragmentShader.replace(token,
   'outgoingLight += vec3(0.008, 0.013, 0.022) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);\n'+token)
 }
 mat.customProgramCacheKey=()=> 'raktvan-charcoal-rim-v1'
 return mat
}
export function makeSilhouette(scene,x,z,k=1,style){
 const root=new T.Group();root.position.set(x,0,z);root.scale.setScalar(k);scene.add(root)
 if(style==='charcoal-v1'){
  root.name='raktvan-shadow-charcoal-v1'
  const body=charcoalMaterial('#30363b'),detail=charcoalMaterial('#272d32'),head=charcoalMaterial('#353b41')
  // Keep the tall anonymous outline, with understated shoulder, neck, elbow
  // and hand contours. No bright eyes, face decal or new identity.
  ell(root,body,0,1.54,0,.26,.68,.18)
  ell(root,body,0,1.82,0,.33,.24,.19)
  ell(root,detail,0,2.04,0,.115,.18,.115)
  ell(root,head,0,2.32,0,.23,.30,.22)
  for(const d of [-1,1]){
   branch(root,body,[d*.23,1.78,0],[d*.32,1.20,.025],.105)
   branch(root,detail,[d*.32,1.20,.025],[d*.46,.69,.05],.075)
   ell(root,detail,d*.46,.62,.05,.065,.12,.065)
   branch(root,body,[d*.11,1.06,0],[d*.20,.05,0],.09)
  }
  return root
 }
 ell(root,black,0,1.54,0,.26,.68,.18);
 ell(root,black,0,2.32,0,.23,.30,.22);
 for(const d of [-1,1]){
  branch(root,black,[d*.15,1.74,0],[d*.46,.60,.05],.08);
  branch(root,black,[d*.11,1.06,0],[d*.20,.05,0],.09);
 }
 return root
}
export function buildExterior(scene,set,options={}){
 if(options.graphics?.kit){
  if(['devgarh-village-v5e','raktvan-forest-v5e'].includes(options.graphics.kit.id)){
   const forest=set==='raktvan-forest',result=buildCinematicExterior(scene,{...options,forest})
   if(forest)result.shadow=makeSilhouette(scene,1.2,-7.6,.9,options.shadowStyle)
   return result
  }
  if(set==='devgarh-riverside')return buildRiversideV4(scene,options)
  if(set==='devgarh-village')return buildVillageV4(scene,options)
  throw Error('No builder for registered environment: '+set)
 }
 ground(scene)
 const moving={};
 if(set==='devgarh-village'){
  for(const [x,z,k] of VILLAGE_HUTS)hut(scene,x,z,k);
  for(const [x,z] of VILLAGE_LAMPS){mesh(scene,C(.055,.10,1.15),wood,x,.58,z);ell(scene,lamp,x,1.26,z,.075,.13,.075,false)}
 }else if(set==='raktvan-banyan'){
  mesh(scene,B(5,.025,5),dirt,0,.023,-.4,false);
  mesh(scene,C(.57,.84,.43,14),bark,0,.21,-.7);
  const crown=new T.Group();crown.position.set(0,.28,-.7);scene.add(crown);
  const trunk=mesh(crown,C(.49,.72,3.5,14),bark,0,1.75,0);
  for(let i=0;i<7;i++){
   const a=i*2*Math.PI/7,x=Math.cos(a),z=Math.sin(a);
   branch(scene,bark,[0,1.2,-.7],[x*1.8,.09,-.7+z*1.7],.24);
   branch(crown,bark,[0,2.15,0],[x*1.65,3.75,z*1.65],.23);
   ell(crown,i%2?leaf:leaf2,x*1.5,3.75,z*1.5,1.45,.85,1.20);
   branch(crown,bark,[x*1.4,3.45,z*1.4],[x*1.6,0,z*1.6],.035);
  }
  // Coarse carved black stone with iron chain links.
  const rock=mesh(scene,new T.DodecahedronGeometry(.51,0),stone,0,.39,.64);rock.scale.set(1,.83,.8);
  const links=[];
  for(let i=0;i<9;i++){
   const angle=i*Math.PI*2/9;
   const link=mesh(scene,new T.TorusGeometry(.145,.033,6,12),iron,Math.cos(angle)*.49,.39+Math.sin(angle*2)*.12,.64+Math.sin(angle)*.42);
   link.rotation.y=angle;link.rotation.x=i%2?Math.PI/2:0;links.push(link);
  }
  moving.stone=rock;moving.crown=crown;moving.links=links;
 }else if(set==='raktvan-trail'){
  for(let i=0;i<7;i++){
   const x=(i%2?1:-1)*.22,z=1.5-i*.65;
   // The heel is forward; toes extend toward the camera along the reversed trail.
   ell(scene,black,x,.035,z-.11,.115,.012,.12,false);
   for(let n=0;n<4;n++)ell(scene,black,x-.075+n*.05,.037,z+.085,.033,.011,.043,false);
  }
  for(const x of [-.83,-.46]){
   ell(scene,wood,x,.06,.85,.13,.045,.29);
   const strap=mesh(scene,B(.21,.045,.07),black,x,.11,.83);strap.rotation.y=.28;
  }
 }else if(set==='raktvan-forest'){
  moving.shadow=makeSilhouette(scene,1.2,-7.6,.9,options.shadowStyle);
 }
 return moving
}
