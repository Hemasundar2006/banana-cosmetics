(()=>{
 const panel=$('#panel'),body=$('#content'),note=$('#notice'),save=$('#save'),wish=$('#wish')
 const offline=location.protocol==='file:'
 let email='',saved=localStorage.spiralWish==='yes'
 function show(title,html){
  $('#panelTitle').textContent=title;body.innerHTML=html;note.textContent=''
  if(!panel.open)panel.showModal()
 }
 function refresh(){
  save.setAttribute('aria-pressed',saved)
  save.title=saved?'Remove from wishlist':'Save to wishlist'
  $('#saveDetail').classList.toggle('saved',saved)
  $('#saveDetail').setAttribute('aria-pressed',saved)
  $('#saveDetail span').textContent=saved?'Remove from wishlist':'Save to wishlist'
  wish.classList.toggle('saved',saved)
  $('#wishCount').hidden=!saved
  $('#account span').textContent=email?'My account':'Sign in'
  $('#account').setAttribute('aria-label',email?'My account':'Sign in or register')
  $('#register').hidden=!!email
 }
 $("#saveDetail").onclick=()=>save.click()
 save.onclick=()=>{
  saved=!saved;localStorage.spiralWish=saved?'yes':'no';refresh()
 }
 function list(){
  show('Wishlist',saved?
   '<h3>Spiral Moisturizer</h3><div class=row><button id=removeWish>Remove</button><button id=addWish class=cta>Add to bag</button></div>':
   '<p>Tap the heart on Spiral Moisturizer to save it here.</p><button class=cta id=explore>Shop collection</button>')
  if(saved){
   $('#removeWish').onclick=()=>{save.click();list()}
   $('#addWish').onclick=()=>{panel.close();buy.click()}
  }else $('#explore').onclick=()=>{panel.close();travel(8)}
 }
 wish.onclick=list
 async function api(path,data){
  const r=await fetch('/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
  if(!r.ok)throw Error(({401:'Check your email and password.',400:'Enter a valid email and 8–128 character password.',409:'Email already registered. Please sign in.',429:'Please wait ten minutes before trying again.'})[r.status]||'Account service unavailable.')
  email=(await r.json()).email||'';refresh()
 }
 function account(register=false){
  if(email){
   show('My account','<p id=identity></p><button class=cta id=logout>Sign out</button>')
   $('#identity').textContent=email
   $('#logout').onclick=async()=>{
    try{if(!offline)await api('logout',{});email='';refresh();panel.close()}catch{note.textContent='Unable to sign out. Try again.'}
   }
   return
  }
  const title=register?'Register':'Sign in'
  show(title,(offline?
   '<p>Offline preview. Open the store on its server to create or access a real account.</p><button id=sample class=cta>Try sample account</button>':
   '<form id=auth><label>Email<input name=email type=email autocomplete=email maxlength=254 required></label><label>Password<input name=password type=password autocomplete='+(register?'new':'current')+'-password minlength=8 maxlength=128 placeholder="At least 8 characters" required></label><button class=cta>'+title+'</button></form>')+
   '<button id=switchMode>'+(register?'Already registered? Sign in':'New here? Register')+'</button>')
  $('#switchMode').onclick=()=>account(!register)
  if(offline)$('#sample').onclick=()=>{email='Sample account · Offline preview';refresh();account()}
  else $('#auth').onsubmit=async e=>{
   e.preventDefault()
   const btn=e.target.querySelector('button');btn.disabled=true
   try{await api(register?'register':'login',Object.fromEntries(new FormData(e.target)));if(btn.isConnected)account()}
   catch(err){if(btn.isConnected)note.textContent=err.message;btn.disabled=false}
  }
 }
 $('#account').onclick=()=>account()
 $('#register').onclick=()=>account(true)
 refresh()
 if(!offline)api('account').catch(()=>{})
})()
