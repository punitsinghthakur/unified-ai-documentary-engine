// Canonical original Devgarh plan. Shared by the old and opt-in V4 renderer.
export const VILLAGE_HUTS=Object.freeze([[-3.35,2,1],[3.4,.4,.96],[-3.3,-3.35,.88],[3.4,-5,.95],[-3.1,-8,.84]].map(Object.freeze))
export const VILLAGE_LAMPS=Object.freeze([[-1.4,1.7],[1.4,-2.5],[-1.4,-6]].map(Object.freeze))
export function villageTrees(){
 return Array.from({length:18},(_,i)=>({
  x:(i%2?1:-1)*(2.8+((i*17)%6)*.59),z:-13+Math.floor(i/2)*2.55,k:.84+((i*7)%5)*.095
 }))
}
