import fs from 'node:fs'
import {createHash} from 'node:crypto'
import manifest from '../horror/plates.json' with {type:'json'}
export function horrorImage(s){
 const plate=manifest.plates[s.horror.plate]
 const file=manifest.files[plate.file]
 if(!file||!/^horror\/[a-z0-9-]+\.jpg$/.test(file.path))throw Error('Invalid horror asset')
 const bytes=fs.readFileSync(file.path)
 if(createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw Error('Horror plate integrity mismatch')
 return 'data:image/jpeg;base64,'+bytes.toString('base64')
}
