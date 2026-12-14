import fs from 'node:fs'
import {build} from 'esbuild'
import {join} from 'node:path'
const keys=['Artisan','Mason','Surveyor']
const full=keys.map(k=>fs.readFileSync(join(process.argv[2],k+'.glb')).toString('base64'))
const lite=keys.map(k=>fs.readFileSync(k+'-VR.glb').toString('base64'))
let code=(await build({nodePaths:process.env.NODE_PATH?.split(':'),entryPoints:['Studio/viewer.js'],bundle:true,minify:true,write:false,legalComments:'inline'})).outputFiles[0].text
let html=fs.readFileSync('Studio/template.html','utf8')
fs.writeFileSync('Guild.html',html.replace('/*assets*/',()=>"window.assets="+JSON.stringify({full,lite})+";\n"+code.replace(/<\/script/gi,'<\\/script')))
