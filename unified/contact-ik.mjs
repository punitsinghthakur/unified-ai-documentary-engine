// Analytic two-bone IK on registered Three.js skin skeletons.
// All targets and pole vectors are world-space, on flat scene ground.
import * as T from 'three'
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion()
export function setWorldRotation(bone,rotation){
 bone.quaternion.copy(bone.parent.getWorldQuaternion(quat()).invert().multiply(rotation))
 bone.updateWorldMatrix(false,true)
}
function aim(bone,currentDirection,targetDirection){
 if(currentDirection.lengthSq()<1e-12||targetDirection.lengthSq()<1e-12)return
 const delta=quat().setFromUnitVectors(currentDirection.normalize(),targetDirection.normalize())
 setWorldRotation(bone,delta.multiply(bone.getWorldQuaternion(quat())))
}
// Compute knee/elbow on the intersection of two limb-length spheres, then
// rotate actual deform bones. Returns reach error instead of stretching limbs.
export function solveTwoBone(upper,lower,end,target,pole){
 upper.updateWorldMatrix(true,true)
 const a=upper.getWorldPosition(vec()),b=lower.getWorldPosition(vec()),c=end.getWorldPosition(vec())
 const l1=a.distanceTo(b),l2=b.distanceTo(c)
 if(Math.min(l1,l2)<1e-6)throw Error('Invalid IK bone lengths')
 const ray=target.clone().sub(a),requested=ray.length()
 if(requested<1e-8)ray.set(0,-1,0);else ray.divideScalar(requested)
 const d=Math.max(Math.abs(l1-l2)+1e-6,Math.min(l1+l2-1e-6,requested))
 const goal=a.clone().addScaledVector(ray,d)
 const along=(l1*l1-l2*l2+d*d)/(2*d)
 const bend=pole.clone().addScaledVector(ray,-pole.dot(ray))
 if(bend.lengthSq()<1e-8){
  bend.set(0,0,1).addScaledVector(ray,-ray.z)
  if(bend.lengthSq()<1e-8)bend.set(1,0,0).addScaledVector(ray,-ray.x)
 }
 bend.normalize()
 const joint=a.clone().addScaledVector(ray,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)))
 aim(upper,b.clone().sub(a),joint.clone().sub(a))
 const now=lower.getWorldPosition(vec()),tip=end.getWorldPosition(vec())
 aim(lower,tip.sub(now),goal.clone().sub(now))
 const actual=end.getWorldPosition(vec())
 return {reachable:Math.abs(requested-d)<.0001,error:actual.distanceTo(target),actual}
}
export function legContact(root,leg,target){
 const yaw=target.yaw,forward=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw))
 const goal=new T.Vector3(target.x,leg.restHeight+target.lift,target.z)
 const solve=solveTwoBone(leg.upper,leg.lower,leg.end,goal,forward)
 // Keep a planted sandal level in world space even while the shin bends.
 const rotation=quat().setFromAxisAngle(new T.Vector3(0,1,0),yaw).multiply(leg.restRotation)
 setWorldRotation(leg.end,rotation)
 return {...solve,planted:target.planted,target:goal}
}
