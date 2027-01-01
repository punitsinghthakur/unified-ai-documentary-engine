// Deterministic pose math; all values are sampled from render time, not wall clock.
export const ease=p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)}
export function actorMotion(actor,t,p,speaking=false,volume=0){
 const a=actor.action,chop=a==='chop',fear=a==='fear',listen=a==='listen',walk=a==='walk',sit=a==='sit',reach=a==='reach',warn=a==='warn',look=a==='look'
 const q=walk?ease(Math.min(1,p/.82)):0
 const [x,z]=actor.position,[tx,tz]=actor.to??actor.position
 const moving=walk&&p>0&&p<.82
 const beat=moving?Math.sin(t*8.4):0
 const turn=walk?Math.atan2(tx-x,tz-z):(actor.facing??0)*Math.PI/180
 return {
  x:x+(tx-x)*q,z:z+(tz-z)*q,y:sit?-.40:Math.abs(beat)*.045,
  yaw:turn,headYaw:look?-.85*ease(p):listen?.20*Math.sin(t*1.1):fear?-.20*Math.sin(t*2):0,headPitch:look?-.13:fear?-.11:0,
  thighL:sit?-1.38:beat*.43,thighR:sit?-1.38:-beat*.43,
  shinL:sit?1.52:Math.max(0,-beat)*.35,shinR:sit?1.52:Math.max(0,beat)*.35,
  armL:sit?-.48:chop?-1.25+.9*Math.sin(t*3):fear?-.62:warn?-1.06*ease(p):-beat*.46,
  armR:sit?-.52:chop?-1.25+.9*Math.sin(t*3):fear?-.75:reach?-1.35*ease(p):warn?-.86*ease(p):beat*.46,
  elbowL:sit?-.55:warn?-.35:0,
  elbowR:sit?-.56:chop?-.55:reach?-.32:warn?-.55:0,
  mouth:speaking?Math.max(.15,Math.min(1,volume))* (.55+.45*Math.abs(Math.sin(t*14))):0
 }
}
export const cameraShots={
 dinner:{from:[0,2.75,6.5],to:[0,1.05,-.55],move:[0,-.15,-.35]},
 door:{from:[2.55,2.4,4.8],to:[.1,1.42,-1.55],move:[-.25,-.05,-.25]},
 warning:{from:[.55,2.36,5.0],to:[.12,1.43,-1.1],move:[.15,-.05,-.30]},
 reaction:{from:[1.55,1.75,3.3],to:[.8,1.05,-.8],move:[-.05,0,-.22]},
 'riverside-wide':{from:[-1.2,11.0,15.8],to:[-.8,.5,-6.8],move:[-.3,-.5,-1.85]},
 'river-path':{from:[1.8,2.2,5.8],to:[.0,1.12,-.5],move:[-.4,-.08,-.65]},
 'shrine-bank':{from:[.25,2.5,5.5],to:[2.75,1.35,-7.3],move:[.45,.18,-1.6]},
 village:{from:[0,4.5,11],to:[0,1.8,-2.2],move:[.6,-.4,-2]},
 'village-lamps':{from:[-1.2,1.85,6.5],to:[-2.0,1.1,-3],move:[.4,0,-1.75]},
 banyan:{from:[2.3,2.2,7],to:[0,1.65,-.4],move:[-.55,.05,-.7]},
 stone:{from:[1.6,1.45,3.1],to:[0,.35,-.2],move:[-.3,-.15,-.45]},
 forest:{from:[0,2.1,6.5],to:[0,1.4,-4],move:[.28,-.05,-1.1]},
 trail:{from:[1.8,2.2,3],to:[0,.05,-.6],move:[-.45,-.25,-.5]},
 'close-door':{from:[1.0,1.6,1.1],to:[.4,1.25,-2.7],move:[-.2,-.05,-.32]},
 child:{from:[1.8,1.55,3.0],to:[.85,1.27,.05],move:[-.25,.02,-.4]},
 shadow:{from:[.25,2.1,4.9],to:[.08,1.5,-.85],move:[.08,0,-.32]}
}
