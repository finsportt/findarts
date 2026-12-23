// Kamera osana peliä: etsii taulun, lukee tikat ja kertoo tuloksen pelille.
// Tunnistus on tiedostossa engine.js, ja se lasketaan omassa säikeessä.
import{RR,setRR,RINGS,pol,proj,homog,refine,autoFind,CORNERS,score,tracker,N,PX,HALF}from'./engine.js';
const CSS=`
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
:host{display:block;color:var(--ink);font:16px/1.4 Barlow,system-ui,sans-serif;overflow-x:clip;-webkit-tap-highlight-color:transparent}
h1,h2,p,ol{margin:0}
button,.btn{font:600 17px/1.2 Barlow,system-ui,sans-serif;color:inherit;border:0;border-radius:14px;min-height:48px;padding:8px 16px;background:var(--soft);cursor:pointer;touch-action:manipulation;transition:transform .15s,background .2s}
button:hover{background:var(--soft2)}button:active{transform:scale(.96)}button:disabled{opacity:.4}
.go,.go:hover{background:var(--acc);color:#fff}
:focus-visible,.btn:focus-within{outline:3px solid var(--ink);outline-offset:2px}
#start{display:grid;gap:16px;max-width:620px}
#start h2{font-size:24px}ol{padding-left:22px;display:grid;gap:8px}
.btn{position:relative;display:grid;place-items:center;text-align:center}.btn input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}
.mut{color:var(--mut);font-size:15px}
#work{display:grid;gap:14px}
#stage{position:relative;background:#120e0c;border-radius:14px;overflow:hidden;touch-action:pan-y}#stage.hand{touch-action:none}
#stage{margin:auto}#stage canvas#view,#vid{position:absolute;inset:0;width:100%;height:100%;display:block}
#live{display:flex;align-items:center;gap:8px;font-size:15px;color:var(--mut);margin-top:8px;min-height:24px}#live i{width:12px;height:12px;border-radius:50%;background:var(--mut);flex:none}#live.ok i{background:var(--sky)}#live.bad i{background:#6b778c}
#snap{display:block;width:100%;border-radius:14px}#sn p{margin-bottom:6px}
#loupe{position:absolute;width:132px!important;height:132px;border-radius:50%;border:3px solid #fff;pointer-events:none;top:10px;left:10px}
#st{font-weight:600;font-size:18px;min-height:26px}
.row{display:flex;gap:8px;flex-wrap:wrap}.row>*{flex:1 1 130px}
#side{display:grid;gap:14px;align-content:start}
#now{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#now button{height:92px;font-size:32px;font-weight:700;padding:4px;display:grid;place-content:center;gap:2px}
#now small{font-size:13px;font-weight:500}
#now .has{background:var(--acc);color:#fff}#now .un{background:var(--sky);color:#07080b}#now .fix{background:#fff;color:#07080b}
#sum{font-size:72px;font-weight:700;line-height:1;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
#sum small{font-size:17px;font-weight:500;letter-spacing:0;color:var(--mut);margin-left:10px}
#acc{background:var(--soft);border-radius:14px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px}
#acc b{font-size:30px;line-height:1}
#hist{display:grid;gap:6px}#hist div{display:flex;gap:6px;align-items:center}
#hist button{min-height:44px;font-size:16px;padding:4px 12px;flex:1}#hist .fix{background:#fff;color:#07080b}#hist b{width:52px;text-align:right;font-size:20px}
dialog{border:0;background:var(--bg);color:var(--ink);width:100%;max-width:480px;margin:auto auto 0;border-radius:24px 24px 0 0;padding:20px}
dialog::backdrop{background:#120c0aa0}dialog h2{font-size:24px;margin-bottom:12px}
#mul,#num{display:grid;gap:6px;grid-template-columns:repeat(3,1fr);margin-bottom:10px}#num{grid-template-columns:repeat(5,1fr)}
#mul [aria-pressed=true]{background:var(--ink);color:var(--bg)}#num button{padding:0;font-size:20px;height:52px}
input[type=range]{width:100%;min-height:44px;accent-color:var(--acc)}
@media(min-width:760px){#work{grid-template-columns:minmax(0,1.3fr) minmax(280px,1fr);gap:24px}dialog{margin:auto;border-radius:14px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
/* Pieni esikatselu pelin vieressä: vain kuva näkyy */
:host([mini]) #side,:host([mini]) #live,:host([mini]) #zl,:host([mini]) #start{display:none}
:host([mini]) #work{display:block}:host([mini]) #stage{max-width:none!important;aspect-ratio:1!important;border-radius:14px}:host([mini]) #vid{object-fit:cover}:host([mini]) #view{object-fit:cover}
`;
const HTML=`
<section id="start">
  <ol><li>Put the phone on a stand so that the whole board is visible and fills most of the picture.</li><li>Take the darts out of the board.</li><li>Start the camera. The app finds the board by itself and draws blue lines over it.</li><li>Throw at your normal pace. Tap a score if it is wrong.</li></ol>
  <button class="go" id="cam">Start camera</button>
  <label class="btn" hidden>Try with photos<input type="file" id="files" accept="image/*" multiple></label>
  <p class="mut">The picture is processed only on this device. Only the scores are sent to the game.</p>
  <p id="err" role="alert"></p>
</section>
<section id="work" hidden>
  <div>
    <div id="stage"><video id="vid" playsinline autoplay muted></video><canvas id="view"></canvas><canvas id="loupe" width="264" height="264" hidden></canvas></div>
    <p id="live"><i></i><span></span></p>
    <label id="zl" hidden>Zoom<input type="range" id="zoom"></label>
  </div>
  <div id="side">
    <p id="st" role="status"></p>
    <div id="calb" class="row"><button id="shot">Align by hand</button><button class="go" id="ok">Board is empty, start</button></div>
    <div id="play" style="display:none;gap:14px">
      <div id="now"></div>
      <div id="sum"></div>
      <div class="row"><button id="clr">New turn</button><button id="recal">Align again</button></div>
      <div id="acc"><span>Camera was right<br><span class="mut" id="acn"></span></span><b id="acp"></b></div>
      <div id="hist"></div>
      <div id="sn"><p class="mut">What the camera last saw</p><canvas id="snap"></canvas></div>
      <div class="row"><button id="copy">Copy report</button><button id="zero">Reset results</button><button id="bp">Beep: on</button></div>
    </div>
    <button id="stop">Stop</button>
  </div>
</section>
<dialog id="pick"><h2>Where did the dart land?</h2><div id="mul"><button data-m="1">Single</button><button data-m="2">Double</button><button data-m="3">Treble</button></div><div id="num"></div><div class="row"><button id="ins">A dart is missing before this</button><button id="del">No dart</button><button id="cls">Cancel</button></div></dialog>`;
let lastId=0;const fresh=()=>({id:lastId=Math.max(Date.now(),lastId+1),d:[]});
// host: elementti, johon kamera piirretään. onState(tila) kutsutaan aina, kun jokin muuttuu.
export function createCamera(host,onState){
const root=host.attachShadow({mode:'open'});root.innerHTML=`<style>${CSS}</style>${HTML}`;
const $=i=>root.getElementById(i),KEY='darts-501-kamera',view=$('view'),vc=view.getContext('2d'),vid=$('vid');
const lab=d=>!d.n?'Miss':d.n===25?(d.m===2?'Bull':'25'):['','','D','T'][d.m]+d.n,val=d=>d.n*d.m;
let mode='',photos=null,raw=document.createElement('canvas'),im=null,pts=null,H=null,dim='',marks=[],mask=null,turns=[fresh()],timer=0,stream=null,edit=null,mult=1,drag=-1,lock=null,unused=0;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s){turns=(s.turns||turns).map(q=>({...fresh(),...q}));pts=s.pts;dim=s.dim}}catch{}
// Pelille lähtevä tila: nykyinen ja edellinen vuoro kokonaan, joten yksittäisen viestin katoaminen ei haittaa
let told='';
const pack=q=>q&&{id:q.id,d:q.d.map(d=>[d.n,d.m,d.u?1:0])};
function tell(){const s={run:mode==='run',on:!!stream,t:$('st').textContent,c:pack(turns.at(-1)),p:pack(turns.at(-2))},j=JSON.stringify(s);if(j!==told){told=j;onState(s)}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({turns:turns.slice(-60),pts,dim}))}catch{}};
const say=t=>{$('st').textContent=t;tell()};
function grab(src,w,h){const k=Math.min(1,2200/Math.max(w,h));raw.width=Math.round(w*k);raw.height=Math.round(h*k);const c=raw.getContext('2d',{willReadFrequently:true});c.drawImage(src,0,0,raw.width,raw.height);im={data:c.getImageData(0,0,raw.width,raw.height).data,w:raw.width,h:raw.height}}
const frame=()=>grab(vid,vid.videoWidth,vid.videoHeight);

// ---------- Kohdistus ----------
let hand=false;
function size(){view.width=im.w;view.height=im.h;const s=$('stage').style;s.aspectRatio=im.w+'/'+im.h;s.maxWidth=`calc(70vh * ${im.w/im.h})`;vid.hidden=!!photos}
function grid(c,h,k,col){
  c.strokeStyle=col;c.lineWidth=Math.max(1.5,k);
  for(const r of RR){c.beginPath();for(let a=0;a<=360;a+=4){const p=proj(h,...pol(a,r));a?c.lineTo(...p):c.moveTo(...p)}c.stroke()}
  for(let i=0;i<20;i++){c.beginPath();c.moveTo(...proj(h,...pol(9+18*i,15.9)));c.lineTo(...proj(h,...pol(9+18*i,170)));c.stroke()}
}
const NAMES=['20|1','6|10','3|19','14|11'];
function drawCal(){
  size();if(photos)vc.drawImage(raw,0,0);const k=im.w/500;
  if(H)grid(vc,H.h,k*1.3,'#39f0ff');
  if(hand)pts.forEach((p,i)=>{vc.lineWidth=k*2;vc.strokeStyle='#fff';vc.beginPath();vc.arc(p[0],p[1],k*13,0,7);vc.stroke();vc.strokeStyle='#cf2439';vc.beginPath();vc.arc(p[0],p[1],k*15,0,7);vc.stroke();
    const a=[[0,-28],[0,-28],[0,36],[0,-28]][i];vc.font=`700 ${k*15}px Barlow,sans-serif`;vc.textAlign='center';const w=vc.measureText(NAMES[i]).width+k*12,x=Math.min(im.w-w/2,Math.max(w/2,p[0]+a[0]*k));vc.fillStyle='#cf2439';vc.fillRect(x-w/2,p[1]+(a[1]-14)*k,w,k*20);vc.fillStyle='#fff';vc.fillText(NAMES[i],x,p[1]+a[1]*k+k)});
}
const okH=q=>q&&q.hit>.6&&q.res<.75;
function result(){
  setRR(H&&H.rr?H.rr:RINGS.slice());
  if(H){const a=proj(H.h,-170,0),b=proj(H.h,170,0),c=proj(H.h,0,-170),d=proj(H.h,0,170);size.mm=(Math.min(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-d[0],c[1]-d[1]))/340).toFixed(2)}
  $('ok').disabled=!H;if(H){pts=CORNERS.map(c=>proj(H.h,...c));dim=im.w+'x'+im.h}$('stage').classList.toggle('hand',hand);$('shot').textContent=hand?'Find the board automatically':'Align by hand';
  say(H?'Board found. '+(size.mm<1.7?'It looks small: move the phone closer for better accuracy.':'Check that the blue lines sit on the lines of the board.'):hand?'Drag the red circles to the outer edge of the double ring: 20|1 is the border between 20 and 1.':'Looking for the board. The whole board must be visible.');save();drawCal();
}
function fit(){const h=homog(CORNERS,pts);H=h&&refine(im,h);if(!okH(H))H=null;result()}
function search(){
  const h=pts&&dim===im.w+'x'+im.h&&homog(CORNERS,pts);H=h?refine(im,h):null;if(!okH(H))H=autoFind(im);result();
}
// Etsii taulua elävästä kuvasta, kunnes se löytyy
function hunt(){clearTimeout(timer);if(mode!=='cal'||photos||hand)return;timer=setTimeout(()=>{if(mode!=='cal'||hand)return;try{if(alive()){frame();search()}}catch(e){oops(e)}hunt()},H?2500:500)}
function calibrate(byHand=false){
  clearTimeout(timer);mode='cal';hand=byHand;$('calb').hidden=false;$('play').style.display='none';$('ok').textContent=photos?'Read photos':'Board is empty, start';
  if(hand){if(!pts||dim!==im.w+'x'+im.h){const q=Math.min(im.w,im.h)*.33;pts=CORNERS.map(([x,y])=>[im.w/2+x/170*q,im.h/2+y/170*q]);dim=im.w+'x'+im.h}fit()}
  else{H=null;result();setTimeout(()=>{if(mode==='cal'&&!hand){search();hunt()}},60)}
}
const pos=e=>{const b=view.getBoundingClientRect(),k=Math.min(b.width/view.width,b.height/view.height);return[(e.clientX-b.left-(b.width-view.width*k)/2)/k,(e.clientY-b.top-(b.height-view.height*k)/2)/k]};
let off=[0,0];
$('stage').onpointerdown=e=>{if(mode!=='cal'||!hand)return;const p=pos(e);let m=1e9;pts.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<m){m=d;drag=i}});if(m>im.w*.16){drag=-1;return}off=[pts[drag][0]-p[0],pts[drag][1]-p[1]];$('stage').setPointerCapture(e.pointerId);H=null;loupe();drawCal()};
$('stage').onpointermove=e=>{if(drag<0)return;const p=pos(e);pts[drag]=[Math.max(5,Math.min(im.w-5,p[0]+off[0])),Math.max(5,Math.min(im.h-5,p[1]+off[1]))];loupe();drawCal()};
$('stage').onpointerup=$('stage').onpointercancel=()=>{if(drag<0)return;drag=-1;$('loupe').hidden=true;if(!photos)frame();fit()};
function loupe(){const l=$('loupe'),c=l.getContext('2d'),p=pts[drag],s=im.w/9;l.hidden=false;l.style.left=p[0]<im.w/2&&p[1]<im.h/2?'auto':'10px';l.style.right=l.style.left==='auto'?'10px':'auto';
  c.fillStyle='#000';c.fillRect(0,0,264,264);c.drawImage(photos?raw:vid,p[0]-s/2,p[1]-s/2,s,s,0,0,264,264);c.strokeStyle='#39f0ff';c.lineWidth=2;c.beginPath();c.moveTo(132,60);c.lineTo(132,204);c.moveTo(60,132);c.lineTo(204,132);c.stroke()}

// ---------- Seuranta ----------
// Laskenta tehdään omassa säikeessä, joten video ja seuraava tikka eivät odota sitä
let worker=null,local=null,jobs=new Map(),jid=0,waiting=0;
let engineText='';fetch(new URL('./engine.js',import.meta.url)).then(r=>r.ok?r.text():'').then(t=>{engineText=t.split('\nexport{')[0]}).catch(()=>{});
function boot(){
  if(worker||local)return;if(!engineText){local=tracker();return}
  try{worker=new Worker(URL.createObjectURL(new Blob([engineText+';const T=tracker();onmessage=e=>{let r;const t=performance.now();try{r=T(e.data)}catch(x){r={t:"lost",err:String(x&&x.message||x)}}r.id=e.data.id;r.ms=Math.round(performance.now()-t);postMessage(r,r.b?[r.b.buffer]:[]);T({do:"warm"})}'],{type:'text/javascript'})));
    worker.onmessage=e=>{const f=jobs.get(e.data.id);jobs.delete(e.data.id);waiting=jobs.size;if(f)f(e.data)};
    worker.onerror=e=>{oops(e);worker=null;local=tracker();for(const f of jobs.values())f({t:'lost'});jobs.clear()}}
  catch(e){local=tracker()}
}
function send(m){boot();if(local){const t=performance.now(),r=local(m);r.ms=Math.round(performance.now()-t);return Promise.resolve(r)}
  return new Promise(ok=>{m.id=++jid;jobs.set(m.id,ok);waiting=jobs.size;worker.postMessage(m,m.im?[m.im.data.buffer]:[])})}
const snap=$('snap'),qc=snap.getContext('2d');
function drawBoard(b){
  snap.width=snap.height=N;const o=qc.createImageData(N,N);for(let i=0,k=0,j=0;i<N*N;i++,k+=3,j+=4){const m=mask&&mask[i];o.data[j]=m?255:b.px[k];o.data[j+1]=m?60:b.px[k+1];o.data[j+2]=m?230:b.px[k+2];o.data[j+3]=255}
  qc.putImageData(o,0,0);dots(qc,d=>[(d.x+HALF)*PX,(d.y+HALF)*PX],1);
  overlay();
}
function overlay(){
  size();if(photos)vc.drawImage(raw,0,0);if(H){vc.globalAlpha=.55;grid(vc,H.h,im.w/900,'#39f0ff');vc.globalAlpha=1;dots(vc,d=>proj(H.h,d.x,d.y),im.w/900)}
}
function dots(c,at,k){
  marks.forEach((d,i)=>{const[x,y]=at(d);c.lineWidth=5*k;c.strokeStyle='#39f0ff';c.beginPath();c.arc(x,y,20*k,0,7);c.stroke();c.fillStyle='#fff';c.strokeStyle='#120e0c';c.lineWidth=8*k;c.font=`700 ${46*k}px Barlow,sans-serif`;c.textAlign='left';c.strokeText(i+1,x+26*k,y+16*k);c.fillText(i+1,x+26*k,y+16*k)});
}
const turn=()=>turns.at(-1);
function endTurn(){if(turn().d.length)turns.push(fresh());marks=[];mask=null}
function apply(r){
  if(r.err)oops(r.err);if(r.ms)ms=r.ms;if(r.h&&H)H={...H,h:r.h};
  if(r.next)endTurn();
  if(r.t==='empty'){if(marks.length||r.had&&turn().d.length)endTurn();if(r.px)drawBoard(r);else overlay()}
  else if(r.t==='dart'){for(const d of r.d){const q=score(d.x,d.y);marks.push(d);if(turn().d.length<3)turn().d.push({n:q.n,m:q.m,auto:lab(q),u:q.u})}mask=r.b;drawBoard(r);beep()}
  save();render();return r;
}
const TXT={empty:'Board is empty. Throw!',busy:'Someone is in front of the board.',none:'Ready for the next dart.',removed:'Remove the remaining darts.',full:'Take the darts out of the board.',lost:'The board is not clearly visible. Waiting.'};
async function begin(){
  mode='wait';say('Getting ready.');const h=H.h.slice();
  const copy={data:im.data.slice(),w:im.w,h:im.h};let r=await send({do:'init',im,h});
  // Jos selain esti oman säikeen, sama lasketaan tässä sivussa
  if(r.t!=='ready'&&local)r=await send({do:'init',im:copy,h});im={w:copy.w,h:copy.h};if(r.t!=='ready'){oops(r.err||'aloitus');calibrate();return}
  if(turn().d.length)turns.push(fresh());marks=[];mask=null;mode='run';$('calb').hidden=true;$('play').style.display='grid';drawBoard(r);render();
  if(photos)runPhotos();else{say(TXT.empty);small=seen=null;quiet=0;floor=99;since=performance.now();checks=0;shots=0;loop()}
}
async function runPhotos(){
  for(let i=1;i<photos.length;i++){say(`Reading photo ${i+1}/${photos.length}`);await new Promise(r=>setTimeout(r,60));if(mode!=='run')return;
    try{const p=await createImageBitmap(photos[i]);grab(p,p.width,p.height)}catch{say(`Photo ${i+1} could not be opened.`);return}
    const r=apply(await send({do:'step',im}));im={w:raw.width,h:raw.height};if(r.t==='lost'){say(`The board in photo ${i+1} did not match the alignment.`);return}await new Promise(r=>setTimeout(r,500))}
  say('The photos have been read. Tap a score if it is wrong.');
}
let small=null,seen=null,quiet=0;const sc=document.createElement('canvas'),sx=sc.getContext('2d',{willReadFrequently:true});
const diff=(a,b,t)=>{let n=0;for(let i=1;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>t)n++;return n};
// Tieto siitä, eläkö video: kuvien määrä ja viimeisin aika
let frames=0,lastT=-1,lastMove=0,fps=0,fpsT=0,checks=0,ms=0,errs='',floor=99,since=0,kick=0;
const alive=()=>stream&&vid.readyState>=2&&vid.videoWidth>0;
const oops=e=>{errs=String(e&&e.message||e).slice(0,120);console.error(e)};
function pulse(){
  if(!stream)return;const n=performance.now();if(vid.currentTime!==lastT){lastT=vid.currentTime;lastMove=n;frames++}
  if(n-fpsT>1000){fps=frames;frames=0;fpsT=n;const bad=n-lastMove>1800,l=$('live');l.className=bad?'bad':'ok';
    l.lastElementChild.textContent=errs?'Error: '+errs:bad?'The camera picture has frozen. Trying to continue.':`Live picture ${vid.videoWidth}×${vid.videoHeight}`+(mode==='run'?`, checks ${checks}`:'');
    if(bad&&n-kick>3000){kick=n;vid.play().catch(()=>{});if(n-lastMove>7000)restart()}}
  requestAnimationFrame(pulse);
}
async function restart(){lastMove=performance.now();try{const o=stream;const q=await navigator.mediaDevices.getUserMedia(WANT);if(o)o.getTracks().forEach(t=>t.stop());stream=q;vid.srcObject=q;await vid.play()}catch(e){oops(e)}}
// Lyhyt äänimerkki, kun tikka on luettu
let ac=null,sound=true;
function beep(){if(!sound||!ac)return;try{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.15)}catch{}}
// Kevyt liikkeen seuranta joka kuvasta. Kun tikka on osunut ja kuva rauhoittuu, otetaan kolmen kuvan keskiarvo jonoon.
let shots=0,stack=0;const acc=document.createElement('canvas'),ax=acc.getContext('2d',{willReadFrequently:true});
function loop(){clearTimeout(timer);timer=setTimeout(()=>{if(mode!=='run'||!stream)return;try{watch()}catch(e){oops(e)}loop()},40)}
function pile(){if(!stack){acc.width=vid.videoWidth;acc.height=vid.videoHeight}ax.globalAlpha=1/(stack+1);ax.drawImage(vid,0,0);stack++}
function shoot(s){
  const w=acc.width,h=acc.height;im={data:ax.getImageData(0,0,w,h).data,w,h};stack=0;seen=s;since=performance.now();shots++;
  const m={do:'step',im};im={w,h};
  send(m).then(r=>{if(mode!=='run')return;checks++;apply(r);say(r.t==='dart'?(r.full?'Three darts. Take them out.':r.d.map((_,i)=>lab(turn().d.at(i-r.d.length))).join(', ')+'. Throw!'):TXT[r.t]);if(r.t==='lost'||r.t==='busy'||r.again)seen=null;note(r)});
}
let still=null;
// Tapahtumaloki raporttiin: mitä kone päätteli jokaisesta kuvasta
let logs=[];const CODE={empty:'empty',busy:'covered',none:'no change',removed:'removed',full:'full',lost:'lost',dart:'dart'};
function note(r){const s=Math.round((performance.now()-t00)/1000),d=r.d?' '+r.d.map(d=>`${lab(score(d.x,d.y))}(${Math.round(d.x)},${Math.round(d.y)})`).join('+'):'',i=r.i?` ${r.i.a}%/${r.i.k}`:'',x=(CODE[r.t]||r.t)+d;
  const l=logs.at(-1);if(l&&l.x===x&&!r.d){l.c++;l.i=i}else logs.push({s,x,i,c:1});if(logs.length>140)logs.shift()}
const t00=performance.now();
function watch(){
  if(!alive()||document.hidden)return;
  if(dim!==vid.videoWidth+'x'+vid.videoHeight){frame();calibrate();return}
  if(vid.currentTime===watch.t)return;watch.t=vid.currentTime;
  const k=260/Math.max(vid.videoWidth,vid.videoHeight);sc.width=vid.videoWidth*k;sc.height=vid.videoHeight*k;sx.drawImage(vid,0,0,sc.width,sc.height);const s=sx.getImageData(0,0,sc.width,sc.height).data,px=s.length/4,now=performance.now();
  const mv=small&&small.length===s.length?diff(small,s,20):px;small=s;
  // Kohinan taso opitaan, jotta hämärä kuva ei näytä jatkuvalta liikkeeltä
  floor=mv<floor?mv:floor+Math.min(1,(mv-floor)*.01);
  if(mv>Math.max(10,floor*2+8)){
    // Seuraava tikka osui kesken kuvan oton: käytetään jo saadut kuvat
    if(stack&&still)shoot(still);stack=0;quiet=0;still=null;if(mv>px*.012)say('Movement at the board.');return}
  quiet++;
  if(stack){pile();if(stack>=3)shoot(s);return}
  const changed=!seen||diff(seen,s,18)>Math.max(5,floor*1.5);
  if(quiet>=3&&waiting<4&&(changed&&now-since>250||now-since>5000&&!waiting)){still=s;pile()}
}

// ---------- Tulokset ja korjaus ----------
const wrong=d=>d.auto!==lab(d);
function render(){
  tell();
  const t=turn().d;$('now').innerHTML=[0,1,2].map(i=>{const d=t[i];return`<button data-t="${turns.length-1}" data-i="${i}" class="${d?wrong(d)?'fix':d.u?'un':'has':''}" aria-label="Dart ${i+1}: ${d?lab(d):'not yet'}">${d?lab(d):'–'}<small>${d?wrong(d)?'corrected':d.u?'check':'':'dart '+(i+1)}</small></button>`}).join('');
  $('sum').innerHTML=t.reduce((a,d)=>a+val(d),0)+'<small>points</small>';
  const all=turns.flatMap(q=>q.d),ok=all.filter(d=>!wrong(d)).length;$('acn').textContent=all.length?`${ok} / ${all.length} darts`:'No throws yet';$('acp').textContent=all.length?Math.round(ok/all.length*100)+' %':'–';
  $('hist').innerHTML=turns.slice(0,-1).map((q,i)=>[q,i]).slice(-8).reverse().map(([q,i])=>`<div>${q.d.map((d,j)=>`<button data-t="${i}" data-i="${j}" class="${wrong(d)?'fix':''}">${lab(d)}</button>`).join('')}<b>${q.d.reduce((a,d)=>a+val(d),0)}</b></div>`).join('');
}
$('num').innerHTML=[...Array(20)].map((_,i)=>`<button data-n="${i+1}">${i+1}</button>`).join('')+'<button data-n="25" style="grid-column:span 3">25 / Bull</button><button data-n="0" style="grid-column:span 2">Miss</button>';
const mul=()=>{for(const b of $('mul').children)b.setAttribute('aria-pressed',+b.dataset.m===mult)};
$('now').onclick=$('hist').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const q=turns[+b.dataset.t],i=Math.min(+b.dataset.i,q.d.length);edit=[q,i];mult=q.d[i]?q.d[i].m:1;mul();$('del').hidden=!q.d[i];$('ins').hidden=!q.d[i]||q.d.length>2;$('pick').showModal()};
$('mul').onclick=e=>{if(e.target.dataset.m){mult=+e.target.dataset.m;mul()}};
$('ins').onclick=()=>{edit[2]=true;$('ins').hidden=$('del').hidden=true;$('pick').querySelector('h2').textContent='Which dart was missing?'};
$('pick').addEventListener('close',()=>{$('pick').querySelector('h2').textContent='Where did the dart land?'});
$('num').onclick=e=>{if(e.target.dataset.n==null)return;const n=+e.target.dataset.n,m=n===0?1:n===25?Math.min(2,mult):mult,[q,i,add]=edit;if(add)q.d.splice(i,0,{auto:'not seen',n,m});else q.d[i]={...(q.d[i]||{auto:'not seen'}),n,m};$('pick').close();save();render()};
$('del').onclick=()=>{edit[0].d.splice(edit[1],1);$('pick').close();save();render()};
$('cls').onclick=()=>$('pick').close();
const clear=$('clr').onclick=async force=>{endTurn();save();render();if(mode==='run'&&stream){frame();const now=performance.now(),m={do:'clear',im,h:H.h,force:force===true||now-($('clr').last||-1e9)<8000};$('clr').last=now;im={w:im.w,h:im.h};stack=0;const r=await send(m);marks=[];apply(r);note(r);say(r.t==='empty'?TXT.empty:r.t==='full'?'Take the darts out of the board. If it is already empty, press New turn once more.':TXT[r.t])}};
$('bp').onclick=()=>{sound=!sound;$('bp').textContent='Beep: '+(sound?'on':'off');beep()};
$('zero').onclick=()=>{turns=[turn()];save();render()};
$('copy').onclick=async()=>{const t='Darts camera\n'+turns.filter(q=>q.d.length).map(q=>q.d.map(d=>wrong(d)?`${lab(d)} (camera: ${d.auto})`:lab(d)).join(', ')).join('\n')+`\n${$('acn').textContent}, picture ${dim}, ${fps} fps, checks ${checks}, ${ms} ms, pictures ${shots}, board ${size.mm||'?'} px/mm, rings ${RR.map(v=>v.toFixed(1)).join('/')}, noise ${Math.round(floor)}${H?`, alignment ${H.res.toFixed(2)}/${H.hit.toFixed(2)}`:''}${errs?', error '+errs:''}, status: ${$('st').textContent}\nLog: ${logs.map(l=>l.s+'s '+l.x+(l.c>1?'×'+l.c:'')+l.i).join('; ')}`;try{await navigator.clipboard.writeText(t);$('copy').textContent='Copied'}catch{$('copy').textContent='Copying failed'}setTimeout(()=>$('copy').textContent='Copy report',1800)};

// ---------- Kamera ja kuvat ----------
const WANT={audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}};
function open(){$('live').hidden=!!photos;$('start').hidden=true;$('work').hidden=false;$('err').textContent='';calibrate()}
$('cam').onclick=async()=>{
  $('err').textContent='';photos=null;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
  try{if(!navigator.mediaDevices)throw{name:'NotAllowedError'};stream=await navigator.mediaDevices.getUserMedia(WANT)}
  catch(e){$('err').textContent=e.name==='NotFoundError'?'No camera was found on this device.':'The camera could not be used. If you gave permission and the page reloaded, press the button once more. The camera may not work in the built-in browsers of other apps, so open the page in Safari on your phone.';return}
  $('start').hidden=true;$('work').hidden=false;$('calb').hidden=true;$('play').style.display='none';vid.hidden=false;vid.muted=true;say('Starting the camera.');
  vid.srcObject=stream;try{await vid.play()}catch{}
  for(let i=0;i<40&&!vid.videoWidth;i++)await new Promise(r=>setTimeout(r,100));await new Promise(r=>setTimeout(r,500));
  if(!vid.videoWidth){$('stop').onclick();$('err').textContent='There was no picture from the camera. Try again.';return}
  const tr=stream.getVideoTracks()[0],c=tr.getCapabilities?tr.getCapabilities():{};$('zl').hidden=!(c.zoom&&c.zoom.max>c.zoom.min);
  if(c.zoom){const z=$('zoom');z.min=c.zoom.min;z.max=Math.min(c.zoom.max,5);z.step=.1;z.value=tr.getSettings().zoom||1;z.onchange=async()=>{try{await tr.applyConstraints({advanced:[{zoom:+z.value}]})}catch{}setTimeout(()=>{pts=null;frame();calibrate()},500)}}
  try{lock=await navigator.wakeLock.request('screen')}catch{}
  errs='';lastMove=performance.now();requestAnimationFrame(pulse);frame();open();
};
$('files').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(f.length<2){$('err').textContent='Choose at least two photos: an empty board and a board with a dart in it.';return}
  f.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));photos=f;try{const p=await createImageBitmap(f[0]);grab(p,p.width,p.height)}catch{$('err').textContent='The photo could not be opened.';return}open()};
function halt(){setTimeout(tell);clearTimeout(timer);mode='';if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;vid.srcObject=null;if(lock)lock.release().catch(()=>{});lock=null}
$('shot').onclick=()=>{if(!photos)frame();if(hand)pts=null;calibrate(!hand)};
$('ok').onclick=()=>{clearTimeout(timer);if(!photos){frame();const q=refine(im,H.h);if(okH(q)){H=q;setRR(q.rr)}}begin()};
$('recal').onclick=async()=>{if(photos){const p=await createImageBitmap(photos[0]);grab(p,p.width,p.height)}else frame();calibrate()};
$('stop').onclick=()=>{halt();$('work').hidden=true;$('start').hidden=false};

return{clear:()=>clear(true),stop:()=>$('stop').onclick(),running:()=>mode==='run',active:()=>!!stream};
}
