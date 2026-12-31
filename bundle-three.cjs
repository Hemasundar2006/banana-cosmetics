// Build a classic script as file:// previews cannot import local ES modules.
const fs=require('fs')
const read=f=>fs.readFileSync('public/three.'+f+'.js','utf8')
const core=read('core').replace(/^export \{(.*)\};/m,'return {$1};')
const mod=read('module').replace(/^import \{(.*)\} from .*$/m,'const {$1}=core;').replace(/^export .*$/gm,'')
fs.writeFileSync('public/three-local.js','window.BananaThree=(()=>{const core=(()=>{'+core+'})();\n'+mod+'\nreturn {...core,WebGLRenderer}})()')
