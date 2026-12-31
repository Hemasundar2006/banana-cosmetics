import * as T from './three.module.js'
const canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
const world=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.009,80),rig=new T.Group(),bottle=new T.Group()
world.add(rig);rig.add(bottle)
// Floating studio softboxes reflected in the acrylic and the pump
const pixels=new Float32Array(512*256*4)
for(let y=0;y<256;y++)for(let x=0;x<512;x++){
 const u=x/512,v=y/256
 let l=.22+.45*v
 for(const [a,w,h] of [[.08,.018,6],[.27,.055,3],[.49,.009,9],[.68,.034,7],[.85,.013,5]])
 l+=h*Math.exp(-(((u-a)/w)**8+((v-.56)/.29)**12))
 if(v>.87)l=4
 pixels.set([l,l*.985,l*.95,1],4*(512*y+x))
}
const env=new T.DataTexture(pixels,512,256,T.RGBAFormat,T.FloatType)
env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;world.environment=env
const key=new T.DirectionalLight(0xfffafa,1.45);key.position.set(-5,6,4);world.add(key)
function paint(color,roughness,extra={}){
 return new T.MeshStandardMaterial({color,roughness,envMapIntensity:.31,...extra})
}
const gold=paint(0xffb000,.19),yellow=paint(0xffae00,.21),white=paint(0xeee7de,.24),dark=paint(0x603400,.4)
const glass=paint(0xeedfc9,.065,{transparent:true,opacity:.04,metalness:.68,depthWrite:false,side:T.DoubleSide,envMapIntensity:.9})
const rim=glass.clone();rim.opacity=.26
for(const mat of [rim,glass])mat.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 float grazing=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
 float stripe=smoothstep(.93,.96,abs(normal.x))*(1.-smoothstep(.965,.98,abs(normal.x)));
 float ink=max(grazing,stripe*.72);
 outgoingLight=mix(outgoingLight,vec3(.065,.032,.012),ink);
 diffuseColor.a+=ink*.86;
 #include <opaque_fragment>`)
}
function add(g,m){
 const mesh=new T.Mesh(g,m);bottle.add(mesh);return mesh
}
function lathe(points,m){
 return add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),112),m)
}
function cap(r,a,b,bevel,m=gold){
 return lathe([[0,a],[r-bevel,a],[r-bevel*.25,a+bevel*.22],[r,a+bevel],[r,b-bevel],[r-bevel*.25,b-bevel*.22],[r-bevel,b],[0,b]],m)
}
lathe([[.94,-3.47],[.98,-3.44],[1,-3.38],[1,1.72],[.99,1.79],[.95,1.84],[.82,1.87],[.45,1.9],[.45,1.82],[.9,1.77],[.945,1.71],[.945,-3.33],[.92,-3.4],[.94,-3.47]],glass)
cap(.99,-3.54,-3.31,.08,rim)
for(const [r,y,s] of [[.96,-3.47,.04],[.91,-3.34,.032],[.97,1.74,.028],[.88,1.83,.036],[.52,1.88,.03]]){
 const ring=add(new T.TorusGeometry(r,s,16,100),rim);ring.rotation.x=Math.PI/2;ring.position.y=y
}
cap(.55,1.86,2.59,.046);cap(.406,2.58,2.86,.034);cap(.366,2.85,3.28,.025);cap(.46,3.22,3.5,.07)
const outline=new T.Shape()
outline.moveTo(.16,3.49);outline.bezierCurveTo(-.46,3.53,-.92,3.43,-1.25,3.31)
outline.lineTo(-1.17,3.16);outline.bezierCurveTo(-.79,3.27,-.52,3.22,.16,3.21);outline.closePath()
const spout=add(new T.ExtrudeGeometry(outline,{depth:.32,bevelThickness:.035,bevelSize:.032,bevelSegments:5}),gold)
spout.position.z=-.16
const hole=add(new T.CircleGeometry(.066,32),dark);hole.rotation.x=Math.PI/2;hole.position.set(-1.145,3.13,0)
const pitch=1.27,omega=2*Math.PI/pitch
for(let j=0;j<2;j++){
 const path=[]
 for(let k=0;k<=400;k++){
  const y=-2.99+4.42*k/400,a=(y+.8)*omega+j*Math.PI
  path.push(new T.Vector3(.578*Math.cos(a),y,.578*Math.sin(a)))
 }
 const material=j?white:yellow
 add(new T.TubeGeometry(new T.CatmullRomCurve3(path),400,.301,36),material)
 for(const end of [path[0],path.at(-1)])add(new T.SphereGeometry(.301,32,24),material).position.copy(end)
}
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
let last='',width,height
window.drawWorld=(time,m,reduce)=>{
 const t=reduce?Math.round(time):time,w=innerWidth,h=document.querySelector('article').offsetHeight
 const id=[w,h,t].join()
 if(last===id)return
 last=id
 if(width!==w||height!==h){renderer.setSize(w,h,false);width=w;height=h}
 const enter=smooth(1.13,1.84,t),exit=smooth(2.17,2.95,t),close=enter-exit
 const turn=smooth(1.68,1.82,t)-smooth(2.17,2.32,t)
 const shift=smooth(1.34,1.78,t)-smooth(2.25,2.72,t)
 const rotation=smooth(0,.76,t)+smooth(2.52,3,t)
 bottle.rotation.y=Math.PI*2*rotation
 rig.rotation.z=(-.21+.36*smooth(0,3,t))*(1-shift)
 cam.fov=29+65*shift
 const distance=3.55/Math.tan(29*Math.PI/360)/(m?.405:Math.min(.76,.55*w/h))
 const z=.02+(distance-.02)*Math.pow(1-close,2)
 cam.position.set(0,(-.8+4.6*turn*(2-t))*close,z)
 cam.rotation.set(-turn*Math.PI/2,0,turn*(t-2)*6,'XYZ')
 cam.setViewOffset(w,h,-w*(m?0:.22)*(1-shift+.95*turn),h*(m?.2:0)*(1-shift+turn),w,h)
 const opacity=1-smooth(.66,.94,t)+smooth(1.06,1.32,t)
 canvas.style.opacity=opacity
 canvas.style.filter=shift<.1?'drop-shadow(12px 22px 15px #78450038)':'none'
 canvas.style.zIndex=shift>.05?'0':'1'
 canvas.style.pointerEvents='none'
 document.querySelector('.veil').style.zIndex=shift>.05?'1':'0'
 document.querySelector('.veil').style.opacity=1-.65*Math.sin(Math.PI*shift)
 world.fog=turn>.001?new T.FogExp2(0x9c5100,.76*turn):null
 renderer.render(world,cam)
 document.querySelector('.pack').hidden=true
}


