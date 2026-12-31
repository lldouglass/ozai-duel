'use strict';
(()=>{
 const view=document.getElementById('notice'),card=document.createElement('div')
 card.id='pairPad'
 card.hidden=true
 const installed=navigator.standalone||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches
 card.innerHTML=`<div class="intro">
   <div class="brand"><img src="/icon.png" width="52" height="52" alt="">Lantern Harbor</div>
   <h1>Harbor Pad</h1>
   <p id="pairText" role="status"></p>
   <div id="dots" aria-live="polite"></div>
   <p class="orient"></p>
 </div><div id="keypad" role="group" aria-label="Pairing code"></div>`
 view.append(card)
 const dots=card.querySelector('#dots'),keys=card.querySelector('#keypad'),message=card.querySelector('#pairText')
 card.querySelector('.orient').textContent=installed?'For a steady grip, turn on Portrait Orientation Lock. Hold the phone sideways.':'On iPhone, use Safari’s Share → Add to Home Screen and keep Open as Web App on.'
 if(!installed){
   // Only display the plain setup address, even after a quick-pair scan.
   const tip=card.querySelector('.orient')
   tip.textContent='In Safari, tap Share → Add to Home Screen and enable Open as Web App.'
   const address=document.createElement('button')
   address.id='safariURL'
   address.type='button'
   address.textContent='Copy address for Safari'
   address.onclick=async()=>{
     const url=location.origin+'/'
     try{
       if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url)
       else{
         const box=document.createElement('input')
         box.readOnly=true;box.value=url
         box.style='position:fixed;left:0;top:0;font-size:16px;opacity:0'
         document.body.append(box)
         try{box.select();box.setSelectionRange(0,url.length);if(!document.execCommand('copy'))throw Error()}finally{box.remove()}
       }
       address.textContent='Copied. Paste in Safari'
     }catch{address.textContent=url}
   }
   tip.append(address)
 }
 let digits='',enter=null
 function showDigits(){
    for(let i=0;i<6;i++)dots.children[i].classList.toggle('on',i<digits.length)
    dots.setAttribute('aria-label',digits.length+' of 6 digits entered')
 }
 function key(k){
    if(!enter||document.hidden)return
    if(k==='Backspace')digits=digits.slice(0,-1)
    else if(k==='Escape')digits=''
    else if(/^\d$/.test(k))digits+=k
    else return
    showDigits()
    if(digits.length===6){
      const cb=enter,code=digits
      digits='';enter=null;showDigits();card.hidden=true;view.classList.remove('joining')
      cb(code)
    }
 }
 for(let i=0;i<6;i++)dots.append(document.createElement('i'))
 for(const k of ['1','2','3','4','5','6','7','8','9','Escape','0','Backspace']){
   const b=document.createElement('button')
   b.type='button';b.textContent=k==='Escape'?'Clear':k==='Backspace'?'⌫':k
   b.dataset.digit=k
   if(k==='Backspace')b.setAttribute('aria-label','Delete digit')
   b.onclick=()=>key(k)
   keys.append(b)
 }
 addEventListener('keydown',e=>{if(!e.repeat&&!e.metaKey&&!e.ctrlKey)key(e.key)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){digits='';showDigits()}})
 window.joinPad={show(mode,text,callback){
   digits='';enter=callback;showDigits()
   message.textContent=text
   view.classList.add('joining');card.hidden=false
 }}
})()
