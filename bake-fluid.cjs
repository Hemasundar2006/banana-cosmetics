// Offline particle simulation. Artboard units, +Y up. Fixed timesteps.
// Double-density relaxation with short-range repulsion, cohesion and XSPH viscosity.
const fs=require('fs')
const particles=[],frames=[],R=103,H=516,h=34,spacing=19
const table=new Int32Array(65536)
const offsets=[]
for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)offsets.push(i+16*j+256*k)
const hash=p=>8192+Math.floor(p.x/h)+16*Math.floor(p.z/h)+256*Math.floor(p.y/h)
function walls(p){
 const r=Math.hypot(p.x,p.z)
 if(r>R-9){p.x*=(R-9)/r;p.z*=(R-9)/r}
 p.y=Math.max(9,Math.min(H-9,p.y))
}
function step(){
 table.fill(-1)
 for(const [i,p] of particles.entries()){
  p.ox=p.x;p.oy=p.y;p.oz=p.z
  p.vy-=.76
  p.x+=p.vx;p.y+=p.vy;p.z+=p.vz
  walls(p)
  const key=hash(p);p.next=table[key];table[key]=i
 }
 for(const p of particles){
  p.near.length=0
  const key=hash(p)
  let rho=0,near=0
  for(const off of offsets)for(let j=table[key+off];j>=0;j=particles[j].next){
   const q=particles[j]
   if(p===q)continue
   const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,r2=x*x+y*y+z*z
   if(r2>=h*h)continue
   const w=1-Math.sqrt(r2)/h
   rho+=w*w;near+=w*w*w
   p.near.push(q)
  }
  p.pressure=Math.max(-.6,1.65*(rho-1.8))
  p.repulsion=2.1*near
 }
 for(let iter=0;iter<2;iter++)for(const p of particles){
  for(const q of p.near){
   if(q.id<=p.id)continue
   const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,r=Math.sqrt(x*x+y*y+z*z)||.01
   const w=Math.max(0,1-r/h)
   const f=(.135*w*(p.pressure+q.pressure+w*(p.repulsion+q.repulsion))+.22*Math.max(0,spacing-r))/r
   p.x-=x*f;p.y-=y*f;p.z-=z*f
   q.x+=x*f;q.y+=y*f;q.z+=z*f
  }
  walls(p)
 }
 for(const p of particles){
  walls(p)
  p.vx=(p.x-p.ox)*.89;p.vy=(p.y-p.oy)*.89;p.vz=(p.z-p.oz)*.89
 }
 for(const p of particles)for(const q of p.near){
  if(q.id<=p.id)continue
  const f=.35/Math.max(p.near.length,q.near.length)
  const x=(p.vx-q.vx)*f,y=(p.vy-q.vy)*f,z=(p.vz-q.vz)*f
  p.vx-=x;p.vy-=y;p.vz-=z;q.vx+=x;q.vy+=y;q.vz+=z
 }
}
// Reconstruct a smoothed polar free surface for the cylindrical vessel.
function sample(){
 const heights=[]
 for(let ring=0;ring<=8;ring++)for(let i=0;i<32;i++){
  const a=i*Math.PI/16,x=ring*11*Math.sin(a),z=ring*11*Math.cos(a)
  let sum=0
  for(const p of particles){
   const d=(p.x-x)**2+(p.z-z)**2
   if(d<2500)sum+=Math.exp((p.y-d/45)/8)
  }
  heights.push(Math.round(Math.max(0,Math.min(H,8*Math.log(sum+1)))*10))
 }
 frames.push(heights)
}
let seed=129
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
sample()
for(let n=0;n<440;n++){
 const phase=n/400*Math.PI*8
 const dx=54*Math.sin(phase),dz=54*Math.cos(phase)
 let surface=0
 for(const p of particles)surface=Math.max(surface,p.y-((p.x-dx)**2+(p.z-dz)**2)/80)
 // Local inlet follows the tip of the feeding ribbon.
 if(n<400)for(let j=0;j<11;j++){
  const a=j*Math.PI*2/11+rand()*.18
  particles.push({id:particles.length,x:dx+25*Math.sin(a),z:dz+25*Math.cos(a),y:Math.min(505,Math.min(surface+12,n*1.19+15)+rand()*4),vx:1.5*Math.cos(phase),vy:-5,vz:-1.5*Math.sin(phase),near:[]})
 }
 step()
 if(n%4===3)sample()
}
console.log(frames.filter((_,i)=>i%10===0).map(f=>Math.round(f.reduce((s,x)=>s+x,0)/f.length/10)))
fs.writeFileSync('public/fluid-cache.js','window.fillFrames='+JSON.stringify(frames)+';\n')
