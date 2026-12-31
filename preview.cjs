const fs=require('fs')
const read=file=>fs.readFileSync('public/'+file,'utf8')
let html=read('index.html').replace(/<script src=([\w.-]+)><\/script>/g,(_,file)=>'<script>'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>')
for(const file of fs.readdirSync('public')){
 if(!html.includes(file)||!file.match(/\.(png|jpg)$/))continue
 const uri='data:image/'+(file.endsWith('png')?'png':'jpeg')+';base64,'+fs.readFileSync('public/'+file).toString('base64')
 html=html.replaceAll(file,()=>uri)
}
fs.writeFileSync('Banana Preview.html',html)
