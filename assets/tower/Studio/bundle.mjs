import fs from 'node:fs'
import {build} from 'esbuild'
let code=(await build({nodePaths:process.env.NODE_PATH?.split(':'),entryPoints:['Studio/viewer.js'],bundle:true,minify:true,write:false,legalComments:'inline'})).outputFiles[0].text
let html=fs.readFileSync('Studio/template.html','utf8')
fs.writeFileSync('Babel.html',html.replace('/*assets*/',()=>"window.inlineModel="+JSON.stringify({lite:fs.readFileSync('Babel-VR.glb').toString('base64'),full:fs.readFileSync(process.argv[2]||'detailed.glb').toString('base64')})+";\n"+code.replace(/<\/script/gi,'<\\/script')))
