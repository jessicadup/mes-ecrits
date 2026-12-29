// Carnet d'écriture (pages admin et invité) : notes rattachées à la rubrique, chiffrées par le mot de passe du carnet. Nouvelle disposition de l'écran d'écriture.
// Utilise PW, cfg, hd, lock, unlock de la page : à charger après admin.js / lieu.js.
function makeCarnet(who){
 const q=s=>document.querySelector(s),v=q('#v-new'),STORE=who==='moi'?'cfg':'cfgL';
 const F=[['narr','Narration globale'],['cles','Passages clés à reprendre'],['perso','Protagonistes et antagonistes'],['libre','Notes libres']];
 const T={perso:['Personnage',[['surnoms','Surnoms'],['age','Âge'],['naissance','Naissance (date, lieu)'],['corps','Corps',1],['caractere','Caractère',1],['role','Posture et rôle',1],['notes','Notes',1]]],
  lieu:['Lieu',[['desc','Description',1],['ambiance','Ambiance',1],['notes','Notes',1]]],univers:['Univers',[['desc','Description',1],['notes','Notes',1]]]};
 let CN=null,D=null,sha=null,cur='',dirty=new Set(),timer=0,busy=false,tried=false,lastCat='';
 const st=document.createElement('style');st.textContent=`
.cn-set{margin:0 0 .5rem}.cn-set summary{font-size:.95rem;padding:.4rem 0}
.cn{padding:.9rem;border:1px solid var(--line);border-radius:8px;background:var(--card);overflow:auto}
.cn h2{margin:0;font:500 1.5rem var(--serif)}.cn textarea{min-height:6rem;font-size:1.05rem}
.cn-tabs{display:flex;gap:.4rem;margin:.5rem 0}.cn-tabs button[aria-pressed=true]{background:var(--accent);color:var(--on)}
.cn-f{margin:.5rem 0;border:1px solid var(--line);border-radius:6px;padding:.4rem .6rem}.cn-f summary{color:var(--ink);font-size:1rem}.cn .cn-f textarea{min-height:4rem}
.cn-add{display:flex;flex-wrap:wrap;gap:.4rem}
.cn-top{display:flex;justify-content:space-between;align-items:center;gap:.5rem}
body:not(.cn-on) .cn{display:none}
@media(min-width:1000px){body.cn-on main{max-width:74rem}
 body.cn-on .cn-wrap{display:grid;grid-template-columns:minmax(0,1fr) 23rem;gap:1.5rem;align-items:start}
 body.cn-on .cn-wrap>.cn{position:sticky;top:3.4rem;max-height:calc(100vh - 4.4rem)}
 body.cn-on .edwrap.is-full{padding-right:25rem}
 .edwrap>.cn{position:fixed;top:.8rem;right:1rem;bottom:.8rem;width:23rem}}
@media(max-width:999px){.cn{position:fixed;inset:2.8rem 0 0;z-index:25}.edwrap>.cn{top:0;z-index:40}}`;
 document.head.appendChild(st);
 // disposition : réglages repliés, texte à gauche, carnet à droite
 const wrap=document.createElement('div'),left=document.createElement('div'),set=document.createElement('details'),a=document.createElement('aside');
 wrap.className='cn-wrap';set.className='cn-set';set.innerHTML='<summary>Réglages du texte</summary>';
 ['label[for=file]','#file','#rowpd','#rowd','#duorow','#pwrow','#catrow'].forEach(s=>{const e=v.querySelector(s);if(e)set.appendChild(e)});
 while(v.firstChild)left.appendChild(v.firstChild);
 left.insertBefore(set,left.querySelector('#duorecap'));
 a.className='cn';a.setAttribute('aria-label','Carnet');wrap.append(left,a);v.appendChild(wrap);
 a.innerHTML='<div class="cn-top"><h2>Carnet</h2><button type="button" class="ghost" data-x>Revenir au texte</button></div><p class="cnt" id="cnr"></p>'
  +'<div id="cng"><p>Choisissez un mot de passe de carnet (10 caractères minimum), ou saisissez le vôtre. S’il est perdu, les notes le sont aussi.</p><input type="password" id="cnp" autocomplete="off" aria-label="Mot de passe du carnet"><label class="show"><input type="checkbox" id="cns"> Afficher</label><button type="button" id="cno">Ouvrir le carnet</button></div>'
  +'<div id="cnm" hidden><div class="cn-tabs"><button type="button" class="ghost" data-tab="cnn" aria-pressed="true">Notes</button><button type="button" class="ghost" data-tab="cnf" aria-pressed="false">Fiches</button></div><div id="cnn">'+F.map(([k,l])=>`<label for="cn-${k}">${l}</label><textarea id="cn-${k}" data-k="${k}"></textarea>`).join('')+'</div><div id="cnf" hidden><p class="cn-add">'+Object.entries(T).map(([k,[l]])=>`<button type="button" class="ghost" data-add="${k}">+ ${l}</button>`).join('')+'</p><div id="cnl"></div></div><p><button type="button" id="cnsave">Enregistrer le carnet</button></p><label for="cnold">Reprendre les notes d’une autre rubrique</label><select id="cnold"></select></div><p class="msg" id="cnmsg" role="status"></p>';
 const say=t=>q('#cnmsg').textContent=t;
 const btn=document.createElement('button');btn.type='button';btn.className='fsbtn';btn.textContent='Carnet';q('#edbox .edbtns').prepend(btn);
 const show=on=>{document.body.classList.toggle('cn-on',on);btn.setAttribute('aria-pressed',on);try{localStorage.setItem('cnOpen',on?1:0)}catch{}};
 btn.onclick=()=>show(!document.body.classList.contains('cn-on'));a.querySelector('[data-x]').onclick=()=>show(false);
 let pref=null;try{pref=localStorage.getItem('cnOpen')}catch{}
 show(innerWidth>=1000&&pref!=='0');
 // rubrique en cours
 function where(){
  const c=q('#cat'),s=q('#catg'),page=c?c.value:'lieu',pn=c?c.selectedOptions[0].text:'Le lieu sûr';
  if(q('#duo').checked)return['rub-quatre-mains','À quatre mains',pn];
  const id=s.value==='__new'?'':s.value;
  return[id||(page==='main'?'main':'lieu')+':tiroir',id?s.selectedOptions[0].text:'Le tiroir pas rangé',pn]}
 function draw(){
  const[k,n,p]=where(),r=(D&&D[k])||{};
  set.firstChild.textContent='Réglages du texte ('+p+', '+n+')';q('#cnr').textContent='Rubrique : '+n;
  list(r);a.querySelectorAll('textarea[data-k]').forEach(t=>t.value=r[t.dataset.k]||'');
  q('#cnold').innerHTML='<option value="">Choisir…</option>'+Object.keys(D||{}).filter(x=>x!==k).map(x=>`<option value="${rEsc(x)}">${rEsc(D[x].n||x)}</option>`).join('')}
 // fiches : chacune est un champ « f:id » de la rubrique (null = supprimée)
 const fiches=r=>Object.keys(r).filter(x=>x.startsWith('f:')&&r[x]&&T[r[x].type]);
 const title=c=>T[c.type][0]+' : '+(c.nom||'sans nom');
 function list(r,openId){const was=new Set([...a.querySelectorAll('.cn-f[open]')].map(x=>x.dataset.id));if(openId)was.add(openId);
  q('#cnl').innerHTML=fiches(r).map(id=>{const c=r[id];return `<details class="cn-f" data-id="${id}"${was.has(id)?' open':''}><summary>${rEsc(title(c))}</summary>`
   +[['nom','Nom'],...T[c.type][1]].map(([k,l,big])=>`<label>${l}${big?`<textarea data-ff="${k}">${rEsc(c[k]||'')}</textarea>`:`<input data-ff="${k}" value="${rEsc(c[k]||'')}">`}</label>`).join('')
   +'<p><button type="button" class="ghost" data-del>Supprimer la fiche</button></p></details>'}).join('')||'<p class="empty">Aucune fiche dans cette rubrique.</p>'}
 function edit(k,f,val){const[,n]=where();(D[k]||(D[k]={})).n=D[k].n||n;D[k][f]=val;dirty.add(k+'|'+f);clearTimeout(timer);timer=setTimeout(save,15000);say('Notes non enregistrées.')}
 // fichier : admin -> dépôt du site, invité -> dépôt du lieu
 const url=()=>{const c=cfg();return{c,u:`https://api.github.com/repos/${c.o}/${c.r}/contents/${who==='moi'?'content/carnet.json':'carnet-invite.json'}`}};
 async function read(pw){const{c,u}=url(),r=await fetch(u+'?ref='+c.b+'&_='+Date.now(),{headers:hd(c)});
  if(r.status===404)return{rubs:{},sha:null};
  if(!r.ok)throw new Error('GitHub a répondu '+r.status+'.');
  const j=await r.json(),o=JSON.parse(new TextDecoder().decode(fromB64(j.content.replace(/\n/g,''))));
  return{rubs:(await unlock(o.enc,pw)).rubs||{},sha:j.sha}}
 async function write(rubs,s){const{c,u}=url(),b={message:'Mise a jour',branch:c.b,content:toB64(new TextEncoder().encode(JSON.stringify({v:2,enc:await lock({v:1,rubs},CN)})))};
  if(s)b.sha=s;const r=await fetch(u,{method:'PUT',headers:hd(c),body:JSON.stringify(b)});
  if(!r.ok)throw new Error('L’enregistrement du carnet a échoué ('+r.status+').')}
 // seuls les champs modifiés ici sont reportés sur la dernière version du fichier
 async function save(){
  clearTimeout(timer);if(!CN||!PW||!dirty.size)return;if(busy){timer=setTimeout(save,3000);return}
  busy=true;const sent=[...dirty];dirty=new Set();
  try{say('Enregistrement du carnet…');const r=await read(CN);
   sent.forEach(x=>{const i=x.lastIndexOf('|'),k=x.slice(0,i),f=x.slice(i+1);(r.rubs[k]||(r.rubs[k]={})).n=D[k].n;r.rubs[k][f]=D[k][f]});
   await write(r.rubs,r.sha);say(dirty.size?'Notes non enregistrées.':'Carnet enregistré.')}
  catch(e){sent.forEach(x=>dirty.add(x));say(e.message)}
  busy=false}
 async function open(pw,keep){
  const r=await read(pw);CN=pw;
  if(dirty.size&&D)dirty.forEach(x=>{const i=x.lastIndexOf('|'),k=x.slice(0,i),f=x.slice(i+1);(r.rubs[k]||(r.rubs[k]={n:D[k].n}))[f]=D[k][f]});
  D=r.rubs;if(!r.sha)await write(D,null);
  if(keep){const c=JSON.parse(localStorage.getItem(STORE)||'{}');c.cn=await lock({c:pw},PW);localStorage.setItem(STORE,JSON.stringify(c))}
  q('#cng').hidden=true;q('#cnm').hidden=false;q('#cnp').value='';say('');draw();if(dirty.size)save()}
 q('#cns').onchange=e=>q('#cnp').type=e.target.checked?'text':'password';
 q('#cno').onclick=async()=>{const p=q('#cnp').value;if(p.length<10)return say('10 caractères minimum.');
  try{say('Ouverture…');await open(p,true)}catch(e){CN=null;say(e.name==='OperationError'?'Mot de passe du carnet incorrect.':e.message)}};
 a.addEventListener('input',e=>{if(e.target.dataset.k&&D)edit(where()[0],e.target.dataset.k,e.target.value)});
 a.addEventListener('input',e=>{const f=e.target.dataset.ff;if(!f||!D)return;const d=e.target.closest('.cn-f'),id=d.dataset.id,k=where()[0],c={...D[k][id],[f]:e.target.value};edit(k,id,c);d.querySelector('summary').textContent=title(c)});
 a.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tab){a.querySelectorAll('[data-tab]').forEach(x=>{const on=x===b;x.setAttribute('aria-pressed',on);q('#'+x.dataset.tab).hidden=!on});return}
  if(!D)return;const k=where()[0];
  if(b.dataset.add){const id='f:'+Date.now().toString(36);edit(k,id,{type:b.dataset.add,nom:''});list(D[k],id);q(`.cn-f[data-id="${id}"] input`).focus()}
  else if('del' in b.dataset){const id=b.closest('.cn-f').dataset.id;if(await confirmBox('Supprimer définitivement cette fiche ?','Supprimer')){edit(k,id,null);list(D[k]);save()}}});
 q('#cnsave').onclick=save;
 q('#cnold').onchange=async e=>{const from=e.target.value,[k]=where();if(!from)return;
  if(!await confirmBox('Ajouter ici les notes de « '+(D[from].n||from)+' » ? Elles restent aussi à leur place.','Ajouter les notes'))return draw();
  fiches(D[from]).forEach(f=>{if(!(D[k]||{})[f])edit(k,f,{...D[from][f]})});
  F.forEach(([f])=>{if(D[from][f])edit(k,f,[(D[k]||{})[f],D[from][f]].filter(Boolean).join('\n\n'))});draw();save()};
 addEventListener('beforeunload',e=>{if(dirty.size){e.preventDefault();e.returnValue=''}});
 async function tick(){
  const w=where(),sig=w.join('|');if(sig!==cur){cur=sig;draw()}
  const c=q('#cat');if(c&&c.value!==lastCat){if(lastCat&&c.value==='grivois')set.open=true;lastCat=c.value}
  const fw=document.querySelector('#edbox .edwrap'),home=fw.classList.contains('is-full')?fw:wrap;if(a.parentNode!==home)home.appendChild(a);
  if(!PW){if(CN){CN=null;tried=false}return}
  if(!CN&&!tried){tried=true;try{const s=JSON.parse(localStorage.getItem(STORE)||'{}');if(s.cn)await open((await unlock(s.cn,PW)).c)}catch{CN=null;q('#cng').hidden=false;q('#cnm').hidden=true}}}
 setInterval(tick,700);draw();
 return{tick,save,open}}
