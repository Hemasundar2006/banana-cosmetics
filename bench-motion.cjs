const {chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:process.argv[2]?{width:390,height:844}:{width:1280,height:720},deviceScaleFactor:process.argv[2]?3:1})
 page.on('pageerror',e=>console.error(e))
 await page.goto(require('url').pathToFileURL(process.cwd()+'/Banana Preview.html').href)
 console.log(await page.evaluate(async()=>{
  const frames=[]
  let before=0
  for(let j=0;j<140;j++){
   const now=await new Promise(requestAnimationFrame)
   if(j>10)frames.push(now-before)
   before=now
   scrollTo(0,span*(1+5*j/139)/6)
  }
  frames.sort((a,b)=>a-b)
  return [canvas.dataset.engine,frames[64],frames[122],frames.at(-1)]
 }))
}finally{await browser.close()}
})()
