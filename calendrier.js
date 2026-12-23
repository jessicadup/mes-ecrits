// Calendrier de l'après (page du destinataire) : 10 cases, du 23 décembre au 1er janvier.
// Verrou simple : la date de l'appareil. Avant le 23 décembre, seul un écran d'attente s'affiche (rien n'est demandé ni chargé).
// Règle : on ouvre la case de son choix ; la k-ième case ouverte révèle toujours la surprise n° k. Cases ouvertes mémorisées sur l'appareil (localStorage « calOpen »).
// Ouverte depuis la page admin (bouton « Aperçu ») : mode aperçu, à n'importe quelle date simulée, rien n'est mémorisé.
(()=>{
const $=s=>document.querySelector(s),E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=10,START=new Date(2026,11,23),KEY='calOpen',RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SYM=['🎄','⭐','🔔','🕯️','🍷','😈','🍾','💋','🎁','🔥'];
const DL=['23 décembre','24 décembre','25 décembre','26 décembre','27 décembre','28 décembre','29 décembre','30 décembre','31 décembre','1er janvier'];
const T={
 nope:'Pas plus d’une case par jour ! La patience a ses récompenses 😈',
 notready:'Cette surprise n’est pas encore prête… reviens un peu plus tard.',
 nf:'Le calendrier n’est pas encore prêt. Reviens un peu plus tard.',
 net:'Connexion impossible pour le moment. Réessaie dans un instant.',
 bad:'Mot de passe incorrect.'};
const OWNER=CFG.owner||(location.hostname.endsWith('github.io')?location.hostname.split('.')[0]:'');
let DAYS=null,OPEN={},PREV=false,SIM=1,CR={},ARM=0; // ARM : case dont le titre est dévoilé (1er clic)
const stage=$('#stage'),ov=$('#ov');
const titleOf=k=>String((DAYS&&DAYS[k]&&DAYS[k].title)||'').trim().slice(0,80);
const okImg=s=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s||'');
const D0=()=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate())};
const elapsed=()=>PREV?SIM:Math.min(N,Math.round((D0()-START)/864e5)+1); // jours écoulés depuis le 23 décembre (0 ou moins : pas encore)
const loadOpen=()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||'{}'),r={};
 if(o&&typeof o==='object')for(const c in o){const k=+o[c];if(+c>=1&&+c<=N&&k>=1&&k<=N)r[c]=k}return r}catch{return{}}};
const saveOpen=()=>{if(PREV)return;try{localStorage.setItem(KEY,JSON.stringify(OPEN))}catch{}};
const nOpen=()=>Object.keys(OPEN).length;
const avail=()=>Math.max(0,elapsed()-nOpen());
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{e.hidden=true},4500)}

// Décor : guirlande lumineuse et neige
{const L=$('#lights');for(let i=0;i<26;i++){const b=document.createElement('i');b.style.animationDelay=(i%5)*.35+'s';L.appendChild(b)}
 const S=$('#snow');if(!RM)for(let i=0;i<34;i++){const f=document.createElement('i'),z=3+Math.random()*5;
  f.style.cssText=`left:${(Math.random()*100).toFixed(1)}%;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;animation-duration:${(8+Math.random()*10).toFixed(1)}s;animation-delay:${(-Math.random()*14).toFixed(1)}s;opacity:${(.4+Math.random()*.5).toFixed(2)}`;S.appendChild(f)}}

// Écrans
function waitScreen(){
 const until=PREV?1:Math.max(1,Math.round((START-D0())/864e5));
 stage.innerHTML=`<section class="card"><h2>Patience…</h2><p>La première case s’ouvrira le <b>23 décembre</b>.</p><p class="big">Encore ${until} jour${until>1?'s':''}</p><p class="small">Tu as le droit de rêver… pas de tricher 😈</p></section>`}
function doorScreen(){
 stage.innerHTML=`<form class="card door" id="door"><h2>Chut…</h2><p>Pour entrer, il faut connaître le mot de passe.</p><input type="password" id="dp" placeholder="Mot de passe" autocomplete="current-password" aria-label="Mot de passe"><label><input type="checkbox" id="dsp"> Afficher le mot de passe</label><p><button class="btn" type="submit">Entrer</button></p><p class="msg" id="dm" role="status"></p></form>`;
 $('#dsp').onchange=e=>{$('#dp').type=e.target.checked?'text':'password'};
 $('#dp').focus();
 $('#door').onsubmit=async e=>{e.preventDefault();const m=$('#dm');m.textContent='Vérification…';
  try{DAYS=await fetchCal($('#dp').value);route()}
  catch(er){m.textContent=er&&er.message==='nf'?T.nf:er&&er.message==='net'?T.net:T.bad}}}
function gridScreen(){
 const A=avail(),O=nOpen(),late=Math.max(0,A-1);let hello;
 if(O>=N)hello='Toutes les cases sont ouvertes. Et maintenant ? Place à <b>l’après</b>… 💋';
 else if(A>0)hello=`Tu peux ouvrir <b>${A} case${A>1?'s':''}</b>${late?` (dont ${late} en retard)`:' aujourd’hui'}. Choisis celle que tu veux : le suspense, lui, est déjà là 😈`;
 else hello='Plus de case pour aujourd’hui… Reviens demain, la surprise vaut l’attente 🔥';
 let g='';
 for(let c=1;c<=N;c++){const k=OPEN[c];
  const nx=Math.max(0,...Object.values(OPEN))+1;
  if(k){const ti=titleOf(k);g+=`<button type="button" class="case open" data-c="${c}" aria-label="Case ${c}, ouverte : revoir ${ti?E(ti):'la surprise '+k}"><span class="num">${c}</span><span class="sym">${SYM[c-1]}</span><small>${ti?E(ti):'surprise n° '+k}</small></button>`}
  else if(ARM===c&&A>0){const ti=titleOf(nx);g+=`<button type="button" class="case go armed" data-c="${c}" aria-label="Case ${c} : ${E(ti)}. Touche encore pour ouvrir"><span class="ttl">${E(ti)}</span><small>Touche encore pour ouvrir</small></button>`}
  else g+=`<button type="button" class="case ${A>0?'go':'wait'}" data-c="${c}" aria-label="Case ${c}, à ouvrir"><span class="num">${c}</span><span class="sym">${SYM[c-1]}</span></button>`}
 stage.innerHTML=`<section class="card hello">${hello}</section><div class="grid" id="grid">${g}</div>`}
function route(){
 ARM=0;
 if(elapsed()<=0)waitScreen();else if(!DAYS)doorScreen();else gridScreen()}

// Ouverture
function openCase(c){
 if(OPEN[c])return show(OPEN[c]);
 if(avail()<=0){const b=stage.querySelector(`.case[data-c="${c}"]`);if(b&&!RM){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')}toast(T.nope);return}
 const k=Math.max(0,...Object.values(OPEN))+1;
 if(!DAYS[k]){toast(T.notready);return}
 // 1er clic : le titre (s'il y en a un) se dévoile sur la case ; 2e clic : la case s'ouvre
 if(titleOf(k)&&ARM!==c){ARM=c;gridScreen();const b=stage.querySelector(`.case[data-c="${c}"]`);if(b)b.focus();return}
 ARM=0;OPEN[c]=k;saveOpen();show(k);gridScreen()}
function show(k){
 const d=DAYS[k]||{};let body;
 if(d.t==='photo'&&okImg(d.img))body=`<img class="ph" src="${d.img}" alt="Photo de la surprise ${k}" draggable="false">`;
 else body=`<div class="paper">${sanitize(d.html||plainToHtml(d.body))}</div>`;
 ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-label="${titleOf(k)?E(titleOf(k)):'Surprise '+k}"><p class="kick">${SYM[k-1]} ${titleOf(k)?E(titleOf(k)):'Surprise n° '+k+' · '+DL[k-1]}</p>${titleOf(k)?`<p class="small">Surprise n° ${k} · ${DL[k-1]}</p>`:''}${body}<p><button type="button" class="btn" id="cl">Refermer</button></p></div>`;
 ov.hidden=false;confetti();$('#cl').focus()}
function closeOv(){ov.hidden=true;ov.innerHTML=''}
function confetti(){if(RM)return;const w=document.createElement('div');w.className='cfw';const C=['#e8c46a','#c4263a','#2fbf84','#f2a1b3','#ffffff'];
 for(let i=0;i<36;i++){const s=document.createElement('i');s.className='cf';
  s.style.cssText=`left:${(Math.random()*100).toFixed(1)}vw;background:${C[i%5]};animation-delay:${(Math.random()*.4).toFixed(2)}s;animation-duration:${(1.6+Math.random()*1.4).toFixed(2)}s`;w.appendChild(s)}
 document.body.appendChild(w);setTimeout(()=>w.remove(),3600)}
stage.addEventListener('click',e=>{const b=e.target.closest('.case');if(b)openCase(+b.dataset.c)});
ov.addEventListener('click',e=>{if(e.target===ov||e.target.id==='cl')closeOv()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ov.hidden)closeOv()});

// Données : calendrier.json (chiffré) dans le dépôt du lieu
async function fetchCal(pw){
 let r;try{r=await fetch(`https://raw.githubusercontent.com/${OWNER}/${CFG.lieu}/${CFG.branch}/calendrier.json?_=${Date.now()}`)}catch{throw new Error('net')}
 if(r.status===404)throw new Error('nf');if(!r.ok)throw new Error('net');
 const o=await r.json(),d=await unlock(o.enc,pw);
 return d&&d.days&&typeof d.days==='object'?d.days:{}}

// Aperçu (page ouverte depuis l'admin) : jour simulé au choix, rien n'est mémorisé
function previewBar(){const p=$('#pv');p.hidden=false;
 p.innerHTML='<b>Aperçu</b><label>Jour simulé : <select id="pvs"><option value="0">Avant le 23 décembre</option>'+DL.map((d,i)=>`<option value="${i+1}">${d} (jour ${i+1})</option>`).join('')+'</select></label><button type="button" id="pvr">Refermer toutes les cases</button><span>Rien n’est mémorisé.</span>';
 $('#pvs').value=String(SIM);
 $('#pvs').onchange=()=>{SIM=+$('#pvs').value;route()};
 $('#pvr').onclick=()=>{OPEN={};route()}}

// Anti-copie (freins, pas barrière)
['contextmenu','copy','cut','dragstart','selectstart'].forEach(v=>addEventListener(v,e=>{if(!/^(INPUT|TEXTAREA)$/.test(e.target.tagName||''))e.preventDefault()}));

(async()=>{
 CR=await askOpener()||{};keepAlive();
 if(CR.cp){PREV=true;SIM=1;
  try{DAYS=await fetchCal(CR.cp)}catch(er){DAYS={};toast(er.message==='nf'?'Aperçu : le calendrier est encore vide (aucun jour enregistré).':'Aperçu : lecture impossible, réessayez.')}
  previewBar();route();return}
 OPEN=loadOpen();route()})();
})();
