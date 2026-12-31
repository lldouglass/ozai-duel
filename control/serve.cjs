// Two listeners: only the loopback side can load or control the game host.
// The Wi-Fi listener exists only while the game has a pairing session.
const os=require('node:os'), fs=require('node:fs'), path=require('node:path')
const {createHash,randomBytes,randomInt,timingSafeEqual}=require('node:crypto')
const {createServer}=require('node:http')
const {WebSocketServer,WebSocket,qr}=require('./transport.cjs')
const here=path.resolve(__dirname,'..')
const token=()=>randomBytes(18).toString('base64url')
const makePin=()=>String(randomInt(1000000)).padStart(6,'0')
const mime={'.jpg':'image/jpeg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.png':'image/png'}
const equal=(a,b)=>!!b&&typeof a==='string'&&/^[A-Za-z0-9_-]{24}$/.test(a)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const ipnum=ip=>ip.split('.').reduce((a,v)=>(a<<8)|Number(v),0)
const local=ip=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
function wifi(){
 const all=Object.entries(os.networkInterfaces()).sort(([a],[b])=>Number(b==='en0')-Number(a==='en0'))
 for(const [name,list] of all){
   if(!/^(en\w+|wl\w+|eth\d+|wi-fi(?: \d+)?|ethernet(?: \d+)?|wireless network connection(?: \d+)?)$/i.test(name))continue
   const nic=list.find(i=>i.family==='IPv4'&&!i.internal&&local(i.address))
   if(nic)return nic
 }
}
function qrBits(url){
 const code=qr(0,'M'); code.addData(url,'Byte'); code.make()
 const n=code.getModuleCount()
 return Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>code.isDark(r,c)?'1':'0').join(''))
}
const send=(s,v)=>{if(s?.readyState===1&&s.bufferedAmount<65536)s.send(JSON.stringify(v))}
const decode=(b,binary)=>{if(!binary)try{const p=JSON.parse(b.toString()); if(p&&typeof p==='object'&&!Array.isArray(p))return p}catch{}}
const axis=n=>Number.isFinite(n)&&Math.abs(n)<=1
function checkInput(p){
 if(!['x','y','turn'].every(k=>Number.isFinite(p[k])&&Math.abs(p[k])<=1))return
 if(![-1,0,1].includes(p.vertical))return
 if(!['jump','boost','dodge'].every(k=>typeof p[k]==='boolean'))return
 if(!Number.isInteger(p.element)||p.element<0||p.element>4)return
 const {x,y,turn,vertical,jump,boost,dodge,element}=p
 const out={type:'input',x,y,turn,vertical,jump,boost,dodge,element}
 if('sticks' in p){
   if(typeof p.sticks!=='boolean')return
   out.sticks=p.sticks
 }
 // Vertical look is independent of the climb / dive buttons. Older
 // layouts only have horizontal turn and do not send these fields.
 if('lookY' in p||'looking' in p){
   if(typeof p.looking!=='boolean'||!axis(p.lookY))return
   out.looking=p.looking
   out.lookY=p.looking?p.lookY:0
 }
 if(['aimKind','aimX','aimY'].some(k=>k in p)){
   const {aimKind,aimX,aimY}=p
   if(![0,1,2].includes(aimKind)||!axis(aimX)||!axis(aimY))return
   if(aimKind&&Math.hypot(aimX,aimY)>0)Object.assign(out,{aimKind,aimX,aimY})
 }
 return out
}
function serve(port=4860,padPort=port){
 const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false,clientTracking:true})
 const desktop=['127.0.0.1:'+port,'localhost:'+port]
 // Both QR pairing and the installed controller start at the root.
 const pads=new Map([['/','phone/index.html'],['/classic','phone/index.html'],['/simple','phone/pad62.html'],['/pad.js','phone/pad.js'],['/gesture.js','phone/gesture.js'],
   ['/join.css','phone/join.css'],['/join.js','phone/join.js'],['/manifest.webmanifest','phone/manifest.webmanifest'],['/icon.png','phone/icon.png']])
 const hostFiles=new Map([['/','game/index.html'],['/play','game/world.html'],['/city.jpg','game/city.jpg'],['/duel.png','game/duel.png']])
 let owner=null, phone=null, lan=null, nic=null, addr='',ticket='',resume='',renew=0,grace=0,last=0,holding=false,game
 // The attempt budget spans clients, refreshed codes and monitor reconnects.
 // A lockout never blocks the long random QR key or a valid reconnect.
 let pin='',misses=0,blockedUntil=0
 const allowed=(req,mac)=>mac?desktop.includes(req.headers.host)&&req.socket.remoteAddress==='127.0.0.1':
   !!owner&&!!nic&&req.headers.host===addr&&local(req.socket.remoteAddress)&&
   ((ipnum(nic.address)^ipnum(req.socket.remoteAddress))&ipnum(nic.netmask))===0
 function http(mac){
   const server=createServer({requestTimeout:6000,headersTimeout:5000,keepAliveTimeout:2000},(req,res)=>{
     const fail=n=>{res.writeHead(n);res.end()}
     if(!allowed(req,mac))return fail(403)
     if(!['HEAD','GET'].includes(req.method))return fail(405)
     if(req.url==='/favicon.ico')return fail(204)
     const file=(mac?hostFiles:pads).get(req.url)
     if(!file)return fail(404)
     if(mac){
       const source=path.join(here,file)
       let stat
       try{stat=fs.statSync(source)}catch{return fail(503)}
       const isImage=file.endsWith('.png')
       res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Content-Length':stat.size,'Cache-Control':isImage?'private, max-age=3600':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
       'Content-Security-Policy':"default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:; connect-src 'self' ws://"+req.headers.host+" blob: data:; worker-src blob:"})
       if(req.method==='HEAD')return res.end()
       const stream=fs.createReadStream(source)
       res.once('close',()=>stream.destroy());stream.on('error',()=>res.destroy()).pipe(res);return
     }
     let data
     try{data=fs.readFileSync(path.join(here,file))}catch{return fail(503)}
     const html=file.endsWith('.html')
     const inline=!mac&&html?[...data.toString().matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>"'sha256-"+createHash('sha256').update(m[1]).digest('base64')+"'").join(' '):''
     const scripts=mac?"'unsafe-inline'":inline
     res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
       'Content-Security-Policy':"default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'self' "+scripts+(mac?" 'wasm-unsafe-eval'":"")+"; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:; connect-src 'self' ws://"+req.headers.host+(mac?' blob: data:':'')+"; worker-src blob:"+(mac?'':"; manifest-src 'self'")})
     res.end(req.method==='HEAD'?undefined:data)
   })
   server.maxConnections=32
   server.on('upgrade',(req,socket,head)=>{
     if(!allowed(req,mac)||req.method!=='GET'||req.url!==(mac?'/screen':'/link')||
        req.headers.origin!=='http://'+req.headers.host||req.headers['sec-websocket-protocol']||wss.clients.size>=16)
       return socket.destroy()
     wss.handleUpgrade(req,socket,head,s=>{s.on('error',()=>s.terminate());mac?monitor(s):pair(s)})
   })
   return server
 }
 function stopLAN(){
   const old=lan
   lan=nic=null;addr=resume=ticket=pin='';renew=grace=0;game=null
   for(const s of wss.clients)if(s!==owner)s.close(4001,'Ended')
   phone=null
   if(old){old.close();old.closeAllConnections()}
 }
 function offer(){
   if(!lan?.listening||phone)return
   grace=0;resume='';ticket=token();renew=Date.now()+300000
   const previous=pin
   do {pin=makePin()} while(pin===previous)
   const home='http://'+addr+'/',link=home+'#'+ticket
   send(owner,{type:'offer',link,pin,rows:qrBits(link),homeRows:qrBits(home)})
 }
 function monitor(s){
   if(owner)return s.close(4002,'Screen busy')
   owner=s
   s.on('close',()=>{if(owner!==s)return;stopLAN();owner=null})
   s.on('message',(data,bin)=>{
     if(s!==owner)return
     const p=decode(data,bin)
     if(p?.type==='game'){game=p;send(phone,p)}
     if(p?.type==='renew'&&!phone)offer()
   })
   nic=wifi()
   if(!nic)return s.close(4003,'Connect to Wi-Fi')
   addr=nic.address+':'+padPort
   const server=lan=http(false)
   server.on('error',e=>{if(lan===server)s.close(e.code==='EADDRINUSE'?4006:4003,'Wi-Fi unavailable')})
   server.listen(padPort,nic.address,()=>{if(server===lan)offer()})
 }
 function release(s){
   if(s!==phone)return
   phone=null;grace=Date.now()+16000
   send(owner,{type:'release'});send(owner,{type:'away'})
 }
 function pair(s){
   let auth=false,period=Date.now(),count=0,lastMove=0,lastChoice=0,lastGuard=0
   const wait=setTimeout(()=>s.close(4001,'Scan again'),3500)
   s.on('close',()=>{clearTimeout(wait);release(s)})
   s.on('message',(data,bin)=>{
     if(s.readyState!==WebSocket.OPEN)return
     const now=Date.now()
     if(now-period>=1000){count=0;period=now}
     if(++count>220)return s.close(4004,'Too many inputs')
     const p=decode(data,bin)
     if(!p||!owner)return s.close(4001,'Invalid')
     if(!auth){
       if(p.type!=='pair')return s.close(4001,'Pair first')
       if(phone)return s.close(4002,'Already linked')
       if('pin' in p){
         if(now<blockedUntil)return s.close(4005,'Try again in 30 seconds')
         if(!pin||now>=renew||'key' in p||typeof p.pin!=='string'||!/^\d{6}$/.test(p.pin))
           return s.close(4001,'Enter the current code')
         if(!timingSafeEqual(Buffer.from(p.pin),Buffer.from(pin))){
           if(++misses>=5){misses=0;blockedUntil=now+30000;offer()}
           return s.close(4001,'Enter the current code')
         }
         misses=0
       }else if(!((now<renew&&equal(p.key,ticket))||(now<grace&&equal(p.key,resume))))return s.close(4001,'Scan again')
       clearTimeout(wait)
       auth=true;phone=s;holding=false;last=now;ticket=pin='';renew=grace=0;resume=token()
       send(s,{type:'paired',key:resume});send(owner,{type:'live'})
       if(game)send(s,game)
       return
     }
     if(s!==phone)return
     if(p.type==='release'){holding=false;last=now;return send(owner,{type:'release'})}
     // v62 pad: the small MAP button, and calling Appa from the map.
     if(p.type==='menu'){
       if(!['map','appa'].includes(p.act))return s.close(4004,'Unsupported input')
       if(now-lastChoice<300||game?.state!=='play')return
       lastChoice=last=now;send(owner,{type:'menu',act:p.act});return
     }
     if(p.type==='choice'){
       const {n,seq}=p
       if(!Number.isInteger(n)||n<0||n>3||!Number.isInteger(seq)||seq<0||seq>2**31)
         return s.close(4004,'Unsupported input')
       if(now-lastChoice<110||game?.state!=='play'||game.map||
          seq!==game.seq||!Array.isArray(game.choices)||!game.choices[n])return
       lastChoice=last=now;send(owner,{type:'choice',n,seq});return
     }
     // Stream previews separately from the single release that commits a shot.
     // A guard is one edge, never a held control or a synthetic key.
     if(p.type==='block'){
       if(!Number.isInteger(p.element)||p.element<1||p.element>4)return s.close(4004,'Invalid guard')
       if(now-lastGuard<100||game?.state!=='play'||game.paused||game.map||!game.guard127)return
       lastGuard=last=now;send(owner,{type:'block',element:p.element});return
     }
     if(p.type==='shot'){
       const {kind,x,y}=p
       if(![1,2].includes(kind)||!axis(x)||!axis(y))return s.close(4004,'Invalid shot')
       if(now-lastMove<95||game?.state!=='play'||game.map||game.market||game.chat||game.craft)return
       lastMove=last=now;send(owner,{type:'shot',kind,x,y});return
     }
     if(p.type==='cast'&&['U','UR','UL','DU','T'].includes(p.path)&&Number.isInteger(p.element)&&p.element>=1&&p.element<=4){
       const stroke=Number.isSafeInteger(p.stroke)&&p.stroke>0&&p.stroke<2147483648?p.stroke:undefined
       if(now-lastMove<95){
         if(stroke)send(s,{type:'refused',stroke})
         return
       }
       lastMove=last=now;send(owner,{type:'cast',path:p.path,element:p.element,stroke});return
     }
     const input=p.type==='input'&&checkInput(p)
     if(!input)return s.close(4004,'Unsupported input')
     holding=!!(input.x||input.y||input.turn||input.looking||input.vertical||input.jump||input.dodge||input.boost||input.element||input.aimKind)
     last=now;send(owner,input)
   })
 }
 const mac=http(true)
 const clock=setInterval(()=>{
   const now=Date.now()
   if(phone&&now-last>(holding?600:4000)){const old=phone;release(old);old.terminate()}
   if((renew&&now>=renew)||(grace&&now>=grace))offer()
 },75)
 clock.unref()
 mac.listen(port,'127.0.0.1')
 return {mac,close(){clearInterval(clock);stopLAN();for(const s of wss.clients)s.terminate();mac.close();mac.closeAllConnections()}}
}
module.exports={serve,qrBits,checkInput}
