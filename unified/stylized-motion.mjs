// Deterministic pose math; all values are sampled from render time, not wall clock.
export const ease=p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)}
export function actorMotion(actor,t,p,speaking=false,volume=0){
 const a=actor.action,walk=a==='walk',sit=a==='sit',reach=a==='reach',warn=a==='warn',look=a==='look'
 const q=walk?ease(Math.min(1,p/.82)):0
 const [x,z]=actor.position,[tx,tz]=actor.to??actor.position
 const moving=walk&&p>0&&p<.82
 const beat=moving?Math.sin(t*8.4):0
 const turn=walk?Math.atan2(tx-x,tz-z):(actor.facing??0)*Math.PI/180
 return {
  x:x+(tx-x)*q,z:z+(tz-z)*q,y:sit?-.40:Math.abs(beat)*.045,
  yaw:turn,headYaw:look?-.36*ease(p):0,headPitch:look?-.13:0,
  thighL:sit?-1.38:beat*.43,thighR:sit?-1.38:-beat*.43,
  shinL:sit?1.52:Math.max(0,-beat)*.35,shinR:sit?1.52:Math.max(0,beat)*.35,
  armL:sit?-.48:warn?-1.06*ease(p):-beat*.46,
  armR:sit?-.52:reach?-1.35*ease(p):warn?-.86*ease(p):beat*.46,
  elbowL:sit?-.55:warn?-.35:0,
  elbowR:sit?-.56:reach?-.32:warn?-.55:0,
  mouth:speaking?Math.max(.15,Math.min(1,volume))* (.55+.45*Math.abs(Math.sin(t*14))):0
 }
}
export const cameraShots={
 dinner:{from:[0,2.75,6.5],to:[0,1.05,-.55],move:[0,-.15,-.35]},
 door:{from:[2.55,2.4,4.8],to:[.1,1.42,-1.55],move:[-.25,-.05,-.25]},
 warning:{from:[.55,2.36,5.0],to:[.12,1.43,-1.1],move:[.15,-.05,-.30]},
 reaction:{from:[1.55,1.75,3.3],to:[.8,1.05,-.8],move:[-.05,0,-.22]}
}
