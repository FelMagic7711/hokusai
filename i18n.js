/* Spanish version. The page is built in one language per load: the toggle stores the choice and reloads.
   In Spanish mode es.js supplies ES = {data:{prints,hot}, str:{English text -> Spanish}, pat:[[regex, replacement]]}.
   Text is translated by exact match on an element's inner HTML (or a lone text node), after the page is built and
   again for anything added later (viewer, map card, workshop steps...). Unmatched text is left in English. */
(function(){
  let L='en';
  try{
    const q=/[?&]lang=(en|es)\b/.exec(location.search);
    if(q){localStorage.setItem('hk-lang',q[1]);L=q[1]}
    else{L=localStorage.getItem('hk-lang')||(((navigator.languages||[navigator.language||'']).find(l=>/^(es|en)/i.test(l))||'en').slice(0,2).toLowerCase())}
  }catch(e){}
  window.LANG=L;
  document.documentElement.lang=L;
  const INL=new Set(['B','I','EM','STRONG','A','BR','SMALL','SUP','SUB','U','CODE','MARK','SPAN','KBD','WBR','ABBR','Q','TEXT','TSPAN']);
  const SKIP=new Set(['SCRIPT','STYLE','CANVAS','NOSCRIPT','TEXTAREA','IMG','SELECT','INPUT']);
  const ATTR=['alt','title','aria-label','placeholder'];
  const norm=s=>s.replace(/\s+/g,' ').trim();
  const hasLetters=s=>/[A-Za-z\u00C0-\u024F]{2}/.test(s);
  function inlineOnly(e){for(const c of e.children){if(!INL.has(c.tagName)||!inlineOnly(c))return false}return true}
  /* walk a subtree, calling cb(kind,node,key) for each translatable unit */
  function units(root,cb){
    (function walk(e){
      if(e.nodeType!==1||SKIP.has(e.tagName.toUpperCase())||e.closest('[data-noi18n]'))return;
      for(const a of ATTR){const v=e.getAttribute(a);if(v&&hasLetters(v))cb('attr:'+a,e,norm(v))}
      if(e.tagName==='ASIDE'&&e.dataset.t&&hasLetters(e.dataset.t))cb('attr:data-t',e,norm(e.dataset.t));
      const txt=e.textContent;
      if(txt&&hasLetters(txt)&&inlineOnly(e)){cb('html',e,norm(e.innerHTML));return}
      for(const n of [...e.childNodes]){
        if(n.nodeType===1)walk(n);
        else if(n.nodeType===3&&hasLetters(n.nodeValue))cb('text',n,norm(n.nodeValue));
      }
    })(root);
  }
  window.i18nUnits=units;
  window.tr=s=>s;
  if(L!=='es'){return}
  /* ---- Spanish mode ---- */
  let ES={data:{},str:{},pat:[]};
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const TM={};   /* English print title -> Spanish (plain and HTML-escaped) */
  function one(k){
    if(Object.prototype.hasOwnProperty.call(ES.str,k))return ES.str[k];
    if(Object.prototype.hasOwnProperty.call(TM,k))return TM[k];
    const m=/^(\d+B?\.\s+)(.+)$/.exec(k);if(m&&TM[m[2]])return m[1]+TM[m[2]];
    for(const [re,rep] of ES.pat){if(re.test(k))return k.replace(re,rep)}
    return null;
  }
  /* whole unit first; otherwise translate each text chunk between tags */
  const lookup=k=>{
    const w=one(k);if(w!=null)return w;
    if(k.indexOf('<')<0)return null;
    let hit=false;
    const out=k.split(/(<[^>]+>)/).map(c=>{
      if(!c||c[0]==='<')return c;
      const t=c.trim();if(!t||!/[A-Za-z]{2}/.test(t))return c;
      const r=one(t);if(r==null)return c;hit=true;return c.replace(t,r);
    }).join('');
    return hit?out:null;
  };
  window.tr=s=>{const v=lookup(norm(s));return v==null?s:v};
  window.i18nSet=function(es){ES=es;ES.pat=es.pat||[];applyData()};
  function applyData(){
    if(typeof PRINTS==='undefined')return;
    const d=ES.data||{};
    PRINTS.forEach(p=>{const t=d.prints&&d.prints[p.n];if(t){if(t.t&&t.t!==p.t){TM[p.t]=t.t;TM[esc(p.t)]=esc(t.t)}Object.assign(p,t)}});
    if(typeof HOT!=='undefined'&&d.hot)for(const k in d.hot){if(HOT[k])d.hot[k].forEach((h,i)=>{if(HOT[k][i]){if(h[0])HOT[k][i].t=h[0];if(h[1])HOT[k][i].d=h[1]}})}
  }
  /* swap text in place when the translation has the same markup, so nodes (and their ids) survive */
  function sync(node,es){
    const t=document.createElement('div');t.innerHTML=es;
    const same=(a,b)=>{
      if(a.childNodes.length!==b.childNodes.length)return false;
      for(let i=0;i<a.childNodes.length;i++){const x=a.childNodes[i],y=b.childNodes[i];
        if(x.nodeType!==y.nodeType)return false;
        if(x.nodeType===1&&(x.tagName!==y.tagName||!same(x,y)))return false}
      return true};
    if(!same(node,t))return false;
    const cp=(a,b)=>{for(let i=0;i<a.childNodes.length;i++){const x=a.childNodes[i],y=b.childNodes[i];
      if(x.nodeType===3){if(x.nodeValue!==y.nodeValue)x.nodeValue=y.nodeValue}else cp(x,y)}};
    cp(node,t);return true;
  }
  let busy=false;
  function apply(root){
    busy=true;
    try{
      units(root,(kind,node,key)=>{
        const es=lookup(key);if(es==null||es===key)return;
        if(kind==='html'){if(norm(node.innerHTML)!==es&&!sync(node,es))node.innerHTML=es}
        else if(kind==='text'){const v=node.nodeValue;node.nodeValue=v.replace(/\S[\s\S]*\S|\S/,es)}
        else if(kind==='attr:data-t')node.dataset.t=es;
        else node.setAttribute(kind.slice(5),es);
      });
    }finally{busy=false}
  }
  window.i18nApply=apply;
  const mo=new MutationObserver(ms=>{
    if(busy)return;
    const seen=new Set();
    for(const m of ms){
      if(m.type==='attributes'){seen.add(m.target);continue}
      if(m.type==='characterData'){const p=m.target.parentElement;if(p)seen.add(p);continue}
      m.addedNodes.forEach(n=>{if(n.nodeType===1)seen.add(n);else if(n.nodeType===3&&n.parentElement)seen.add(n.parentElement)});
      if(m.target.nodeType===1&&m.removedNodes.length&&!m.addedNodes.length)continue;
    }
    seen.forEach(el=>{
      if(!el.isConnected)return;
      for(let a=el.parentElement;a;a=a.parentElement)if(seen.has(a))return;   /* the ancestor's pass covers it */
      apply(el);
    });
  });
  window.i18nStart=function(){
    apply(document.body);
    document.title=tr(document.title);
    const md=document.querySelector('meta[name=description]');if(md)md.content=tr(md.content);
    mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['alt','title','aria-label']});
  };
})();
