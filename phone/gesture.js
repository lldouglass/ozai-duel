// Resolve a stroke only after it ends. A second pointerdown within the
// prefix window takes ownership of the first stroke's pending cast.
'use strict';
class Swipes {
  constructor(show,cast,timer=globalThis,taps=false){
    this.taps=taps
    this.show=show;this.cast=cast;this.timer=timer;this.reset()
  }
  reset(){
    this.timer.clearTimeout(this.timeout);this.path='';this.active=false;this.wait=0;this.invalid=false
  }
  start(x,y,now,threshold,element){
    if(this.active)return
    if(this.wait&&(now>this.wait||this.element!==element))this.resolve()
    this.timer.clearTimeout(this.timeout)
    // A tap is a separate gesture. Neither half of a combo can turn into
    // one, even if a diagonal or aborted stroke finishes where it began.
    this.tap=this.taps&&!this.path
    this.element=element;this.wait=0;this.active=true;this.x=x;this.y=y
    this.t=now;this.lastSegment=now;this.threshold=threshold;this.axis=''
    this.show(this.path,'drawing')
  }
  point(x,y,now){
    if(!this.active||this.invalid)return
    // Give each leg of a continuous turn its own window. A deliberate
    // two-leg drawing can take longer than a single quick flick.
    if(now-this.t>1440||now-this.lastSegment>550){this.invalid=true;return}
    const dx=x-this.x,dy=y-this.y,ax=Math.abs(dx),ay=Math.abs(dy)
    if(this.tap&&Math.hypot(dx,dy)>Math.min(12,this.threshold*.56))this.tap=false
    if(Math.max(ax,ay)<this.threshold||Math.max(ax,ay)<Math.min(ax,ay)*1.12)return
    const dir=ax>ay?dx>0?'R':'L':dy>0?'D':'U'
    if(dir===this.axis&&now-this.legStart>720){this.invalid=true;return}
    this.x=x;this.y=y;this.lastSegment=now
    if(dir!==this.axis){
      this.legStart=this.axis?now:this.t
      this.path+=dir;this.axis=dir
      this.invalid=!['U','D','UR','UL','DU'].includes(this.path)
      this.show(this.path,this.invalid?'invalid':'drawing')
    }
  }
  end(x,y,now){
    if(!this.active)return
    this.point(x,y,now);this.active=false
    if(this.tap&&!this.axis&&!this.invalid&&now-this.t<=270){
      const e=this.element;this.reset();this.cast('T',e);return
    }
    if(this.invalid||!this.axis){this.show(this.path,'invalid');this.reset();return}
    if(this.path.length===2){this.resolve();return}
    const gap=this.path==='U'?200:350
    this.wait=now+gap
    this.show(this.path,'pending')
    this.timeout=this.timer.setTimeout(()=>this.resolve(),gap)
  }
  resolve(){
    const path=this.path,element=this.element
    this.reset()
    if(['U','UR','UL','DU'].includes(path))this.cast(path,element)
    else this.show(path,'invalid')
  }
}
if(typeof module!=='undefined')module.exports={Swipes}
if(typeof document!=='undefined')(()=>{
  const bend=document.getElementById('bend')
  const moves=[null,['Flame lance','Sun guard','Comet fall'],['Water whip','Healing tide','Tidal break'],['Wind blade','Gale step','Cyclone'],['Stone fist','Bulwark','Fault line']]
  const arrows={U:'↑',D:'↓',R:'→',L:'←'}
  const label=p=>p==='T'?'Tap':Array.from(p,c=>arrows[c]).join(' ')
  const variant=p=>p==='U'||p==='T'?0:p==='DU'?2:1
  const paint=['','var(--fire)','var(--water)','var(--air)','var(--earth)']
  const style=document.createElement('style')
  style.textContent=`
    #bend{touch-action:none;isolation:isolate;container-type:size}
    #bend *{pointer-events:none;-webkit-user-select:none;user-select:none}
    #bend .g-field,#bend .g-trail,#bend .g-read,#bend .g-rules{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
    #bend .g-field{color:var(--aim,var(--e));opacity:.27;bottom:24%;transition:opacity 120ms}
    #bend .g-field svg{height:118%;width:100%;overflow:visible}
    #bend .g-trail{width:100%;height:100%;overflow:visible;z-index:2;transition:opacity 135ms}
    #bend .g-flare{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,var(--pulse,var(--e)),transparent 72%)}
    #bend[data-ink="cast"] .g-flare{animation:swell .54s ease-out}
    @keyframes swell{from{opacity:.54;transform:scale(.45)}to{opacity:0;transform:scale(1.45)}}
    #bend .g-rules{flex-direction:column;color:var(--ivory);transition:opacity .14s}
    #bend .g-main{height:68%;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4cqh;padding-top:5cqh;color:var(--aim,var(--e));text-shadow:0 2px 8px #04111e;background:radial-gradient(ellipse at 50% 78%,color-mix(in srgb,currentColor 14%,transparent),transparent 70%)}
    #bend .g-main strong{font:normal min(11.4cqw,16.8cqh)/1 var(--serif);letter-spacing:-.025em;color:var(--ivory)}
    #bend .g-main small{text-transform:uppercase;font:750 clamp(10px,min(4.4cqw,7.5cqh),22px)/1 var(--sans);letter-spacing:.15em}
    #bend .g-legend{display:grid;grid-template-columns:repeat(3,1fr);width:94%;height:32%;border-top:1px solid #eed18c52;align-items:center;padding:1cqh 0 4cqh}
    #bend .g-legend>div{display:flex;flex-direction:column;text-align:center;gap:1.6cqh;align-items:center}
    #bend .g-legend svg{height:10cqh;max-width:96%;color:var(--e)}
    #bend .g-legend span{font:650 clamp(9px,min(4.35cqw,7cqh),19px)/1.1 var(--sans)}
    #bend[data-ink=cast] .g-trail{opacity:.22}
    #bend .g-read{z-index:3;flex-direction:column;gap:5cqh;text-shadow:0 2px 4px #051220,0 1px 16px #08131a;opacity:0}
    #bend .g-signs{font:600 26cqh/.9 Arial,sans-serif;color:var(--pulse,var(--e));white-space:pre;text-shadow:0 2px 6px #04111e,0 0 22px #051220}
    #bend[data-tap] .g-signs{font:750 8cqh/1 var(--sans);text-transform:uppercase;letter-spacing:.18em}
    #bend .g-move{font:normal min(11cqw,17cqh)/1.05 var(--serif);color:var(--ivory)}
    #bend[data-ink] .g-read{opacity:1}
    #bend[data-ink] .g-rules{opacity:0}
    #bend[data-ink=invalid] .g-signs{font-size:18cqh;color:var(--gold)}
    #bend[data-ink=invalid] .g-move{font:600 7.5cqh var(--sans)}
    #bend[data-ink=drawing] .g-field,#bend[data-ink=pending] .g-field{opacity:.55}
    #bend[data-ink=cast] .g-read{animation:inscribe .24s ease-out}
    @keyframes inscribe{from{transform:scale(.86)}to{transform:scale(1)}}
  `
  document.head.appendChild(style)
  const arrow=a=>'<g transform="translate(17 20) rotate('+a+')"><path d="M0 15V-15M-11 -4L0 -15L11 -4"/></g>'
  const signs=i=>'<svg viewBox="0 0 '+(i?72:34)+' 40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.7">'+arrow(i===2?180:0)+(i?'<g transform="translate(37 0)">'+arrow(i===1?90:0)+'</g>':'')+'</svg>'
  bend.innerHTML=`<div class="g-field"><svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" stroke-width=".65"><circle r="87" stroke-dasharray="2 6"/><path d="M-81 0a81 81 0 0 1 162 0M81 12a82 82 0 0 1-162 0" stroke-dasharray="71 12 86 9"/><path d="M-90 0h-50M90 0h50M0-77v-18M0 77v18"/><circle r="68" opacity=".35"/></svg></div><div class="g-flare"></div>
  <div class="g-rules"><div class="g-main"><small></small><strong>Tap to strike</strong></div><div class="g-legend">${[0,1,2].map(i=>'<div>'+signs(i)+'<span></span></div>').join('')}</div></div>
  <div class="g-read"><div class="g-signs"></div><div class="g-move"></div></div><canvas class="g-trail"></canvas>`
  const canvas=bend.querySelector('canvas'),ctx=canvas.getContext('2d'),glyph=bend.querySelector('.g-signs'),name=bend.querySelector('.g-move')
  let id=null,element=2,marks=[],raf=0,fade,box,color,live=false,suggest=0
  let context=''
  const quick=()=>moves[suggest]?suggest:element
  const hints=bend.querySelectorAll('.g-legend span')
  function update(){
    const aim=quick()
    bend.style.setProperty('--aim',paint[aim])
    bend.querySelector('.g-main small').textContent=context?'Action':moves[aim][0]
    bend.querySelector('.g-main strong').textContent=context?'Tap · '+context:'Tap to strike'
    hints.forEach((el,i)=>el.textContent=moves[element][i])
    bend.setAttribute('aria-label','Tap for '+(context||moves[aim][0])+'. Swipe up for '+moves[element][0]+', up then right for '+moves[element][1]+', down then up for '+moves[element][2])
  }
  let awaiting=0,recognized=''
  function reset(){
    awaiting=0;clearTimeout(fade);delete bend.dataset.ink
    if(id!==null&&bend.hasPointerCapture(id))bend.releasePointerCapture(id)
    swipe.reset();id=null;marks=[];ctx.clearRect(0,0,canvas.width,canvas.height)
  }
  function draw(now){
    ctx.clearRect(0,0,canvas.width,canvas.height)
    marks=marks.filter(p=>now-p.t<440)
    for(let i=0;i<marks.length;i++){
      const b=marks[i],a=marks[i-1],f=Math.min(1,Math.max(0,1-(now-b.t)/440))
      if(!a||b.start)continue
      ctx.globalAlpha=f;ctx.lineCap='round'
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
      ctx.strokeStyle=color;ctx.lineWidth=3+f*7;ctx.shadowColor=color;ctx.shadowBlur=14;ctx.stroke()
      ctx.lineWidth=f*3.5;ctx.shadowBlur=0;ctx.strokeStyle='#fffdf0';ctx.stroke()
    }
    const end=marks.at(-1)
    if(end){ctx.fillStyle='#fffee7';ctx.beginPath();ctx.arc(end.x,end.y,4.5,0,Math.PI*2);ctx.fill()}
    ctx.globalAlpha=1
    raf=marks.length?requestAnimationFrame(draw):0
  }
  function mark(x,y,start=false){
    marks.push({x,y,start,t:performance.now()})
    if(!raf)raf=requestAnimationFrame(draw)
  }
  function show(p,state){
    clearTimeout(fade);bend.dataset.ink=state
    // A clean tap resolves on release. Avoid flashing a second instruction
    // beneath the finger while we wait for the first directional segment.
    if(!p&&state==='drawing'){delete bend.dataset.ink;return}
    const target=p==='T'?quick():element
    bend.toggleAttribute('data-tap',p==='T')
    bend.style.setProperty('--pulse',paint[target])
    glyph.textContent=p?label(p):'·'
    name.textContent=state==='invalid'?'Try again':!p?'Tap or swipe':p==='D'?'Now swipe up':moves[target][variant(p)]
    if(state==='cast'||state==='invalid')fade=setTimeout(()=>{delete bend.dataset.ink},state==='cast'?880:420)
  }
  const swipe=new Swipes(show,(path,e)=>{
    const seq=live&&element===e&&window.padCast?.(path,e)
    if(!seq){reset();return}
    awaiting=seq
    show(path,'sent')
    recognized=name.textContent;name.textContent='…'
    fade=setTimeout(()=>receipt(seq,'No response'),850)
  },window,true)
  function receipt(seq,text){
    if(!seq||seq!==awaiting||bend.dataset.ink!=='sent')return
    awaiting=0
    clearTimeout(fade)
    const action=text?.startsWith('+ '),ok=!text||action
    bend.dataset.ink=ok?'cast':'invalid'
    name.textContent=action?text.slice(2):text||recognized
    if(text){glyph.textContent=action?'✓':'·';bend.toggleAttribute('data-tap',true)}
    if(ok)navigator.vibrate?.(18)
    fade=setTimeout(()=>{delete bend.dataset.ink},text?795:880)
  }
  function coords(e){return box.point(e)}
  bend.addEventListener('pointerdown',e=>{
    if(!live||id!==null||e.button>0)return
    e.preventDefault();id=e.pointerId;bend.setPointerCapture(id)
    box=window.padBox(canvas)
    const dpr=Math.min(devicePixelRatio,2)
    canvas.width=box.width*dpr;canvas.height=box.height*dpr;ctx.scale(dpr,dpr)
    color=getComputedStyle(bend).getPropertyValue('--e').trim()||'#ffe7ad'
    const [x,y]=coords(e)
    swipe.start(x,y,e.timeStamp,Math.max(17,Math.min(28,box.height*.128)),element);mark(x,y,true)
  })
  bend.addEventListener('pointermove',e=>{
    if(e.pointerId!==id)return
    const points=e.getCoalescedEvents?.()
    for(const m of points?.length?points:[e]){
      const [x,y]=coords(m);mark(x,y);swipe.point(x,y,m.timeStamp)
    }
  })
  bend.addEventListener('pointerup',e=>{
    if(e.pointerId!==id)return
    id=null;const [x,y]=coords(e);mark(x,y);swipe.end(x,y,e.timeStamp)
  })
  for(const event of ['pointercancel','lostpointercapture'])bend.addEventListener(event,e=>{if(id===e.pointerId)reset()})
  window.addEventListener('resize',reset)
  window.bending={receipt,reset,enable(on){live=on;if(!on)reset()},
    context(word){if(context!==word){context=word;update()}},
    suggest(e){if(e!==suggest){suggest=e;update()}},
    select(e){
      if(!moves[e]||e===element)return
      if(!bend.hasAttribute('data-tap')||!['cast','sent'].includes(bend.dataset.ink))reset()
      element=e;update()
    },
    feedback(text){if(id===null&&bend.dataset.ink==='cast'&&text){name.textContent=text;bend.dataset.ink='invalid'}}
  }
  update()
})()
