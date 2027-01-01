import fs from 'node:fs'
import {speechSignature} from '../unified/voice-cache.mjs'
const file=process.argv[2]
if(!/^(inbox|examples|stories)\/[a-zA-Z0-9_-]+\.json$/.test(file)||fs.lstatSync(file).isSymbolicLink())throw Error('Invalid story path')
console.log(speechSignature(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),process.env.VOICE_OVERRIDE||'original'))
