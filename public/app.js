const $=s=>document.querySelector(s)
const shots=[
 ['hero-ancient-spiral.png','Banana Cosmetics · Kolkata','Spiral','Moisturizer','Two colours, one silky gel cream. The scent of ripe banana in every swirl.',.65],
 ['scene-02-ancient-formula.png','The ancient ritual','A royal','beauty secret.','Our story begins with tales of queens who used ripe banana pulp as a face mask.',.69],
 ['gold-backdrop.png','The secret formula','Two colours.','One formula.','The soft texture and scent of ripe banana inspired our swirl of yellow and white.',.63],
 ['empty.png','The pour','Turn by','turn.','Follow the two ribbons as they wind into the bottle.',.667],
 ['scene-04-product-reveal.png','The spiral','A ritual,','bottled.','The clear bottle lets you see every turn of the spiral.',.667],
 ['press.png','The pump','One gentle','press.','Tap the pump or keep scrolling to see both colours flow together.',.63],
 ['palm.png','On skin','Soft to','the touch.','A silky swirl with the scent of ripe banana.',.74]
]
const canvas=$('canvas'),ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const images=shots.map(([src])=>{let im=new Image();im.onload=request;im.src=src;return im})
// All compositing coordinates refer to the original campaign artboard.
const W=1672,H=941
function imageAt(i,y=0){ctx.drawImage(images[i],0,y,W,H)}
// Render a continuous glossy column. The colour seam follows a helix
// around the column, and its two ends round off independently.
function stream(x,start,end,width,phase,drift,contact,detach){
 const length=end-start
 if(length<1||width<.1)return
 const r=Math.min(width,length*.49)
 const n=Math.max(24,Math.ceil(length/5))
 const left=[],right=[],seam=[]
 for(let j=0;j<=n;j++){
  const u=j/n,y=u*length
  const neck=smooth((u-.65)/.35)
  const cx=x+drift*neck+Math.sin(u*4+phase*.35)*u*(1-u)*r*.29
  const tip=clamp((length-y)/(r*(1+.7*contact))),head=clamp(y/r)
  const radius=r*(1-.21*u+.21*Math.exp(-u*14)+(.33+contact*.58)*neck**5)
    *Math.sqrt(tip*(2-tip))*(detach?Math.sqrt(head*(2-head)):1)
  const split=.83*Math.sin(phase-y/79)
  left.push([cx-radius,start+y]);right.push([cx+radius,start+y])
  seam.push([cx+radius*split,start+y])
 }
 function band(a,b,colour){
  ctx.beginPath();for(const v of a)ctx.lineTo(...v)
  for(let i=b.length-1;i>=0;i--)ctx.lineTo(...b[i])
  ctx.closePath();ctx.fillStyle=colour;ctx.fill()
 }
 band(left,right,'#ffca20')
 band(left,seam,'#fff6e4')
 // Modulate the specular response across the curved surface.
 const edge=f=>left.map(([v,y],j)=>[v+(right[j][0]-v)*f,y])
 // Overlapping translucent contours keep the highlights soft at any zoom.
 for(let k=1;k<=10;k++){
  const u=k/10
  band(left,edge(.22*u*u),'#8a39000e')
  band(edge(1-.44*u*u),right,'#9438000c')
  band(edge(.24-.15*u*u),edge(.24+.15*u*u),'#fffef321')
 }
 band(edge(.94),edge(.97),'#ffefb372')
}
// A single vertical set. The bowl is on the upper ledge, the glass
// on the lower one. Only the camera moves between them.
const shelf=1530
let backdrop
function setPainting(){
 if(backdrop)return backdrop
 const b=document.createElement('canvas')
 b.width=W;b.height=shelf+H
 const c=b.getContext('2d')
 const dark=c.createLinearGradient(0,956,0,shelf)
 dark.addColorStop(0,'#130a03');dark.addColorStop(.54,'#ad5900');dark.addColorStop(1,'#130903')
 c.fillStyle=dark;c.fillRect(0,0,W,b.height)
 const light=c.createRadialGradient(1090,1270,20,1090,1240,461)
 light.addColorStop(0,'#9d57088c');light.addColorStop(1,'#69350000')
 
 // Extend the upper stone lip into shadow instead of exposing an image edge.
 c.drawImage(images[1],0,0,W,H)
 const edge=c.createLinearGradient(0,822,0,955)
 edge.addColorStop(0,'#130a0300');edge.addColorStop(.96,'#130a03');edge.addColorStop(1,'#130a03')
 c.fillStyle=edge;c.fillRect(0,822,W,134)
 c.drawImage(images[3],0,shelf,W,H)
 const rim=c.createLinearGradient(0,shelf,0,shelf+173)
 rim.addColorStop(0,'#130903');rim.addColorStop(1,'#13090300')
 c.fillStyle=rim;c.fillRect(0,shelf,W,174)
 // The same shaft of amber light spans both edges of the set.
 c.fillStyle=light;c.fillRect(0,650,W,1240)
 for(let i=1;i<220;i++){
  const x=840+Math.sin(i*381)*630,y=960+(i*137%563)
  c.fillStyle='rgba(255,204,108,'+(.12+.28*Math.sin(i)**2)+')'
  c.beginPath();c.arc(x,y,.4+1.4*Math.sin(i*37)**6,0,7);c.fill()
 }
 // Light the set once, before adding the moving cream, pump and hand.
 c.globalCompositeOperation='screen'
 const wash=c.createLinearGradient(0,0,W,0)
 for(const [at,color] of [[0,'#ffc448'],[.27,'#ffdc87'],[.42,'#f6ac31'],[.62,'#a34e04'],[.81,'#c8800e'],[1,'#f5aa2a']])wash.addColorStop(at,color)
 c.fillStyle=wash;c.fillRect(0,0,W,b.height)
 c.globalCompositeOperation='source-over'
 // Feather the original stone, fruit and brass back into the lit scene.
 const ritual=document.createElement('canvas')
 ritual.width=W;ritual.height=H
 const rc=ritual.getContext('2d')
 rc.drawImage(images[1],0,0,W,H)
 rc.globalCompositeOperation='destination-in'
 const mask=rc.createRadialGradient(1210,550,150,1210,550,600)
 mask.addColorStop(0,'#000d');mask.addColorStop(.74,'#0008');mask.addColorStop(1,'#0000')
 rc.fillStyle=mask;rc.fillRect(0,0,W,H)
 rc.fillStyle=edge;rc.globalCompositeOperation='destination-out';rc.fillRect(0,822,W,134)
 c.drawImage(ritual,0,0)
 const beam=c.createLinearGradient(0,0,530,0)
 beam.addColorStop(0,'#f7bd51');beam.addColorStop(1,'#f7bd5100')
 c.fillStyle=beam;c.fillRect(0,0,530,b.height)
 backdrop=b;return b
}
const guide=document.createElementNS('http://www.w3.org/2000/svg','path')
guide.setAttribute('d','M1080 586 C1084 502 949 480 917 586 C880 710 1136 749 1119 900 C1105 1030 904 1000 919 1165 C932 1310 1226 1285 1163 1450 C1116 1570 1116 1600 1116 1795')
const arc=guide.getTotalLength()
const line=Array.from({length:501},(_,i)=>guide.getPointAtLength(i*arc/500))
function point(d){
 if(d>=arc)return {x:1116,y:1795+d-arc}
 const i=clamp(d/arc)*500,j=Math.min(499,Math.floor(i)),a=line[j],b=line[j+1]
 return {x:a.x+(b.x-a.x)*(i-j),y:a.y+(b.y-a.y)*(i-j)}
}
// Continuous swept cross section. A rotating two-tone boundary and long
// softbox reflections share the normals of the same curved spine.
function silk(from,to,t,dx,contact){
 const len=to-from
 if(len<.5)return
 const n=Math.max(16,Math.ceil(len/4))
 const spine=[],part=[]
 for(let j=0;j<=n;j++){
  const d=from+len*j/n,p=point(d),a=point(d-2),b=point(d+2)
  const l=Math.hypot(b.x-a.x,b.y-a.y)||1
  const v=smooth((d-arc)/Math.max(45,to-arc))
  const taper=clamp((to-d)/34),base=clamp((d-from)/45)
  const r=(31+11*Math.sin(d*.009)**2-12*smooth((d-arc+390)/356))*
   Math.sqrt(taper*(2-taper))*(from?Math.sqrt(base*(2-base)):1)*
   (1+.53*contact*v**5+.45*Math.exp(-d/36))
  const spin=(d-to)*.012+t*3
  const nx=(b.y-a.y)/l,ny=(a.x-b.x)/l
  spine.push([p.x+dx*v,p.y,nx*r,ny*r])
  part.push(-1+(1+.83*Math.sin(spin))*smooth((d+15)/255))
 }
 const contour=f=>spine.map(([x,y,nx,ny],j)=>{
  const k=typeof f==='number'?f:f[j]
  return [x+nx*k,y+ny*k]
 })
 function paint(a,b,color){
  ctx.beginPath()
  for(let j=0;j<=n;j++)ctx.lineTo(a[j][0],a[j][1])
  for(let j=n;j>=0;j--)ctx.lineTo(b[j][0],b[j][1])
  ctx.closePath();ctx.fillStyle=color;ctx.fill()
 }
 const left=contour(-1),right=contour(1)
 paint(left,right,'#ffbf06')
 paint(left,contour(part),'#fff8ef')
 for(let i=1;i<=14;i++){
  const q=(i/14)**2
  paint(left,contour(-1+.39*q),'#9344000e')
  paint(contour(1-1.16*q),right,'#8933000e')
  paint(contour(-.5-.31*q),contour(-.5+.51*q),'#fff6c913')
 }
 paint(contour(-.58),contour(-.51),'#ffffff95')
 paint(contour(.87),contour(.94),'#fff4bb85')
}
function journey(t,w,h,mobile){
 const s=(a,b)=>smooth((t-a)/(b-a))
 const arrive=arc+511
 const head=arrive*s(1.06,2.93)
 // The lens tracks the average tangent rather than snapping around each bend.
 const tip=point(head)
 const range=128*Math.sin(Math.PI*head/arrive)
 for(const k of [-1,-.5,.5,1]){
  const p=point(Math.max(0,head+range*k))
  tip.x+=p.x;tip.y+=p.y
 }
 tip.x/=5;tip.y/=5
 const f=s(2.93,3.7),land=s(2.925,3.04),tail=s(3.39,3.7)
 const upper=738-449*f
 const phase=f*8*Math.PI
 const dx=68*Math.sin(phase)*land*(1-s(3.58,3.7))
 const surface=upper+dx*.27
 // Match opening() exactly at t=1, then follow the liquid with a
 // small look-ahead. Ease out to show the entire bottle as it fills.
 const follow=s(1,1.63),wide=s(2.32,3.14)
 const z=1/.89+((mobile?.66:.88)*s(1,1.83))*(1-wide)-(1/.89-1)*wide
 const close=s(4,4.95)
 const scale=Math.max(w/W,h/H)*z*(1+close*((mobile?2.26:2.82)-1))
 const ax=1150+(tip.x-1150)*follow*(1-wide)-34*wide
 const ay=590+(tip.y-590)*follow*(1-wide)+(shelf+H*.5-590)*wide
 const target=mobile?.5:1150/W
 const wideLeft=Math.min(0,Math.max(w-W*scale,w*target-ax*scale))
 const left=wideLeft+close*((mobile?.73:.765)*w-1116*scale-wideLeft)
 const top=Math.min(0,Math.max(h-(shelf+H)*scale,h*(.63-.17*follow)-ay*scale))
 const finalTop=-shelf*scale+(h-H*scale)*.08*(1-close)+close*(h*.235-46*scale)
 ctx.save()
 // Ease the same lens down to the palm while the actuator returns.
 const look=s(5.34,6)
 if(look){
  const px=left+(1116-404*.38)*scale,py=finalTop+(shelf+239-48*.38)*scale
  const zoom=1+look*(mobile?.35:.47)
  ctx.translate(px+look*((mobile?.5:.64)*w-px),py+look*(h*.54-py))
  ctx.scale(zoom,zoom);ctx.translate(-px,-py)
 }
 ctx.translate(left,top+(finalTop-top)*wide);ctx.scale(scale,scale)
 ctx.drawImage(setPainting(),0,0)
 let volumetric=false
 if(head>0){
  const pool=45*s(1.05,1.24)*(1-tail)
  const gold=ctx.createRadialGradient(1080,586,0,1080,586,pool*1.8+.1)
  gold.addColorStop(0,'#ffca26');gold.addColorStop(.56,'#ffd03dbb');gold.addColorStop(1,'#ffcc3400')
  ctx.fillStyle=gold;ctx.fillRect(985,493,190,190)
  volumetric=fluid?.("pour",t,head,tail*(arc+60))
  if(!volumetric)silk(tail*(arc+60),Math.min(head,arc+surface-265+20),t,dx,land)
 }
 ctx.translate(0,shelf)
 if(land&&!volumetric){
  // Lay each turn from side to side around the glass. The moving
  // deposition point and the trailing ribbon share the same phase.
  ctx.save()
  ctx.beginPath();ctx.roundRect(1012,259,208,518,34);ctx.clip()
  ctx.beginPath()
  const radius=104*Math.sqrt(land)
  for(let k=-52;k<=52;k++){
   const x=radius*k/52
   const crown=Math.sqrt(Math.max(0,1-(k/52)**2))
   const wrap=clamp((x-dx)/105)
   const y=upper+32*(1-land)+26*(x/104)-22*crown+13*Math.cos(phase)*wrap-13*Math.exp(-(((x-dx)/35)**2))
   ctx.lineTo(1116+x,y)
  }
  ctx.lineTo(1116+radius,786);ctx.lineTo(1116-radius,786);ctx.closePath()
  ctx.clip();imageAt(4)
  const shine=ctx.createLinearGradient(0,upper-34,0,upper+12)
  shine.addColorStop(0,'#fff7d591');shine.addColorStop(1,'#ffeaaf00')
  ctx.fillStyle=shine;ctx.fillRect(1000,upper-60,240,85)
  ctx.restore()
  // A soft meniscus joins the moving strand to the uppermost coil.
  ctx.save()
  ctx.translate(1116+dx,surface-23)
  ctx.rotate(.23);ctx.scale(1,.47)
  const meniscus=ctx.createRadialGradient(-6,-2,0,0,0,38)
  meniscus.addColorStop(0,'#fff7ce')
  meniscus.addColorStop(.58,'#ffe99797')
  meniscus.addColorStop(1,'#ffcd4900')
  ctx.globalAlpha*=land*(1-s(3.61,3.7))
  ctx.fillStyle=meniscus;ctx.fillRect(-42,-42,84,84)
  ctx.restore()
 }
 // Carry the front glass reflections over the falling cream.
 ctx.save();ctx.globalAlpha*=.51
 for(const y of [210,220,257])ctx.drawImage(images[3],1050,y,130,5,1050,y,130,5)
 ctx.restore()
 const cap=smooth((t-3.67)/.28)
 if(!volumetric&&cap){
  ctx.save();ctx.beginPath();ctx.rect(992,242,250,580);ctx.clip()
  ctx.globalAlpha*=cap;imageAt(4);ctx.restore()
 }
 if(cap&&images[5].naturalWidth){
  // A single assembly stays registered to the same glass neck, even
  // during the push-in. The second photo contributes only moving parts.
  ctx.save()
  ctx.translate(1116,239-271*(1-cap));ctx.scale(.38,.38);ctx.translate(-1262,-686)
  pump(t)
  ctx.restore()
 }
 ctx.restore()
}
// The bottle and its ledge are a foreground plane. Move the lens
// past them while the bowl stays anchored to the rear plane.
const ledge=new Path2D('M919 82 Q1012 25 1123 35 Q1146 36 1144 48 L1144 76 L1119 80 L1119 108 L1125 112 L1125 137 L1140 142 L1140 218 Q1200 222 1201 242 L1204 774 Q1203 798 1160 799 L1160 806 L1203 809 L1203 865 L974 865 L974 809 L1020 803 Q973 801 973 777 L973 242 Q974 222 1030 218 L1030 142 L1045 136 L1045 112 L1050 108 L1050 82 Q986 83 928 103 Z M541 945 L572 812 Q577 772 974 748 L1203 741 Q1450 736 1573 773 L1635 946Z')
function goldenLight(p){
 if(p>=.86)return
 ctx.save()
 ctx.globalAlpha=1-smooth((p-.16)/.7)
 const zoom=1+.18*p
 ctx.translate(1087,450);ctx.scale(zoom,zoom);ctx.translate(-1087,-450)
 if(images[2].naturalWidth)imageAt(2)
 else{ctx.fillStyle='#f9d585';ctx.fillRect(0,0,W,H)}
 // Two highlights track the pump as the camera moves past the bottle.
 const x=1087-620*p,y=448+80*p
 ctx.translate(x,y)
 for(const r of [330,340]){
  ctx.rotate(p*.65)
  const sheen=ctx.createLinearGradient(-r,-r,r,r)
  sheen.addColorStop(0,'#fff2');sheen.addColorStop(.27,'#fffde8')
  sheen.addColorStop(.6,'#b874151a');sheen.addColorStop(1,'#fffad3')
  ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI)
  ctx.strokeStyle=sheen;ctx.lineWidth=r===330?2:1;ctx.stroke()
  const a=r===330?3.72:5.68
  ctx.save();ctx.translate(r*Math.cos(a),r*Math.sin(a))
  const glow=ctx.createRadialGradient(0,0,0,0,0,45)
  glow.addColorStop(0,'#fff');glow.addColorStop(1,'#fff2a500')
  ctx.fillStyle=glow;ctx.fillRect(-45,-45,90,90)
  ctx.fillStyle='#fff';ctx.fill(new Path2D('M0 -26 Q1 0 18 0 Q1 1 0 26 Q-1 1 -18 0 Q-1 0 0 -26'))
  ctx.restore()
 }
 ctx.restore()
}
function opening(t){
 const p=smooth((t-.04)/.9)
 // Perspective projection of two planes at different distances.
 const lens=1/(1-.33*p),rear=1/(1-.11*p)
 ctx.save()
 ctx.translate(1150,590);ctx.scale(rear,rear);ctx.translate(-1150+410*(1-p),-590)
 const shade=ctx.createLinearGradient(-520,0,0,0)
  shade.addColorStop(0,'#ffda77');shade.addColorStop(1,'#f7bd51')
  ctx.fillStyle=shade;ctx.fillRect(-550,0,552,H)
 if(p>.16&&images[1].naturalWidth&&images[3].naturalWidth)ctx.drawImage(setPainting(),0,0,W,H,0,0,W,H)
 else if(p>.16&&images[1].naturalWidth)imageAt(1)
 ctx.restore()
 goldenLight(p)
 if(p<.96){
  ctx.save();ctx.translate(1087-1240*p*lens,801+180*p)
  ctx.scale(lens,lens);ctx.translate(-1087,-801)
  ctx.clip(ledge);imageAt(0);ctx.restore()
 }
}
const collar=new Path2D('M1225 290H1300V431Q1369 432 1369 444V486Q1418 488 1417 500V681Q1260 694 1104 681V500Q1106 485 1154 485V445Q1155 432 1225 431Z')
const actuator=new Path2D('M828 248Q827 241 844 235Q1007 163 1210 181L1370 189Q1400 189 1399 207V248Q1399 261 1312 262V298Q1265 304 1214 298V271Q1045 234 896 280V296Q871 306 841 298L839 271Z')
const finger=new Path2D('M1167 123Q1160 113 1178 109Q1220 93 1271 89L1558 5H1672V149Q1625 149 1587 153L1390 183Q1377 190 1360 188L1194 182Q1170 180 1163 153Q1158 134 1167 123Z')
function piece(path){
 ctx.save();ctx.clip(path);imageAt(5);ctx.restore()
}
// Relax the footprint more along the palm than across it. Keep volume
// constant as the peak subsides by scaling height inversely with area.
function palmSpread(t){
 const u=clamp((t-5.34)/.66)
 return 1-(1-u)**2*(1+2*u)
}
function pump(t){
 const push=smooth((t-5)/.42),release=smooth((t-5.55)/.25),dy=105*(push-release)
 piece(collar)
 ctx.save();ctx.translate(0,dy);piece(actuator)
 const approach=1-smooth((t-4.45)/.51)
 if(approach<1){
  ctx.translate(200*approach,-530*approach)
  piece(finger)
  // Continue the cropped right edge beyond the camera frustum.
  ctx.drawImage(images[5],1620,0,52,149,1671,0,850,149)
 }
 if(t>=4.91&&t<=5.03){
 const m=ctx.getTransform()
 hot.style.left=(m.a*1080+m.e)*canvas.clientWidth/canvas.width+'px'
 hot.style.top=canvas.offsetTop+(m.d*220+m.f)*canvas.clientHeight/canvas.height+'px'
 }
 ctx.restore()
 if(t<4.85)return
 const enter=smooth((t-4.85)/.39)
 const y=673+460*(1-enter),x=858+275*(1-enter)
 const palm=images[6]
 if(palm.naturalWidth){
  ctx.drawImage(palm,x-544,y-304,1392,586)
  ctx.drawImage(palm,palm.naturalWidth-2,0,2,palm.naturalHeight,x+847,y-304,1000,586)
 }
 if(t<=5)return
 const dose=fluid?.dose(t)??smooth((t-5.31)/.4)
 const spread=palmSpread(t),width=Math.cbrt(dose)*(1+.32*spread),depth=1+.16*spread
 if(dose){
  ctx.save();ctx.translate(x+2,y+1);ctx.scale(width,Math.cbrt(dose)*depth*.23)
  const shadow=ctx.createRadialGradient(0,0,2,0,0,106)
  shadow.addColorStop(0,'#542008e0');shadow.addColorStop(.43,'#74300699');shadow.addColorStop(.64,'#75350628');shadow.addColorStop(1,'#64200400')
  ctx.fillStyle=shadow;ctx.fillRect(-107,-107,214,214);ctx.restore()
 }
 if(fluid?.('pump',t))return
 ctx.save();ctx.beginPath();ctx.rect(0,0,1700,y-46*dose);ctx.clip()
 const start=299+dy,fall=smooth((t-5.5)/.27)
 stream(867,start+fall*720,start+538*clamp((t-5.07)/.49)**1.48+fall*192,22*(1-.5*fall),t*11,-21,0,fall>0)
 ctx.restore()
 if(dose){ctx.save();ctx.translate(x,y);ctx.scale(width,Math.cbrt(dose)/((1+.38*spread)*depth));for(let i=0;i<4;i++){
 const g=ctx.createLinearGradient(0,-34-i*20,0,2-i*20);g.addColorStop(0,"#fffef4");g.addColorStop(.4,i%2?"#fff4da":"#ffd032");g.addColorStop(1,i%2?"#dcaa6d":"#c07b12");ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-14-i*20,78-i*17,19,-.085,0,7);ctx.fill()}ctx.restore()}
}
let fluid
try{fluid=makeCream(window.BananaThree)}catch(e){console.warn('Using canvas fallback',e)}
canvas.dataset.engine=fluid?'three':'canvas'
const stops=[0,1,2,3.26,4,5,6]
let current=-1,time=0,goal=0,span=1,raf=0,last=0
function draw(t){
 const w=canvas.clientWidth,h=canvas.clientHeight
 const mobile=w/h<1.3
 const idx=stops.findIndex((s,i)=>i===6||t<[.53,1.55,2.47,3.85,4.58,5.76][i])
 const intro=images[0].naturalWidth&&(images[1].naturalWidth||t<.24)
 const ready=intro&&images[1].naturalWidth&&images[3].naturalWidth&&images[4].naturalWidth
 if(t>=1&&ready){
  ctx.save();ctx.scale(canvas.width/w,canvas.height/h);journey(t,w,h,mobile);ctx.restore()
 }else{
  const i=intro?1:0
  if(!images[i].naturalWidth)return
  const focus=i===1?.65+(1150/W-.65)*smooth(t):shots[i][5]
  const scale=Math.max(h/H,w/W)
  const left=Math.min(0,Math.max(w-W*scale,(mobile?.5:focus)*w-focus*W*scale))
  const top=Math.min(0,Math.max(h-H*scale,(h-H*scale)*(i===1?.63:.38)))
  ctx.save();ctx.scale(canvas.width/w,canvas.height/h);ctx.translate(left,top);ctx.scale(scale,scale)
  if(i===1)opening(t)
  else imageAt(i)
  ctx.restore()
 }
 const seal=$('.seal')
 seal.style.opacity=1-smooth(t/.28)
 seal.style.transform='rotate('+(10-80*Math.min(t,.3))+'deg)'
 const hide=mobile||motion.matches?0:smooth((t-.28)/.1)-smooth((t-.57)/.09)
 $('.copy').style.opacity=1-hide
 $('.copy').inert=hide>.9
 if(current!==idx){
  current=idx
  const [,k,a,b,d]=shots[idx]
  label.textContent=k;$('h1').innerHTML=a+'<br><em>'+b+'</em>';detail.textContent=d
  count.textContent='0'+(idx+1)
  shop.textContent=['Add to bag','Discover the formula','Watch the pour','See the bottle','Try the pump','Press the pump','Shop collection'][idx]
  more.hidden=idx!==0
  prev.disabled=!idx
 }
 hot.hidden=t<4.91||t>5.03
 $('.track i').style.transform='scaleX('+(.03+.97*t/6)+')'
}

function request(){if(!raf)raf=requestAnimationFrame(frame)}
function frame(now){
 raf=0
 if(!productPage.hidden)return
 const dt=Math.min(60,now-last);last=now
 const target=goal
 time+=(target-time)*(1-Math.exp(-dt/92))
 if(motion.matches||Math.abs(target-time)<.001)time=target
 else request()
 draw(motion.matches?Math.round(time):time)
}
function sync(){
 if(!productPage.hidden)return
 $('header').classList.toggle('dark',$('#next').getBoundingClientRect().top<80)
 const nextGoal=6*clamp(scrollY/span)
 if(nextGoal!==goal){goal=nextGoal;request()}}
function size(){
 if(!productPage.hidden)return
 const ratio=Math.min(innerWidth<760?1.35:1.6,devicePixelRatio)
 canvas.width=canvas.clientWidth*ratio;canvas.height=canvas.clientHeight*ratio
 span=($('main').offsetHeight-$('.stage').offsetHeight)*.96
 sync();time=goal;request()
}
let playback
function cancelPlayback(){cancelAnimationFrame(playback)}
for(const event of ['wheel','touchstart','keydown','pointerdown'])addEventListener(event,cancelPlayback,{passive:true})
function travel(t){
 if(!productPage.hidden){
  history.pushState(null,'',t>6?'#next':'#top')
  routeProduct()
 }
 cancelPlayback()
 if(!motion.matches && ((t===5&&time>=3.85)||(t===2&&time<2)||(t===6&&time>=4.5)||(t===4&&time>=3)||(t===3.26&&time>=1.9))){
  const from=scrollY,start=performance.now(),duration=t===5?1400:t===6?2150:t===3.26?3100:2200
  function play(now){
   const f=clamp((now-start)/duration)
   scrollTo(0,from+(t*span/6-from)*smooth(f))
   if(f<1)playback=requestAnimationFrame(play)
  }
  playback=requestAnimationFrame(play)
  return
 }
 scrollTo({top:t>6?$('#next').offsetTop:t*span/6,behavior:motion.matches?'instant':'smooth'})
}
document.querySelectorAll('[data-time]').forEach(el=>el.onclick=()=>travel(+el.dataset.time))
forward.onclick=()=>travel(stops[current+1]??8)
prev.onclick=()=>travel(stops[current-1]??0)
more.onclick=()=>travel(current?8:1)
shop.onclick=()=>current===0?buy.click():forward.click()
hot.onclick=()=>travel(6)
addEventListener('resize',size)
addEventListener('scroll',sync,{passive:true})
motion.addEventListener('change',size)
size();draw(time)
// Warm the large backdrop and decoded hand while the hero is idle.
addEventListener('load',()=>{
 const warm=()=>{if(images[1].naturalWidth&&images[3].naturalWidth)setPainting()}
 if(window.requestIdleCallback)requestIdleCallback(warm)
 else setTimeout(warm,100)
 images[6].decode().catch(()=>{})
})
let q=Math.min(10,Number(localStorage.qty)||0),cfg={price:0},form=$('form'),modal=$('dialog')
function update(n){
q=Math.max(0,Math.min(10,n));refreshUnits();localStorage.qty=q;$('#bagCount').textContent=q;bag.setAttribute('aria-label','Cart, '+q+' items')
items.innerHTML=q?'<div class=row><img width=55 src=source.jpg> Spiral Moisturizer <button onclick="update(q-1)">−</button>'+q+'<button onclick="update(q+1)">+</button></div><p>'+(cfg.price?'Total ₹'+cfg.price*q:'Price pending')+'</p>':'<p>Your bag is empty.</p><button class=cta onclick="update(1)">Add Spiral Moisturizer</button>'
form.hidden=!q;form.querySelector('button').textContent=cfg.live?'Pay securely':'Preview checkout';statusText.textContent=cfg.live?'':'Demo only. Use sample details. No payment or dispatch.'}
function refreshUnits(){
 const n=Math.max(1,Math.min(10-q,Number(units.value)||1))
 units.value=n;less.disabled=n===1;plus.disabled=n>=10-q
 addUnits.textContent=q===10?'View bag':'Add to bag'+(cfg.price?' · ₹'+cfg.price*n:'')
}
less.onclick=()=>{units.value=Number(units.value)-1;refreshUnits()}
plus.onclick=()=>{units.value=Number(units.value)+1;refreshUnits()}
addUnits.onclick=()=>{update(q+Number(units.value));units.value=1;refreshUnits();bag.click()}
function routeProduct(){
 const detail=location.hash==='#spiral-moisturizer'
 if(detail===!productPage.hidden)return
 cancelPlayback()
 $('#top').hidden=$('#next').hidden=detail
 productPage.hidden=!detail
 $('header').classList.toggle('dark',detail)
 document.title=detail?'Spiral Moisturizer | Banana Cosmetics':'Banana Cosmetics — Spiral Moisturizer'
 if(detail){
  largePhoto.src=$('.product img').src
  scrollTo(0,0)
  $('.info h1').focus({preventScroll:true})
 }else{
  scrollTo(0,location.hash==='#top'?0:$('#next').offsetTop)
  size()
 }
}
addEventListener('hashchange',routeProduct)
routeProduct()
update(q);if(location.protocol!=="file:")fetch('/config').then(r=>r.json()).then(c=>{cfg=c;update(q)}).catch(()=>{})
bag.onclick=()=>modal.showModal()
buy.onclick=()=>{update(q+1);bag.click()}
form.onsubmit=async e=>{e.preventDefault();if(!cfg.live){statusText.textContent='Preview complete · '+q+' × Spiral Moisturizer. No order placed.';return}
let btn=form.querySelector('button');btn.disabled=true
try{let r=await fetch('/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),q})});let data=await r.json();if(!data.url)throw Error();location.assign(data.url)}catch{statusText.textContent='Payment unavailable. Please try again.';btn.disabled=false}}

