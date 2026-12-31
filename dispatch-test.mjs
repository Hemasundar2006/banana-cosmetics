import http from 'node:http'
import mail from 'nodemailer'
import {createHmac} from 'node:crypto'
import assert from 'node:assert/strict'
Object.assign(process.env,{DB_PATH:':memory:',ENABLE_PAYMENTS:'yes',PRICE_INR:'100',KEY_ID:'test',KEY_SECRET:'test',WEBHOOK_SECRET:'demo',SMTP_HOST:'x',SMTP_USER:'x',SMTP_PASS:'x',FROM:'x',HUB_EMAIL:'x'})
let handle,id,count=0
http.createServer=f=>{handle=f;return {listen(){}}}
mail.createTransport=()=>({sendMail:async()=>count++})
global.fetch=async(_,opts)=>{id=JSON.parse(opts.body).reference_id;return {json:()=>({short_url:'https://example.org'})}}
await import('./server.mjs')
async function post(url,data,secret='demo'){
let raw=Buffer.from(JSON.stringify(data)),code
await handle(Object.assign([raw],{url,method:'POST',headers:{'content-type':'application/json','x-razorpay-signature':createHmac('sha256',secret).update(raw).digest('hex')}}),{writeHead(c){code=c},end(){}})
return code}
assert.equal(await post('/checkout',{name:'Test',address:'Demo',phone:'9000000000',email:'a@b.co',pin:'700001',q:2}),200)
let entity={reference_id:id,amount_paid:20000,status:'paid',currency:'INR'},event={event:'payment_link.paid',payload:{payment_link:{entity}}}
assert.equal(await post('/hook',event,'bad'),401)
assert.equal(count,0)
await post('/hook',event);await post('/hook',event);assert.equal(count,1)
console.log('Mock dispatch passed');process.exit()
