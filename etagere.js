// Le lieu sûr (page de lecture) : les rubriques sont des livres posés sur trois étagères.
// Étagère 1 : mes textes ; étagère 2 : « À quatre mains » (un livre par texte) ; étagère 3 : textes de l'invité.
// Un livre-rubrique s'ouvre sur un sommaire ; un clic sur un titre fait défiler les pages jusqu'au texte.
// Les textes sans rubrique (« Le tiroir pas rangé ») sont des feuilles volantes posées sur la tablette.
// Utilise les outils de app.js et cats.js (lieu, lieuCats, KNOT, fmt, rt, esc, duoView, sanitize, body, ...) : à charger avant app.js (les fonctions ne s'exécutent qu'après).
(function(){
if(document.getElementById('etg-css'))return;
const st=document.createElement('style');st.id='etg-css';st.textContent=`
.rb{margin:0 0 1.3rem;padding:1.1rem .8rem 0;overflow-x:auto;overflow-y:hidden;border-bottom:12px solid #6a4e22;box-shadow:0 9px 12px -7px rgba(0,0,0,.65);background:linear-gradient(transparent 75%,rgba(230,200,118,.07))}
.rbi{display:flex;align-items:flex-end;gap:4px;width:max-content;max-width:none}
.rb-l .rbi{margin-right:auto}.rb-c .rbi{margin:0 auto}.rb-r .rbi{margin-left:auto}
.rbcap{margin:-.9rem 0 1.2rem;font-size:.8rem;color:var(--soft)}
.rb-l+.rbcap{text-align:left}.rb-c+.rbcap{text-align:center}.rb-r+.rbcap{text-align:right}
.spn{--bg:var(--c);position:relative;flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;box-sizing:border-box;margin:0;padding:7px 0 8px;background:linear-gradient(90deg,rgba(255,255,255,.14),transparent 30%,rgba(0,0,0,.3)),var(--c);color:var(--rope,#f6dc90);border:0;border-top:3px double var(--gold);border-bottom:3px double var(--gold);border-radius:3px 3px 1px 1px;box-shadow:0 0 0 1.5px rgba(0,0,0,.55);cursor:pointer;transition:transform .25s}
.spn:hover,.spn:focus-visible{transform:translateY(-9px)}
.spn .kn{flex:none;display:block;line-height:0;color:var(--accent)}
.spn .kn svg{width:26px!important;height:auto!important;margin:0!important;vertical-align:top!important;display:inline-block}
.spn-d .kn svg{width:17px!important}
.spn .tt{flex:1;min-height:0;writing-mode:vertical-rl;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:500 1.05rem/1.1 var(--serif)}
.spn .nwc,.sh .nwc{position:absolute;top:-9px;right:-7px;z-index:2}
.rb .rbi.sheets{width:auto;flex-wrap:wrap;row-gap:10px;padding:8px 0 0 10px}
.sh{--bg:#eadfbd;position:relative;flex:none;display:block;box-sizing:border-box;width:104px;height:132px;margin-left:-10px;padding:9px 8px;overflow:hidden;background:#eadfbd;color:#3a2f12;border-radius:2px;box-shadow:0 2px 5px rgba(0,0,0,.5);text-decoration:none;font:500 1.05rem/1.18 var(--serif);overflow-wrap:break-word;transform:rotate(var(--r)) translateY(var(--y));transition:transform .25s}
.sh:hover,.sh:focus-visible{transform:rotate(0) translateY(-8px);z-index:3}
.sh .kn{display:block;line-height:0;margin-bottom:3px}
.sh .kn svg{width:20px!important;height:auto!important;margin:0!important;vertical-align:top!important;color:#8a6a1c!important}
.sh .tt{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
#bkov{position:fixed;top:0;right:0;bottom:0;left:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5rem;padding:.6rem;background:rgba(5,9,22,.86);animation:bkin .35s ease}
@keyframes bkin{from{opacity:0}to{opacity:1}}
.veil #bkov{filter:blur(22px)}
body.bk-lock{overflow:hidden}
.bkbar,.bknav{display:flex;align-items:center;gap:.6rem;width:min(62rem,96vw)}
.bknav{justify-content:center;color:var(--soft)}
.bkbar h2{margin:0 auto 0 0;font:500 1.5rem/1.2 var(--serif);color:var(--ink)}
.bkbar button,.bknav button{background:var(--card);color:var(--ink);border:1px solid var(--line);padding:.4rem .9rem;font-size:.9rem}
.bknav button[disabled]{opacity:.35;cursor:default}
.bkbook{position:relative;width:min(62rem,96vw);height:min(calc(100vh - 9rem),38rem);box-sizing:border-box;background:var(--card);border:8px solid var(--c0);border-radius:8px;box-shadow:0 0 0 2px var(--gold),0 18px 40px rgba(0,0,0,.6)}
.bkbook.two:after{content:"";position:absolute;left:50%;top:0;bottom:0;width:64px;transform:translateX(-50%);background:linear-gradient(90deg,transparent,rgba(0,0,0,.4),transparent);pointer-events:none}
.bkview{position:absolute;top:0;right:0;bottom:0;left:0;box-sizing:border-box;overflow:hidden;padding:1.4rem 1.8rem}
.bkflow{position:relative;height:100%;column-count:var(--n);column-gap:var(--g);column-fill:auto;will-change:transform}
.bkflow h2{margin:0 0 .2rem;font:500 1.7rem/1.2 var(--serif);break-after:avoid}
.bkt{break-before:column}
.bkd{margin:0 0 1.2rem;color:var(--soft);font-size:.88rem}
.bktx{font:400 1.12rem/1.7 var(--serif)}
.bktx p{margin:0 0 1.1em}.bktx ul,.bktx ol{margin:0 0 1.1em 1.4em;padding:0}
.bkfill{break-before:column;text-align:center;color:var(--soft);padding-top:40%}
.bkso{display:block;width:100%;margin:0;padding:.65rem 0;text-align:left;background:none;color:inherit;border:0;border-bottom:1px solid var(--line);border-radius:0;cursor:pointer;break-inside:avoid}
.bkso:hover b{color:#fff3c9}
.bkso b{display:block;font:500 1.25rem/1.25 var(--serif)}
.bkso span{color:var(--soft);font-size:.85rem}
.bkre{display:block;width:100%;margin:0 0 .8rem;padding:.6rem .8rem;text-align:left;background:none;color:var(--accent);border:1px solid var(--accent);border-radius:6px;cursor:pointer;break-inside:avoid}
.item .nw{color:var(--on)}
.recent{margin-top:2.2rem;text-align:left}
.recent h2{margin:0;font:500 1.6rem/1.2 var(--serif)}
.shm .rb{border-bottom-color:#b8925f;box-shadow:0 8px 10px -7px rgba(60,40,20,.45);background:linear-gradient(transparent 78%,rgba(180,140,90,.1))}
.shm .spn{color:#fffdf5;border-top-color:#e9d9a8;border-bottom-color:#e9d9a8}
.shm .spn .kn{color:#f3e2a8}
.shm .sh{background:#f3ead2}
@media(prefers-color-scheme:dark){.shm .rb{border-bottom-color:#7a5f3a}}
body:not(.envers) #bkov .bkbar h2{color:#f4f6f3}
body:not(.envers) #bkov .bknav{color:#cfd5d0}
body:not(.envers) .bkso:hover b{color:var(--accent)}
@media(max-width:759px){.bkbook{width:100vw;height:calc(100vh - 7.5rem);border-width:5px}.bkbar,.bknav{width:100vw;padding:0 .6rem;box-sizing:border-box}.bkview{padding:1.1rem 1rem}}
@media(prefers-reduced-motion:reduce){.spn,.sh,#bkov{transition:none;animation:none}}
@media print{#bkov{display:none}}
`;document.head.appendChild(st);

const COL=['#2b3a6b','#5a2a3a','#1f4a45','#3d2c5e','#5b4318','#2f3f2c','#4a2438','#27424f'];
const hs=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let REG=[],ov=null,hk=null;

const spine=(b,kind)=>{const n=b.texts.length,h=hs(b.key),S=seenSet(),nn=b.texts.filter(t=>isNew(t,S)).length,sm=innerWidth<=560;
 return `<button type="button" class="spn spn-${kind}" data-i="${b.i}" aria-label="Ouvrir le livre ${esc(b.title)}" style="--c:${b.col||COL[h%COL.length]};height:${Math.min(240,Math.max(120+h%36,66+b.title.length*10))}px;width:${(sm?34:38)+Math.min(n*2,sm?10:12)}px"><span class="kn">${b.kn||KNOT[kind]}</span><span class="tt">${esc(b.title)}</span>${nn?`<span class="nwc" aria-label="${nn} nouveau${nn>1?'x':''}">${nn}</span>`:''}</button>`};
const sheet=(t,kind)=>{const h=hs(t.id);
 return `<a class="sh" href="#/t/${esc(t.id)}" title="${esc(t.title)}" style="--r:${(h%17)-8}deg;--y:${(h>>3)%9-4}px">${KNOT[kind]?`<span class="kn">${KNOT[kind]}</span>`:''}<span class="tt">${esc(t.title)}</span>${isNew(t)?'<span class="nwc" aria-label="nouveau">•</span>':''}</a>`};
function shelf(kind,align,books,sheets){
 if(!books.length&&!sheets.length)return'';
 const per=innerWidth<=560?5:8;let h='';
 for(let i=0;i<books.length;i+=per)h+=`<div class="rb rb-${align}"><div class="rbi">${books.slice(i,i+per).map(b=>spine(b,kind)).join('')}</div></div>`;
 if(sheets.length)h+=`<div class="rb rb-${align}"><div class="rbi sheets">${sheets.map(t=>sheet(t,kind)).join('')}</div></div><p class="rbcap">${nmH(TIROIR)}</p>`;
 return h}
const reg=b=>{b.i=REG.push(b)-1;return b};

window.shelvesView=function(){
 closeBook(false);REG=[];
 const mineT=lieu.filter(x=>x.by!=='invite'&&!x.duo),hisT=lieu.filter(x=>x.by==='invite'),duos=lieu.filter(x=>x.duo).sort(byOrder);
 const mk=(items,cats)=>{const{g,rest}=groupTexts(items,cats);
  return{books:g.filter(x=>x.items.length).map(x=>reg({key:x.cat.id,title:x.cat.name,texts:x.items,som:true})),sheets:[...rest].sort(byOrder)}};
 const A=mk(mineT,catsOf(lieuCats,'grivois','moi')),C=mk(hisT,catsOf(lieuCats,'grivois','invite'));
 const B={books:duos.map(t=>reg({key:t.id,title:t.title,texts:[t],som:false})),sheets:[]};
 const cp=innerWidth<=900;
 main.innerHTML='<a class="back" href="#/">← Revenir</a><div class="mir" style="display:flex;flex-direction:column;gap:2.5rem;margin-top:2rem;'+(cp?'padding:0 36px;':'')+'">'
  +'<section class="mine" style="text-align:left;min-height:'+(cp?'8rem':'16rem')+'">'+(lieu.length?shelf('e','l',A.books,A.sheets):'<p class="empty">Rien ici pour l’instant.</p>')+'</section>'
  +(B.books.length?'<section class="duo" style="text-align:center">'+shelf('d','c',B.books,[])+'</section>':'')
  +'<section class="his" style="text-align:right;min-height:'+(cp?'10rem':'20rem')+'">'+shelf('c','r',C.books,C.sheets)+'</section></div>'};

// ---------- page principale : une étagère, un ornement par rubrique ----------
const SV=d=>`<svg viewBox="0 0 28 28" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ORN={
 fleur:SV('<circle cx="14" cy="14" r="3" fill="currentColor"/>'+[0,60,120,180,240,300].map(a=>`<ellipse cx="14" cy="6.8" rx="2.9" ry="4.6" transform="rotate(${a} 14 14)"/>`).join('')),
 sommet:SV('<path d="M2 25L11 9l5 8 3-4 7 12z"/><path d="M11 9V2.5M11 2.5l7 2.6-7 2.6"/>'),
 ecrou:SV('<rect x="3" y="5" width="22" height="18" rx="2"/><circle cx="6.5" cy="8.5" r=".9" fill="currentColor"/><circle cx="21.5" cy="8.5" r=".9" fill="currentColor"/><text x="14" y="16" font-size="8" text-anchor="middle" fill="currentColor" stroke="none" font-family="Georgia,serif">N°</text><path d="M8.5 21v-3M11.5 21v-3M14.5 21v-3M17.5 21v-3M7.5 19.5l11-1.5"/>'),
 feuille:SV('<path d="M5 23C5 11 13 4 24 4c0 11-6 19-17 19z"/><path d="M5 23L16 12"/>'),
 etoile:SV('<path d="M14 3l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>'),
 losange:SV('<path d="M14 3l9 11-9 11-9-11z"/><path d="M14 3v22"/>')};
const ornFor=name=>{const n=String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/roman|temoignage|fille/.test(n))return ORN.fleur;
 if(/challenge|defi/.test(n))return ORN.sommet;
 if(/numero|ecrou|^n\W?\d/.test(n))return ORN.ecrou;
 return[ORN.feuille,ORN.etoile,ORN.losange][hs(n)%3]};
window.mainShelves=function(){
 closeBook(false);REG=[];
 const{g,rest}=groupTexts(texts,catsOf(mcats,'main'));
 const books=g.filter(x=>x.items.length).map((x,i)=>reg({key:x.cat.id,title:x.cat.name,texts:x.items,som:true,kn:ornFor(x.cat.name),col:['#5f7f64','#7a6a80','#5b7488','#8a6f5a','#6c7f7a'][i%5]}));
 const h=shelf('o','l',books,[...rest].sort(byOrder));
 if(!h)return'<p class="empty">Rien ici pour l’instant.</p>';
 const last=[...texts].sort((a,b)=>lastDate(b).localeCompare(lastDate(a))||String(b.id).localeCompare(String(a.id))).slice(0,3);
 return '<div class="shm">'+h+'</div><section class="recent"><h2>Derniers textes</h2>'+list(last,true)+'</section>'};

// ---------- livre ouvert ----------
// Le livre ouvert compte comme une étape de l'historique : le geste « retour » le referme au lieu de quitter la page
let pushed=false,skip=false;
addEventListener('popstate',()=>{if(skip){skip=false;return}if(ov){pushed=false;closeBook(true)}});
// Reprise de lecture (sur cet appareil) : pour chaque livre, le texte et l'avancement dans ce texte
const places=()=>{try{const o=JSON.parse(localStorage.getItem('rb')||'{}');return o&&typeof o==='object'?o:{}}catch{return{}}};
const keep=(k,v)=>{try{const o=places();o[k]=v;localStorage.setItem('rb',JSON.stringify(o))}catch{}};
function closeBook(refresh){
 if(!ov)return;
 if(refresh&&pushed){pushed=false;skip=true;history.back()}
 ov.remove();ov=null;document.body.classList.remove('bk-lock');
 if(hk){document.removeEventListener('keydown',hk.key);removeEventListener('resize',hk.rs);hk=null}
 if(refresh&&document.body.classList.contains('home')&&document.getElementById('cats')){const y=scrollY;document.getElementById('cats').innerHTML=mainShelves();scrollTo(0,y)}
 if(refresh&&document.body.classList.contains('envers')&&typeof cat==='function'&&!/^#\/t\//.test(location.hash)){const y=scrollY;shelvesView();scrollTo(0,y)}}

function openBook(b){
 closeBook(false);
 const mem=places()[b.key],back=mem&&b.texts.find(t=>t.id===mem.id);
 const two=innerWidth>=760,N=two?2:1,G=two?72:56,S0=seenSet(),color=COL[hs(b.key)%COL.length];
 const som=b.som?`<section class="bks"><h2>${esc(b.title)}</h2><p class="bkd">${b.texts.length} texte${b.texts.length>1?'s':''}</p>${back?`<button type="button" class="bkre" data-r="1">↪ Reprendre ma lecture : ${esc(back.title)}</button>`:''}${b.texts.map(t=>`<button type="button" class="bkso" data-g="${esc(t.id)}"><b>${esc(t.title)}${isNew(t,S0)?'<span class="nw">nouveau</span>':''}</b><span>${fmt(t.date)} · ${rt(t.body)}</span></button>`).join('')}</section>`+(two?'<div class="bkfill" aria-hidden="true">&nbsp;</div>':''):'';
 const arts=b.texts.map(t=>{const n=+t.lh,ls=n>=1&&n<=3?` style="line-height:${n}"`:'';
  return `<article class="bkt" data-id="${esc(t.id)}"><h2>${esc(t.title)}</h2><p class="bkd">${fmt(t.date)} · ${rt(t.body)}</p><div class="bktx"${ls}>${t.duo?duoView(t):t.html?sanitize(t.html):body(t.body)}</div></article>`}).join('');
 ov=document.createElement('div');ov.id='bkov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',b.title);
 ov.innerHTML=`<div class="bkbar"><h2>${esc(b.title)}</h2>${b.som?'<button type="button" data-s="1">Sommaire</button>':''}<button type="button" data-x="1" aria-label="Refermer le livre">✕</button></div><div class="bkbook${two?' two':''}" style="--c0:${color}"><div class="bkview"><div class="bkflow" style="--n:${N};--g:${G}px">${som}${arts}</div></div></div><div class="bknav"><button type="button" data-p="1" aria-label="Page précédente">‹</button><span></span><button type="button" data-n="1" aria-label="Page suivante">›</button></div>`;
 document.body.appendChild(ov);document.body.classList.add('bk-lock');
 if(!pushed){history.pushState({bk:1},'');pushed=true}
 const fl=ov.querySelector('.bkflow'),pv=ov.querySelector('[data-p]'),nx=ov.querySelector('[data-n]'),pn=ov.querySelector('.bknav span');
 let s=0,step=1,total=1,pos={};
 function layout(){
  const fr=fl.getBoundingClientRect(),W=fl.clientWidth,colW=(W-(N-1)*G)/N;step=colW+G;
  total=Math.max(1,Math.ceil(Math.round((fl.scrollWidth+G)/step)/N));
  pos={};ov.querySelectorAll('.bkt').forEach(a=>{const r=a.querySelector('h2').getBoundingClientRect();pos[a.dataset.id]=Math.floor(Math.floor((r.left-fr.left+2)/step)/N)})}
 function go(n,instant){
  n=Math.max(0,Math.min(total-1,n));const d=Math.abs(n-s);
  fl.style.transition=reduce||instant||!d?'none':`transform ${Math.min(1.1,.3+.1*d).toFixed(2)}s cubic-bezier(.5,0,.2,1)`;
  fl.style.transform=`translateX(${-n*step*N}px)`;s=n;
  pv.disabled=n<=0;nx.disabled=n>=total-1;pn.textContent=total>1?(n+1)+' / '+total:'';
  b.texts.forEach(t=>{if(pos[t.id]===n)markSeen(t)})}
 const span=id=>{const i=b.texts.findIndex(t=>t.id===id),nx2=b.texts[i+1];return[pos[id],(nx2?pos[nx2.id]:total)-pos[id]]};
 const remember=()=>{let cur=null;b.texts.forEach(t=>{if(pos[t.id]!=null&&pos[t.id]<=s)cur=t.id});if(!cur)return;const[a,len]=span(cur);keep(b.key,{id:cur,f:(s-a)/Math.max(1,len)})};
 const resume=()=>{if(!back||pos[mem.id]==null)return;const[a,len]=span(mem.id);go(a+Math.min(len-1,Math.round((+mem.f||0)*len)));remember()};
 const refit=()=>{layout();go(s,true)};
 requestAnimationFrame(()=>{refit();if(!b.som)resume();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(ov)refit()})});
 ov.addEventListener('click',e=>{
  if(e.target===ov||e.target.closest('[data-x]'))return closeBook(true);
  if(e.target.closest('[data-r]'))return resume();
  const g=e.target.closest('[data-g]');if(g&&pos[g.dataset.g]!=null){go(pos[g.dataset.g]);return remember()}
  if(e.target.closest('[data-s]'))return go(0);
  if(e.target.closest('[data-p]'))return turn(-1);
  if(e.target.closest('[data-n]'))return turn(1)});
 function turn(d){go(s+d);remember()}
 let x0=null;
 ov.addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
 ov.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>60)turn(dx<0?1:-1)},{passive:true});
 const key=e=>{if(e.key==='Escape')closeBook(true);else if(e.key==='ArrowRight')turn(1);else if(e.key==='ArrowLeft')turn(-1)};
 let rt0=0;const rs=()=>{clearTimeout(rt0);rt0=setTimeout(()=>{if(!ov)return;if((innerWidth>=760)!==two)openBook(b);else refit()},200)};
 document.addEventListener('keydown',key);addEventListener('resize',rs);hk={key,rs};
 const f=ov.querySelector('[data-x]');if(f)f.focus()}

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.spn');if(!b)return;const k=REG[+b.dataset.i];if(k)openBook(k)});
addEventListener('hashchange',()=>{pushed=false;closeBook(false)});
})();
