import manifest from '../horror/plates.json' with {type:'json'}
export function validateHorrorScene(doc,s,mode){
 if(doc.config?.horrorMode!==true){
  if(s.horror!==undefined)throw Error('Horror scene requires config.horrorMode')
  return {}
 }
 if(doc.meta?.kind!=='fiction'||mode!=='2d'||s.history||s.background||s.rig||s.map||s.steps)throw Error('Cinematic horror plates require original fiction and 2d mode')
 const h=s.horror
 if(!h||!Object.hasOwn(manifest.plates,h.plate))throw Error('Unknown horror plate: '+h?.plate)
 if(h.camera!==undefined&&!['push','pan','still','pull'].includes(h.camera))throw Error('Invalid horror camera')
 if(h.blackout!==undefined&&(!Number.isFinite(h.blackout)||h.blackout<0||h.blackout>3))throw Error('Invalid horror blackout')
 if(h.title!==undefined&&typeof h.title!=='boolean')throw Error('Invalid horror title')
 return {horror:{...h,...manifest.plates[h.plate],camera:h.camera??'push'}}
}
