import {promisify} from 'node:util'
import {scrypt,randomBytes} from 'node:crypto'
const derive=promisify(scrypt)
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID,createHmac,timingSafeEqual} from 'node:crypto'
import mail from 'nodemailer'
const e=process.env,price=Number(e.PRICE_INR)||0,live=e.ENABLE_PAYMENTS==='yes'&&price>0&&Number.isSafeInteger(price*100)&&['KEY_ID','KEY_SECRET','WEBHOOK_SECRET','SMTP_HOST','SMTP_USER','SMTP_PASS','FROM','HUB_EMAIL'].every(k=>e[k])
const db=new DatabaseSync(e.DB_PATH||'orders.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, details TEXT, amount INTEGER, state TEXT)')
db.exec(`CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,salt TEXT,hash BLOB);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT,expires INTEGER)`)
const attempts=new Map()
setInterval(()=>attempts.clear(),600000).unref()
async function account(req,res,path,raw,reply){
 const token=req.headers.cookie?.match(/(?:^|; *)banana=([a-f0-9]{64})(?:;|$)/)?.[1]||''
 const session=db.prepare('SELECT email FROM sessions WHERE token=? AND expires>?').get(token,Date.now())
 if(path==='/account')return reply(200,{email:session?.email})
 if(req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site')return reply(403)
 const cookie=(v,age)=>res.setHeader('Set-Cookie','banana='+v+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(e.NODE_ENV==='production'?'; Secure':''))
 if(path==='/logout'){
  db.prepare('DELETE FROM sessions WHERE token=?').run(token)
  cookie('',0);return reply(200)
 }
 const ip=req.socket.remoteAddress,n=attempts.get(ip)||0
 if(n>=25)return reply(429)
 attempts.set(ip,n+1)
 let data
 try{data=JSON.parse(raw)}catch{return reply(400)}
 const email=String(data?.email||'').trim().toLowerCase(),pw=data?.password
 if(email.length>254||!/^\S+@\S+\.\S+$/.test(email)||typeof pw!=='string'||pw.length<8||pw.length>128)return reply(400)
 const user=db.prepare('SELECT * FROM users WHERE email=?').get(email)
 const salt=user?.salt||randomBytes(16).toString('hex')
 const hash=await derive(pw,salt,64)
 if(path==='/register'){
  if(!db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?)').run(email,salt,hash).changes)return reply(409)
 }else if(!user||!timingSafeEqual(hash,user.hash))return reply(401)
 db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(token,Date.now())
 const id=randomBytes(32).toString('hex')
 db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(id,email,Date.now()+604800000)
 cookie(id,604800);reply(200,{email})
}
const smtp=mail.createTransport({host:e.SMTP_HOST,port:465,secure:true,auth:{user:e.SMTP_USER,pass:e.SMTP_PASS}})
let busy=false
async function deliver(){
 if(!live||busy)return
 busy=true
 try{for(let o of db.prepare("SELECT * FROM orders WHERE state='paid' LIMIT 20").all()){
 await smtp.sendMail({from:e.FROM,to:e.HUB_EMAIL,subject:'Dispatch Spiral Moisturizer '+o.id,text:'Paid INR '+o.amount/100+'\n'+o.details})
 db.prepare("UPDATE orders SET state='sent' WHERE id=?").run(o.id)
 }}catch{console.error('Dispatch mail pending')}finally{busy=false}
}
setInterval(deliver,60000);deliver()
http.createServer(async(req,res)=>{
 const reply=(code,data={})=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data))}
 try{
 let path=req.url.split('?')[0]
 if(path==='/account')return await account(req,res,path,null,reply)
 if(path==='/config')return reply(200,{price,live})
 if(req.method==='GET'){
 let file=path==='/'?'index.html':path.slice(1)
 if(!/^[\w.-]+\.(html|js|jpg|png|txt)$/.test(file))return reply(404)
 let data=await readFile('public/'+file)
 res.setHeader('Content-Type',({js:'text/javascript',html:'text/html',jpg:'image/jpeg',png:'image/png'})[file.split('.').pop()]||'text/plain');return res.end(data)}
 if(req.method!=='POST')return reply(403)
 let raw=Buffer.alloc(0)
 for await(let c of req){raw=Buffer.concat([raw,c]);if(raw.length>8192)return reply(413)}
 if(['/login','/logout','/register'].includes(path))return await account(req,res,path,raw,reply)
 if(!live)return reply(403)
 if(path==='/hook'){
 let sig=Buffer.from(req.headers['x-razorpay-signature']||'','hex'),expected=createHmac('sha256',e.WEBHOOK_SECRET).update(raw).digest()
 if(sig.length!==expected.length||!timingSafeEqual(sig,expected))return reply(401)
 let event=JSON.parse(raw)
 if(event.event==='payment_link.paid'){
 let p=event.payload.payment_link.entity
 if(p.status==='paid'&&p.currency==='INR')db.prepare("UPDATE orders SET state='paid' WHERE id=? AND amount=? AND state='pending'").run(p.reference_id,p.amount_paid)
 deliver()}
 return reply(200)}
 if(path!=='/checkout'||req.headers['content-type']!=='application/json')return reply(400)
 let {q,name,email,phone,address,pin}=JSON.parse(raw)
 if(!Number.isInteger(q)||q<1||q>10||![name,email,phone,address,pin].every(x=>typeof x==='string'&&x.trim()&&x.length<=500)||!/^\S+@\S+\.\S+$/.test(email)||!/^\d{6}$/.test(pin)||! /^[6-9]\d{9}$/.test(phone))return reply(400)
 let id=randomUUID(),amount=Math.round(price*100)*q
 db.prepare('INSERT INTO orders VALUES(?,?,?,?)').run(id,JSON.stringify({q,name,email,phone,address,pin},null,2),amount,'pending')
 let result=await fetch('https://api.razorpay.com/v1/payment_links',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(e.KEY_ID+':'+e.KEY_SECRET).toString('base64'),'Content-Type':'application/json'},body:JSON.stringify({amount,currency:'INR',reference_id:id,description:q+' x Spiral Moisturizer',customer:{name,email,contact:'+91'+phone},notify:{sms:false,email:false}})})
 let payment=await result.json();if(!payment.short_url)return reply(502)
 reply(200,{url:payment.short_url})
 }catch{reply(500)}
}).listen(Number(e.PORT||4173),'127.0.0.1')
