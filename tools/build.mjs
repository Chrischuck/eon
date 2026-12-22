import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {execFileSync} from 'node:child_process'
execFileSync('node_modules/.bin/asc',['tools/core.ts','--runtime','stub','-O3','-o','assets/core.wasm'])
const b=name=>read('assets/'+name).toString('base64')
write('bundle.js','const wasm=Uint8Array.from(atob("'+b('core.wasm')+'"),c=>c.charCodeAt(0)), textures='+JSON.stringify(['blue-marble.jpg','cloud.png'].map(f=>'data:image/'+(f.endsWith('jpg')?'jpeg':'png')+';base64,'+b(f)))+';')
