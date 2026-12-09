/* Hokusai companion — app.js */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const imgOf=n=>n===2.5?'img/2B.webp':`img/${String(n).padStart(2,'0')}.webp`;
const thumbOf=n=>n===2.5?'img/t/2B.webp':`img/t/${String(n).padStart(2,'0')}.webp`;
const lab=n=>n===2.5?'2B':n;
const SRC={wall:'Gallery label',rev:'Reviews',note:'Background',obs:'From my visit, shared with you'};
let favs=new Set();
try{favs=new Set(JSON.parse(localStorage.getItem('hk-favs')||'[]'))}catch(e){}
const saveFavs=()=>{try{localStorage.setItem('hk-favs',JSON.stringify([...favs]))}catch(e){}};
const byN=n=>PRINTS.find(p=>p.n===n);

/* ---------------- tabs ---------------- */
const TABS=['exhibition','hokusai','prints','map','make'];
function go(t,noHash){
  if(t==='colour')t='make';
  if(!TABS.includes(t))t='exhibition';
  MK.active=false;
  $$('section.tab').forEach(s=>s.classList.toggle('on',s.id==='t-'+t));
  $$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  if(!noHash){try{history.replaceState(null,'','#'+t)}catch(e){location.hash=t}}
  const TT={exhibition:'Thirty-six Views of Mount Fuji',hokusai:'The artist',prints:'All 46 prints',map:'Map',make:'Printmaking'};
  document.title='Hokusai · '+TT[t]+(t==='exhibition'?'':' — Thirty-six Views of Mount Fuji');
  window.scrollTo(0,0);
  if(t==='map')mapInit();
  if(t==='make')mkInit();
}
$$('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));
window.addEventListener('hashchange',()=>go(location.hash.slice(1),true));
document.addEventListener('click',e=>{
  const p=e.target.closest('[data-p]'); if(p){e.preventDefault();openPrint(+p.dataset.p)}
});

/* ---------------- grid ---------------- */
let filter='all';
function renderGrid(){
  const q=$('#q').value.trim().toLowerCase();
  const list=PRINTS.filter(p=>{
    if(filter==='orig'&&p.x)return false;
    if(filter==='extra'&&!p.x)return false;
    if(filter==='fav'&&!favs.has(p.n))return false;
    if(q&&!(p.t+' '+(p.alt||'')+' '+p.jp+' '+p.ro+' '+p.pl+' '+p.c).toLowerCase().includes(q))return false;
    return true;
  });
  $('#grid').innerHTML=list.map(p=>`<div class="card ${p.x?'x':''}" data-p="${p.n}" tabindex="0" role="button">
    <span class="no">${lab(p.n)}</span><span class="star ${favs.has(p.n)?'on':''}" data-fav="${p.n}" title="Favourite">★</span>
    <div class="ph"><img loading="lazy" decoding="async" width="640" height="440" src="${thumbOf(p.n)}" alt="${p.t}" onerror="this.style.display='none'"></div>
    <div class="pt"><h4>${p.t}</h4><div class="jpt">${p.jp}</div></div></div>`).join('')||'<p class="note">Nothing here yet.</p>';
}
$('#grid').addEventListener('click',e=>{
  const s=e.target.closest('[data-fav]'); if(s){e.stopPropagation();toggleFav(+s.dataset.fav);}
},true);
$('#grid').addEventListener('keydown',e=>{if(e.key==='Enter'){const c=e.target.closest('[data-p]');if(c)openPrint(+c.dataset.p)}});
function toggleFav(n){favs.has(n)?favs.delete(n):favs.add(n);saveFavs();renderGrid();if(V.on&&V.kind==='print')renderSide()}
$$('#filters .pill').forEach(b=>b.onclick=()=>{$$('#filters .pill').forEach(x=>x.classList.remove('on'));b.classList.add('on');filter=b.dataset.f;renderGrid()});
$('#q').oninput=renderGrid;

/* ---------------- viewer (zoom / pan) ---------------- */
const V={on:false,items:[],i:0,kind:'print',s:1,tx:0,ty:0,fit:1,iw:0,ih:0};
const stage=$('#vstage'),vimg=$('#vimg');
function applyT(){vimg.style.transform=`translate(${V.tx}px,${V.ty}px) scale(${V.s})`;placeHot()}
const vhot=document.createElement('div');vhot.id='vhot';stage.appendChild(vhot);
function hotList(){return V.kind==='print'&&V.items[V.i]?(typeof HOT!=='undefined'&&HOT[V.items[V.i].p.n])||[]:[]}
function placeHot(){
  const hs=hotList();
  if(vhot.dataset.k!==String(V.i)+V.kind){vhot.dataset.k=String(V.i)+V.kind;vhot.textContent='';HOTI=-1;const lb=$('#vlook');lb.style.display=hs.length?'':'none';lb.textContent='◎ Look closer'}
  const h=hs[HOTI];if(!h){vhot.textContent='';return}
  if(!vhot.firstChild)vhot.innerHTML='<div class="hot"><i></i></div>';
  const b=vhot.firstChild;b.style.left=(V.tx+h.x*V.iw*V.s)+'px';b.style.top=(V.ty+h.y*V.ih*V.s)+'px';
}
let HOTI=-1;
function hotClear(){HOTI=-1;vhot.textContent='';$('#hcap').classList.remove('on');$$('#vside .lc button').forEach(b=>b.classList.remove('on'));const lb=$('#vlook');if(lb)lb.textContent='◎ Look closer'}
function hotGo(i){
  const h=hotList()[i];if(!h)return;HOTI=i;const lb=$('#vlook');lb.textContent='◎ Next detail ('+(i+1)+'/'+hotList().length+')';
  const W=stage.clientWidth,H=stage.clientHeight,ns=Math.min(V.fit*7,V.fit*h.z);
  const cl=(v,len,box)=>len>=box?Math.min(0,Math.max(box-len,v)):(box-len)/2,tx=cl(W/2-h.x*V.iw*ns,V.iw*ns,W),ty=cl(H*.42-h.y*V.ih*ns,V.ih*ns,H),t0=performance.now(),a={s:V.s,x:V.tx,y:V.ty};
  stage.classList.add('anim');
  (function f(now){const u=Math.min(1,(now-t0)/650),e=1-Math.pow(1-u,3);V.s=a.s+(ns-a.s)*e;V.tx=a.x+(tx-a.x)*e;V.ty=a.y+(ty-a.y)*e;applyT();if(u<1)requestAnimationFrame(f);else stage.classList.remove('anim')})(t0);
  const c=$('#hcap');c.innerHTML=`<b>${h.t}</b><span>${h.d}</span><button aria-label="Close">✕</button>`;c.classList.add('on');
  c.querySelector('button').onclick=()=>hotClear();
  $$('#vside .lc button').forEach((b,j)=>b.classList.toggle('on',j===i));
}
$('#vlook').onclick=()=>{const n=hotList().length;if(n)hotGo((HOTI+1)%n)};
function fitView(){
  const W=stage.clientWidth,H=stage.clientHeight; if(!V.iw)return;
  V.fit=Math.min(W/V.iw,H/V.ih)*.94; V.s=V.fit; V.tx=(W-V.iw*V.s)/2; V.ty=(H-V.ih*V.s)/2; applyT();
}
function zoomAt(f,cx,cy){
  const ns=Math.max(V.fit*.6,Math.min(V.fit*7,V.s*f)),r=ns/V.s;
  V.tx=cx-(cx-V.tx)*r; V.ty=cy-(cy-V.ty)*r; V.s=ns; applyT();
}
let _vtok=0;
function showItem(i){
  speakStop();
  V.i=(i+V.items.length)%V.items.length; const it=V.items[V.i],tok=++_vtok;
  vimg.style.visibility='hidden';
  const setDims=(w,h)=>{V.iw=w;V.ih=h;vimg.style.width=w+'px';vimg.style.height=h+'px'};
  const loadHi=()=>{const hi=new Image();hi.onload=()=>{if(tok!==_vtok)return;
      // swap in the sharp version without moving what the user sees
      const k=V.iw?V.iw/hi.naturalWidth:1,sameSize=!V.iw;
      vimg.onload=null;vimg.src=hi.src;setDims(hi.naturalWidth,hi.naturalHeight);
      if(sameSize||vimg.style.visibility==='hidden'){fitView();vimg.style.visibility='visible'}else{V.s*=k;V.fit*=k;applyT()}
      vimg.classList.remove('lo')};hi.src=it.src};
  if(it.lo){
    vimg.classList.add('lo');
    vimg.onload=()=>{if(tok!==_vtok)return;const w=vimg.naturalWidth,h=vimg.naturalHeight,k=1500/w;setDims(Math.round(w*k),Math.round(h*k));fitView();vimg.style.visibility='visible';loadHi()};
    vimg.src=it.lo;
  }else{
    vimg.classList.remove('lo');
    vimg.onload=()=>{setDims(vimg.naturalWidth,vimg.naturalHeight);fitView();vimg.style.visibility='visible'};
    vimg.src=it.src;
  }
  $('#hcap').classList.remove('on');vimg.alt=it.title; renderSide();placeHot();
  $('#vprev').style.display=$('#vnext').style.display=V.items.length>1?'':'none';
}
function openViewer(items,i,kind){V.items=items;V.kind=kind;V.on=true;$('#viewer').classList.add('on');document.body.style.overflow='hidden';showItem(i)}
function closeViewer(){speakStop();V.on=false;$('#viewer').classList.remove('on');document.body.style.overflow=''}
function openPrint(n){
  const items=PRINTS.map(p=>({src:imgOf(p.n),lo:thumbOf(p.n),title:p.t,p}));
  openViewer(items,PRINTS.findIndex(p=>p.n===n),'print');
}
/* ---------------- listen (read the description aloud) ---------------- */
const TTS={on:false};
function speakStop(){try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}TTS.on=false;const b=$('#vspeak');if(b)b.textContent='▶ Listen'}
function speakInit(p){
  const b=$('#vspeak'); if(!b)return;
  if(!('speechSynthesis' in window)){b.style.display='none';return}
  b.onclick=()=>{
    if(TTS.on){speakStop();return}
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(p.t+'. '+p.c.replace(/[“”]/g,''));
    const vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)); const gb=vs.find(v=>/GB/i.test(v.lang)); if(gb||vs[0])u.voice=gb||vs[0]; u.lang=(u.voice&&u.voice.lang)||'en-GB'; u.rate=.95;
    u.onend=u.onerror=()=>{TTS.on=false;const x=$('#vspeak');if(x)x.textContent='▶ Listen'};
    TTS.on=true;b.textContent='■ Stop';speechSynthesis.speak(u);
  };
}
const EMBOSS_HTML=`<div class="emb"><h3 style="font-size:16px;margin:18px 0 4px">Karazuri: printing with no ink</h3>
<p class="note" style="margin:0 0 8px">For embossing the printer pressed a carved block into the damp paper without ink, raising the pattern. Move the light across this demonstration: the same raised pattern looks flat head-on and appears when light grazes it. It is an illustration with a made-up wave pattern, not a scan of this print's embossing.</p>
<canvas id="embc" width="340" height="200" style="width:100%;border-radius:4px;border:1px solid var(--line);touch-action:none;cursor:ew-resize"></canvas>
<input type="range" id="embl" min="0" max="100" value="50" aria-label="Light direction"><div class="note" style="display:flex;justify-content:space-between"><span>light from the left</span><span>from the right</span></div></div>`;
function embossInit(){
  const c=$('#embc'); if(!c)return; const x=c.getContext('2d'),W=c.width,H=c.height;
  const h=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){ // raised ripples, as for a river
    const v=Math.sin((i*.09)+Math.sin(j*.05)*2.2)*.5+.5; const k=Math.sin(j*.11+i*.02)*.5+.5;
    h[j*W+i]=Math.max(0,v*k-.15)*5; }
  function draw(){
    const t=($('#embl').value/100)*2-1, lx=t, im=x.createImageData(W,H),d=im.data;
    for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
      const dx=(h[j*W+i+1]-h[j*W+i-1])/2, dy=(h[(j+1)*W+i]-h[(j-1)*W+i])/2;
      const sh=Math.max(-1,Math.min(1,(-dx*lx*3.2)+(-dy*.2)));
      const o=(j*W+i)*4, b=232+sh*48; d[o]=b;d[o+1]=b-7;d[o+2]=b-24;d[o+3]=255;
    }
    x.putImageData(im,0,0);
  }
  $('#embl').oninput=draw; draw();
}
function renderSide(){
  const it=V.items[V.i], side=$('#vside');
  if(V.kind==='print'){
    const p=it.p;
    side.innerHTML=`<div class="jpbig">${p.jp}</div><h2>${lab(p.n)}. ${p.t}</h2>${p.alt?`<div class="note" style="margin-top:-6px">also known as “${p.alt}”</div>`:''}
    <div class="ro">${p.ro}</div>
    <button class="btn sm dark" id="vfav">${favs.has(p.n)?'★ Favourited':'☆ Add to favourites'}</button>
    <dl><dt>Series</dt><dd>${p.v?'A colour variant of no. 2':p.x?'The extra ten (nos. 37–46)':'Original thirty-six'}</dd><dt>Place</dt><dd>${p.pl}</dd><dt>Province</dt><dd>${p.prov}</dd><dt>Date</dt><dd>1830–33</dd></dl>
    <button class="btn sm" id="vspeak" style="border:1.5px solid var(--ink);margin-bottom:10px">▶ Listen</button>
    <p id="vdesc">${p.c}</p><span class="chip ${p.s}">${SRC[p.s]}</span>
    ${(HOT[p.n]||[]).length?`<h3 style="font-size:16px;margin:18px 0 6px">Look closer</h3><div class="lc">${HOT[p.n].map((h,i)=>`<button data-hs="${i}">◎ ${h.t}</button>`).join('')}</div>`:''}
    ${p.n===8?EMBOSS_HTML:''}
    <h3 style="font-size:16px;margin-top:20px">Where this is</h3>
    <svg class="minimap" id="vmini" viewBox="0 0 690 405"></svg>
    ${p.n===2?'<p class="note"><a href="#" data-p="2.5">See Blue Fuji (2B), the blue variant shown at Dulwich →</a></p>':''}${p.n===2.5?'<p class="note"><a href="#" data-p="2">← Back to Red Fuji (2)</a></p>':''}
    <p class="note" style="margin-top:14px">${p.cr||'Image: public-domain scan from Wikimedia Commons; a different impression from the one at Dulwich.'}</p>`;
    $('#vfav').onclick=()=>toggleFav(p.n);
    $$('#vside [data-hs]').forEach(b=>b.onclick=()=>hotGo(+b.dataset.hs));
    speakInit(p);
    if(p.n===8)embossInit();
    glossify($('#vdesc'));
    drawMini($('#vmini'),p);
  }else{
    side.innerHTML=`<h2>${it.title}</h2>${it.html||''}`;
  }
}
$('#vclose').onclick=closeViewer; $('#vprev').onclick=()=>showItem(V.i-1); $('#vnext').onclick=()=>showItem(V.i+1);
$('#vzi').onclick=()=>zoomAt(1.5,stage.clientWidth/2,stage.clientHeight/2);
$('#vzo').onclick=()=>zoomAt(1/1.5,stage.clientWidth/2,stage.clientHeight/2);
$('#vfit').onclick=()=>{hotClear();fitView()};
window.addEventListener('keydown',e=>{
  if(!V.on)return;
  if(e.key==='Escape')closeViewer(); else if(e.key==='ArrowLeft')showItem(V.i-1); else if(e.key==='ArrowRight')showItem(V.i+1);
  else if(e.key==='+'||e.key==='=')$('#vzi').click(); else if(e.key==='-')$('#vzo').click(); else if(e.key==='0')fitView();
});
window.addEventListener('resize',()=>{if(V.on)fitView()});
stage.addEventListener('wheel',e=>{e.preventDefault();const r=stage.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)),e.clientX-r.left,e.clientY-r.top)},{passive:false});
const ptrs=new Map(); let pinch=null;
stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('button'))return;
  stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY}); stage.classList.add('drag');
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)}}
});
stage.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId); if(!p)return;
  if(ptrs.size===1){V.tx+=e.clientX-p.x;V.ty+=e.clientY-p.y;applyT()}
  p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2&&pinch){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);const r=stage.getBoundingClientRect();
    zoomAt(d/pinch.d,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);pinch.d=d}
});
const endP=e=>{ptrs.delete(e.pointerId);pinch=null;if(!ptrs.size)stage.classList.remove('drag')};
stage.addEventListener('pointerup',endP);stage.addEventListener('pointercancel',endP);
stage.addEventListener('dblclick',e=>{
  if(e.target.closest('button'))return; const r=stage.getBoundingClientRect();
  if(V.s>V.fit*1.5)fitView(); else zoomAt(3,e.clientX-r.left,e.clientY-r.top);
});

/* ---------------- map ---------------- */
const K=190, PX=lon=>(lon-136.7)*.815*K, PY=lat=>(36.55-lat)*K;
const COAST=[[140.57,36.55],[140.58,36.30],[140.66,36.12],[140.70,35.95],[140.78,35.82],[140.87,35.72],[140.80,35.66],[140.68,35.55],[140.58,35.42],[140.45,35.28],[140.33,35.15],[140.20,35.12],[140.08,35.05],[139.97,34.96],[139.89,34.90],[139.84,34.97],[139.82,35.06],[139.84,35.18],[139.82,35.26],[139.80,35.31],[139.87,35.36],[139.93,35.42],[140.01,35.47],[140.08,35.52],[140.11,35.60],[140.02,35.67],[139.92,35.66],[139.84,35.65],[139.77,35.645],[139.745,35.615],[139.725,35.55],[139.66,35.45],[139.63,35.36],[139.66,35.29],[139.73,35.25],[139.70,35.20],[139.62,35.14],[139.60,35.20],[139.57,35.29],[139.50,35.30],[139.40,35.31],[139.30,35.29],[139.20,35.28],[139.14,35.24],[139.13,35.14],[139.10,35.04],[139.12,34.95],[139.07,34.80],[138.98,34.65],[138.88,34.61],[138.80,34.66],[138.76,34.76],[138.77,34.90],[138.80,35.02],[138.86,35.10],[138.76,35.12],[138.66,35.11],[138.56,35.04],[138.50,35.02],[138.40,34.96],[138.33,34.86],[138.25,34.72],[138.20,34.60],[138.05,34.66],[137.88,34.66],[137.75,34.65],[137.60,34.66],[137.45,34.62],[137.28,34.62],[137.08,34.58],[136.99,34.62],[137.08,34.70],[137.22,34.74],[137.30,34.80],[137.18,34.85],[137.00,34.84],[136.86,34.80],[136.75,34.70]];
const LAND=[[136.5,36.9],[140.6,36.9],...COAST,[136.5,34.7]];
const TOKAIDO=[[35.684,139.774],[35.53,139.70],[35.45,139.60],[35.34,139.49],[35.25,139.15],[35.20,139.02],[35.12,138.92],[35.12,138.82],[35.14,138.69],[35.02,138.50],[34.97,138.38],[34.85,138.12],[34.70,137.73],[34.77,137.39]];
const KOSHU=[[35.684,139.74],[35.66,139.34],[35.67,139.07],[35.66,138.57]];
const FUJI=[35.361,138.727];
const pts=a=>a.map(c=>`${PX(c[1]).toFixed(1)},${PY(c[0]).toFixed(1)}`).join(' ');
const polyLL=a=>a.map(c=>`${PX(c[0]).toFixed(1)},${PY(c[1]).toFixed(1)}`).join(' ');
const MAPSYM=`<defs><symbol id="s-fuji" viewBox="0 0 72 46" overflow="visible"><path d="M0 44 C14 41 25 25 30 8 Q36 3 42 8 C47 25 58 41 72 44Z" fill="#2c4a7c" stroke="#14213a" stroke-width="1" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="M42 8 C47 25 58 41 72 44 L56 44 C50 36 46 26 44 16Z" fill="#1f3861"/><path d="M30 8 Q36 3 42 8 C43 11 44 14 45 17 L42 15 L40 20 L37 16 L34 21 L32 15 L29 18 C29.4 14 29.6 11 30 8Z" fill="#fbf6e6" stroke="#14213a" stroke-width=".8" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="M0 44 q9 -4 18 0 t18 0 t18 0 t18 0" fill="none" stroke="#f7f0dc" stroke-width="1.2" vector-effect="non-scaling-stroke"/></symbol></defs>`;
const NAKASENDO=[[35.684,139.774],[35.75,139.71],[35.86,139.65],[36.14,139.39],[36.32,139.01],[36.34,138.63],[36.30,138.28],[36.07,138.08],[36.03,137.84],[35.85,137.69],[35.49,137.50],[35.38,137.05],[35.35,136.75]];
const NIKKO=[[35.684,139.774],[35.80,139.80],[36.00,139.72],[36.30,139.75],[36.55,139.88]];
const RIVERS=[[[36.22,139.55],[36.10,139.88],[35.95,140.22],[35.80,140.55],[35.74,140.85]],[[35.80,139.26],[35.62,139.50],[35.53,139.77]],[[35.62,138.46],[35.40,138.58],[35.12,138.63]],[[36.10,138.00],[35.60,137.80],[35.20,137.80],[34.65,137.78]]];
const PROV=[['飛騨','Hida',137.2,36.25],['美濃','Mino',136.95,35.62],['尾張','Owari',136.95,35.18],['三河','Mikawa',137.4,35.0],['遠江','Tōtōmi',137.95,35.12],['駿河','Suruga',138.45,35.15],['伊豆','Izu',138.93,34.9],['信濃','Shinano',138.05,36.1],['甲斐','Kai',138.55,35.84],['相模','Sagami',139.25,35.42],['武蔵','Musashi',139.45,35.85],['上野','Kōzuke',138.95,36.4],['下野','Shimotsuke',139.75,36.45],['常陸','Hitachi',140.25,36.3],['下総','Shimōsa',140.15,35.8],['上総','Kazusa',140.18,35.3],['安房','Awa',139.98,35.0]];
const EDOBOX={w:139.64,e:139.92,s:35.58,n:35.78};
function mapBase(){
  const lake=(lat,lon,rx,ry)=>`<ellipse cx="${PX(lon)}" cy="${PY(lat)}" rx="${rx*.815*K}" ry="${ry*K}" fill="#58a9bd" stroke="#e8b99a" stroke-width="1"/>`;
  const fx=PX(FUJI[1]),fy=PY(FUJI[0]);
  const line=(a,st)=>`<polyline points="${pts(a)}" fill="none" ${st} stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  return MAPSYM+`<rect x="-200" y="-200" width="1200" height="900" fill="#6ea8d6"/>
  <polygon points="${polyLL(LAND)}" fill="#e3ab8b" stroke="#c98d6b" stroke-width="1" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  ${RIVERS.map(r=>line(r,'stroke="#f2d3bd" stroke-width="1.3" opacity=".9"')).join('')}
  ${lake(36.05,140.38,.09,.045)}${lake(36.05,138.08,.04,.03)}${lake(34.76,137.62,.06,.03)}${lake(35.20,139.03,.025,.035)}${lake(35.52,138.76,.05,.015)}
  ${line(NAKASENDO,'stroke="#6d5a50" stroke-width="1.8"')}${line(NIKKO,'stroke="#6d5a50" stroke-width="1.8"')}${line(KOSHU,'stroke="#6d5a50" stroke-width="1.8"')}
  ${line(TOKAIDO,'stroke="#b3392b" stroke-width="2.4" stroke-dasharray="1 6"')}
  <rect x="${PX(EDOBOX.w)}" y="${PY(EDOBOX.n)}" width="${PX(EDOBOX.e)-PX(EDOBOX.w)}" height="${PY(EDOBOX.s)-PY(EDOBOX.n)}" fill="none" stroke="#3a3326" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
  <use href="#s-fuji" x="${fx-52}" y="${fy-66}" width="104" height="66.6"/>
  <g fill="#4a3a30" text-anchor="middle" font-weight="700" stroke="#e3ab8b" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round">${PROV.map(q=>`<text x="${PX(q[2])}" y="${PY(q[3])}" font-size="13">${q[0]}</text><text x="${PX(q[2])}" y="${PY(q[3])+8.5}" font-size="6.5" font-weight="500" font-style="italic">${q[1]}</text>`).join('')}</g>
  <g fill="#f4f9fd" font-style="italic" font-size="11" text-anchor="middle">
   <text x="${PX(139.7)}" y="${PY(34.72)}">Pacific Ocean</text>
   <text x="${PX(139.42)}" y="${PY(35.05)}" font-size="8">Sagami Bay 相模湾</text>
   <text x="${PX(138.55)}" y="${PY(34.82)}" font-size="8">Suruga Bay 駿河湾</text>
   <text x="${PX(139.93)}" y="${PY(35.50)}" font-size="7" transform="rotate(-70 ${PX(139.93)} ${PY(35.5)})">Edo Bay</text>
  </g>
  <g fill="#2f2a22" stroke="#e3ab8b" stroke-width="3" stroke-linejoin="round" paint-order="stroke" font-size="9" text-anchor="middle">
   <text x="${fx}" y="${fy+22}" font-weight="700">Mt Fuji 富士山</text>
   <text x="${PX(139.77)}" y="${PY(35.82)}" font-weight="700">Edo 江戸</text>
   <text x="${PX(138.2)}" y="${PY(35.27)}" fill="#8e2c20" font-size="8">Tōkaidō 東海道</text>
   <text x="${PX(139.1)}" y="${PY(36.0)}" font-size="7" font-style="italic">Nakasendō 中山道</text>
  </g>`;
}
function drawMini(svg,p){
  const x=PX(p.ll[1]),y=PY(p.ll[0]),fx=PX(FUJI[1]),fy=PY(FUJI[0]);
  svg.innerHTML=mapBase()+`<line x1="${x}" y1="${y}" x2="${fx}" y2="${fy}" stroke="#b3392b" stroke-width="2" stroke-dasharray="5 4"/><circle cx="${x}" cy="${y}" r="9" fill="${p.x?'#1d3b6e':'#b3392b'}" stroke="#fff" stroke-width="2"/>`;
}
const M={vb:{x:0,y:0,w:690,h:405},sel:null,inited:false};
const mapEl=$('#map');
function setVB(vb,animate){
  M.vb=vb; mapEl.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const u=vb.w/690;
  $$('#map .mk').forEach(g=>{
    g.querySelector('circle').setAttribute('r',(g.classList.contains('sel')?9:7)*u*1.15);const ht=g.querySelector('.hit');if(ht)ht.setAttribute('r',17*u*1.15);
    const t=g.querySelector('text'),fs=7.5*u*1.15; t.setAttribute('font-size',fs); t.setAttribute('y',+g.dataset.cy+fs*.36); t.style.opacity=(vb.w<300||g.classList.contains('sel'))?1:0;
  });
  $$('#map text').forEach(t=>{if(t.closest('.mk'))return;if(!t.dataset.s)t.dataset.s=parseFloat(t.getAttribute('font-size')||t.parentNode.getAttribute('font-size')||10);t.setAttribute('font-size',t.dataset.s*Math.max(u,.28)*1.1)});
}
function clampVB(vb){vb.w=Math.max(30,Math.min(690,vb.w));vb.h=vb.w*405/690;vb.x=Math.max(-40,Math.min(690-vb.w+40,vb.x));vb.y=Math.max(-40,Math.min(405-vb.h+40,vb.y));return vb}
function mapInit(){
  if(M.inited)return; M.inited=true;
  let h=mapBase();
  h+='<g id="mklayer"><line id="sight" x1="0" y1="0" x2="0" y2="0" stroke="#b3392b" stroke-width="1.8" stroke-dasharray="5 4" vector-effect="non-scaling-stroke" opacity="0"/>';
  PRINTS.filter(p=>!p.v).forEach(p=>{h+=`<g class="mk" data-n="${p.n}" data-cy="${PY(p.ll[0])}" tabindex="0" role="button" aria-label="${p.n}. ${p.t}"><circle cx="${PX(p.ll[1])}" cy="${PY(p.ll[0])}" r="6" fill="${p.x?'#1d3b6e':'#b3392b'}" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke"/><circle class="hit" cx="${PX(p.ll[1])}" cy="${PY(p.ll[0])}" r="18"/><text x="${PX(p.ll[1])}" y="${PY(p.ll[0])+2.6}" text-anchor="middle" fill="#fff" font-weight="700" style="pointer-events:none;opacity:0">${p.n}</text></g>`});
  h+='</g>';
  mapEl.innerHTML=h;
  mapEl.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const g=e.target.closest&&e.target.closest('.mk');if(g){e.preventDefault();selectMap(+g.dataset.n)}});
  mapEl.addEventListener('click',e=>{const g=e.target.closest('.mk');if(g&&!M.moved)selectMap(+g.dataset.n)});
  const tip=$('#maptip');
  mapEl.addEventListener('pointermove',e=>{
    const g=e.target.closest('.mk');
    if(!g||M.moved||e.pointerType==='touch'){tip.style.display='none';return}
    const p=byN(+g.dataset.n),r=mapEl.parentNode.getBoundingClientRect();
    if(tip.dataset.n!==String(p.n)){tip.dataset.n=p.n;tip.innerHTML=`<img src="${thumbOf(p.n)}" alt=""><div><b>${p.n}. ${p.t}</b><span>${p.jp}</span></div>`}
    tip.style.display='block';
    let x=e.clientX-r.left+16,y=e.clientY-r.top+16;const tw=tip.offsetWidth,th=tip.offsetHeight;
    if(x+tw>r.width-6)x=e.clientX-r.left-tw-16; if(y+th>r.height-6)y=e.clientY-r.top-th-16;
    tip.style.left=Math.max(6,x)+'px';tip.style.top=Math.max(6,y)+'px';
  });
  mapEl.addEventListener('pointerleave',()=>{tip.style.display='none'});
  edoInset();
  setVB(M.vb);
  // list
  mapCard();
  // pan/zoom
  const mp=new Map();let mpinch=null;M.moved=false;
  const toVB=(cx,cy)=>{const r=mapEl.getBoundingClientRect();const sc=Math.min(r.width/M.vb.w,r.height/M.vb.h);const offx=(r.width-M.vb.w*sc)/2,offy=(r.height-M.vb.h*sc)/2;return{x:M.vb.x+(cx-r.left-offx)/sc,y:M.vb.y+(cy-r.top-offy)/sc,sc}};
  const zoomMap=(f,cx,cy)=>{const a=toVB(cx,cy);const w=Math.max(30,Math.min(690,M.vb.w/f));const r=w/M.vb.w;setVB(clampVB({x:a.x-(a.x-M.vb.x)*r,y:a.y-(a.y-M.vb.y)*r,w,h:0}))};
  mapEl.addEventListener('wheel',e=>{e.preventDefault();zoomMap(Math.exp(-e.deltaY*.0018),e.clientX,e.clientY)},{passive:false});
  mapEl.addEventListener('pointerdown',e=>{mp.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});M.moved=false;if(mp.size===2){const [a,b]=[...mp.values()];mpinch=Math.hypot(a.x-b.x,a.y-b.y)}});
  mapEl.addEventListener('pointermove',e=>{
    const p=mp.get(e.pointerId);if(!p)return;
    if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>5&&!M.moved){M.moved=true;mapEl.setPointerCapture(e.pointerId)}
    if(!M.moved)return;
    if(mp.size===1){const r=mapEl.getBoundingClientRect();const sc=Math.min(r.width/M.vb.w,r.height/M.vb.h);setVB(clampVB({x:M.vb.x-(e.clientX-p.x)/sc,y:M.vb.y-(e.clientY-p.y)/sc,w:M.vb.w,h:0}))}
    p.x=e.clientX;p.y=e.clientY;
    if(mp.size===2&&mpinch){const [a,b]=[...mp.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);zoomMap(d/mpinch,(a.x+b.x)/2,(a.y+b.y)/2);mpinch=d}
  });
  const up=e=>{mp.delete(e.pointerId);mpinch=null;setTimeout(()=>{if(!mp.size)M.moved=false},0)};
  mapEl.addEventListener('pointerup',up);mapEl.addEventListener('pointercancel',up);
  const ctr=()=>{const r=mapEl.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
  $('#mz\\+').onclick=()=>zoomMap(1.6,...ctr()); $('#mz\\-').onclick=()=>zoomMap(1/1.6,...ctr());
  $('#mzall').onclick=()=>setVB({x:0,y:0,w:690,h:405});
  $('#mzedo').onclick=()=>{const w=62;setVB({x:PX(139.775)-w/2,y:PY(35.69)-w*405/690/2,w,h:w*405/690})};
}

function edoInset(){
  const box=$('#medoslot');if(!box||box.querySelector('#medo'))return;
  const W=240,H=210,B=EDOBOX,ex=lo=>(lo-B.w)/(B.e-B.w)*W,ey=la=>(B.n-la)/(B.n-B.s)*H;
  const P=a=>a.map(c=>`${ex(c[1]).toFixed(1)},${ey(c[0]).toFixed(1)}`).join(' ');
  const coast=[[35.575,139.64],[35.585,139.70],[35.60,139.735],[35.615,139.745],[35.635,139.755],[35.65,139.765],[35.657,139.78],[35.655,139.80],[35.653,139.83],[35.655,139.86],[35.66,139.885],[35.675,139.92],[35.575,139.92]];
  const sumida=[[35.775,139.805],[35.745,139.805],[35.714,139.797],[35.695,139.795],[35.68,139.79],[35.665,139.785]];
  const edogawa=[[35.78,139.885],[35.74,139.885],[35.70,139.88],[35.66,139.885]];
  const arakawa=[[35.78,139.83],[35.75,139.84],[35.72,139.86],[35.68,139.88]];
  const toka=[[35.684,139.774],[35.66,139.766],[35.635,139.755],[35.612,139.745]];
  const naka=[[35.684,139.774],[35.70,139.757],[35.74,139.715],[35.78,139.69]];
  const nikko=[[35.684,139.774],[35.714,139.795],[35.75,139.80],[35.78,139.815]];
  const labels=[['浅草',35.730,139.778],['両国',35.700,139.826],['日本橋',35.665,139.742],['深川',35.652,139.822],['本所',35.710,139.838],['品川',35.605,139.715],['青山',35.652,139.688],['目黒',35.625,139.665],['千住',35.762,139.775],['神田',35.727,139.722],['江戸城',35.688,139.723]];
  let pts=PRINTS.filter(q=>!q.v&&q.ll[0]>B.s&&q.ll[0]<B.n&&q.ll[1]>B.w&&q.ll[1]<B.e).map(q=>({n:q.n,x:ex(q.ll[1]),y:ey(q.ll[0]),x0:ex(q.ll[1]),y0:ey(q.ll[0]),t:q.t,e:q.x}));
  for(let it=0;it<80;it++)for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const a=pts[i],b=pts[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<15){if(d<.01){dx=1;dy=.3;d=1.04}const k=(15-d)/2/d;a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k}}
  pts.forEach(q=>{q.x=Math.max(9,Math.min(W-9,q.x));q.y=Math.max(9,Math.min(H-9,q.y))});
  const d=document.createElement('div');d.id='medo';
  d.innerHTML=`<div class="meh"><b>江戸</b> Edo, close up</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Detail map of Edo with the prints made there">
   <rect width="${W}" height="${H}" fill="#f1e0be"/>
   <polyline points="${P(arakawa)}" fill="none" stroke="#6ea8d6" stroke-width="3"/><polyline points="${P(edogawa)}" fill="none" stroke="#6ea8d6" stroke-width="3.5"/>
   <polygon points="${P(coast)}" fill="#6ea8d6"/>
   <polyline points="${P(sumida)}" fill="none" stroke="#6ea8d6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
   <ellipse cx="${ex(139.789)}" cy="${ey(35.668)}" rx="7" ry="4" fill="#f1e0be"/>
   <rect x="${ex(139.705)}" y="${ey(35.700)}" width="${ex(139.76)-ex(139.705)}" height="${ey(35.672)-ey(35.700)}" rx="8" fill="#f8efd6" stroke="#9c7d58" stroke-width="1"/>
   ${[nikko,naka,toka].map(r=>`<polyline points="${P(r)}" fill="none" stroke="#6d5a50" stroke-width="1.6"/>`).join('')}
   <g fill="#3a2f27" font-size="8.5" font-weight="700" text-anchor="middle" stroke="#f1e0be" stroke-width="2.4" paint-order="stroke">${labels.map(l=>`<text x="${ex(l[2])}" y="${ey(l[1])}">${l[0]}</text>`).join('')}</g>
   ${pts.map(q=>`<g class="em" data-n="${q.n}" tabindex="0" role="button" aria-label="${q.n}. ${q.t}"><title>${q.n}. ${q.t}</title><circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="7" fill="${q.e?'#1d3b6e':'#b3392b'}" stroke="#fff" stroke-width="1.4"/><text x="${q.x.toFixed(1)}" y="${(q.y+2.7).toFixed(1)}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff" style="pointer-events:none">${q.n}</text></g>`).join('')}
  </svg>`;
  box.appendChild(d);
  const go=e=>{const g=e.target.closest('.em');if(g){e.preventDefault();selectMap(+g.dataset.n)}};
  d.addEventListener('click',go);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)});
  ['pointerdown','wheel'].forEach(t=>d.addEventListener(t,e=>e.stopPropagation(),{passive:true}));
}
function selectMap(n){
  M.sel=n; const p=byN(n);
  $$('#map .mk').forEach(g=>g.classList.toggle('sel',+g.dataset.n===n));$$('#medo .em').forEach(g=>g.classList.toggle('sel',+g.dataset.n===n));
  const l=$('#sight'); l.setAttribute('x1',PX(p.ll[1]));l.setAttribute('y1',PY(p.ll[0]));l.setAttribute('x2',PX(FUJI[1]));l.setAttribute('y2',PY(FUJI[0]));l.style.opacity=1;
  // move selected marker to top
  const g=$(`#map .mk[data-n="${n}"]`);g.parentNode.appendChild(g);
  setVB(M.vb); mapCard();
  const c=$('#mcard');c.classList.remove('flash');void c.offsetWidth;c.classList.add('flash');
  if(matchMedia('(max-width:1099px)').matches){const r=c.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-10)c.scrollIntoView({behavior:'smooth',block:'nearest'})}
}
function mapCard(){
  const p=M.sel?byN(M.sel):null;
  let h='';
  if(p){
    h+=`<img src="${thumbOf(p.n)}" alt="${p.t}" data-p="${p.n}"><h3>${p.n}. ${p.t}</h3><div class="note">${p.jp} · ${p.pl}</div>
    <p style="font-size:15px">${p.c.length>230?p.c.slice(0,230).replace(/\s\S*$/,'')+'…':p.c}</p>
    <button class="btn sm dark" data-p="${p.n}">Zoom into the print</button>`;
  }else h+=`<h3>Click a dot</h3><p class="note">Click any dot on the map. The dashed red line shows the direction of Fuji from that spot. Use <b>Edo</b> to zoom into the crowded city.</p>`;
  $('#mcard').innerHTML=h;
}

/* ---------------- how it was made: a hands-on printing workshop ---------------- */
const INKS=[
 ['sumi black','#22252b'],['indigo (ai)','#22304d'],['Prussian blue (bero)','#2f5d93'],['pale blue (asagi)','#86abc6'],
 ['blue-grey','#a8b8bf'],['blue-green (mizu-asagi)','#6f9b95'],['moss green (moegi)','#7d9b5c'],['deep green','#3b5a45'],
 ['ochre','#a38f5a'],['straw yellow (kigi)','#d7c98e'],['vermilion (shu)','#c4452b'],['red (beni)','#a13624'],
 ['rust brown (kaki)','#85553a'],['dark brown','#3e2f29'],['grey-brown','#837763'],['pale cream','#e2dbc0']];
const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const dist3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const nearestInk=c=>INKS.reduce((b,k)=>dist3(hex2rgb(k[1]),c)<dist3(hex2rgb(b[1]),c)?k:b);
const MKP=[['red','Red Fuji',2],['wave','The Great Wave',1],['storm','Thunderstorm',3],['kaji','Kajikazawa',15]];
const CELL=4;
class Grid{
  constructor(w,h,flags){this.gw=Math.ceil(w/CELL);this.gh=Math.ceil(h/CELL);this.a=new Uint8Array(this.gw*this.gh);this.f=flags;this.total=0;this.hit=0;for(let i=0;i<flags.length;i++)this.total+=flags[i]}
  stamp(x,y,rx,ry){
    const x0=Math.max(0,Math.floor((x-rx)/CELL)),x1=Math.min(this.gw-1,Math.floor((x+rx)/CELL)),y0=Math.max(0,Math.floor((y-ry)/CELL)),y1=Math.min(this.gh-1,Math.floor((y+ry)/CELL));
    for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++){
      const dx=(gx*CELL+CELL/2-x)/rx,dy=(gy*CELL+CELL/2-y)/ry; if(dx*dx+dy*dy>1)continue;
      const i=gy*this.gw+gx; if(!this.a[i]){this.a[i]=1;if(this.f[i])this.hit++}
    }
  }
  ratio(){return this.total?this.hit/this.total:1}
}
const MK={inited:false,active:false,pi:-1,step:'paste',bi:0,order:[],done:[],dirty:true,down:false,sx:0,sy:0,gx:0,gy:0,last:null,anim:null,peel:0,compare:false,L:null,LM:null,g:null,w:0,h:0};
const mc=()=>document.createElement('canvas');
function mkCanvas(w,h){const c=mc();c.width=w;c.height=h;return c}
function mkInit(){
  if(MK.inited){MK.active=true;MK.dirty=true;requestAnimationFrame(mkLoop);return}
  MK.inited=true;MK.active=true;
  $('#mpicks').innerHTML=MKP.map((p,i)=>`<button data-i="${i}">${p[1]}</button>`).join('');
  $$('#mpicks button').forEach(b=>b.onclick=()=>mkLoad(+b.dataset.i));
  const cv=$('#mc');
  const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height,px:e.clientX-r.left,py:e.clientY-r.top}};
  cv.addEventListener('pointerdown',e=>{if(!MK.ready||MK.auto)return;cv.setPointerCapture(e.pointerId);MK.down=true;const p=pos(e);MK.last=p;mkDown(p);});
  cv.addEventListener('pointermove',e=>{if(MK.auto)return;const p=pos(e);mkTool(p,true);if(MK.down&&MK.ready)mkMove(p);MK.last=p});
  const up=e=>{if(!MK.down)return;MK.down=false;mkUp(pos(e))};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('pointerleave',()=>{$('#tool').style.display='none'});
  $('#mbtn').onclick=mkButton;$('#mskip').onclick=mkSkipStep;$('#mall').onclick=mkSkipAll;
  $('#mcompare').onclick=()=>{MK.compare=!MK.compare;$('#mreal').classList.toggle('on',MK.compare);$('#mcompare').textContent=MK.compare?'Back to my print':'Compare with the real print'};
  $('#mrestart').onclick=()=>mkLoad(MK.pi);
  mkLoad(0);requestAnimationFrame(mkLoop);
}
function mkLoop(t){
  if(!MK.active)return;
  if(MK.anim){const a=MK.anim,p=Math.min(1,(t-a.t0)/a.dur);a.p=p;MK.dirty=true;if(p>=1){const d=a.done;MK.anim=null;d&&d()}}
  if(MK.dirty){MK.dirty=false;try{mkRender()}catch(e){console.error(e)}}
  requestAnimationFrame(mkLoop);
}
function mkAnim(dur,done){MK.anim={t0:performance.now(),dur,p:0,done}}
function mkLoad(i){
  MK.auto=false;MK.pi=i;MK.ready=false;$$('#mpicks button').forEach((b,j)=>b.classList.toggle('on',j===i));
  const g=GAME.find(x=>x.key===MKP[i][0]);MK.g=g;MK.w=g.w;MK.h=g.h;
  g.rgb=g.orig.map(hex2rgb);
  const cv=$('#mc');cv.width=g.w;cv.height=g.h;MK.ctx=cv.getContext('2d');
  $('#mreal img').src=thumbOf(MKP[i][2]);
  MK.compare=false;$('#mreal').classList.remove('on');$('#mcompare').textContent='Compare with the real print';
  const im=new Image();im.onload=()=>{
    const {w,h}=MK,c=mkCanvas(w,h),x=c.getContext('2d');x.drawImage(im,0,0);
    const d=x.getImageData(0,0,w,h).data;const L=new Uint8Array(w*h);for(let k=0;k<L.length;k++)L[k]=d[k*4];
    MK.L=L;MK.LM=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++)MK.LM[y*w+xx]=L[y*w+(w-1-xx)];
    mkBuild();mkStart();mkRack();
  };im.src=g.png;
}
function mkBuild(){
  const {w,h,g,L}=MK,K=g.orig.length;
  MK.paperIdx=K-1;MK.order=[0];for(let b=K-2;b>=1;b--)MK.order.push(b);
  // wood
  MK.wood=mkCanvas(w,h);{const x=MK.wood.getContext('2d'),id=x.createImageData(w,h),o=id.data;
    for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){const i=(y*w+xx)*4,gr=Math.sin(y*.32+Math.sin(xx*.018+y*.01)*5)*7+Math.sin(y*1.7+xx*.004)*3+(Math.random()-.5)*5;
      o[i]=198+gr;o[i+1]=148+gr*.9;o[i+2]=98+gr*.8;o[i+3]=255}
    x.putImageData(id,0,0)}
  // paper
  const pc=g.rgb[MK.paperIdx];MK.paper=mkCanvas(w,h);{const x=MK.paper.getContext('2d'),id=x.createImageData(w,h),o=id.data;
    for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){const i=(y*w+xx)*4,n=.955+Math.random()*.04+.012*Math.sin(xx*.8+Math.sin(y*.04)*3);
      o[i]=pc[0]*n;o[i+1]=pc[1]*n;o[i+2]=pc[2]*n;o[i+3]=255}
    x.putImageData(id,0,0)}
  // draft: line drawing from all colour boundaries + a few red corrections
  MK.draft=mkCanvas(w,h);{const x=MK.draft.getContext('2d');x.fillStyle='#f1e9cf';x.fillRect(0,0,w,h);
    const id=x.getImageData(0,0,w,h),o=id.data;
    for(let y=0;y<h-1;y++)for(let xx=0;xx<w-1;xx++){const i=y*w+xx;if(L[i]!==L[i+1]||L[i]!==L[i+w]){for(const j of [i,i+1]){o[j*4]=28;o[j*4+1]=24;o[j*4+2]=24}}}
    x.putImageData(id,0,0);
    let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    x.strokeStyle='#c0392b';x.lineWidth=2;x.lineCap='round';
    for(let k=0;k<9;k++){const cx=40+r()*(w-80),cy=40+r()*(h-80);x.beginPath();x.moveTo(cx,cy);x.quadraticCurveTo(cx+r()*30-15,cy+r()*24-12,cx+r()*50-25,cy+r()*30-15);x.stroke()}
    x.fillStyle='rgba(120,95,50,.07)';for(let k=0;k<400;k++)x.fillRect(r()*w,r()*h,2,1)}
  MK.cache={mask:{},relief:{}};
  MK.print=mkCanvas(w,h);MK.printCtx=MK.print.getContext('2d');
  MK.inkRaw=mkCanvas(w,h);MK.press=mkCanvas(w,h);MK.carve=mkCanvas(w,h);MK.tA=mkCanvas(w,h);MK.tB=mkCanvas(w,h);
}
function mkMask(b){ // raised area of block b, in the mirrored (block) view
  if(MK.cache.mask[b])return MK.cache.mask[b];
  const {w,h,LM}=MK,c=mkCanvas(w,h),x=c.getContext('2d'),id=x.createImageData(w,h),o=id.data;
  for(let i=0;i<LM.length;i++)if(LM[i]===b){o[i*4+3]=255}
  x.putImageData(id,0,0);return MK.cache.mask[b]=c;
}
function mkRelief(b){ // carved block, lit from top-left
  if(MK.cache.relief[b])return MK.cache.relief[b];
  const {w,h,LM}=MK,c=mkCanvas(w,h),x=c.getContext('2d'),wd=MK.wood.getContext('2d').getImageData(0,0,w,h).data,id=x.createImageData(w,h),o=id.data;
  for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){
    const i=y*w+xx,up=y>0?LM[i-w]===b:false,lf=xx>0?LM[i-1]===b:false,dn=y<h-1?LM[i+w]===b:false,rt=xx<w-1?LM[i+1]===b:false,me=LM[i]===b;
    let f=me?1.07:.6; if(!me&&(up||lf))f=.42; if(me&&(!dn||!rt))f=1.2;
    o[i*4]=Math.min(255,wd[i*4]*f);o[i*4+1]=Math.min(255,wd[i*4+1]*f);o[i*4+2]=Math.min(255,wd[i*4+2]*f);o[i*4+3]=255}
  x.putImageData(id,0,0);
  // kentō: registration notch at the corner and a straight edge mark, cut into the block
  x.strokeStyle='#4b2e17';x.lineWidth=3;x.lineCap='square';
  x.beginPath();x.moveTo(14,h-46);x.lineTo(14,h-14);x.lineTo(46,h-14);x.stroke();
  x.beginPath();x.moveTo(w/2-24,h-14);x.lineTo(w/2+24,h-14);x.stroke();
  return MK.cache.relief[b]=c;
}
function mkFlags(b,raised){const {w,h,LM}=MK,gw=Math.ceil(w/CELL),gh=Math.ceil(h/CELL),f=new Uint8Array(gw*gh);
  for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){const x=Math.min(w-1,gx*CELL+2),y=Math.min(h-1,gy*CELL+2),on=LM[y*w+x]===b;f[gy*gw+gx]=(on===raised)?1:0}
  return f}
function mkStart(){
  const {w,h}=MK;MK.bi=0;MK.done=[];MK.step='paste';MK.peel=0;
  MK.print.getContext('2d').clearRect(0,0,w,h);
  for(const k of ['inkRaw','press','carve'])MK[k].getContext('2d').clearRect(0,0,w,h);
  MK.sx=w*.52;MK.sy=h*.44;MK.ready=true;MK.dirty=true;mkUI();
}
function mkBlock(){return MK.order[MK.bi]}
function mkNextBlock(){
  const {w,h}=MK;
  MK.bi++;for(const k of ['inkRaw','press'])MK[k].getContext('2d').clearRect(0,0,w,h);
  if(MK.bi>=MK.order.length){MK.step='done';mkUI();MK.dirty=true;return}
  mkEnterBrush();
}
function mkEnterBrush(){const b=mkBlock();MK.step='brush';MK.gBrush=new Grid(MK.w,MK.h,mkFlags(b,true));mkUI();MK.dirty=true}
function mkEnterRub(){const b=mkBlock();MK.step='rub';MK.gRub=new Grid(MK.w,MK.h,mkFlags(b,true));mkUI();MK.dirty=true}
function mkEnterLay(){MK.step='lay';MK.sx=-MK.w*.5;MK.sy=MK.h*.42;mkUI();MK.dirty=true}

/* ----- input ----- */
function mkDown(p){
  const s=MK.step;
  if(s==='paste'||s==='lay'){MK.gx=p.x-MK.sx;MK.gy=p.y-MK.sy}
  if(s==='peel'){MK.p0={x:p.x,y:p.y}}
  if(s==='carve'||s==='brush'||s==='rub')mkMove(p,true);
  MK.dirty=true;
}
function mkSeg(a,b,fn,step){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/step));for(let i=1;i<=n;i++)fn(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)}
function mkMove(p,first){
  const s=MK.step,a=first||!MK.last?p:MK.last,{g}=MK;
  if(s==='paste'||s==='lay'){MK.sx=p.x-MK.gx;MK.sy=p.y-MK.gy;MK.dirty=true;return}
  if(s==='peel'){const d=Math.hypot(p.x-MK.p0.x,p.y-MK.p0.y);MK.peel=Math.min(1,d/(MK.h*.45));MK.dirty=true;if(MK.peel>=1)mkPeeled();return}
  if(s==='carve'){const x=MK.carve.getContext('2d');x.fillStyle='#000';
    mkSeg(a,p,(px,py)=>{x.beginPath();x.arc(px,py,15,0,6.3);x.fill();MK.gCarve.stamp(px,py,15,15)},5);mkUI(true);MK.dirty=true}
  if(s==='brush'){const x=MK.inkRaw.getContext('2d'),c=g.rgb[mkBlock()];
    mkSeg(a,p,(px,py)=>{for(let j=-9;j<=9;j++){x.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${.8+.2*Math.random()})`;x.fillRect(px+j*4-2,py-7+(Math.random()*4-2),4,14)}MK.gBrush.stamp(px,py,38,8)},5);mkUI(true);MK.dirty=true}
  if(s==='rub'){const x=MK.press.getContext('2d');x.fillStyle='#fff';
    mkSeg(a,p,(px,py)=>{x.beginPath();x.arc(px,py,30,0,6.3);x.fill();MK.gRub.stamp(px,py,30,30)},6);mkUI(true);MK.dirty=true}
}
function mkUp(){
  if(MK.step==='paste'){if(Math.hypot(MK.sx,MK.sy)<50){MK.sx=MK.sy=0;mkAnim(700,()=>{MK.step='carve';MK.gCarve=new Grid(MK.w,MK.h,mkFlags(0,false));mkUI();MK.dirty=true});MK.step='pasting';mkUI()}}
  else if(MK.step==='lay'){if(Math.hypot(MK.sx,MK.sy)<50){MK.sx=MK.sy=0;MK.step='laying';mkAnim(250,()=>mkEnterRub());}}
  else if(MK.step==='peel'&&MK.peel<1){MK.peel=0;MK.dirty=true}
  MK.dirty=true;
}
function mkPeeled(){
  const {w,h,g,L}=MK,b=mkBlock();MK.step='flipping';MK.peel=1;
  const x=MK.printCtx,id=x.getImageData(0,0,w,h),o=id.data,c=g.rgb[b];
  for(let i=0;i<L.length;i++)if(L[i]===b){const n=.94+Math.random()*.06;o[i*4]=c[0]*n;o[i*4+1]=c[1]*n;o[i*4+2]=c[2]*n;o[i*4+3]=255}
  x.putImageData(id,0,0);MK.done.push(b);
  mkAnim(900,()=>{MK.step='peeled';MK.peel=0;mkUI();MK.dirty=true});mkUI();
}
function mkButton(){
  const s=MK.step;
  if(s==='carve'){const x=MK.carve.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,MK.w,MK.h);MK.gCarve.hit=MK.gCarve.total;MK.step='carved';MK.dirty=true;mkUI();
    mkAnim(500,()=>{mkEnterBrush()})}
  else if(s==='brush'){mkEnterLay()}
  else if(s==='rub'){MK.step='peel';MK.peel=0;mkUI();MK.dirty=true}
  else if(s==='peeled'){mkNextBlock()}
  else if(s==='done'){mkLoad(MK.pi)}
}


/* ----- fast track ----- */
function mkAuto(done){
  const s=MK.step,sp={carve:22,brush:11,rub:36}[s];
  if(!sp){done();return}
  const {w,h}=MK,cv=$('#mc'),rows=Math.ceil(h/sp)+1,dur=s==='carve'?3400:s==='brush'?3000:2600,t0=performance.now();
  MK.auto=true;MK.last=null;MK.down=false;let first=true;
  const at=u=>{const r=Math.min(rows-1,Math.floor(u*rows)),f=Math.min(1,u*rows-r);return{x:(r%2?1-f:f)*(w+20)-10,y:Math.min(h,r*sp+sp/2)}};
  (function step(now){
    if(!MK.auto||!MK.active)return;
    const u=Math.min(1,(now-t0)/dur),p=at(u),r=cv.getBoundingClientRect(),k=r.width/cv.width;
    p.px=p.x*k;p.py=p.y*k;mkTool(p);mkMove(p,first);first=false;MK.last=p;
    if(u<1)requestAnimationFrame(step);else{MK.auto=false;$('#tool').style.display='none';done()}
  })(t0);
}
function mkSkipStep(){
  if(MK.anim||MK.auto)return;
  const s=MK.step,{w,h,g}=MK,b=mkBlock();
  if(s==='paste'){MK.sx=MK.sy=0;MK.step='pasting';mkUI();mkAnim(500,()=>{MK.step='carve';MK.gCarve=new Grid(w,h,mkFlags(0,false));mkUI();MK.dirty=true})}
  else if(s==='carve'){mkAuto(()=>mkButton())}
  else if(s==='brush'){mkAuto(()=>{const x=MK.inkRaw.getContext('2d'),c=g.rgb[b];x.fillStyle=`rgb(${c[0]},${c[1]},${c[2]})`;x.fillRect(0,0,w,h);mkEnterLay()})}
  else if(s==='lay'){MK.sx=MK.sy=0;MK.step='laying';mkAnim(250,()=>mkEnterRub())}
  else if(s==='rub'){mkAuto(()=>{const x=MK.press.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);MK.step='peel';MK.peel=0;mkUI();MK.dirty=true})}
  else if(s==='peel'){mkPeeled()}
  else if(s==='peeled'){mkNextBlock()}
  MK.dirty=true;
}
function mkSkipAll(){
  MK.anim=null;MK.down=false;MK.auto=false;$('#tool').style.display='none';
  const {w,h,g,L}=MK,x=MK.printCtx,id=x.getImageData(0,0,w,h),o=id.data;
  for(const b of MK.order){if(MK.done.includes(b))continue;const c=g.rgb[b];
    for(let i=0;i<L.length;i++)if(L[i]===b){const n=.94+Math.random()*.06;o[i*4]=c[0]*n;o[i*4+1]=c[1]*n;o[i*4+2]=c[2]*n;o[i*4+3]=255}
    MK.done.push(b)}
  x.putImageData(id,0,0);MK.bi=MK.order.length;MK.step='done';mkUI();MK.dirty=true;
}


/* ----- rack of blocks ----- */
function mkRack(){
  const el=$('#mrack');if(!el)return;
  const {w,h,g,L}=MK,tw=104,th=Math.round(tw*h/w);el.innerHTML='';
  MK.order.forEach((b,i)=>{
    const c=document.createElement('canvas');c.width=tw;c.height=th;const x=c.getContext('2d'),id=x.createImageData(tw,th),o=id.data,ink=g.rgb[b];
    for(let y=0;y<th;y++)for(let xx=0;xx<tw;xx++){const k=(y*tw+xx)*4,on=L[Math.floor(y*h/th)*w+Math.floor(xx*w/tw)]===b,n=Math.sin(y*.9+xx*.05)*5;
      if(on){o[k]=ink[0]*.92;o[k+1]=ink[1]*.92;o[k+2]=ink[2]*.92}else{o[k]=206+n;o[k+1]=158+n;o[k+2]=108+n}o[k+3]=255}
    x.putImageData(id,0,0);
    const d=document.createElement('div');d.className='rb';d.innerHTML='<div class="rc"></div><span>'+(i===0?'Key block':'Block '+(i+1))+'</span>';d.querySelector('.rc').appendChild(c);el.appendChild(d)});
  mkRackUpdate();
}
function mkRackUpdate(){
  const el=$('#mrack');if(!el||!MK.order)return;
  el.querySelectorAll('.rb').forEach((d,i)=>{const b=MK.order[i];d.classList.toggle('done',MK.done.includes(b));d.classList.toggle('cur',i===MK.bi&&MK.step!=='done')});
}

/* ----- drawing ----- */
function mkRender(){
  if(!MK.ready||!MK.wood)return;
  const {w,h,ctx:c,step:s}=MK,b=mkBlock();
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.globalAlpha=1;
  const shadow=(x,y)=>{c.save();c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=22;c.shadowOffsetY=8;c.fillStyle='#fff';c.fillRect(x,y,w,h);c.restore()};
  const inkOn=(src,maskB,alpha)=>{const t=MK.tA.getContext('2d');t.globalCompositeOperation='source-over';t.clearRect(0,0,w,h);t.drawImage(src,0,0);t.globalCompositeOperation='destination-in';t.drawImage(mkMask(maskB),0,0);t.globalCompositeOperation='source-over';c.globalAlpha=alpha;c.drawImage(MK.tA,0,0);c.globalAlpha=1};
  const ghost=()=>{c.save();c.setLineDash([10,8]);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=3;c.strokeRect(3,3,w-6,h-6);c.restore()};
  const printView=()=>{c.drawImage(MK.paper,0,0);c.drawImage(MK.print,0,0)};
  const blockView=(ink)=>{c.drawImage(mkRelief(b),0,0);if(ink)inkOn(MK.inkRaw,b,1)};
  const paperOnBlock=(alpha,pressed)=>{blockView(true);c.fillStyle=`rgba(236,228,204,${alpha})`;c.fillRect(0,0,w,h);
    if(pressed){const t=MK.tB.getContext('2d');t.globalCompositeOperation='source-over';t.clearRect(0,0,w,h);t.drawImage(MK.inkRaw,0,0);t.globalCompositeOperation='destination-in';t.drawImage(MK.press,0,0);
      const t2=MK.tA.getContext('2d');t2.globalCompositeOperation='source-over';t2.clearRect(0,0,w,h);t2.drawImage(MK.tB,0,0);t2.globalCompositeOperation='destination-in';t2.drawImage(mkMask(b),0,0);c.globalAlpha=.95;c.drawImage(MK.tA,0,0);c.globalAlpha=1}};
  const draftAt=(x,y,mir,sx)=>{c.save();c.translate(x+w/2,y+h/2);c.scale((mir?-1:1)*sx,1);c.translate(-w/2,-h/2);c.drawImage(MK.draft,0,0);c.restore()};
  let cap='';
  if(s==='paste'||s==='pasting'){
    c.drawImage(MK.wood,0,0);ghost();
    if(s==='paste'){shadow(MK.sx,MK.sy);c.drawImage(MK.draft,MK.sx,MK.sy)}
    else{const p=MK.anim?MK.anim.p:1,sx=Math.cos(Math.PI*p);const mir=p>.5;c.save();c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=18;draftAt(0,0,mir,Math.abs(sx)||.001);c.restore()}
    cap=s==='paste'?'The artist’s finished draft, face up':'Turned face down on the cherry block';
  }else if(s==='carve'||s==='carved'){
    c.drawImage(MK.wood,0,0);
    const t=MK.tB.getContext('2d');t.globalCompositeOperation='source-over';t.clearRect(0,0,w,h);t.drawImage(MK.carve,0,0);t.globalCompositeOperation='destination-out';t.drawImage(mkMask(0),0,0);t.globalCompositeOperation='source-over'; // carved area minus the raised drawing
    const a=MK.tA.getContext('2d');a.globalCompositeOperation='source-over';a.clearRect(0,0,w,h);a.drawImage(mkRelief(0),0,0);a.globalCompositeOperation='destination-in';a.drawImage(MK.tB,0,0);a.globalCompositeOperation='source-over';c.drawImage(MK.tA,0,0);
    const d=MK.tA.getContext('2d');d.globalCompositeOperation='source-over';d.clearRect(0,0,w,h);d.save();d.translate(w,0);d.scale(-1,1);d.drawImage(MK.draft,0,0);d.restore();d.globalCompositeOperation='destination-out';d.drawImage(MK.tB,0,0);d.globalCompositeOperation='source-over';
    c.save();c.globalAlpha=s==='carved'&&MK.anim?1-MK.anim.p:.9;c.drawImage(MK.tA,0,0);c.restore();
    cap=s==='carve'?'Block with the draft pasted face down: carve away the wood':'Carved key block';
  }else if(s==='brush'){blockView(true);cap='Block '+(MK.bi+1)+' of '+MK.order.length+' (a mirror image of the print)'}
  else if(s==='lay'||s==='laying'){blockView(true);ghost();
    const ox=MK.sx,oy=MK.sy;c.save();c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=18;c.shadowOffsetY=6;c.fillStyle='rgba(236,228,204,.92)';c.fillRect(ox,oy,w,h);c.restore();
    c.save();c.beginPath();c.rect(ox,oy,w,h);c.clip();c.globalAlpha=.9;c.drawImage(MK.paper,ox,oy);c.restore();
    cap='Damp paper, ready to be laid against the registration marks'}
  else if(s==='rub'){paperOnBlock(.55,true);cap='Rubbing the back of the sheet (still a mirror view)'}
  else if(s==='peel'){
    c.drawImage(mkRelief(b),0,0);const p=MK.peel;
    c.save();c.translate(w,h);c.rotate(-p*.7);c.translate(-w,-h);c.translate(p*w*.15,-p*h*.25);
    c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=20;c.fillStyle='rgba(236,228,204,1)';c.fillRect(0,0,w,h);c.shadowColor='transparent';
    c.drawImage(MK.paper,0,0);c.globalAlpha=.55;c.fillStyle='rgb(236,228,204)';c.fillRect(0,0,w,h);c.globalAlpha=1;c.restore();
    cap='Pull the sheet away from the block'}
  else if(s==='flipping'){
    const p=MK.anim?MK.anim.p:1,sx=Math.max(.001,Math.abs(Math.cos(Math.PI*p)));
    c.save();c.translate(w/2,0);c.scale(sx,1);c.translate(-w/2,0);
    if(p<.5)paperOnBlock(.8,false);else printView();c.restore();cap='Turning the sheet over…'}
  else{printView();cap=s==='done'?'Your finished impression':'Printed: '+MK.done.length+' of '+MK.order.length+' blocks'}
  const capEl=$('#mcap');if(capEl.textContent!==cap)capEl.textContent=cap;
}

/* ----- tool cursor ----- */
const TOOLS={
 brush:`<svg width="120" height="110" viewBox="0 0 120 110"><g transform="rotate(-18 60 80)"><rect x="52" y="0" width="16" height="56" rx="7" fill="#7b4a26"/><rect x="14" y="52" width="92" height="14" rx="3" fill="#d9c89a"/><rect x="14" y="62" width="92" height="40" rx="3" fill="#3a2a22"/><g stroke="#251a15" stroke-width="1.4">${Array.from({length:23},(_,i)=>`<line x1="${17+i*4}" y1="66" x2="${17+i*4}" y2="102"/>`).join('')}</g></g></svg>`,
 knife:`<svg width="110" height="110" viewBox="0 0 110 110"><g transform="rotate(35 20 100)"><rect x="14" y="0" width="14" height="64" rx="6" fill="#7b4a26"/><path d="M14 64h14l-1 38-6 6-6-6z" fill="#c9ced6" stroke="#6e7480"/></g></svg>`,
 baren:`<svg width="110" height="110" viewBox="0 0 110 110"><circle cx="55" cy="55" r="34" fill="#cdbf9c" stroke="#7a6a45" stroke-width="3"/><path d="M55 55 m0 0 a5 5 0 1 1 10 0 a10 10 0 1 1 -20 0 a15 15 0 1 1 30 0 a20 20 0 1 1 -40 0 a26 26 0 1 1 52 0" fill="none" stroke="#7a6a45" stroke-width="2.4"/><circle cx="55" cy="55" r="6" fill="#7a6a45"/></svg>`};
const TOOLFOR={brush:'brush',carve:'knife',rub:'baren'};
function mkTool(p){
  const t=$('#tool'),k=TOOLFOR[MK.step],cv=$('#mc');
  cv.style.cursor=(MK.step==='paste'||MK.step==='lay'||MK.step==='peel')?(MK.down?'grabbing':'grab'):(k?'none':'default');
  if(!k||!MK.ready){t.style.display='none';return}
  if(t.dataset.k!==k){t.innerHTML=TOOLS[k];t.dataset.k=k}
  const off={brush:[60,92],knife:[10,100],baren:[55,55]}[k];
  t.style.display='block';t.style.transform=`translate(${p.px-off[0]}px,${p.py-off[1]}px)`;
}

/* ----- side panel ----- */
const STEPTXT={
 paste:['1 · Paste the draft','The artist’s draft is done: ink over a charcoal sketch, with red marks where lines were corrected. <b>Drag the sheet onto the cherry-wood block</b> and let go. It gets pasted <em>face down</em>.','The carver never sees the original painting again. The drawing is destroyed as the block is cut, which is why only the prints survive.'],
 pasting:['1 · Paste the draft','Turning the draft face down…',''],
 carve:['2 · Carve the key block','<b>Drag the knife over the wood</b> to cut away everything that isn’t a line. Only the raised drawing will take ink, and the paper is carved through as you go.','The key block carries the outline. Later blocks are cut from proofs of it, one for each colour.'],
 carved:['2 · Carve the key block','Washing off the paper…',''],
 brush:['3 · Brush on the ink','<b>Sweep the broad brush</b> back and forth over the block. Only the raised wood takes the pigment (mixed with rice paste); the carved-away wood stays clean.','Pigment is mixed with rice paste and brushed onto the block, then the paper is pressed down on it.'],
 lay:['4 · Lay the damp paper','<b>Drag the damp paper</b> over the block and let go when it lines up with the registration marks (<em>kentō</em>) cut into the corner and edge.','The kentō marks are why every colour lands in exactly the right place, block after block.'],
 laying:['4 · Lay the damp paper','Paper laid.',''],
 rub:['5 · Rub with the baren','<b>Rub the back of the sheet</b> with the baren, a disc-shaped tool. The ink transfers wherever you press. Work over the whole inked area.','Around two hundred prints could be made in a day, and the printer’s pressure and wear on the blocks are why no two impressions are quite alike.'],
 peel:['6 · Peel the sheet','<b>Grab the sheet and pull it away</b> from the block: drag until it comes free.',''],
 flipping:['6 · Peel the sheet','Turning the sheet over…',''],
 peeled:['Printed','The sheet comes away with this colour on it, the right way round. The block was carved as a mirror image so that the print reads correctly.','']
};
function mkUI(soft){
  const s=MK.step,t=STEPTXT[s]||['',''],b=MK.order[MK.bi],g=MK.g;
  const prog=s==='carve'?MK.gCarve.ratio():s==='brush'?MK.gBrush.ratio():s==='rub'?MK.gRub.ratio():null;
  const need={carve:.55,brush:.8,rub:.8}[s];
  if(!soft){mkRackUpdate();
    const label=b===undefined?'':b===0?'Key block, the darkest tones':'Block '+(MK.bi+1)+', closest pigment: '+nearestInk(g.rgb[b])[0];
    let title=t[0],text=t[1],note=t[2];
    if(s==='peeled'){title='Printed: '+(MK.bi+1)+' of '+MK.order.length;
      const nxt=MK.order[MK.bi+1];text=(MK.bi+1<MK.order.length)?'The sheet comes away with this colour on it, the right way round (the block was carved as a mirror image). Next: <b>block '+(MK.bi+2)+'</b>, '+nearestInk(g.rgb[nxt])[0]+'.':'The last block is done.'}
    if(s==='done'){title='Your impression';text='Every colour block has been inked, laid, rubbed and peeled. The cream areas are simply paper that was left unprinted. Flip to the real print to compare.';note='This demo splits a scan of the real print into 5–7 colour regions by software, so it shows the method rather than the exact number of blocks Hokusai’s team cut.'}
    $('#mstep').textContent=title;$('#mtext').innerHTML=text;$('#mnote').innerHTML=note?'<b>Good to know.</b> '+note:'';
    $('#mblock').textContent=(['paste','pasting','carve','carved'].includes(s))?'Key block, step by step':(s==='done'?'':label);
    // stepper
    const ST=['paste','carve','brush','lay','rub','peel'],cur={pasting:'paste',carved:'carve',laying:'lay',flipping:'peel',peeled:'peel',done:'peel'}[s]||s;
    $('#msteps').innerHTML=ST.map((k,i)=>{const first=MK.bi===0;const skip=!first&&(k==='paste'||k==='carve');return `<li class="${k===cur?'on':''} ${skip?'skip':''}"><i>${i+1}</i>${['Paste the draft','Carve','Ink','Lay paper','Rub','Peel'][i]}</li>`}).join('');
    // block list
    $('#mblocks').innerHTML=MK.order.map((bb,i)=>`<div class="mb ${MK.done.includes(bb)?'ok':''} ${i===MK.bi&&s!=='done'?'cur':''}"><span class="sw" style="background:rgb(${g.rgb[bb].map(Math.round)})"></span>${i===0?'Key block':'Block '+(i+1)}<small>${nearestInk(g.rgb[bb])[0]}</small><b>${MK.done.includes(bb)?'✓':''}</b></div>`).join('')+`<div class="mb paper"><span class="sw" style="background:rgb(${g.rgb[MK.paperIdx].map(Math.round)})"></span>Paper<small>left unprinted</small></div>`;
    const btn=$('#mbtn'),show=['carve','brush','rub','peeled','done'].includes(s);
    btn.style.display=show?'':'none';
    btn.textContent={carve:'Clear the rest of the wood',brush:'Lay the paper →',rub:'Peel the sheet →',peeled:MK.bi+1<MK.order.length?'Next block →':'Finish the print',done:'Start again'}[s]||'';
    $('#mcompare').style.display=s==='done'?'':'none';
    $('#mskip').style.display=['paste','carve','brush','lay','rub','peel'].includes(s)?'':'none';$('#mall').style.display=s==='done'?'none':'';
  }
  const bar=$('#mprog');bar.style.display=prog===null?'none':'';
  if(prog!==null){bar.firstElementChild.style.width=Math.min(100,Math.round(prog/need*100))+'%';bar.dataset.v=prog>=need?'ready':'';$('#mbtn').disabled=prog<need}
  else $('#mbtn').disabled=false;
}

/* ---------------- the exhibition: infographic bits ---------------- */
(function(){
  $$('.wcar').forEach(el=>{
    const ns=el.dataset.set.split(',').map(Number);
    const rm=el.closest('.wroom'),rn=rm&&rm.querySelector('.wn')?rm.querySelector('.wn').textContent:'';
    el.innerHTML=`<div class="wallhd"><span class="wpl">IN THE EXHIBITION</span><span>${rn?'Room '+rn+' · ':''}${ns.length} works hung at Dulwich, shown here as impressions from public collections, not the Dulwich copies. Slide along the wall, tap one to look closer.</span></div><button class="arrow l" aria-label="Scroll left">‹</button><div class="track">`+ns.map(n=>{const p=PRINTS.find(x=>x.n===n);return `<button class="pc" data-p="${n}"><img loading="lazy" decoding="async" src="${thumbOf(n)}" alt="${p.t}"><div class="pt"><b>${lab(n)}. ${p.t}</b><span class="py">${p.v?'Rare variant of no. 2':p.x?'Extra ten':'Original 36'} · ${'1830–33'}</span></div></button>`}).join('')+`</div><button class="arrow r" aria-label="Scroll right">›</button>`;
    const tr=el.querySelector('.track');
    el.querySelector('.l').onclick=()=>tr.scrollBy({left:-tr.clientWidth*.8,behavior:'smooth'});
    el.querySelector('.r').onclick=()=>tr.scrollBy({left:tr.clientWidth*.8,behavior:'smooth'});
  });
})();


/* ---------------- three Great Waves ---------------- */
const WAVES=[
 {src:'img/w/a_met.webp',t:'The Metropolitan Museum of Art',c:'Crisp key-block outlines, a cream sky with soft cloud and a dark horizon band.'},
 {src:'img/w/a_loc.webp',t:'Library of Congress',c:'A greyer sky and more yellow in the boats. Compare the foam against the first impression.'},
 {src:'img/w/a_aic.webp',t:'Art Institute of Chicago',c:'A pink sky, with lighter, more broken outlines in places, which can point to a later or more worn impression.'}
];
function openWaves(i){openViewer(WAVES.map(w=>({src:w.src,title:'The Great Wave: '+w.t,html:`<p>${w.c}</p><p class="note">Three different impressions from public collections, standing in for the three shown together at Dulwich. Use the arrows to flip between them and compare.</p>`})),i||0,'photo')}
function cmpWidget(el,items,label){
  if(!el)return;
  el.innerHTML=`<div class="wstage">${items.map((w,i)=>`<img loading="lazy" decoding="async" src="${w.src}" alt="${label}, ${w.t}" ${i?'':'class="b"'}>`).join('')}</div>
  <div class="wctl"><div class="wtabs">${items.map((w,i)=>`<button data-wi="${i}">${w.t}</button>`).join('')}</div>
  ${items.length>2?`<input type="range" class="wsl" min="0" max="${(items.length-1)*100}" value="0" aria-label="Blend between impressions">`:`<input type="range" class="wsl" min="0" max="100" value="0" aria-label="Blend between impressions">`}
  <div class="wbtns"><button class="btn sm wplay">▶ Cycle</button><button class="btn sm wbig">Enlarge</button></div></div>
  <p class="note wcap"></p>`;
  const imgs=[...el.querySelectorAll('.wstage img')],sl=el.querySelector('.wsl'),cap=el.querySelector('.wcap'),pb=el.querySelector('.wplay');let timer=null,cur=0;const N=items.length;
  function set(t){imgs.forEach((im,i)=>im.style.opacity=Math.max(0,1-Math.abs(t-i)));cur=Math.round(t);cap.innerHTML='<b>'+items[cur].t+':</b> '+items[cur].c;el.querySelectorAll('[data-wi]').forEach((b,i)=>b.classList.toggle('on',i===cur))}
  function stop(){clearInterval(timer);timer=null;pb.textContent='▶ Cycle'}
  sl.oninput=()=>{stop();set(sl.value/100)};
  el.querySelectorAll('[data-wi]').forEach(b=>b.onclick=()=>{stop();sl.value=b.dataset.wi*100;set(+b.dataset.wi)});
  pb.onclick=()=>{if(timer){stop();return}pb.textContent='■ Stop';let n=cur;timer=setInterval(()=>{n=(n+1)%N;sl.value=n*100;set(n)},1400)};
  el.querySelector('.wbig').onclick=()=>openViewer(items.map(w=>({src:w.src,title:label+': '+w.t,html:`<p>${w.c}</p><p class="note">${w.n||'Different impressions from public collections.'}</p>`})),cur,'photo');
  set(0);
}
cmpWidget($('#wcomp'),WAVES,'The Great Wave');
const CMP=[
 [{src:'img/cmp/tsu_0.webp',t:'Met: all blue',c:'Almost all blue: pale blue sky and water, blue-green island, buff boats.'},{src:'img/cmp/tsu_1.webp',t:'Met: red boats',c:'The same blue plan with colour added: orange-red boats, a yellow band in the sky and green hills.'},{src:'img/cmp/tsu_2.webp',t:'Library of Congress',c:'A third impression with a strong ochre sky, a dark green island and orange boats.'}],
 [{src:'img/cmp/hon_0.webp',t:'Met: pink ground',c:'Blue washes with a pink-flesh ground and touches of green on the roofs.'},{src:'img/cmp/hon_1.webp',t:'Library of Congress',c:'A darker, browner impression: the pink ground has gone to tan.'}]
].map(set=>set.map(x=>({...x,n:'Different impressions of the same design from the Met and the Library of Congress, lined up on top of each other. They stand in for what Dulwich exhibitioned; I do not know which printing came first.'})));
const cc=$('#ccomp');
if(cc){cc.innerHTML=CMP.map((_,i)=>`<div class="cw" data-cw="${i}" ${i?'style="display:none"':''}></div>`).join('');
 CMP.forEach((set,i)=>cmpWidget(cc.querySelector(`[data-cw="${i}"]`),set,['Tsukuda Island','Asakusa Hongan-ji'][i]));
 $$('#cset button').forEach(b=>b.onclick=()=>{$$('#cset button').forEach(x=>x.classList.toggle('on',x===b));cc.querySelectorAll('.cw').forEach((w,i)=>w.style.display=i==b.dataset.c?'':'none')})}
document.addEventListener('click',e=>{const c=e.target.closest('[data-cmp]');if(c){e.preventDefault();openWaves(+c.dataset.cmp)}});

/* ---------------- boot ---------------- */
$('#herobg').style.backgroundImage="url('img/02.webp')";
renderGrid();
go(location.hash.slice(1)||'exhibition',true);


/* ---------------- atlas: the 46 grouped every way ---------------- */
const ATLAS_G=[
 {k:'all',l:'All 46',ids:null,d:'The whole set, in the conventional order.'},
 {k:'core',l:'The original 36',ids:[...Array(36)].map((_,i)=>i+1),d:'The first series, the thirty-six that gave it its name.'},
 {k:'extra',l:'The extra ten',ids:[...Array(10)].map((_,i)=>i+37),d:'Added after the series sold so well. The title still says thirty-six.'},
 {k:'nop',l:'No people',ids:[2,3,14],d:'Only three prints have nobody in them: Red Fuji, Thunderstorm Beneath the Summit and the cranes of Umezawa Manor.'},
 {k:'water',l:'Sea, river & lake',ids:[1,4,8,12,13,15,17,20,22,27,28,30,31,32,33,34,35,37,42,45],d:'Water in the main scene: waves, rivers, lakes, bays and canals.'},
 {k:'work',l:'People at work',ids:[1,4,10,12,15,19,20,21,26,28,33,37,43,44],d:'Fishers, boatmen, a barrel-maker, sawyers, roof workers, millers, timber workers and tea pickers.'},
 {k:'trav',l:'Travellers & pilgrims',ids:[18,22,23,29,32,36,38,39,40,45,46],d:'People on the road, on ferries, at teahouses and, in the last print, climbing Fuji itself.'},
 {k:'edo',l:'Edo & its edges',ids:[4,5,6,11,12,21,22,23,24,25,31,32,37,38,39],d:'Views in or beside the shogun’s capital: bridges, temples, canals, rooftops and the pleasure quarter.'},
 {k:'ani',l:'Animals',ids:[7,14,24,32,36,43],d:'Horses, cranes and a few small birds.'},
 {k:'wx',l:'Weather & seasons',ids:[3,18,24,39],d:'A thunderstorm, a gale, snow and cherry blossom.'},
 {k:'tok',l:'Tōkaidō road',ids:[28,29,36,39,45],d:'Prints titled as stops on the great highway between Edo and Kyoto.'}
];
function buildAtlas(el,mini){
  if(!el)return; const G=ATLAS_G,P=PRINTS.filter(p=>!p.v);
  el.querySelector('.achips').innerHTML=P.map(p=>mini?`<span class="ch ${p.x?'x':''}" data-n="${p.n}">${mini?'':p.n}</span>`:`<button class="ch ${p.x?'x':''}" data-p="${p.n}" title="${p.n}. ${p.t}">${p.n}</button>`).join('');
  el.querySelector('.alegend').innerHTML=G.map(g=>`<button data-g="${g.k}">${g.l}<b>${g.ids?g.ids.length:46}</b></button>`).join('');
  const chips=[...el.querySelectorAll('.ch')],btns=[...el.querySelectorAll('[data-g]')],cap=el.querySelector('.acap');
  let pinned=null;
  function show(k){const g=G.find(x=>x.k===k);let n=0;
    chips.forEach(c=>{const id=+(c.dataset.p||c.dataset.n),on=!g.ids||g.ids.includes(id);c.classList.toggle('lit',!!g.ids&&on);c.classList.toggle('dim',!!g.ids&&!on);c.style.setProperty('--td',(g.ids&&on?n++*55:0)+'ms')});
    btns.forEach(b=>b.classList.toggle('on',b.dataset.g===k&&k!=='all'));
    cap.innerHTML=g.ids?`<b>${g.l}: ${g.ids.length} of 46.</b> ${g.d}${g.ids.length<=14?' <span class="note">(nos. '+g.ids.join(', ')+')</span>':''}`:'Hover a group to light up its prints.'}
  btns.forEach(b=>{
    b.addEventListener('mouseenter',()=>{if(!pinned)show(b.dataset.g)});
    b.addEventListener('focus',()=>{if(!pinned)show(b.dataset.g)});
    b.addEventListener('mouseleave',()=>{if(!pinned)show('all')});
    b.addEventListener('click',()=>{pinned=pinned===b.dataset.g?null:b.dataset.g;show(pinned||'all')});
  });
  show('all');
}
buildAtlas($('#miniAtlas'),true); buildAtlas($('#fullAtlas'),false);

/* ---------------- story: reveal on scroll, progress, chapter rail, counters ---------------- */
(function(){
  const root=$('#t-exhibition'); if(!root)return;
  const secs=[...root.querySelectorAll('.wrap > .sec')];
  const EY={'Welcome to the exhibition':'The set','Walk through the exhibition':'The visit','By the numbers':'The scale','Things to look for':'Look closer'};
  const rail=$('#rail'),prog=$('#prog');
  const chapters=[];
  secs.forEach(sec=>{const h=sec.querySelector('h2');if(!h)return;const t=h.textContent.trim();
    if(EY[t]&&!h.previousElementSibling?.classList.contains('eyebrow')){h.insertAdjacentHTML('beforebegin','<span class="eyebrow">'+String(chapters.length+1).padStart(2,'0')+' · '+EY[t]+'</span>')}
    if(EY[t])chapters.push({sec,t:EY[t]})});
  const process=$('#process');if(process){const h=process.querySelector('h2');chapters.splice(2,0,{sec:process,t:'How a print is made'})}
  rail.innerHTML=chapters.map((c,i)=>`<button data-i="${i}" aria-label="${c.t}"><span>${c.t}</span></button>`).join('');
  rail.querySelectorAll('button').forEach(b=>b.onclick=()=>chapters[b.dataset.i].sec.scrollIntoView({behavior:'smooth'}));
  // flip cards
  const KJ={about:['高','聖','富','仏'],hist:['平','鎖','道','都','士','舟','時']};
  let fi=0;const ROT=[-1.8,1.3,-0.9,1.9,-1.4,0.8,-1.1,1.6],TY=[0,4,-3,2,-2,5,1,-4];
  const TURN='<svg class="turn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.8v4.6h-4.6"/></svg>';
  const PIC={about:['02','46','04','23'],hist:['39','12','29','11','19','30','01']};
  function mk(el,front,back,seal,hint,cls,pic){const w=document.createElement('div');w.className='flip '+(cls||'');w.tabIndex=0;w.setAttribute('role','button');w.setAttribute('aria-pressed','false');w.setAttribute('aria-label','Turn the card over');
    w.style.setProperty('--rot',ROT[fi%ROT.length]+'deg');w.style.setProperty('--ty',TY[(fi*3)%TY.length]+'px');fi++;
    w.innerHTML=`<div class="fin"><div class="ff"><span class="seal">${seal}</span><div class="ft">${front}</div>${TURN}</div><div class="fb">${back}${TURN}</div></div>`;
    if(pic){w.classList.add('pic');w.querySelector('.ff').style.backgroundImage=`linear-gradient(180deg,rgba(10,16,30,0) 38%,rgba(10,16,30,.88) 100%),url(img/t/${pic}.webp)`}
    el.replaceWith(w);const tog=()=>{w.classList.toggle('on');w.setAttribute('aria-pressed',w.classList.contains('on'))};
    w.addEventListener('click',e=>{if(e.target.closest('a'))return;tog()});w.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tog()}});return w}
  root.querySelectorAll('dl.about-fuji > div').forEach((d,i)=>{mk(d,d.querySelector('dt').innerHTML,d.querySelector('dd').innerHTML,KJ.about[i]||'山','Tap to turn','',PIC.about[i])});
  root.querySelectorAll('.hist > div').forEach((d,i)=>{const b=d.querySelector('b');mk(d,b.innerHTML,d.querySelector('p').innerHTML,KJ.hist[i]||'江','Tap to turn','',PIC.hist[i])});
  root.querySelectorAll('aside.fun').forEach(d=>{const t=d.dataset.t||'Did you know?';const bk=d.querySelector('p').innerHTML;mk(d,t,bk,'知','Did you know? Tap to find out','fun')});
  // group neighbouring did-you-know cards into a labelled deck
  root.querySelectorAll('.fun.flip').forEach(c=>{
    if(c.closest('.deck'))return;
    const d=document.createElement('div');d.className='deck';d.innerHTML='<span class="dl">Did you know? Flip a card</span><div class="dr"></div>';c.before(d);
    let n=c;const dr=d.querySelector('.dr');while(n&&n.matches&&n.matches('.fun.flip')){const nx=n.nextElementSibling;dr.appendChild(n);n=nx}
  });
  // reveal
  const sel='.sec > h2, .sec > .sub, .sec > .lead2, .fact, .lf, .wroom, .hist > .flip, .about-fuji > .flip, .looks2 > *, .fun, .num, .atlas, .panel';
  const els=[...root.querySelectorAll(sel)];
  els.forEach(e=>{e.classList.add('rv');const sibs=e.parentElement?[...e.parentElement.children].filter(x=>x.matches(sel)):[e];e.style.setProperty('--d',Math.min(sibs.indexOf(e),6)*70+'ms')});
  const pixbox=root.querySelector('.pixbox');if(pixbox){$('#pix').innerHTML=[...Array(80)].map((_,i)=>`<i class="${''}" style="--d:${i*22}ms"></i>`).join('');}
  function count(e){const b=e.querySelector('b[data-count]');if(!b||b.dataset.done)return;b.dataset.done=1;const to=+b.dataset.count,t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/1200);b.textContent=Math.round(to*(1-Math.pow(1-k,3))).toLocaleString('en-GB');if(k<1)requestAnimationFrame(f)})(t0)}
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');count(en.target);io.unobserve(en.target)}}),{threshold:.01,rootMargin:'0px 0px -8% 0px'});
    els.forEach(e=>io.observe(e));if(pixbox)io.observe(pixbox);
  }else{els.forEach(e=>e.classList.add('in'));if(pixbox)pixbox.classList.add('in')}
  // progress + current chapter
  function onScroll(){
    const on=root.classList.contains('on');prog.classList.toggle('on',on);rail.classList.toggle('on',on);if(!on)return;
    const max=document.documentElement.scrollHeight-innerHeight;prog.style.width=(max>0?scrollY/max*100:0)+'%';
    let cur=0;chapters.forEach((c,i)=>{if(c.sec.getBoundingClientRect().top<innerHeight*.4)cur=i});
    rail.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i===cur));
  }
  addEventListener('scroll',onScroll,{passive:true});addEventListener('hashchange',onScroll);setInterval(onScroll,500);onScroll();
})();

/* ---------------- glossary hover ---------------- */
const GLOSS={
 'ukiyo-e':'“Pictures of the floating world”: Edo-period prints and paintings of fashionable city life, actors and beauties, and later landscapes.',
 'aizuri-e':'A print made mostly in shades of blue (ai means indigo or blue).',
 'prussian blue':'A synthetic blue pigment, first made in Europe, that reached Japan in the 1820s. Printers loved its depth.',
 'bero':'Short for bero-ai, the Japanese name for Prussian blue.',
 'bokashi':'Gradation: the printer wipes the block so the colour fades smoothly, like the sky near the horizon.',
 'baren':'The hand pad, a coil of cord wrapped in a bamboo sheath, used to rub the paper onto the inked block.',
 'key block':'The first block, carrying the outline. Every colour block is lined up to it.',
 'kentō':'Registration marks, a corner and a straight notch, carved on every block so the paper lands in exactly the same place each time.',
 'karazuri':'“Empty printing”: pressing paper onto an uninked block to emboss it.',
 'sakoku':'“Closed country”: the Edo policy limiting foreign contact and trade.',
 'sankin-kōtai':'The rule that regional lords spend alternate years in Edo. It kept roads full of travellers.',
 'tōkaidō':'The great coastal road linking Edo and Kyoto, with 53 post stations.',
 'impression':'One printed copy pulled from the blocks. Early impressions are the sharpest.',
 'furoshiki':'A square cloth for wrapping and carrying things.'
};
const GRE=new RegExp('(?<![\\w-])('+Object.keys(GLOSS).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[-.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\w-])','i');
function glossify(root){
  if(!root)return;
  const seen=new Map(),blk='.sec,.wroom,#process,.hist,.about-fuji,.lifew,.looks2,aside.fun,.flip';
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
    if(!n.nodeValue.trim()||!GRE.test(n.nodeValue))return NodeFilter.FILTER_REJECT;
    const e=n.parentElement;if(!e||e.closest('a,button,h1,h2,h3,h4,dt,script,style,.gl,.jpbig,#gtip,canvas,svg'))return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT}});
  const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
  nodes.forEach(n=>{
    const key=(n.parentElement.closest(blk))||root;if(!seen.has(key))seen.set(key,new Set());const sn=seen.get(key);
    const m=GRE.exec(n.nodeValue);if(!m)return;const k=m[1].toLowerCase();if(sn.has(k))return;sn.add(k);
    const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);
    const sp=document.createElement('span');sp.className='gl';sp.tabIndex=0;sp.dataset.g=k;r.surroundContents(sp)});
}
const gtip=document.createElement('div');gtip.id='gtip';gtip.setAttribute('role','tooltip');document.body.appendChild(gtip);
function gShow(el){const t=GLOSS[el.dataset.g];if(!t)return;gtip.innerHTML='<b>'+el.textContent+'</b>'+t;gtip.classList.add('on');
  const r=el.getBoundingClientRect(),tw=gtip.offsetWidth,th=gtip.offsetHeight;
  let x=Math.max(8,Math.min(innerWidth-tw-8,r.left+r.width/2-tw/2)),y=r.top-th-8;if(y<8)y=r.bottom+8;
  gtip.style.left=x+'px';gtip.style.top=y+'px'}
function gHide(){gtip.classList.remove('on')}
document.addEventListener('mouseover',e=>{const g=e.target.closest&&e.target.closest('.gl');g?gShow(g):gHide()});
document.addEventListener('focusin',e=>{const g=e.target.closest&&e.target.closest('.gl');g?gShow(g):gHide()});
document.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('.gl');g?gShow(g):gHide()});
document.addEventListener('scroll',gHide,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')gHide()});
/* name the picture-only buttons for screen readers */
document.querySelectorAll('button[data-p]').forEach(b=>{if(!b.textContent.trim()&&!b.getAttribute('aria-label')){const p=PRINTS.find(x=>x.n==b.dataset.p);if(p)b.setAttribute('aria-label','Open print '+p.n+': '+p.t)}});
document.querySelectorAll('button[data-cmp]').forEach(b=>{if(!b.textContent.trim())b.setAttribute('aria-label','Compare three impressions of the Great Wave')});
glossify($('#t-exhibition'));glossify($('#t-make'));glossify($('#t-hokusai'));

/* hotspot editor: open with ?hot=edit, then click the image to read coordinates */
if(/[?&]hot=edit/.test(location.search)){
  const ed=document.createElement('div');ed.id='hed';ed.innerHTML='<b>Hotspot editor</b> click on the print to read a position';document.body.appendChild(ed);
  stage.addEventListener('click',e=>{
    if(!V.on||e.target.closest('.hot,button'))return;
    const r=stage.getBoundingClientRect(),x=((e.clientX-r.left-V.tx)/V.s)/V.iw,y=((e.clientY-r.top-V.ty)/V.s)/V.ih;
    if(x<0||x>1||y<0||y>1)return;
    const n=V.items[V.i].p?V.items[V.i].p.n:'?',txt=`print ${n}: x:${x.toFixed(3)}, y:${y.toFixed(3)}`;
    ed.innerHTML='<b>'+txt+'</b> (copied)';try{navigator.clipboard.writeText(txt)}catch(_){}
  });
}

/* ---------------- margin layout ---------------- */
(function(){
  function split(mains,side,cls){
    const s=document.createElement('div');s.className='split '+(cls||'');mains[0].before(s);
    const m=document.createElement('div');m.className='sp-main';mains.forEach(n=>m.appendChild(n));
    const r=document.createElement('div');r.className='sp-side';r.appendChild(side);s.append(m,r);return s}
  const decks=[...document.querySelectorAll('.deck')];
  decks.forEach(d=>{
    const n=d.querySelectorAll('.fun.flip').length,cls=n>1?'pair':'',pv=d.previousElementSibling,pr=d.parentElement;
    if(pr.classList.contains('wrap-fun')){const intro=document.querySelector('.sec.intro');if(intro){split([intro],d,cls);pr.remove()}}
    else if(pv&&(pv.classList.contains('lifew')||pv.id==='tl')){split([pv],d,cls)}
    else if(pv&&pv.id==='wcomp'){const note=pv.previousElementSibling,hd=note&&note.previousElementSibling;split([hd,note,pv].filter(Boolean),d,cls)}
    else if(pv&&pv.classList.contains('numgrid')){const pb=pv.querySelector('.pixbox');if(pb){pb.classList.add('has-deck');pb.appendChild(d)}}
    else if(pr.closest('.wh')||pr.classList.contains('wh')){
      const room=d.closest('.wroom'),hd=[...room.children].find(e=>e.matches('h4.sh')&&/more blue/i.test(e.textContent));
      if(hd){const nodes=[];for(let e=hd;e;e=e.nextElementSibling)nodes.push(e);split(nodes,d,cls)}}
  });
  // emblem crops belong with the Commission step
  const li=document.querySelector('#process .steps li'),em=document.querySelector('#process .emb2');
  if(li&&em)li.appendChild(em);
})();

/* ---------------- life timeline ---------------- */
(function(){
  const root=document.getElementById('tl');if(!root)return;
  const Y0=1760,Y1=1850,PX=30,X0=400,W=X0+(Y1-Y0)*PX+400,bx=y=>X0+(y-Y0)*PX;
  const ERAS=[
   {s:1760,e:1779,t:'Learning the trade',k:'Edo, 1760s–70s',c:'#efe6cf',b:'#b9a77a',d:'He grows up in Edo and learns the craft of the woodblock print before joining a famous studio at about nineteen.'},
   {s:1779,e:1794,t:'Actor prints',k:'Katsukawa school',c:'#f1dcc8',b:'#c9794a',d:'In the studio of Katsukawa Shunshō he designs prints of kabuki actors, the celebrity trading cards of the day.'},
   {s:1794,e:1810,t:'Surimono and poems',k:'on his own',c:'#e0e6dc',b:'#6f8f6a',d:'Free of the Katsukawa school, he makes <em>surimono</em> (privately commissioned prints for special occasions) and illustrates books of comic poems, and turns from portraits towards landscape.'},
   {s:1810,e:1820,t:'Manga and manuals',k:'Taitō years',c:'#dde5ee',b:'#5d7fa8',d:'Drawing manuals (<em>etehon</em>) from 1812 and the first <em>Hokusai Manga</em> in 1814: books made to teach students and sell well.'},
   {s:1820,e:1834,t:'Fame across Japan',k:'Iitsu years',c:'#f0d9d3',b:'#b3392b',d:'The years of the Fuji series, the waterfall tour and other landscape sets, which made him famous throughout Japan.'},
   {s:1834,e:1849.4,t:'The old man mad about painting',k:'late masterpieces',c:'#dcd9ea',b:'#5a4f93',d:'<em>One Hundred Views of Mount Fuji</em>, big paintings, a studio fire in 1839 and a stay in the mountains at Obuse.'}
  ];
  const NAMES=[
   {s:1760,e:1779,t:'Tokitarō',j:'時太郎',d:'His birth name. He is said to have grown up in Honjo, the Edo district shown in <a href="#" data-p="37">no. 37, the timberyard</a>.',img:'img/t/37.webp',cap:'Honjo timberyard, no. 37'},
   {s:1779,e:1795,t:'Shunrō',j:'春朗',d:'The name his master Katsukawa Shunshō gave him. He signed his first published prints, of kabuki actors, with it.',img:'img/names/shunro.webp',cap:'Kabuki actor print of 1791, signed Shunrō (春朗) at the bottom'},
   {s:1795,e:1798,t:'Sōri',j:'宗理',d:'After leaving the Katsukawa school he worked for a time as Tawaraya Sōri, making surimono and illustrations for comic poem books. I could not find an image I can safely attribute to this name.'},
   {s:1798,e:1810,t:'Hokusai',j:'北斎',d:'“Northern Star Studio”. He passed his old name on to a pupil in 1798 and went independent; he later added Katsushika, the district he came from, and became Katsushika Hokusai. I could not find an image I can safely attribute to the early years of this name.'},
   {s:1810,e:1820,t:'Taitō',j:'戴斗',d:'The name he used while the <em>Hokusai Manga</em> sketchbooks began in 1814.',img:'img/names/manga.webp',cap:'A Hokusai Manga page'},
   {s:1820,e:1834,t:'Iitsu',j:'為一',d:'“One again”. The Fuji series is signed “Hokusai aratame Iitsu”, Hokusai changed to Iitsu.',img:'img/names/sig.webp',cap:'Signature on the Great Wave'},
   {s:1834,e:1849.4,t:'Gakyō Rōjin Manji',j:'画狂老人卍',d:'“Old Man Mad About Painting”, the name he took for his last years. He is said to have used around thirty names in all; treat the exact count as tradition.',img:'img/names/eisen.webp',cap:'A portrait of Hokusai by his pupil Keisai Eisen, before 1848'}
  ];
  const EV=[
   {y:1760,ap:1,l:'Born in Edo',lv:0,t:'Born in Edo',d:'Traditionally in 1760, in the city that would become Tokyo. Named Tokitarō. He is said to have grown up in Honjo, the district shown in <a href="#" data-p="37">no. 37</a>.',img:'img/t/37.webp',cap:'Honjo timberyard, from the Fuji series (no. 37)'},
   {y:1779,l:'First prints',lv:1,w:1,t:'First prints, as Shunrō',d:'He joins the studio of Katsukawa Shunshō, a leading actor-print designer, and takes the name Shunrō. His first published prints, of kabuki actors, appear in 1779.',img:'img/names/shunro.webp',cap:'An actor print of 1791 signed Shunrō'},
   {y:1786,ap:1,l:'Marries',lv:2,t:'First marriage',d:'During his years with Shunshō he marries. Very little is known about his first wife.',yl:'1780s'},
   {y:1792,ap:1,l:'First wife dies',lv:3,t:'His first wife dies',d:'She dies in the early 1790s.',yl:'early 1790s'},
   {y:1793,l:'Shunshō dies',lv:0,t:'His master dies',d:'After Shunshō dies, Hokusai starts exploring other styles, including European ones seen in imported Dutch and French copper engravings. He is soon expelled from the Katsukawa school by Shunshō’s chief disciple, Shunkō. He later said the embarrassment drove his art.'},
   {y:1797,l:'Marries again',lv:1,t:'A second marriage',d:'He marries again, but this wife also dies after a short time. Between the two wives he had two sons and three daughters; the youngest daughter, Ei, known as Ōi, became his assistant and a painter in her own right.',more:'oi'},
   {y:1798,l:'Goes independent',lv:2,t:'On his own',d:'He passes his old name on to a pupil and sets out as an independent artist, free of any school for the first time, as Hokusai.'},
   {y:1804,l:'Giant Daruma',lv:3,w:1,t:'The giant Daruma',d:'At an Edo festival he is said to have painted a huge portrait of the monk Daruma, around 200 square metres, using a broom and buckets of ink. It was brilliant publicity.'},
   {y:1814,l:'Hokusai Manga',lv:0,w:1,t:'Hokusai Manga',d:'“Manga” here means “random” or “whimsical sketches”, not modern comics. These books gathered drawings of people, animals, gods, landscapes and daily life, and worked as a drawing manual. The first volume came out in 1814; more followed, some after his death. This page shows bathers.',img:'img/car/manga.webp',cap:'A Hokusai Manga page of bathers'},
   {y:1820,l:'Fame grows',lv:1,t:'Fame across Japan',d:'He changes his name to Iitsu, and a period begins in which he becomes famous throughout Japan.'},
   {y:1831,l:'36 Views of Fuji',lv:0,gold:1,w:1,t:'Thirty-six Views of Mount Fuji',yl:'1830–33',d:'The Fuji prints at the heart of this site, begun when he was about seventy. The Great Wave made his name abroad.',img:'img/w/met.webp',cap:'The Great Wave off Kanagawa',print:1},
   {y:1832.6,l:'Waterfalls',lv:3,w:1,t:'A Tour of Waterfalls',yl:'c. 1832',d:'Eight prints of waterfalls in different provinces, made in the same years. Here Kirifuri Falls in Shimotsuke.',img:'img/car/falls.webp',cap:'Kirifuri Waterfall'},
   {y:1834.5,l:'100 Views',lv:1,w:1,t:'One Hundred Views of Mount Fuji',yl:'1834–35',d:'A different project from the colour prints: a three-volume illustrated book (the third came out later, around 1849) printed in black and grey. It shows Fuji in over a hundred small designs, from a dragon among the clouds to a view through a window. He signed it “Gakyō Rōjin Manji”.',img:'img/car/dragon.webp',cap:'A dragon rising to Mount Fuji'},
   {y:1839,l:'Studio fire',lv:0,t:'A fire destroys his studio',d:'A fire in 1839 destroys his studio and much of his work. By then younger artists such as Hiroshige were growing more popular.'},
   {y:1843,ap:1,l:'To Obuse',lv:2,t:'To the mountains at Obuse',yl:'c. 1843, aged 83',d:'At about 83 he travels to Obuse in Shinano at the invitation of a wealthy farmer, and stays for several years, painting masterpieces including the Masculine and Feminine Waves.'},
   {y:1849,l:'Dies, about 89',lv:3,rt:1,t:'His last years',yl:'10 May 1849',d:'He dies in Edo aged about 89. He is said to have wished for ten more years, or five, to become a true painter.'}
  ];
  const OI={t:'Ōi, his daughter',yl:'later years',d:'Katsushika Ōi (葛飾応為) was a painter in her own right and worked in his studio in his last decades. Scholars are now reassessing how far she shaped his late work. Her best-known painting, <em>Night Scene in the Yoshiwara</em>, is shown here, with its lantern light and deep shadows.',img:'img/car/oi.webp',cap:'Night Scene in the Yoshiwara, by Ōi'};
  const eraAt=y=>ERAS.find(e=>y>=e.s&&y<e.e)||ERAS[ERAS.length-1],nameAt=y=>NAMES.find(e=>y>=e.s&&y<e.e)||NAMES[NAMES.length-1];
  let h='<div class="tlbar"><div class="tlread"><b id="tly">1760</b><span id="tla"></span><span class="tlg" id="tln"></span></div><div class="tlbtn"><button id="tlp">‹ Earlier</button><button id="tlx">Later ›</button><button id="tlf" class="gold">Fuji series</button></div></div>';
  h+='<div class="tlw"><div class="tls" id="tls" tabindex="0" aria-label="Hokusai timeline, scroll sideways"><div class="tlt" style="width:'+W+'px">';
  h+='<div class="tll tle"><span class="tlab">Work</span>'+ERAS.map((e,i)=>`<button class="tlbar2" data-e="${i}" style="left:${bx(e.s)}px;width:${(e.e-e.s)*PX-4}px;--c:${e.c};--b:${e.b}"><b>${e.t}</b><small>${e.k}</small></button>`).join('')+'</div>';
  h+='<div class="tll tlv"><span class="tlab">Life</span><div class="tlax" style="left:0;width:'+W+'px"></div>';
  for(let y=1760;y<=1850;y+=10)h+=`<div class="tltk" style="left:${bx(y)}px"><i>${y}</i></div>`;
  h+=`<svg class="tlfuji" style="left:${bx(1831)-70}px;top:6px" width="140" height="82" viewBox="0 0 140 82" aria-hidden="true"><path d="M0 82L52 16Q70 4 88 16L140 82Z" fill="#26406f" opacity=".16"/><path d="M52 16Q70 4 88 16L82 28L74 21L68 31L62 22L57 27Z" fill="#fff" opacity=".95"/></svg>`;
  h+=EV.map((v,i)=>{const lvTop=[8,34,128,152][v.lv],above=v.lv<2,stemT=above?lvTop+11:96,stemH=above?(88-lvTop-11):(lvTop+11-96);
    return `<button class="tlm ${v.w?'w':''} ${v.ap?'ap':''} ${v.rt?'rt':''} ${v.gold?'g':''}" data-v="${i}" style="left:${bx(v.y)}px" aria-label="${v.l}, ${v.yl||Math.round(v.y)}"><span class="stem" style="top:${stemT}px;height:${stemH}px"></span><span class="dot">${v.gold?'富':''}</span><span class="lb" style="top:${lvTop}px">${v.l}</span></button>`}).join('')+'</div>';
  h+='<div class="tll tln"><span class="tlab">Names</span>'+NAMES.map((e,i)=>`<button class="tlbar2" data-n="${i}" style="left:${bx(e.s)}px;width:${(e.e-e.s)*PX-4}px"><b>${e.t}</b><small>${e.j}</small></button>`).join('')+'</div>';
  h+=`<div class="tlgold" style="left:${bx(1830)}px;width:${3*PX}px"></div>`;
  h+='</div></div><div class="tlhead"></div></div>';
  h+='<div class="tld" id="tld"></div><div class="tl-key"><span><i></i>Life event</span><span><i class="w"></i>Work</span><span><i class="g"></i>Fuji series</span><span><i class="a"></i>Approximate date</span><span>Drag, scroll sideways or use the buttons. Dates for early life are traditional or approximate.</span></div>';
  root.innerHTML=h;
  const sc=root.querySelector('#tls'),det=root.querySelector('#tld');let cur=-1,lock=false;
  function show(o,chips){
    const img=o.img?`<figure><img src="${o.img}" alt="${o.cap||''}" loading="lazy"><figcaption>${o.cap||''}</figcaption></figure>`:'';
    det.className='tld'+(o.img?'':' noimg');
    det.innerHTML=img+`<div><div class="tky">${o.yl||''}</div><h3>${o.t}</h3><p>${o.d}</p>${chips||''}</div>`;
    if(typeof glossify==='function')glossify(det)}
  const cc=(y)=>{const e=eraAt(y),n=nameAt(y);return `<div class="tlc"><button data-je="${ERAS.indexOf(e)}">Work era: ${e.t}</button><button data-jn="${NAMES.indexOf(n)}">Name then: ${n.t}</button></div>`};
  function showEv(i,go){
    cur=i;const v=EV[i];
    root.querySelectorAll('.tlm').forEach((b,j)=>b.classList.toggle('on',j===i));
    const age=Math.round(v.y)-1760;
    let ch=cc(v.y);if(v.print)ch=ch.replace('</div>','<a href="#" data-p="1">Open the Great Wave</a></div>');if(v.more==='oi')ch=ch.replace('</div>','<button data-oi="1">More on Ōi</button></div>');
    show(Object.assign({},v,{yl:(v.yl||Math.round(v.y))+(age>0&&!/aged/.test(v.yl||'')?' · age '+age:'')}),ch);
    if(go)goTo(v.y)}
  function goTo(y){lock=true;sc.scrollTo({left:bx(y)-sc.clientWidth/2,behavior:'smooth'});setTimeout(()=>{lock=false;upd()},650)}
  function yearNow(){const y=Y0+(sc.scrollLeft+sc.clientWidth/2-X0)/PX;return Math.max(Y0,Math.min(1849.4,y))}
  function upd(){
    const y=yearNow(),e=eraAt(y),n=nameAt(y);
    root.querySelector('#tly').textContent=Math.round(y);root.querySelector('#tla').textContent='age '+Math.max(0,Math.round(y)-1760);root.querySelector('#tln').textContent='working as '+n.t+' · '+e.t;
    root.querySelectorAll('[data-e]').forEach(b=>b.classList.toggle('on',ERAS[b.dataset.e]===e));
    root.querySelectorAll('[data-n]').forEach(b=>b.classList.toggle('on',NAMES[b.dataset.n]===n));
  }
  let tmr;sc.addEventListener('scroll',()=>{upd();if(lock)return;clearTimeout(tmr);tmr=setTimeout(()=>{const y=yearNow();let bi=-1,bd=1.8;EV.forEach((v,i)=>{const d=Math.abs(v.y-y);if(d<bd){bd=d;bi=i}});if(bi>=0&&bi!==cur)showEv(bi,false)},220)});
  root.addEventListener('click',e=>{
    const v=e.target.closest('.tlm');if(v){showEv(+v.dataset.v,true);return}
    const era=e.target.closest('[data-e]'),nm=e.target.closest('[data-n]');
    if(era){const o=ERAS[era.dataset.e];show({t:o.t,yl:Math.round(o.s)+'–'+Math.round(o.e),d:o.d},null);cur=-1;root.querySelectorAll('.tlm').forEach(b=>b.classList.remove('on'));goTo((o.s+o.e)/2);return}
    if(nm){const o=NAMES[nm.dataset.n];show({t:o.t+' ('+o.j+')',yl:'Name, '+Math.round(o.s)+'–'+(o.e>1849?'1849':Math.round(o.e)),d:o.d,img:o.img,cap:o.cap},null);cur=-1;root.querySelectorAll('.tlm').forEach(b=>b.classList.remove('on'));goTo((o.s+Math.min(o.e,1849))/2);return}
    const je=e.target.closest('[data-je]'),jn=e.target.closest('[data-jn]');
    if(je){const o=ERAS[je.dataset.je];show({t:o.t,yl:Math.round(o.s)+'–'+Math.round(o.e),d:o.d},null);goTo((o.s+o.e)/2);return}
    if(jn){const o=NAMES[jn.dataset.jn];show({t:o.t+' ('+o.j+')',yl:'Name',d:o.d,img:o.img,cap:o.cap},null);goTo((o.s+Math.min(o.e,1849))/2);return}
    if(e.target.closest('[data-oi]')){show(OI,'');return}
  });
  root.querySelector('#tlp').onclick=()=>{const y=yearNow();let i=-1;EV.forEach((v,j)=>{if(v.y<y-.4)i=j});showEv(i<0?0:i,true)};
  root.querySelector('#tlx').onclick=()=>{const y=yearNow();let i=EV.findIndex(v=>v.y>y+.4);showEv(i<0?EV.length-1:i,true)};
  root.querySelector('#tlf').onclick=()=>showEv(EV.findIndex(v=>v.print),true);
  sc.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){sc.scrollBy({left:140,behavior:'smooth'});e.preventDefault()}if(e.key==='ArrowLeft'){sc.scrollBy({left:-140,behavior:'smooth'});e.preventDefault()}});
  // mouse drag to pan
  let dn=null;sc.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.target.closest('button'))return;dn={x:e.clientX,l:sc.scrollLeft};sc.classList.add('drag')});
  addEventListener('pointermove',e=>{if(dn)sc.scrollLeft=dn.l-(e.clientX-dn.x)});
  addEventListener('pointerup',()=>{dn=null;sc.classList.remove('drag')});
  const fi=EV.findIndex(v=>v.print);showEv(fi,false);
  function startAt(){if(!sc.clientWidth)return false;sc.scrollLeft=bx(EV[fi].y)-sc.clientWidth/2;upd();return true}
  if(!startAt()&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)&&startAt())io.disconnect()});io.observe(root)}
})();

/* sheets counter for the "40 working days" graphic */
(function(){const pb=document.querySelector('.pixbox'),n=document.getElementById('pixn');if(!pb||!n)return;
  let ran=0;function run(){if(ran)return;ran=1;const t0=performance.now(),T=1800;(function f(now){const k=Math.min(1,(now-t0)/T),bl=Math.round(k*80);n.textContent=(bl*100).toLocaleString('en-GB');if(k<1)requestAnimationFrame(f)})(t0)}
  if('IntersectionObserver' in window){new IntersectionObserver((es,o)=>{if(es.some(e=>e.isIntersecting)){run();o.disconnect()}},{threshold:.4}).observe(pb)}else{n.textContent='8,000'}
})();

/* the exhibition page: sections out of focus fade away */
(function(){
  const mq=matchMedia('(min-width:700px)'),rm=matchMedia('(prefers-reduced-motion:reduce)');let tk=0;
  function upd(){tk=0;const tab=document.getElementById('t-exhibition'),secs=[...document.querySelectorAll('#t-exhibition .sec')];
    if(!tab||!tab.classList.contains('on')||!mq.matches||rm.matches){secs.forEach(e=>e.style.opacity='');return}
    const vh=innerHeight,vc=vh*.5;
    secs.forEach(e=>{const r=e.getBoundingClientRect();let o=1;if(!e.contains(document.activeElement)&&(r.top>vc||r.bottom<vc)){const d=r.top>vc?r.top-vc:vc-r.bottom;o=Math.max(.35,1-d/(vh*.5))}e.style.opacity=o.toFixed(2)})}
  const q=()=>{if(!tk)tk=requestAnimationFrame(upd)};
  addEventListener('scroll',q,{passive:true});addEventListener('focusin',q);addEventListener('resize',q);addEventListener('hashchange',()=>setTimeout(q,60));setTimeout(q,300);
})();

/* skip link: jump to the open tab */
document.getElementById('skip').addEventListener('click',e=>{e.preventDefault();const t=document.querySelector('section.tab.on');if(t){t.setAttribute('tabindex','-1');t.focus();t.scrollIntoView()}});
