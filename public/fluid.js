// Coordinates are in the same world units as the set. Render only the
// transparent area containing the fluid to keep the GPU fill rate bounded.
function makeCream(T){
 const surface=document.createElement('canvas')
 const gl=surface.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
 if(!gl)return null
 const renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:true,antialias:true})
 const compact=innerWidth<760
 renderer.setSize(compact?320:480,compact?720:1088,false)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1,0,-1,1,3000)
 camera.position.z=1200
 const material=new T.ShaderMaterial({
 side:T.DoubleSide,
 vertexShader:`attribute float dye; varying float tone;varying vec3 N;varying vec3 P;
 void main(){P=position;tone=dye;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying float tone;varying vec3 N;varying vec3 P;uniform float dispensing;
 void main(){
  vec3 n=normalize(N);if(n.z<0.)n=-n;
  vec3 view=vec3(0.,0.,1.);
  float milk=smoothstep(-.045,.045,tone);
  vec3 base=mix(vec3(1.,.735,.038),vec3(1.,.972,.925),milk);
  float key=max(0.,dot(n,normalize(vec3(-.47,.73,.64))));
  float rim=pow(1.-max(0.,n.z),2.);
  vec3 c=base*(vec3(.74,.66,.56)+.39*key+.14*n.z);
  vec3 r=reflect(-view,n);
  float strip=exp(-pow(abs((r.x+.61)*8.),2.))*smoothstep(-.1,.6,r.z);
  float bounce=pow(max(0.,dot(r,normalize(vec3(.86,.31,.41)))),42.);
  float glint=pow(max(0.,dot(r,normalize(vec3(-.46,.53,.69)))),65.);
  c+=vec3(1.,.94,.77)*(.31*rim+.44*strip+.49*bounce)+vec3(.88)*glint;
  c+=vec3(.08,.046,.014)*smoothstep(.62,.92,r.y);
  if(dispensing>0.5){
   float blend=smoothstep(-.21,.21,tone);
   vec3 cream=mix(vec3(1.,.755,.175),vec3(1.,.963,.877),blend);
   float h=P.y+673.+P.z*.24;
   float occlusion=smoothstep(0.,13.,h);
   float wrap=clamp(.47+.53*dot(n,normalize(vec3(-.55,.76,.36))),0.,1.);
   c=cream*(vec3(.54,.42,.34)+.47*wrap+.048*n.z);
   c+=vec3(.035,.058,.084)*wrap;
   float softbox=exp(-pow((abs(r.y-.76)*6.),2.))*smoothstep(-.6,.25,r.z);
   c+=vec3(.98,.93,.8)*(.14*strip+.18*softbox+.36*glint+.12*bounce+.065*rim);
   c*=mix(vec3(.68,.52,.44),vec3(1.),occlusion);
  }
  gl_FragColor=vec4(c,1.);
 }`
 ,uniforms:{dispensing:{value:0}}
 })
 function grid(rows,cols){
  const geo=new T.BufferGeometry(),index=[]
  const pos=new T.BufferAttribute(new Float32Array((rows+1)*cols*3),3)
  const tone=new T.BufferAttribute(new Float32Array((rows+1)*cols),1)
  geo.setAttribute('position',pos);geo.setAttribute('dye',tone)
  for(let i=0;i<rows;i++)for(let k=0;k<cols;k++){
   const a=i*cols+k,b=i*cols+(k+1)%cols
   index.push(a,b,b+cols,a,b+cols,a+cols)
  }
  geo.setIndex(index)
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;scene.add(mesh)
  return {mesh,pos,tone,finish(){pos.needsUpdate=tone.needsUpdate=true;geo.computeVertexNormals()}}
 }
 const segments=compact?148:242
 const jet=grid(segments,28),tank=grid(146,64)
 const tau=Math.PI*2
 const frames=window.fillFrames
 const heights=new Float32Array(288)
 let lastFill,filled
 function fill(f){
  if(lastFill===f)return filled
  lastFill=f
  const value=f*(frames.length-1),a=Math.min(frames.length-2,Math.floor(value)),d=value-a
  let mean=0
  for(let i=0;i<288;i++){
   heights[i]=(frames[a][i]*(1-d)+frames[a+1][i]*d)*.1
   mean+=heights[i]/288
  }
  // Correct the volume lost to particle spacing at the wall.
  const deposited=clamp(f*1.1),level=506*deposited
  const spread=smooth(f/.062),settle=1-smooth((f-.86)/.14)
  const angle=deposited*4*tau
  const x=54*Math.sin(angle)*settle,z=54*Math.cos(angle)*settle
  const at=(ring,j)=>heights[ring*32+(j+32)%32]
  for(let k=0;k<64;k++){
   const theta=k*tau/64,si=Math.sin(theta),co=Math.cos(theta)
   for(let i=0;i<=146;i++){
    const ring=Math.min(8,146-i),j=k>>1
    const raw=(at(ring,j)+at(ring,j+1)+at(ring,j+(k%2?2:-1)))/3
    const top=Math.min(511,Math.max(1,level+(raw-mean)*.53*settle*spread))
    const u=Math.min(i/138,1)
    const y=top*u
    const winding=y*tau/126+theta+.25
    const bevel=Math.min(1,Math.sqrt(Math.max(0,Math.min(y,top-y+3)/18)))
    const radius=(102-7*Math.pow(Math.abs(Math.cos(winding)),8)-13*(1-bevel))*ring/8*spread
    const id=i*64+k
    tank.pos.setXYZ(id,1116+si*radius+x*(1-spread),-shelf-775+y+co*radius*.052,co*radius)
    tank.tone.setX(id,Math.sin(winding))
   }
  }
  tank.finish()
  return filled={x,z,level}
 }
 // Lagrangian nozzle jet. Add equal-volume parcels during the stroke,
 // integrate gravity and viscous axial stress, then reconstruct radius
 // from the stretch ratio. Cache every step so rewind is deterministic.
 const drops=[]
 const parcels=[]
 const stroke=t=>105*(smooth(t/.42)-smooth((t-.55)/.25))
 for(let step=0;step<=200;step++){
  const t=step/240
  if(step>=18&&step<=120&&step%2===0){
   parcels.unshift({x:867,y:299+stroke(t),z:0,vx:-36,vy:720+(stroke(t)-stroke(t-1/240))*240,vz:8*Math.sin(step*.067)})
  }
  for(let i=1;i<parcels.length;i++){
   const a=parcels[i-1],b=parcels[i]
   const len=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)||1
   const stress=(len-3.5)*1.9
   for(const key of ['x','y','z']){
    const v='v'+key
    const impulse=stress*(b[key]-a[key])/len+.22*(b[v]-a[v])
    a[v]+=impulse;b[v]-=impulse
   }
  }
  for(const a of parcels){
   a.vy+=2850/240
   a.x+=a.vx/240;a.y+=a.vy/240;a.z+=a.vz/240
  }
  drops.push(parcels.map(({x,y,z})=>({x,y,z})))
 }
 function dispense(t){
  const s=Math.min(199,(t-5)*240)
  if(s<18)return null
  const a=drops[Math.floor(s)],b=drops[Math.ceil(s)]
  const u=s%1
  const chain=a.map((v,i)=>{
   const q=b[i+b.length-a.length]
   return {x:v.x+(q.x-v.x)*u,y:v.y+(q.y-v.y)*u,z:v.z+(q.z-v.z)*u}
  })
  if(s<=120)chain.unshift({x:867,y:298+stroke(t-5),z:0})
  return chain
 }
 function tube(start,end,t,hit,mode){
  const pump=mode==='pump'
  const chain=pump?dispense(t):null
  if(pump){
   if(!chain){jet.mesh.visible=false;return}
   start=chain[0].y;end=chain.at(-1).y
   const stop=673-43*Math.cbrt(render.dose(t))/(1+.55*palmSpread(t))
   if(start>=stop){jet.mesh.visible=false;return}
   const cut=chain.findIndex(p=>p.y>=stop)
   if(cut>0){chain.length=cut+1;chain[cut].y=stop}
   end=Math.min(end,stop)
  }
  const length=end-start
  jet.mesh.visible=length>.1
  if(!jet.mesh.visible)return
  const sample=d=>{
   if(pump){
    const index=clamp((d-start)/length)*(chain.length-1)
    const k=Math.min(chain.length-2,Math.floor(index)),u=index-k
    const a=chain[k],b=chain[k+1]
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,stretch:(b.y-a.y)/6}
   }
   const p=point(d),u=smooth((d-arc)/Math.max(44,end-arc))
   return {x:p.x+hit.x*u,y:p.y,z:hit.z*u+21*Math.sin(d/125)*(1-u)}
  }
  for(let i=0;i<=segments;i++){
   const d=start+i*length/segments,p=sample(d),a=sample(d-.8),b=sample(d+.8)
   const tx=b.x-a.x,ty=b.y-a.y,tz=b.z-a.z,l=Math.hypot(tx,ty)||1
   const nx=ty/l,ny=-tx/l,sl=Math.hypot(l,tz)
   const v=(d-start)/length
   const landing=pump?render.dose(t):0
   const pinch=pump?smooth((t-5.43)/.11):0
   const width=pump?(19-6*v+6*v**5*landing)*(1-.82*pinch*(1-v)**1.6):36-15*smooth((d-arc+400)/380)+4*Math.sin(d/127)
   if(pump){
    const buckle=landing*v**2
    p.x+=buckle*(12*Math.sin(17*t-4*v)+6*pinch)
    p.z+=buckle*8*Math.cos(17*t-4*v)
    // Fold the detached tail down over the pooled ribbon.
    const bend=smooth((t-5.55)/.14)*(1-v)
    p.x+=Math.min(40,length*.55)*bend
    p.y+=length*.72*bend
   }
   const tip=clamp((end-d)/width)
   const tail=start>0&&(!pump||t>5.5)?clamp((d-start)/width):1
   const rad=width*Math.sqrt(tip*(2-tip)*tail*(2-tail))
   const twist=pump?1.7+.67*Math.sin((d-299)/69-(t-5)*9):d/102-t*4
   for(let k=0;k<28;k++){
    const q=k*tau/28,angle=q+twist
    const r=rad*(1-.048*Math.cos(2*q))
    const side=r*Math.cos(angle),depth=r*Math.sin(angle),id=i*28+k
    jet.pos.setXYZ(id,p.x+nx*side-tx/l*tz/sl*depth,-p.y-ny*side+ty/l*tz/sl*depth,p.z+depth*l/sl)
    jet.tone.setX(id,Math.sin(q)-(pump?0:1.2*(1-smooth(d/245))))
   }
  }
  jet.finish()
 }
 // Deposit each parcel on the rising surface and interpolate between simulation steps.
 const dollop=grid(48,48)
 const amounts=[]
 let landed=0
 for(const chain of drops){
  const surface=673-68*Math.cbrt(landed)
  landed=Math.max(landed,chain.filter(p=>p.y>=surface).length/52)
  amounts.push(landed)
 }
 // A short causal average softens discrete arrivals without anticipating impact.
 const mass=amounts.map((v,i)=>amounts.slice(Math.max(0,i-5),i+1).reduce((sum,n)=>sum+n,0)/6)
 render.dose=t=>{
  const i=Math.min(199,Math.max(0,(t-5)*240)),j=Math.floor(i)
  return mass[j]+(mass[j+1]-mass[j])*(i-j)
 }
 let previous=-1
 function deposit(t){
  const dose=render.dose(t),settle=palmSpread(t)
  dollop.mesh.visible=dose>0
  if(!dose||previous===Math.min(t,6))return
  previous=Math.min(t,6)
  const size=Math.cbrt(dose)
  const sx=1+.32*settle,sz=1+.16*settle
  const release=smooth((t-5.59)/.14)
  for(let i=0;i<=48;i++){
   const u=i/48
   for(let k=0;k<48;k++){
    const a=k*tau/48,phase=a-u*9.6+dose*.94+.52*Math.sin(2*a+u*3)+.84
    const fold=Math.sin(phase)
    const ripple=1+.083*Math.cos(phase)+.049*Math.sin(3*a+.4)-.06*Math.exp(-fold*fold*13)
    const r=size*58*Math.pow(1-u,.51)*Math.sqrt(1-(1-smooth(u/.18))**2)*ripple
    const z=r*sz*Math.sin(a),id=i*48+k
    const height=size*(68*u+release*9*u**8+4*Math.sin(Math.PI*u)*Math.cos(phase))/(sx*sz)-size*6*(1-u)**3
    const curl=release*17*u**6-7*Math.sin(u*Math.PI)
    dollop.pos.setXYZ(id,858+r*sx*Math.cos(a)+size*curl,-673+height-z*.24,z)
    dollop.tone.setX(id,fold+.17+.25*Math.cos(2*a+u*5))
   }
  }
  dollop.finish()
 }
 // Reuse the settled tank in world coordinates while the camera moves.
 let full
 function render(mode,t,head,tail){
  if(gl.isContextLost())return false
  const isPump=mode==='pump'
  material.uniforms.dispensing.value=isPump?1:0
  const f=clamp((t-2.92)/.86)
  const staticTank=!isPump&&f===1
  if(staticTank&&full){
   ctx.drawImage(full,982,shelf+220,268,604)
   return true
  }
  tank.mesh.visible=!isPump&&f>0
  const hit=tank.mesh.visible?fill(f):{x:0,z:0,level:0}
  dollop.mesh.visible=false
  if(isPump){
   deposit(t)
   if(t<5.73)tube(tail,head,t,hit,mode)
   else jet.mesh.visible=false
  }
  else tube(tail,Math.min(head,arc+510-hit.level+13),t,hit,mode)
  const m=ctx.getTransform()
  const size=Math.max(.5,Math.min(1.35,m.a))
  const w=staticTank?268:544/size,h=staticTank?604:1216/size
  const left=staticTank?982:(isPump?860:1050)-w/2
  const top=staticTank?shelf+220:-m.f/m.d+(canvas.height/m.d-h)/2
  camera.left=left;camera.right=left+w;camera.top=-top;camera.bottom=-top-h
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  if(staticTank){
   full=document.createElement('canvas')
   full.width=surface.width;full.height=surface.height
   full.getContext('2d').drawImage(surface,0,0)
  }
  ctx.drawImage(surface,left,top,w,h)
  return true
 }
 // Compile before the first scroll into the pour.
 renderer.compile(scene,camera)
 return render
}

