'use strict';
// One thumb can tap to alternate, or flick directly to any element.
window.swap128=({button,choose,active,selected,box,available=()=>true})=>{
  const hold=165,reach=15
  let press=null,previous=0,last=0
  function reset(){
    const p=press
    if(!p)return
    press=null
    clearTimeout(p.timer)
    delete button.dataset.pick
    button.toggleAttribute('data-open',false)
    if(button.hasPointerCapture(p.id))button.releasePointerCapture(p.id)
  }
  function commit(pick){
    const current=selected()
    // A selection on the computer or the full pad can also change the last pair.
    if(last&&last!==current)previous=last
    // In the campaign a mentor can still be teaching an element.
    // A tap alternates only between techniques Logan has learned.
    if(pick&&!available(pick))return
    const next=pick||[previous,2,1,3,4].find(e=>e&&e!==current&&available(e))
    if(!next)return
    if(next!==current)previous=current
    last=next
    choose(next)
  }
  function open(p){
    if(p.open)return
    p.open=true
    button.toggleAttribute('data-open',true)
  }
  function preview(p,e){
    const [x,y]=p.bounds.point(e),dx=x-p.x,dy=y-p.y
    if(Math.hypot(dx,dy)<reach){
      p.pick=0
      delete button.dataset.pick
      return
    }
    open(p)
    p.pick=Math.abs(dx)>Math.abs(dy)?(dx>0?1:2):(dy>0?4:3)
    button.dataset.pick=String(p.pick)
  }
  button.addEventListener('pointerdown',e=>{
    if(press||e.button>0||!active())return
    e.preventDefault()
    const bounds=box(button),[x,y]=bounds.point(e)
    button.setPointerCapture(e.pointerId)
    const p=press={id:e.pointerId,bounds,x,y,start:performance.now(),open:false,pick:0}
    p.timer=setTimeout(()=>{
      if(press===p)active()?open(p):reset()
    },hold)
  })
  function track(e){
    const p=press
    if(!p||e.pointerId!==p.id)return
    if(!active())return reset()
    for(const sample of e.getCoalescedEvents?.()||[])preview(p,sample)
    preview(p,e)
    if(e.type!=='pointerup')return
    // Even a sub-frame flick can choose a direction. Once opened, a
    // release at the starting point cancels instead of swapping.
    const tap=!p.open&&performance.now()-p.start<hold
    reset()
    if(tap||p.pick)commit(p.pick)
  }
  button.addEventListener('pointermove',track)
  button.addEventListener('pointerup',track)
  for(const type of ['pointercancel','lostpointercapture']){
    button.addEventListener(type,e=>{if(press?.id===e.pointerId)reset()})
  }
  button.addEventListener('click',e=>{
    if(e.detail===0&&!e.pointerType&&!press&&active())commit(0)
  })
  for(const type of ['blur','resize','orientationchange','padlayoutchange','pagehide'])window.addEventListener(type,reset)
  document.addEventListener('visibilitychange',reset)
  return {reset}
};
// End swap128
(()=>{
  // Fragments are not part of HTTP requests. Remove the one-time capability
  // from history, and retain a rotating, short-lived reconnect key in this tab.
  const ui=window.padUI,ink=window.bending
  const neutral=()=>({type:'input',x:0,y:0,turn:0,looking:false,lookY:0,vertical:0,jump:false,boost:false,dodge:false,element:0})
  let ws,live=false,pending=false,retry,until=0,info=null,controls=neutral(),sentAt=0,task=0,final=false
  const read=()=>{try{return sessionStorage.getItem('rejoin')}catch{return null}}
  function keep(value){try{if(value)sessionStorage.setItem('rejoin',value);else sessionStorage.removeItem('rejoin')}catch{}}
  let key=location.hash.slice(1)||read(),pin=''
  if(location.hash)history.replaceState(null,'',location.pathname)
  function send(p){
    if(ws?.readyState!==1||ws.bufferedAmount>8192)return false
    ws.send(JSON.stringify(p));return true
  }
  function clear(){
    swap.reset();cancelAnimationFrame(task);task=0;controls=neutral();ui.reset();ink.reset();resetShot();resetBlock()
    if(live&&info?.guard127)showBlock(info.guard127)
    returnWindow(false)
    mark57()
    if(live)send({type:'release'})
  }
  function pulse(){
    task=0
    if(live&&!document.hidden){send({...controls,...aim,sticks,jump:!!contact?.rising||controls.jump});sentAt=performance.now()}
  }
  const playing=()=>live&&!document.hidden&&info&&info.state==='play'&&!info.map&&!info.paused
  const flyingBison=p=>!!(p?.world&&p.flight)
  const onFoot=p=>!flyingBison(p)&&!p.market&&!p.chat&&!p.craft
  const canBend=()=>playing()&&onFoot(info)
  // Both campaign fights and direct rematches use the same touch mechanics.
  // Only direct rematches can hand the pairing off to the simple controller.
  const inDuel=p=>!!(p&&(p.duel129||p.practice125)&&onFoot(p))
  // Travelling keeps the full deck, even with the same attack mechanics.
  // A story action on the Attack pad takes precedence over a held rise.
  const fieldBend=p=>!!(p?.world&&p.bend130&&onFoot(p)&&!p.context)
  const el=id=>document.getElementById(id)
  el('simple125').onclick=()=>{
    if(!live||!info?.practice125||!info.paused||ws?.readyState!==1||!key)return
    try{
      sessionStorage.setItem('pad62',key)
      sessionStorage.removeItem('rejoin')
    }catch{
      el('paused').firstElementChild.textContent='Allow session storage to switch layouts.'
      return
    }
    // The computer grants the rotating key a short grace period only after the
    // first socket closes. Never send it in the URL or race a second pad.
    clear();clearTimeout(retry)
    const old=ws
    ws=null;live=false;final=true;key=''
    const fallback=setTimeout(()=>location.replace('/simple'),900)
    old.onclose=()=>{clearTimeout(fallback);location.replace('/simple')}
    old.close(1000)
  }
  const deck=el('deck'),dock=el('town'),replies=el('replies'),guide=el('townGuide')
  const medals=Array.from(document.querySelectorAll('#elements [data-element]')),craftTap=el('craftTap')
  // Rim touches pick an absolute direction. A drag from the center grip
  // (or from Super) starts under the thumb, even if it lands off-center.
  const modeButton=el('layoutMode'),swing=el('attack'),burst=el('super'),dial=el('arsenal')
  const attackLabel=swing.querySelector('strong'),attackHelp=swing.getAttribute('aria-label')
  const rest={aimX:0,aimY:0,aimKind:0}
  // Start every launch on Move / Look / Attack, including phones that
  // previously saved the swipe layout. A deliberate switch lasts this session.
  let aim=rest,contact=null,sticks=false,preferSticks=true,readTimer
  function label(t,seconds=0){
    clearTimeout(readTimer)
    el('aimNote').toggleAttribute('data-idle',t==='Tap or drag')
    if(el('aimNote').textContent!==t)el('aimNote').textContent=t
    if(seconds)readTimer=setTimeout(()=>label('Tap or drag'),seconds*1000)
  }
  function resetShot(){
    const h=contact
    aim=rest;contact=null
    label('Tap or drag')
    if(!h)return
    clearTimeout(h.lift)
    delete h.button.dataset.draw
    if(h.button.hasPointerCapture(h.id))h.button.releasePointerCapture(h.id)
  }
  // A guard is one timed action. It never becomes a held input or a cast
  // on release, even when the thumb slides onto the neighbouring attack pad.
  const shield=el('block'),blockLabel=el('blockLabel')
  let blockPointer=null,pendingElement=0,pendingUntil=0
  function releaseBlock(){
    const id=blockPointer
    blockPointer=null
    shield.classList.remove('down')
    if(id!==null&&shield.hasPointerCapture(id))shield.releasePointerCapture(id)
  }
  function resetBlock(){
    releaseBlock()
    pendingElement=0
    shield.hidden=true
    deck.toggleAttribute('data-guard',false)
  }
  function showBlock(guard){
    if(!sticks||!guard){
      if(!shield.hidden)resetBlock()
      return
    }
    shield.hidden=false
    deck.toggleAttribute('data-guard',true)
    const state=guard.hit?'hit':guard.active?'active':guard.ready?'ready':'recover'
    // If the player queues another element, keep this shield the color
    // of the element committed at touch-down until it expires.
    if((guard.active||guard.hit)&&guard.e)shield.dataset.active=String(guard.e)
    else delete shield.dataset.active
    if(state!=='ready')shield.classList.remove('down')
    if(state==='hit'&&shield.dataset.state!=='hit'&&canBend())navigator.vibrate?.([15,23,22])
    if(state!==shield.dataset.state)shield.dataset.state=state
    shield.setAttribute('aria-disabled',String(!canBend()||!guard.ready||guard.active))
    const time=guard.remaining>0?(Math.ceil(guard.remaining*10)/10).toFixed(1)+'s':'Wait'
    const text=state==='active'?'Blocking':state==='hit'?'Blocked':state==='recover'?time:'Block'
    if(blockLabel.textContent!==text)blockLabel.textContent=text
  }
  function block(){
    if(!sticks||!canBend()||!info.guard127?.ready||info.guard127.active||blockPointer!==null)return false
    const element=controls.element||pendingElement||info.element
    if(!Number.isInteger(element)||element<1||element>4)return false
    if(contact){resetShot();cancelAnimationFrame(task);pulse()}
    if(!send({type:'block',element}))return false
    navigator.vibrate?.(12)
    return true
  }
  shield.addEventListener('pointerdown',e=>{
    if(e.button>0)return
    e.preventDefault()
    if(!block())return
    blockPointer=e.pointerId
    shield.setPointerCapture(e.pointerId)
    shield.classList.add('down')
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    shield.addEventListener(event,e=>{if(blockPointer===e.pointerId)releaseBlock()})
  }
  shield.addEventListener('click',e=>{if(e.detail===0)block()})
  function returnWindow(open,danger=false){
    if(danger!==deck.hasAttribute('data-danger')){
      deck.toggleAttribute('data-danger',danger)
      el('danger').hidden=!danger
      if(danger){
        if(!contact)label('Tap or drag')
        navigator.vibrate?.([14,25,14])
      }
    }
    if(open===swing.hasAttribute('data-perfect'))return
    swing.toggleAttribute('data-perfect',open)
    el('dodge').toggleAttribute('data-perfect',open)
    attackLabel.textContent=open?'Return':'Attack'
    swing.setAttribute('aria-label',open?'Return. Tap now to send the attack back.':attackHelp)
  }
  // Voyage interprets the same game-only primary action as cruise while
  // mounted. A separate button prevents a held attack from firing on landing.
  const route=el('route')
  route.addEventListener('pointerdown',e=>{
    if(!playing()||!flyingBison(info)||!e.isPrimary&&e.pointerType==='mouse'||e.button>0)return
    e.preventDefault()
    if(send({type:'shot',kind:1,x:0,y:0}))navigator.vibrate?.(13)
  })
  // Only light the requested element. The gesture recognizer still
  // receives the equipped element and cannot silently change a cast.
  function mark57(key=0,shield=false){
    deck.toggleAttribute('data-cover57',shield)
    medals.forEach(m=>m.toggleAttribute('data-reply57',+m.dataset.element===key))
  }
  // Keep the chosen combat layout across fights. Travel uses the full deck.
  const layout128=el('layout128')
  let compact=location.pathname!=='/classic'
  try{if(sessionStorage.getItem('harbor.duel128')==='full')compact=false}catch{}
  const onCompact=()=>deck.hasAttribute('data-compact')
  const swap=window.swap128({
    button:el('swap128'),box:window.padBox,active:()=>onCompact()&&canBend()&&!contact?.rising,
    selected:()=>pendingElement||info.element,
    available:e=>!info?.available129||info.available129.includes(e),
    choose(e){
      if(contact)resetShot()
      pendingElement=e;pendingUntil=performance.now()+500
      ui.select128(e)
      ink.select(e)
      // Use the paired element input, retaining both live thumb axes.
      cancelAnimationFrame(task)
      controls.element=e;pulse()
      controls.element=0;pulse()
      navigator.vibrate?.(10)
    }
  })
  window.quickJump128=()=>{
    if(!onCompact()||!canBend()||contact||controls.jump||controls.dodge)return
    cancelAnimationFrame(task)
    controls.jump=true;pulse()
    controls.jump=false;pulse()
  }
  layout128.onclick=()=>{
    if(!info?.paused||!inDuel(info))return
    clear()
    compact=!compact
    try{sessionStorage.setItem('harbor.duel128',compact?'compact':'full')}catch{}
    preferSticks=true
    setPad(info)
    ui.game(info)
  }
  function setPad(p){
    const duel=inDuel(p)
    const bend=duel||fieldBend(p)
    const list=(duel||p.bend130&&onFoot(p))&&p.available129
    for(let i=1;i<=4;i++){
      const locked=!!list&&!list.includes(i)
      deck.toggleAttribute('data-locked'+i,locked)
      if(medals[i-1])medals[i-1].disabled=locked
    }
    if(contact?.bend&&(!bend||contact.element!==(controls.element||pendingElement||p.element))){
      resetShot();pulse()
    }
    const mounted=flyingBison(p)
    if(mounted!==document.body.hasAttribute('data-bison')){
      document.body.toggleAttribute('data-bison',mounted)
      if(contact){resetShot();pulse()}
    }
    document.body.toggleAttribute('data-world',!!p.world)
    document.body.toggleAttribute('data-duel',duel)
    if(mounted){
      const tool=['winch','catch'].includes(p.trial)?'Hook':['bell','strike'].includes(p.trial)?'Ring':null
      route.toggleAttribute('data-catch',p.trial==='catch'||p.trial==='strike')
      const label=tool||(p.cruise?'Manual':'Cruise')
      if(route.lastElementChild.textContent!==label){
        route.lastElementChild.textContent=label
        route.setAttribute('aria-pressed',String(!!p.cruise))
        route.setAttribute('aria-label',tool||(p.cruise?'Take manual control':'Cruise to waypoint'))
      }
    }
    // A campaign duel can support sticks before a Super meter is available.
    const hasCharge=Number.isFinite(p.superCharge)
    modeButton.hidden=!hasCharge&&!p.duel129&&!p.bend130
    document.body.toggleAttribute('data-flight',!!p.flight)
    const on=mounted||preferSticks&&!modeButton.hidden
    if(on!==sticks||document.body.dataset.pad!==(on?'sticks':'swipes')){
      // Swapping layouts moves the turn control. Drop all captures first.
      ui.reset();controls=neutral();resetShot();ink.enable(false)
      sticks=on
      el('turn').setAttribute('aria-label',on?'Look stick. Move to rotate the camera.':'Drag horizontally to turn the camera')
      document.body.dataset.pad=on?'sticks':'swipes'
      modeButton.lastElementChild.textContent=on?'Swipes':'Sticks'
      modeButton.setAttribute('aria-label',on?'Switch to swipe combos':'Switch to attack pad and sticks')
      pulse()
    }
    const useCompact=compact&&duel&&sticks
    layout128.hidden=!(duel&&p.paused)
    const modeName=useCompact?'Full controls':'Compact controls'
    if(layout128.textContent!==modeName)layout128.textContent=modeName
    if(useCompact!==onCompact()){
      swap.reset()
      if(playing()){ui.reset();resetShot();controls=neutral();pulse()}
      deck.toggleAttribute('data-compact',useCompact)
      el('turn').setAttribute('aria-label',useCompact?'Drag open space to look. Tap to jump.':on?'Look stick. Move to rotate the camera.':'Drag horizontally to turn the camera')
    }
    showBlock(p.guard127)
    const danger=!!p.unblockable&&!!canBend()
    const cue=danger&&p.world&&p.duelCue||'Unblockable'
    mark57(!danger&&p.world&&canBend()?p.reply57?.key:0,cue==='Covered')
    if(el('danger').textContent!==cue)el('danger').textContent=cue
    deck.toggleAttribute('data-dodge-cue',cue==='Unblockable'||cue==='Dodge')
    deck.toggleAttribute('data-jump-cue',cue==='Jump now')
    returnWindow(on&&!danger&&!!p.timing&&!!canBend(),danger)
    const lifting=p.world&&p.duelCue==='Free Katara'
    const verb=lifting?'Lift':p.world&&p.context?p.context:p.trial==='mend'?'Fasten':p.trial==='crane'?'Winch':openLabel()
    function openLabel(){return swing.hasAttribute('data-perfect')?'Return':'Attack'}
    if(verb!==attackLabel.textContent){
      attackLabel.textContent=verb
      swing.setAttribute('aria-label',verb==='Attack'?attackHelp:verb)
    }
    // Mirror the currently actionable reel prompt on the gesture pad.
    // A moving hull's Reel instruction means steer, so exclude it here.
    const entrance=!p.trial&&(p.context==='Reel'||p.context==='Notices')
    const task=p.ready&&['jump','drill','notice'].includes(p.trial)&&
      ['Throw','Release','Signal','Join','Hook','Brace','Retry','Answer','Call','Slip','Return'].includes(p.context)
    ink.context?.(!on&&canBend()&&p.world&&(entrance||task)?p.context:'')
    if(!on)ink.enable(canBend())
    if(!on)return
    const charge=hasCharge?Math.min(100,Math.max(0,p.superCharge)):0
    burst.style.setProperty('--charge',charge+'%')
    burst.setAttribute('aria-disabled',String(charge<100))
    const value=charge>=100?'Super':'Super '+charge+'%'
    if(el('superLabel').textContent!==value)el('superLabel').textContent=value
    dial.toggleAttribute('data-recover',p.ready===false)
    if(contact?.kind===2&&charge<100){resetShot();pulse()}
    if(!contact&&p.feedback)label(p.feedback.replace(/^\+ /,''),.93)
  }
  modeButton.onclick=()=>{
    if(!canBend())return
    preferSticks=!sticks
    setPad(info)
    navigator.vibrate?.(9)
  }
  function riseForward(h){
    h.rising=true
    h.dragged=false
    h.button.dataset.draw='tap'
    aim={aimKind:1,aimX:0,aimY:-1}
    label('↑ Rise · Drag to steer')
  }
  function updateAim(e){
    const h=contact
    const [x,y]=h.box.point(e)
    const dx=x-h.ox,dy=y-h.oy,d=Math.hypot(dx,dy)
    if(!Number.isFinite(d))return
    const center=Math.hypot(x-h.box.width/2,y-h.box.height/2)
    if(h.kind===1&&center>h.box.width*.19)h.leftGrip=true
    // The center grip can span 80 px. Use finger travel for a deliberate
    // drag, then a smaller return radius so thumb jitter can't cancel it.
    const draw=h.rim?h.box.width*.19:Math.min(13,Math.max(9,h.box.width*.055))
    const cancel=h.rim?h.box.width*.135:draw*.62
    if(d>draw&&!h.dragged){h.dragged=true;clearTimeout(h.lift)}
    if(!h.dragged)return
    if(d<=cancel||(h.leftGrip&&center<=cancel)||(h.button.dataset.draw==='cancel'&&d<=draw)){
      if(h.rising){riseForward(h);return}
      aim=rest
      h.button.dataset.draw='cancel'
      label('Cancel')
      return
    }
    const ax=dx/d,ay=dy/d
    aim={aimX:ax,aimY:ay,aimKind:h.kind}
    const r=Math.min(.255*h.box.width,d)
    h.button.style.setProperty('--dx',r*ax+'px')
    h.button.style.setProperty('--dy',r*ay+'px')
    const angle=Math.atan2(ax,-ay),deg=(Math.round(angle*180/Math.PI)+360)%360
    h.button.style.setProperty('--angle',angle+'rad')
    const heading=['↑','↗','→','↘','↓','↙','←','↖'][Math.round(deg/45)%8]
    label(heading+' '+deg+'°  ·  '+(h.rising?'Rise':'Release'))
    if(h.button.dataset.draw!=='aim'){
      h.button.dataset.draw='aim'
      navigator.vibrate?.(8)
    }
  }
  for(const button of [swing,burst]){
    const kind=button===swing?1:2
    button.addEventListener('pointerdown',e=>{
      if(contact||!sticks||!canBend()||e.button>0)return
      e.preventDefault()
      if(kind===2&&!(info.superCharge>=100)){label(info.superCharge>=99?'Charging…':'Land more hits',.9);return}
      const box=window.padBox(button),[x,y]=box.point(e),cx=box.width/2,cy=box.height/2
      const rim=kind===1&&Math.hypot(x-cx,y-cy)>box.width*.19
      button.setPointerCapture(e.pointerId)
      const h=contact={kind,button,box,rim,ox:rim?cx:x,oy:rim?cy:y,id:e.pointerId,dragged:false,at:performance.now(),
        duel:kind===1&&inDuel(info),bend:kind===1&&(inDuel(info)||fieldBend(info)),
        element:controls.element||pendingElement||info.element}
      button.dataset.draw='tap'
      label(kind===2?'↑ Super':attackLabel.textContent==='Lift'?'Free Katara':info.context||'↑ Straight')
      updateAim(e)
      // A stationary hold is a sustained lift. Its release is sent as a
      // neutral input, never a second shot. The other thumb can still move.
      // Swap can be one network tick ahead of the computer. Start the timer
      // on the intended element and confirm eligibility at the threshold.
      if(h.bend&&!h.dragged&&(h.element===1||h.element===2)){
        if(!h.duel&&info.liftCast)label('Hold to rise')
        h.lift=setTimeout(()=>{
          if(contact!==h||h.dragged||!canBend()||!info.liftCast||info.element!==h.element||controls.jump)return
          riseForward(h);cancelAnimationFrame(task);pulse()
          navigator.vibrate?.(16)
        },580)
      }
      if(aim.aimKind){cancelAnimationFrame(task);pulse()}
    })
    button.addEventListener('pointermove',e=>{
      if(contact?.id!==e.pointerId||contact.button!==button)return
      const samples=e.getCoalescedEvents?.()
      for(const s of samples?.length?samples:[e])updateAim(s)
      if(!task)task=requestAnimationFrame(pulse)
    })
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(event,e=>{
        if(contact?.id!==e.pointerId||contact.button!==button)return
        const up=e.type==='pointerup'&&canBend()&&sticks
        if(up){
          updateAim(e)
          // A flick can finish before the next animation frame. Pass the
          // release bearing to the host before lowering the held controls.
          if(aim.aimKind){cancelAnimationFrame(task);pulse()}
        }
        const h=contact
        const fire=up&&!h.rising&&(!h.dragged||aim.aimKind===kind)
        const quick=h.duel&&!h.dragged&&performance.now()-h.at<250
        const {aimX:x,aimY:y}=aim
        resetShot()
        if(fire&&send(quick?{type:'cast',path:'T',element:h.element}:{type:'shot',kind,x,y})){
          label(quick?'Strike':kind===2?'Super':x||y?'Strike':attackLabel.textContent==='Lift'?'Lift':info.context||'↑ Straight',.38)
          navigator.vibrate?.(kind===2?28:13)
          if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
            button.animate([{filter:'brightness(1.65)'},{filter:'none'}],{duration:270})
        }else if(up&&!h.rising)label('Cancelled',.55)
        cancelAnimationFrame(task);pulse()
      })
    }
  }
  addEventListener('resize',()=>{if(contact){resetShot();pulse()}})
  let recipe=-2
  function workshop(p){
    const step=p?.craft&&Number.isInteger(p.suggest)&&p.suggest>=0&&p.suggest<=4?p.suggest:-1
    if(step===recipe)return
    recipe=step
    medals.forEach(m=>m.toggleAttribute('data-next',+m.dataset.element===step))
    craftTap.hidden=step<0
    craftTap.disabled=step<=0
    if(step<0)return
    if(!step){craftTap.textContent='Bending…';return}
    const m=medals[step-1]
    craftTap.style.setProperty('--craft',getComputedStyle(m).getPropertyValue('--c'))
    craftTap.replaceChildren(m.querySelector('svg').cloneNode(true), 'Tap '+m.querySelector('strong').textContent)
  }
  // One short press of the recommended element. A touch that began on
  // an earlier recipe step must never spill over onto the following one.
  let armed=null
  craftTap.onpointerdown=()=>{armed={step:recipe,seq:info?.seq}}
  craftTap.onpointercancel=()=>{armed=null}
  craftTap.onclick=e=>{
    const held=armed;armed=null
    if(!playing()||!info.craft||recipe<1||controls.element)return
    if(e.detail&&(!held||held.step!==recipe||held.seq!==info.seq))return
    window.padInput({element:recipe});window.padInput({})
    navigator.vibrate?.(12)
  }
  let menu='',lastTap=-Infinity
  function town(p){
    workshop(p)
    const items=p?.choices||[]
    const mode=p?.chat?'chat':p?.craft?'craft':p?.market?'room':items[0]?'prompt':''
    const key=JSON.stringify([mode,p?.seq,items])
    if(menu===key)return
    menu=key
    dock.hidden=!mode
    deck.dataset.town=mode
    el('townMode').textContent=mode==='chat'?'Conversation':mode==='craft'?'Workbench':'Indoors'
    el('roomTip').hidden=mode!=='room'||!!items.length
    guide.hidden=mode!=='chat'&&mode!=='craft'
    guide.querySelector('strong').textContent=mode==='craft'?'Follow the recipe':'Choose a reply'
    guide.querySelector('span').textContent=mode==='craft'?(recipe<0?'Tap the element shown on your computer.':'Tap the glowing element for each step.'):'Read the conversation on your computer.'
    const pick=n=>()=>{
      const now=performance.now()
      if(!playing()||key!==menu||info.seq!==p.seq||now-lastTap<145)return
      if(send({type:'choice',n,seq:p.seq})){
        lastTap=now
        navigator.vibrate?.(12)
      }
    }
    const tour=!!items[1]&&mode!=='chat'
    deck.toggleAttribute('data-tour',tour)
    el('nextTown').hidden=!tour
    el('nextTown').onclick=tour?pick(1):null
    replies.replaceChildren(...(tour?items.slice(0,1):items).map((label,n)=>{
      if(!label)return null
      const button=document.createElement('button')
      button.type='button';button.textContent=label
      button.dataset.mark=mode==='chat'?String(n+1):mode==='craft'?'×':'◆'
      button.onclick=pick(n)
      return button
    }).filter(Boolean))
  }
  window.padInput=p=>{
    if(!playing())return
    if(contact?.bend&&(p.dodge||p.jump||(p.element&&p.element!==contact.element)))resetShot()
    // Keep a just-tapped element until its echo arrives. Releasing the
    // selector sends element 0, and a guard can arrive before the next tick.
    if(sticks&&(info.guard127||fieldBend(info))&&p.element&&p.element!==controls.element){
      pendingElement=p.element
      pendingUntil=performance.now()+500
    }
    const changed=['element','jump','boost','dodge','vertical','looking'].some(k=>controls[k]!==p[k])
    controls={...neutral(),...p}
    if(controls.element)ink.select(controls.element)
    if(changed){cancelAnimationFrame(task);pulse()}
    else if(!task)task=requestAnimationFrame(pulse)
  }
  let serial=0
  window.padCast=(path,element)=>{
    if(sticks||!canBend())return false
    const stroke=serial=serial%2147483647+1
    return send({type:'cast',path,element,stroke})&&stroke
  }
  function end(mode,message){
    final=true;live=false;clearTimeout(retry);clear();ink.enable(false);ui.status(mode,message);keep(null);key=pin=''
    window.joinPad.show(mode,message,digits=>{
      pin=digits;final=false;until=0;connect()
    })
  }
  function connect(){
    if(final||pending||live||document.hidden)return
    if(!pin&&(!key||!/^[a-zA-Z0-9_-]{24}$/.test(key)))return end('join','Press U on your computer, then enter the six digits shown in the game.')
    pending=true;clearTimeout(retry)
    ui.status('linking','Connecting to the game…')
    const s=ws=new WebSocket('ws://'+location.host+'/link')
    const expire=setTimeout(()=>{if(ws===s&&pending)s.close()},3400)
    s.onopen=()=>{if(s===ws)send(pin?{type:'pair',pin}:{type:'pair',key})}
    s.onmessage=({data})=>{
      if(ws!==s)return
      const p=JSON.parse(data)
      if(p.type==='refused'){ink.receipt(p.stroke,'Recovering');return}
      if(p.type==='paired'){
        clearTimeout(expire);pin='';key=p.key;keep(key);live=true;pending=false;until=0
        ui.status('connected','Linked');pulse()
      }else if(p.type==='game'&&live){
        // Even when both layouts look the same, don't carry an aimed shot,
        // jump, held guard or movement across the edge of a fight.
        const was=playing(),changedMode=was&&(inDuel(p)!==inDuel(info)||!!p.practice125!==!!info.practice125||
          !!p.world!==!!info.world||!!p.chat!==!!info.chat||!!p.craft!==!!info.craft||p.market!==info.market)
        info=p
        if(was&&(!playing()||changedMode))clear()
        // A neutral frame must reach the computer before the first post-map tap.
        if((!was||changedMode)&&playing()){controls=neutral();pulse()}
        if(pendingElement&&(pendingElement===p.element||performance.now()>pendingUntil))pendingElement=0
        setPad(p)
        ink.suggest(canBend()?p.suggest||0:0)
        if(!controls.element)ink.select(p.element)
        town(playing()?p:null)
        ui.game(pendingElement?{...p,element:pendingElement}:p)
        if(!sticks&&p.stroke)ink.receipt(p.stroke,p.feedback)
        else if(!sticks&&p.feedback)ink.feedback(p.feedback)
      }
    }
    s.onclose=({code})=>{
      clearTimeout(expire);if(ws!==s)return
      pending=live=false;info=null;clear();ink.enable(false);town(null)
      if(code===4005)return end('expired','Wait 30 seconds or scan Quick pair on your computer.')
      if(pin&&code===4001)return end('expired','Check the six digits on your computer and try again.')
      if(code===4001||code===4004)return end('expired','Press U on your computer and enter the new code.')
      if(code===4002&&!until)return end('busy','Another phone is connected. Press U on the computer to disconnect it.')
      if(pin)return end('expired','Open the phone panel on your computer and check Wi-Fi.')
      if(!until)until=Date.now()+14500
      if(Date.now()>until)return end('expired','Check Wi-Fi, then press U on the computer to pair again.')
      ui.status('offline','Reconnecting to the computer…')
      retry=setTimeout(connect,550)
    }
  }
  setInterval(()=>{if(live&&performance.now()-sentAt>85)pulse()},50)
  function leave(){
    clear()
    if(ws?.readyState===1||ws?.readyState===0)ws.close()
  }
  addEventListener('pagehide',leave)
  addEventListener('pageshow',connect)
  addEventListener('blur',clear)
  addEventListener('orientationchange',clear)
  addEventListener('padlayoutchange',clear)
  document.addEventListener('visibilitychange',()=>document.hidden?leave():connect())
  connect()
})()
