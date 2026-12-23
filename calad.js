// Calendrier de l'après (page admin) : 10 cases (chaque jour : titre facultatif + texte ou photo), du 23 décembre au 1er janvier.
// Les 8 surprises (texte ou photo) sont dans calendrier.json (dépôt du lieu), chiffré avec le mot de passe du calendrier (CP, mémorisé chiffré sur l'appareil, comme celui du lieu).
// Utilise les outils de admin.js (cfg, hd, msg, fr, ...) : à charger après admin.js.
(function(){if(document.getElementById('calad-css'))return;const s=document.createElement('style');s.id='calad-css';s.textContent=`
.calgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr));gap:.7rem;margin:1rem 0}
.calc{display:flex;flex-direction:column;gap:.35rem;padding:.7rem;border:1px solid var(--line);border-radius:8px;background:var(--card)}
.calh{font:500 1.5rem/1.1 var(--serif,Georgia,serif)}.calh span{margin-left:.3rem}
.cald{margin:0;color:var(--soft);font-size:.85rem}
.calc img{width:100%;height:5.5rem;object-fit:cover;border-radius:5px}
.calst{font-size:.82rem}.calst.empty{color:var(--soft)}.calst.ok{color:var(--accent)}
#calform{margin-top:1.5rem;padding-top:1rem;border-top:1px solid var(--line)}
#calimg img{display:block;max-width:100%;max-height:18rem;margin:.6rem 0;border-radius:8px}
a#calprev{display:inline-flex;align-items:center;box-sizing:border-box;height:2.6rem;padding:0 1.1rem;border:1px solid var(--accent);border-radius:6px;color:var(--accent);text-decoration:none}
a#calprev:hover{background:var(--accent);color:var(--on)}
`;document.head.appendChild(s)})();

const CAL_SYM=['🎄','⭐','🔔','🕯️','🍷','😈','🍾','💋','🎁','🔥'];
const CAL_DATE=['23 décembre','24 décembre','25 décembre','26 décembre','27 décembre','28 décembre','29 décembre','30 décembre','31 décembre','1er janvier'];
let CALD={},CALSHA=null,calDay=0,calImg=null;
const CALED=initEditor($('#calbox'),'Écrivez la surprise ici…',{nocnt:true});
const calOkImg=s=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s||'');
const calBad=e=>e.name==='OperationError'?'Mot de passe du calendrier incorrect.':e.message;
const calUrl=c=>`https://api.github.com/repos/${c.o}/${c.r2}/contents/calendrier.json`;
$('#sp3').onchange=e=>{$('#cpw').type=e.target.checked?'text':'password'};

// Lecture : le fichier peut dépasser 1 Mo (photos) ; GitHub ne renvoie alors pas son contenu dans la première réponse, on le redemande en brut
async function calLoad(pw){
 const c=cfg(),u=calUrl(c)+'?ref='+c.b+'&_='+Date.now(),r=await fetch(u,{headers:hd(c)});
 if(r.status===404)return{days:{},sha:null};
 if(!r.ok)throw new Error('GitHub a répondu '+r.status+' : vérifiez le jeton et le nom du dépôt du lieu sûr.');
 const j=await r.json(),b64=(j.content||'').replace(/\n/g,'');let txt;
 if(b64)txt=new TextDecoder().decode(fromB64(b64));
 else{const r2=await fetch(u+'&r=1',{headers:{...hd(c),Accept:'application/vnd.github.raw+json'}});
  if(!r2.ok)throw new Error('Lecture du calendrier impossible ('+r2.status+').');txt=await r2.text()}
 const d=await unlock(JSON.parse(txt).enc,pw);
 return{days:d&&d.days&&typeof d.days==='object'?d.days:{},sha:j.sha}}
async function calSave(days,sha,pw){
 const c=cfg(),b={message:'Mise a jour',branch:c.b,content:toB64(new TextEncoder().encode(JSON.stringify({v:2,enc:await lock({v:1,days},pw)})))};
 if(sha)b.sha=sha;
 const r=await fetch(calUrl(c),{method:'PUT',headers:hd(c),body:JSON.stringify(b)});
 if(!r.ok)throw new Error('L’enregistrement a échoué ('+r.status+'). Le jeton couvre-t-il le dépôt du lieu sûr avec « Contents : Read and write » ?');
 return (await r.json()).content.sha}
// Le mot de passe du calendrier est mémorisé sur cet appareil, chiffré par le mot de passe du site (comme le jeton)
async function saveCP(){try{const e=await lock({c:CP},PW);S.cp=e;const c=JSON.parse(localStorage.getItem('cfg')||'{}');c.cp=e;localStorage.setItem('cfg',JSON.stringify(c))}catch{}}

function calShow(){const ok=!!CP;$('#calgate').hidden=ok;$('#calmain').hidden=!ok;if(ok)calGrid()}
async function renderCal(){
 if(!CP){calShow();return}
 try{const r=await calLoad(CP);CALD=r.days;CALSHA=r.sha;calShow()}
 catch(e){if(e.name==='OperationError')CP=null;calShow();msg(calBad(e))}}
$('#calopen').onclick=async()=>{const p=$('#cpw').value;
 if(p.length<10)return msg('Mot de passe du calendrier : 10 caractères minimum.');
 try{msg('Vérification…');const r=await calLoad(p);CP=p;await saveCP();CALD=r.days;CALSHA=r.sha;$('#cpw').value='';
  msg(r.sha?'Calendrier ouvert.':'Nouveau calendrier : le mot de passe sera fixé au premier enregistrement.');calShow()}
 catch(e){msg(calBad(e))}};

function calGrid(){
 $('#calgrid').innerHTML=CAL_DATE.map((dt,i)=>{const k=i+1,d=CALD[k];
  const st=!d?'<span class="calst empty">Vide</span>':d.t==='photo'?'<span class="calst ok">📷 Photo</span>':`<span class="calst ok">✎ Texte · ${fr(wordsOf(d.body||''))} mot${wordsOf(d.body||'')>1?'s':''}</span>`;
  const th=d&&d.t==='photo'&&calOkImg(d.img)?`<img src="${d.img}" alt="">`:'';
  return `<div class="calc"><div class="calh">${k}<span>${CAL_SYM[i]}</span></div><p class="cald">${dt}</p>${d&&d.title?`<p class="cald"><b>${esc(d.title)}</b></p>`:''}${th}${st}<button class="ghost" data-k="${k}" type="button">${d?'Modifier':'Ajouter'}</button></div>`}).join('')}
$('#calgrid').onclick=ev=>{const b=ev.target.closest('button[data-k]');if(b)calOpenForm(+b.dataset.k)};

const calType=()=>document.querySelector('input[name=calty]:checked').value;
function calSwitch(){const p=calType()==='photo';$('#caltxt').hidden=p;$('#calpho').hidden=!p}
function calShowImg(){$('#calimg').innerHTML=calImg&&calOkImg(calImg)?`<img src="${calImg}" alt="Photo choisie">`:''}
document.querySelectorAll('input[name=calty]').forEach(r=>r.onchange=calSwitch);
function calOpenForm(k){calDay=k;const d=CALD[k];
 $('#calft').textContent='Jour '+k+' · '+CAL_DATE[k-1]+' '+CAL_SYM[k-1];
 document.querySelector('input[name=calty][value='+(d&&d.t==='photo'?'photo':'text')+']').checked=true;
 calImg=d&&d.t==='photo'?d.img:null;$('#caltitle').value=d&&d.title?d.title:'';
 if(d&&d.t==='text')CALED.set(d.html||plainToHtml(d.body));else CALED.clear();
 $('#calfile').value='';calSwitch();calShowImg();$('#calform').hidden=false;
 try{$('#calform').scrollIntoView({behavior:'smooth',block:'start'})}catch{}}
function calCloseForm(){CALED.exitFull();$('#calform').hidden=true;calDay=0}
$('#calcancel').onclick=calCloseForm;

// Photo : réduite dans le navigateur (JPEG, 1280 px au plus, puis plus petit si elle reste lourde)
function calResize(file){return new Promise((res,rej)=>{
 const u=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{URL.revokeObjectURL(u);let out='';
  for(const[M,q]of[[1280,.78],[1024,.7],[800,.65]]){
   const k=Math.min(1,M/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k)),cv=document.createElement('canvas');
   cv.width=w;cv.height=h;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);
   out=cv.toDataURL('image/jpeg',q);if(out.length<400000)break}
  res(out)};
 im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Photo illisible. Essayez une photo au format JPEG ou PNG.'))};
 im.src=u})}
$('#calfile').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;
 try{msg('Réduction de la photo…');calImg=await calResize(f);calShowImg();msg('Photo prête ('+fr(Math.round(calImg.length/1024))+' Ko après réduction). Pensez à enregistrer ce jour.')}
 catch(e){msg(e.message)}};

// Chaque modification est appliquée sur la dernière version du fichier
async function calChange(fn,ok,newPw){
 try{msg('Enregistrement en cours…');const r=await calLoad(CP);fn(r.days);
  CALSHA=await calSave(r.days,r.sha,newPw||CP);CALD=r.days;
  if(newPw){CP=newPw;await saveCP()}
  calGrid();msg(ok);return true}
 catch(e){msg(calBad(e));return false}}
$('#calsave').onclick=async()=>{const k=calDay;if(!k||!CP)return;let e;
 if(calType()==='photo'){if(!calImg)return msg('Choisissez d’abord une photo.');e={t:'photo',img:calImg}}
 else{const text=CALED.text();if(!text)return msg('Il manque le texte.');e={t:'text',html:CALED.html(),body:text}}
 const ti=$('#caltitle').value.trim().slice(0,60);if(ti)e.title=ti;
 if(await calChange(d=>{d[k]=e},'Jour '+k+' enregistré.'))calCloseForm()};
$('#calclear').onclick=async()=>{const k=calDay;if(!k||!CP)return;
 if(!CALD[k]){calCloseForm();return}
 if(!await confirmBox('Vider le jour '+k+' ('+CAL_DATE[k-1]+') ? Son contenu sera supprimé.','Vider ce jour'))return;
 if(await calChange(d=>{delete d[k]},'Jour '+k+' vidé.'))calCloseForm()};
$('#calpw').onclick=async()=>{if(!CP)return;
 const n=prompt('Nouveau mot de passe du calendrier (10 caractères minimum). Pensez à le transmettre à son destinataire :');
 if(!n)return;if(n.length<10)return msg('Mot de passe du calendrier : 10 caractères minimum.');
 await calChange(()=>{},'Mot de passe du calendrier changé.',n)};
