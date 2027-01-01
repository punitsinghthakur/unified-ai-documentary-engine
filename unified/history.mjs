import fs from 'node:fs'
import {createHash} from 'node:crypto'
import sets from '../historical/sets.json' with {type:'json'}
import people from '../historical/characters.json' with {type:'json'}
import maps from '../historical/maps.json' with {type:'json'}
import plates from '../historical/backgrounds.json' with {type:'json'}
import archives from '../historical/archive.json' with {type:'json'}
import dictionary from '../historical/pronunciation.json' with {type:'json'}

export function historicalScene(doc,s,mode){
 const h=s.history
 if(!h||!Object.hasOwn(sets,h.set))throw Error('Unknown historical set')
 if(!Number.isInteger(h.year)||h.year<sets[h.set].from||h.year>1945)throw Error('Year outside set range')
 if(doc.meta?.kind!=='documentary'||!Number.isInteger(h.source)||!doc.meta.sources[h.source])throw Error('Missing historical source')
 if(h.set==='portrait1938'&&(h.year!==1938||h.plate||s.background||doc.meta.sources[h.source].url!=='https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_183-H1216-0500-002,_Adolf_Hitler.jpg'))throw Error('Invalid archive still')
 if(h.archive!==undefined){
  const a=Object.hasOwn(archives,h.archive)&&archives[h.archive]
  if(!a||a.set!==h.set||!a.years.includes(h.year)||mode!=='2d'||h.plate||s.background||h.residents?.length||s.actors?.length||s.map||s.prop||s.steps||s.speech?.some(l=>l.speaker)||s.narration?.lines?.some(l=>l.speaker))throw Error('Invalid archive scene: requires a matching date/set, strict 2d and no synthetic overlays')
 }
 if(h.set==='election1932'&&(h.year!==1932||mode!=='2d'||h.plate||s.background||h.archive))throw Error('Election chart requires sourced 1932 data in 2d')
 if(h.set==='atlas'&&!Object.hasOwn(maps,h.year))throw Error('No border snapshot for year')
 const spatial=['government','chamber','memory','street','ruins']
 if(mode!=='2d'&&!spatial.includes(h.set))throw Error('This historical plate requires 2d')
 if(h.plate&&(!plates.includes(h.plate)||mode==='3d'||!h.plate.endsWith(String(h.year))))throw Error('Incorrect historical plate')
 if(h.residents?.length&&(!['street','ruins'].includes(h.set)||mode==='3d'))throw Error('Civilian overlay needs a street in 2d or hybrid')
 for(const name of h.residents??[]){
  if(!Object.hasOwn(people,name)||h.year-people[name].born<5)throw Error('Civilian outside age range')
 }
 return {...s,pronunciation:{...dictionary,...s.pronunciation}}
}

export function borders(year){
 const bytes=fs.readFileSync('models/maps/'+year+'.geojson')
 if(createHash('sha256').update(bytes).digest('hex')!==maps[year])throw Error('Map hash mismatch')
 const regions=[]
 for(const f of JSON.parse(bytes).features){
  const g=f.geometry
  if(!g)continue
  for(const poly of g.type==='MultiPolygon'?g.coordinates:[g.coordinates]){
   const ring=poly[0]
   if(ring.some(([x,y])=>x>=-8&&x<=36&&y>35&&y<65))
    regions.push({name:f.properties.NAME,ring})
  }
 }
 return regions
}

export function approvedPlate(id){
 if(!fs.existsSync('approved'))return
 const req=JSON.parse(fs.readFileSync('requests/'+id+'.json'))
 for(const file of fs.readdirSync('approved',{withFileTypes:true}).filter(d=>d.isFile()&&/^[0-9a-f]{64}\.json$/.test(d.name))){
  const meta=JSON.parse(fs.readFileSync('approved/'+file.name))
  if(meta.request.prompt!==req.prompt||meta.request.seed!==req.seed||meta.request.orientation!==req.orientation)continue
  const png=fs.readFileSync('approved/'+file.name.replace('.json','.png'))
  if(createHash('sha256').update(png).digest('hex')!==meta.sha256)throw Error('Historical plate hash mismatch')
  return 'data:image/png;base64,'+png.toString('base64')
 }
}

// Only reviewed and hash-pinned archive files can be rendered. Never fall back to AI.
export function archivePhoto(id){
 if(!Object.hasOwn(archives,id))throw Error('Unknown archive photograph')
 const meta=archives[id]
 const bytes=fs.readFileSync('models/archive/'+id+'.jpg')
 if(bytes.length!==meta.bytes||createHash('sha256').update(bytes).digest('hex')!==meta.sha256)throw Error('Archive photograph hash mismatch: '+id)
 return {meta,bg:'data:image/jpeg;base64,'+bytes.toString('base64')}
}
