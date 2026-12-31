const $=s=>document.querySelector(s);
const CATN={main:'Mots après maux',grivois:'Le lieu sûr'};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fr=n=>n.toLocaleString('fr-FR');
const msg=t=>{$('#msg').textContent=t;clearTimeout(window._mt);if(t)window._mt=setTimeout(()=>{$('#msg').textContent=''},9000);try{if(ED&&ED.isFull())ED.notify(t)}catch{}};
const today=()=>new Date().toISOString().slice(0,10);
const cnt=t=>({c:t.length,w:wordsOf(t)});
const bad=e=>e.name==='OperationError'?'Mot de passe incorrect.':e.message;
let editId=null,cur=[],lcur=[],PW=null,TOK='',LP=null,CP=null;
const ED=initEditor($('#edbox'),'Écrivez ici…',{actions:true,rich:true,focus:true});
// version ouverte (base), page où le texte est rangé (home), enregistrement en cours (saving)
let base='',home='',saving=false;
const snap=()=>({id:editId,base,home,duo:$('#duo').checked,tid:DU&&DU.tid(),pid:DU&&DU.pid(),title:$('#title').value,html:ED.html(),lh:ED.getLH(),date:$('#date').value,cat:$('#cat').value,catg:$('#catg').value});

const S=JSON.parse(localStorage.getItem('cfg')||'{}');
const host=location.hostname.endsWith('github.io')?location.hostname.split('.')[0]:'';
let g=location.pathname.split('/')[1];if(!g||g.endsWith('.html'))g=host?host+'.github.io':'';
const D={owner:CFG.owner||host,repo:g,repo2:CFG.lieu,branch:CFG.branch};
for(const k in D)$('#'+k).value=S[k]||D[k];
$('#first').hidden=!!S.tok;
const cfg=()=>({o:$('#owner').value.trim(),r:$('#repo').value.trim(),r2:$('#repo2').value.trim(),b:$('#branch').value.trim()||'main',t:TOK});
$('#sp').onchange=e=>['gpw','gpw2','token'].forEach(k=>{$('#'+k).type=e.target.checked?'text':'password'});
$('#sp2').onchange=e=>{$('#pw').type=e.target.checked?'text':'password'};

// Connexion : le mot de passe déchiffre le jeton stocké et la liste des textes
$('#unlock').onclick=async()=>{
 const p=$('#gpw').value,m=t=>$('#gmsg').textContent=t;
 if(p.length<10)return m('Mot de passe : 10 caractères minimum.');
 if(S.tok){try{TOK=(await unlock(S.tok,p)).t}catch{return m('Mot de passe incorrect.')}}
 else{if(p!==$('#gpw2').value)return m('Les deux mots de passe sont différents.');TOK=$('#token').value.trim();if(!TOK)return m('Collez le jeton GitHub.')}
 PW=p;m('Connexion…');
 if(S.lp){try{LP=(await unlock(S.lp,p)).l}catch{}}
 if(S.cp){try{CP=(await unlock(S.cp,p)).c}catch{}}
 try{await refresh(true);
  if(!S.tok){const c=cfg(),o={owner:c.o,repo:c.r,repo2:c.r2,branch:c.b,tok:await lock({t:TOK},p)};localStorage.setItem('cfg',JSON.stringify(o));Object.assign(S,o)}
  $('#gate').hidden=true;$('#app').hidden=false;$('#lock').hidden=false;document.body.classList.add('has-lock');
  SE.start();(async()=>{if(LP)await autoLieu();await GD.offer(restore)})();
 }catch(e){PW=null;m(bad(e))}};


// Menu : Nouveau texte / Consultation / Voir le site (rien d'autre n'est affiché à la connexion)
function view(v){
 $('#v-new').hidden=v!=='new';$('#v-list').hidden=v!=='list';$('#v-stats').hidden=v!=='stats';$('#v-cal').hidden=v!=='cal';$('#lock').hidden=false;document.body.classList.add('has-lock');
 document.querySelectorAll('.menu button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
 if(v==='list')refresh();
 if(v==='stats')renderStats();
 if(v==='cal')renderCal();
}
$('.menu').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.v==='new'&&(editId||DU.on())&&await GD.abandon())reset();
 msg('');view(b.dataset.v)};

// GitHub : chaque fichier est chiffré avant l'envoi (site : mot de passe du site ; lieu sûr : son propre mot de passe)
const api=(c,t)=>`https://api.github.com/repos/${c.o}/${t==='lieu'?c.r2:c.r}/contents/${t==='lieu'?'lieu.json':'content/texts.json'}`;
const hd=c=>({Authorization:'Bearer '+c.t,Accept:'application/vnd.github+json'});
async function load(t='main',pw=PW){const c=cfg(),r=await fetch(api(c,t)+'?ref='+c.b+'&_='+Date.now(),{headers:hd(c)});
 if(r.status===404)return{list:[],sha:null,size:0};
 if(!r.ok)throw new Error('GitHub a répondu '+r.status+' : vérifiez le jeton, l’identifiant et le nom du dépôt.');
 const j=await r.json(),o=JSON.parse(new TextDecoder().decode(fromB64(j.content.replace(/\n/g,''))));
 const raw=Array.isArray(o)?o:await unlock(o.enc,pw);return{list:t==='lieu'?raw:normalizeMain(raw),sha:j.sha,size:j.size}}
async function save(list,sha,message,t='main',pw=PW){const c=cfg(),b={message,branch:c.b,content:toB64(new TextEncoder().encode(JSON.stringify({v:2,enc:await lock(list,pw)})))};
 if(sha)b.sha=sha;const r=await fetch(api(c,t),{method:'PUT',headers:hd(c),body:JSON.stringify(b)});
 if(!r.ok)throw new Error('L’enregistrement a échoué ('+r.status+'). Le jeton autorise-t-il l’écriture sur ce dépôt ?')}
const sortD=l=>[...l].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
const meta=t=>{const n=t.n||(t.body!=null?cnt(t.body):null);return n?` · ${fr(n.c)} caractères · ${fr(n.w)} mots · ⏳ ${Math.max(1,Math.ceil(n.w/200))} min`:''};

// Formulaire
$('#date').value=today();
$('#cat').onchange=()=>{$('#pwrow').hidden=$('#cat').value!=='grivois';fillCats()};
function reset(){editId=null;['title','pw','file'].forEach(k=>$('#'+k).value='');ED.clear();ED.resetLH();$('#catg').value='';$('#date').value=today();$('#pub').textContent='Publier';$('#ftitle').textContent='Nouveau texte';DU.reset();bar(null);upd();base='';home='';GD.mark()}
$('#del').onclick=()=>delOrClear();
function upd(){const n=cnt(ED.text());$('#cnt').textContent=n.c?`${fr(n.c)} caractères · ${fr(n.w)} mots · ⏳ ${Math.max(1,Math.ceil(n.w/200))} min de lecture`:''}
ED.onInput(upd);

$('#file').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;const n=f.name.toLowerCase();let h='';
 if(ED.text()&&await choix('Importer ce fichier remplacera le texte affiché.',[['oui','Remplacer'],['non','Annuler']])!=='oui'){ev.target.value='';return}
 try{
  if(n.endsWith('.docx'))h=(await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()})).value;
  else if(n.endsWith('.pdf')){let t='';pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
   const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
   for(let p=1;p<=pdf.numPages;p++){const c=await(await pdf.getPage(p)).getTextContent();t+=c.items.map(i=>i.str+(i.hasEOL?'\n':'')).join('')+'\n\n'}h=plainToHtml(t)}
  else if(n.endsWith('.doc'))return msg('Ce vieux format .doc n’est pas lisible ici : ouvrez-le dans Word, « Enregistrer sous » .docx, puis importez-le.');
  else h=plainToHtml(await f.text());
 }catch(e){return msg('Lecture impossible : '+e.message)}
 ED.set(h);if(!$('#title').value)$('#title').value=f.name.replace(/\.[^.]+$/,'');
 upd();msg('Fichier importé. Relisez le texte avant de publier.')};

// bandeau d'un texte en ligne : version de travail et retrait du site
function bar(t){const b=$('#revbar');b.hidden=!t||!!t.draft;if(b.hidden)return;
 $('#revtxt').textContent=t.rev?'Version en préparation : le site montre toujours l’ancienne.':'Ce texte est en ligne. « Enregistrer comme brouillon » garde vos retouches à part.';
 $('#revdrop').hidden=!t.rev;$('#pub').textContent=t.rev?'Publier les modifications':'Enregistrer les modifications'}
// remplit le formulaire avec la version de travail si elle existe
function fill(t){const v=t.rev||t;$('#date').value=v.date||today();$('#title').value=v.title;ED.set(v.html||plainToHtml(v.body));
 $('#catg').value=(t.rev&&t.rev.catg!=null?t.rev.catg:t.cat)||'';ED.setLH(v.lh||null);upd();bar(t);GD.mark()}
$('#revoff').onclick=()=>send(true,true);
$('#revdrop').onclick=async()=>{const L=home==='grivois',store=L?'lieu':'main',pw=L?LP:PW;
 if(!await confirmBox('Abandonner la version en préparation ? Le texte en ligne ne change pas.','Abandonner la version'))return;
 try{const{list,sha}=await load(store,pw),t=list.find(x=>x.id===editId&&!isCat(x));if(!t)return msg('Texte introuvable.');
  if(empreinte(t)!==base)return msg('Ce texte a changé entre-temps : rouvrez-le depuis la liste.');
  delete t.rev;await save(list,sha,'Mise a jour',store,pw);if(L){lcur=list;renderLieu()}else{cur=list;renderMain(list)}
  base=empreinte(t);fill(t);msg('Version en préparation abandonnée.')}catch(e){msg(bad(e))}};

async function send(draft,retire){
 if(saving)return;
 const cg=$('#catg').value==='__new'?'':$('#catg').value,cat=$('#cat').value,title=$('#title').value.trim()||(draft?'Sans titre':''),text=ED.text(),html=ED.html(),date=$('#date').value,wasEdit=!!editId,sent=GD.sig();
 let id=editId||Date.now().toString(36);
 if(!text)return msg('Il manque le texte.');
 if(!title)return msg('Il manque le titre.');
 if(editId&&home&&home!==cat)return msg('Ce texte est rangé dans « '+CATN[home]+' » : remettez cette page avant d’enregistrer.');
 const L=cat==='grivois',p=L?($('#pw').value||LP||''):PW;
 if(L&&p.length<10)return msg('Mot de passe du lieu sûr : 10 caractères minimum.');
 saving=true;
 try{
  if(retire&&!await confirmBox('Retirer « '+title+' » du site et le garder en brouillon ?','Retirer du site'))return;
  if(!draft&&!await confirmBox(`Mettre en ligne « ${title} » (${CATN[cat]}${cg?' › '+((L?catsOf(lcur,'grivois'):catsOf(cur,'main')).find(c=>c.id===cg)||{name:''}).name:''}) ?`+annWarn(html)))return;
  msg('Enregistrement en cours…');
  const store=L?'lieu':'main',{list,sha}=await load(store,p);
  let i=list.findIndex(x=>x.id===id),copie=false;
  // le texte a-t-il changé (ou disparu) depuis qu'on l'a ouvert ?
  if(wasEdit&&base){
   if(i<0){if(await choix('Ce texte a été supprimé depuis que vous l’avez ouvert (sur un autre appareil ?).',[['oui','Le recréer'],['non','Annuler']])!=='oui'){msg('');return}}
   else if(empreinte(list[i])!==base){
    const r=await choix('Ce texte a été modifié depuis que vous l’avez ouvert (sur un autre appareil ?).',[['deux','Garder les deux (la mienne en brouillon)'],['moi','Remplacer par ma version'],['non','Annuler']]);
    if(r==='non'){msg('');return}
    if(r==='deux'){copie=true;id=Date.now().toString(36);i=-1;draft=true}}}
  const old=i>=0?list[i]:null,prev=old&&{wl:old.wl,body:(old.rev||old).body},lhv=ED.getLH();
  const travail=draft&&!retire&&!!old&&!old.draft;
  let e;
  if(travail){
   // le texte en ligne ne bouge pas : les retouches sont gardées à part
   const rev={title,date,html,body:text};if(lhv)rev.lh=lhv;if(cg!==(old.cat||''))rev.catg=cg;
   e={...old,rev};{const wl=statLog(prev,text);if(wl)e.wl=wl}}
  else{
   e={id,date,title:copie?title+' (autre version)':title,body:text,html,n:cnt(text)};if(draft)e.draft=true;if(lhv)e.lh=lhv;
   if(L)e.by=(old&&old.by)||'moi';else e.category=cat;
   if(cg)e.cat=cg;{const wl=statLog(prev,text);if(wl)e.wl=wl}placeText(list,e)}
  i>=0?list[i]=e:list.push(e);
  await save(list,sha,L?'Mise a jour':'Mise a jour du contenu',store,p);markSeen(e);
  if(L){LP=p;lcur=list;renderLieu()}else{cur=list;renderMain(list);refresh()}
  openAt(L?'lieu-moi':'main',cg);
  if(draft){
   // le brouillon reste ouvert : on continue à écrire
   editId=id;home=cat;base=empreinte(e);DU.reset();$('#duorow').hidden=true;
   if(copie)$('#title').value=e.title;
   $('#pub').textContent='Publier';$('#ftitle').textContent='Modifier un texte';bar(e);
   GD.mark(copie?null:sent);
   msg(copie?'Votre version est gardée à part, en brouillon. L’autre n’a pas été touchée.':travail?'Version de travail enregistrée. Le site montre toujours l’ancienne.':'Brouillon enregistré. Il n’est pas visible sur le site.');
  }else{
   reset();msg('Publié. Le texte apparaît sur le site dans une à deux minutes.');
   if(wasEdit){ED.exitFull();view('list');scrollTo(0,0)}}
  return true;
 }catch(err){msg(bad(err))}
 finally{saving=false}}
$('#pub').onclick=async()=>{if(DU.on()){if(await DU.send()){reset();msg('Publié.');ED.exitFull();view('list');scrollTo(0,0)}return}if(await send(false))ED.exitFull()};
$('#draft').onclick=()=>{if(!DU.on())send(true)};

// Ctrl+S (ou Cmd+S) : enregistre le brouillon, sans jamais retirer ni publier un texte
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='s'||!PW||$('#app').hidden||$('#v-new').hidden)return;
 e.preventDefault();if(document.querySelector('.dlg'))return;
 if(DU.on()){GD.flush();msg('Copie de secours faite sur cet appareil. Pour mettre en ligne, utilisez « '+$('#pub').textContent+' ».')}
 else send(true)});

// Copie de secours : remettre le formulaire dans l'état retrouvé
async function restore(s){
 reset();let duo=s.duo;
 if(duo&&s.tid){
  if(lcur.some(x=>x.id===s.tid)){DU.start(s.tid);if(s.pid)await DU.editPart(s.pid)}else duo=false}
 else if(duo){$('#duo').checked=true;DU.toggle()}
 if(!duo){
  $('#cat').value=s.cat;$('#cat').onchange();if(s.cat==='grivois'&&LP)$('#pw').value=LP;
  editId=s.id;base=s.base;home=s.home;
  if(editId){$('#duorow').hidden=true;$('#ftitle').textContent='Modifier un texte';
   const t=(s.cat==='grivois'?lcur:cur).find(x=>x.id===editId);$('#pub').textContent='Publier';bar(t)}}
 $('#title').value=s.title;$('#date').value=s.date;ED.set(s.html);ED.setLH(s.lh);
 if(!duo&&s.catg&&s.catg!=='__new'){const c=$('#catg');if(![...c.options].some(x=>x.value===s.catg))c.add(new Option('Rubrique d’origine',s.catg));c.value=s.catg}
 upd();view('new');msg('Texte retrouvé. Pensez à l’enregistrer.')}

// Mes textes (site principal)
const nDraft=()=>textsOf(cur).filter(t=>t.draft||t.rev).length+textsOf(lcur).filter(t=>(t.draft||t.rev)&&ownerOf(t)!=='invite').length;
async function refresh(strict){
 try{const{list,size}=await load();cur=list;pie(list,size);
  renderMain(list);
 }catch(e){if(strict)throw e;msg(bad(e))}}
$('#list').onclick=ev=>treeAction(ev,'main');

function renderMain(list){const m=t=>(t.date||'')+(t.draft?' · <span class="badge">brouillon</span>':t.rev?' · <span class="badge">✎ version en préparation</span>':'')+meta(t);
 const tx=textsOf(list).filter(t=>t.category!=='grivois');
 let h='<h2 class="rh">Mots après maux</h2><p style="margin:.2rem 0 .8rem"><button class="ghost" data-a="cnew" data-sec="main">+ Nouvelle rubrique</button></p>'+treeHtml({texts:tx,cats:catsOf(list,'main'),meta:m,scope:'main',restTitle:TIROIR});
 $('#list').innerHTML=h;fillCats();draftBadge(nDraft())}

// Recherche dans mes textes (titres et contenu, sans tenir compte des accents)
const fold=s=>[...String(s).normalize('NFC')].map(c=>c.normalize('NFD')[0].toLowerCase()).join('').replace(/’/g,"'");
function search(){
 const q=fold($('#sq').value.trim()),r=$('#sres');$('#v-list').classList.toggle('searching',!!q);
 if(!q){r.innerHTML='';return}
 const all=[...textsOf(cur).filter(t=>t.category!=='grivois').map(t=>({t,s:'main'})),...textsOf(lcur).filter(t=>ownerOf(t)!=='invite'&&!isDuo(t)).map(t=>({t,s:'lieu'}))];
 const hit=[];
 for(const{t,s}of all){const v=t.rev||t,body=String(v.body||''),i=fold(body).indexOf(q);if(i<0&&!fold(v.title).includes(q))continue;
  const a=Math.max(0,i-60),ex=i<0?'':(a?'…':'')+esc(body.slice(a,i))+'<mark>'+esc(body.slice(i,i+q.length))+'</mark>'+esc(body.slice(i+q.length,i+q.length+60))+'…';
  hit.push(`<div class="item"><b>${esc(v.title)}</b><span>${s==='lieu'?'Le lieu sûr':'Mots après maux'}${t.draft?' · brouillon':t.rev?' · version en préparation':''}</span>${ex?`<p class="ex">${ex}</p>`:''}<button type="button" class="ghost" data-a="edit" data-id="${t.id}" data-store="${s}">Ouvrir</button></div>`)}
 r.innerHTML=(hit.length?`<p class="cnt">${hit.length} texte${hit.length>1?'s':''}</p>`+hit.join(''):'<p class="empty">Aucun résultat.</p>')+(LP?'':'<p class="cnt">Le lieu sûr n’est pas inclus : affichez d’abord ses textes.</p>')}
$('#sq').oninput=search;
$('#sres').onclick=async ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const q=fold($('#sq').value.trim());
 await treeAction(ev,b.dataset.store);if(editId===b.dataset.id&&!$('#v-new').hidden)show(q)};
// sélectionne le mot cherché dans le texte ouvert
function show(q){const w=document.createTreeWalker(ED.el,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const i=fold(n.nodeValue).indexOf(q);if(i<0)continue;
  const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+q.length);const s=getSelection();s.removeAllRanges();s.addRange(r);
  try{n.parentElement.scrollIntoView({block:'center'})}catch{}return}}

// Catégories : liste déroulante du formulaire
function fillCats(){const s=$('#catg');if(!s)return;const L=$('#cat').value==='grivois',keep=s.value;
 const src=L?catsOf(lcur,'grivois','moi'):catsOf(cur,'main');
 $('label[for=catg]').textContent='Rubrique';
 s.innerHTML='<option value="">Le tiroir pas rangé</option>'+src.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')+'<option value="__new">+ Nouvelle rubrique…</option>';
 s.value=[...s.options].some(o=>o.value===keep)?keep:''}
$('#catg').onchange=async()=>{const s=$('#catg');if(s.value!=='__new')return;
 const lieuS=$('#cat').value==='grivois',sec=lieuS?'grivois':'main',pw=lieuS?($('#pw').value||LP):PW;
 const name=prompt('Nom de la nouvelle rubrique :');if(!name||!name.trim()){s.value='';return}
 if(lieuS&&(!pw||pw.length<10)){s.value='';return msg('Saisissez d’abord le mot de passe du lieu sûr (10 caractères minimum).')}
 try{const store=lieuS?'lieu':'main',{list,sha}=await load(store,pw),c=addCat(list,sec,name);await save(list,sha,'Mise a jour',store,pw);
  if(lieuS){LP=pw;lcur=list;renderLieu()}else{cur=list;await refresh()}
  fillCats();s.value=c.id}catch(e){s.value='';msg(bad(e))}};
$('#pw').onchange=async()=>{const p=$('#pw').value;if(p.length<10||$('#cat').value!=='grivois')return;try{const{list}=await load('lieu',p);LP=p;lcur=list;fillCats()}catch{}};

// Actions de la consultation (textes et catégories), pour le site principal ('main') et le lieu sûr ('lieu')
async function treeAction(ev,store){
 const b=ev.target.closest('[data-a]');if(!b||b.disabled)return;
 const a=b.dataset.a,id=b.dataset.id,L=store==='lieu',pw=L?LP:PW,src=()=>L?lcur:cur;
 const sec=L?'grivois':'main',after=async list=>{if(L){lcur=list;renderLieu()}else await refresh()};
  if(a==='dcont'){if(!await GD.abandon())return;await DU.act(a,id);GD.mark();return}
  if(a==='ddel'){await DU.act(a,id);return}
  if(b.dataset.by==='invite')return;
  {const tg=id&&src().find(x=>x.id===id);if(tg&&ownerOf(tg)==='invite')return}
  if(a==='tedit'){editTitleInline(b,async v=>{try{const{list,sha}=await load(store,pw),t=list.find(x=>x.id===id&&!isCat(x));if(!t)return msg('Texte introuvable.');
    const same=editId===id&&empreinte(t)===base&&!t.rev;if(t.rev&&t.rev.title===t.title)t.rev={...t.rev,title:v};t.title=v;await save(list,sha,'Mise a jour',store,pw);
    if(same){const d=GD.dirty();$('#title').value=v;base=empreinte(t);if(!d)GD.mark()}msg('Titre modifié.');await after(list)}catch(e){msg(bad(e));await after(src())}});return}
  try{
  if(a==='edit'){if(!await GD.abandon())return;
   // on ouvre toujours la dernière version enregistrée
   const{list}=await load(store,pw);if(L)lcur=list;else cur=list;
   const t=list.find(x=>x.id===id&&!isCat(x));if(!t)return msg('Texte introuvable.');
   editId=t.id;base=empreinte(t);home=L?'grivois':'main';DU.reset();$('#duorow').hidden=true;$('#cat').value=L?'grivois':'main';$('#cat').onchange();$('#date').value=t.date||today();
   if(L)$('#pw').value=LP;
   $('#pub').textContent='Publier';msg('Modification en cours.');$('#ftitle').textContent='Modifier un texte';fill(t);view('new');scrollTo(0,0);return}
  let text=null,name=null,dest=null;
  if(a==='del'){const t0=src().find(x=>x.id===id);if(!await confirmBox('Supprimer définitivement « '+(t0?t0.title:'ce texte')+' » ?','Supprimer'))return;text='Texte supprimé.'}
   else if(a==='trub'){const t0=src().find(x=>x.id===id);if(!t0)return;
    dest=await askRub({text:'Où placer « '+t0.title+' » ?',ok:'Déplacer',others:catsOf(src(),sec,'moi').filter(c=>c.id!==t0.cat),none:!!t0.cat,pref:'cat'});if(!dest)return;text='Texte déplacé.'}
  else if(a==='cnew'){name=prompt('Nom de la nouvelle rubrique :');if(!name||!name.trim())return;text='Rubrique créée.'}
  else if(a==='cren'){const c=src().find(x=>x.id===id);name=prompt('Nouveau nom de la rubrique :',c?c.name:'');if(!name||!name.trim())return;text='Rubrique renommée.'}
  else if(a==='cdel'){const c=src().find(x=>x.id===id);
    const n=textsOf(src()).filter(t=>t.cat===id).length;
    if(n){dest=await chooseDest(c?c.name:'',n,catsOf(src(),sec,'moi').filter(x=>x.id!==id));if(!dest)return}
    else if(!confirm(`Supprimer la rubrique « ${c?c.name:''} » ?`))return;
    text='Rubrique supprimée.'}
const{list,sha}=await load(store,pw);let nl=list;
  if(a==='del')nl=list.filter(x=>x.id!==id);
  else if(a==='cnew')addCat(list,b.dataset.sec,name,b.dataset.by);
  else if(a==='cren')renameCat(list,id,name);
  else if(a==='cdel'){if(dest)moveTexts(list,id,dest,sec);removeCat(list,id)}
   else if(a==='trub'){const i=list.findIndex(x=>x.id===id&&!isCat(x));if(i<0)return msg('Texte introuvable.');
    const tg=dest.mode==='new'?addCat(list,sec,dest.name):dest.mode==='cat'?list.find(x=>x.id===dest.id&&isCat(x)):null;
    const e={...list[i]};if(tg)e.cat=tg.id;else delete e.cat;if(e.rev){e.rev={...e.rev};delete e.rev.catg}placeText(list,e);list[i]=e;openAt(L?'lieu-moi':'main',tg?tg.id:null)}
  else if(a==='cup'||a==='cdown')moveCat(list,id,a==='cup'?-1:1);
  else if(a==='tup'||a==='tdown')moveText(list,id,a==='tup'?-1:1);
  await save(nl,sha,'Mise a jour',store,pw);if(text)msg(text);await after(nl);
 }catch(e){msg(bad(e))}}

// Le lieu sûr (fichier séparé, son propre mot de passe)
function renderLieu(){if(LP&&PW&&lpSaved!==LP){lpSaved=LP;saveLP();syncAcces()}
 const vis=textsOf(lcur).filter(t=>!(ownerOf(t)==='invite'&&t.draft)),m=t=>(t.date||'')+(t.draft?' · <span class="badge">brouillon</span>':t.rev?' · <span class="badge">✎ version en préparation</span>':'')+meta(t);
 $('#llist').innerHTML='<h2 class="rh">Mes textes</h2><p style="margin:.2rem 0 .8rem"><button class="ghost" data-a="cnew" data-sec="grivois" data-by="moi">+ Nouvelle rubrique</button></p>'
  +treeHtml({texts:vis.filter(t=>ownerOf(t)!=='invite'&&!isDuo(t)),cats:catsOf(lcur,'grivois','moi'),meta:m,scope:'lieu-moi',restTitle:TIROIR})
  +(vis.some(isDuo)?'<h2 class="rh">À quatre mains</h2>'+duoHtml({texts:vis,who:'moi'}):'')
  +'<h2 class="rh">Textes de l’invité (lecture seule)</h2>'
  +treeHtml({texts:vis.filter(t=>ownerOf(t)==='invite'),cats:catsOf(lcur,'grivois','invite'),meta:m,scope:'lieu-invite',restTitle:TIROIR,readonly:true});fillCats();draftBadge(nDraft())}
$('#lieuOpen').onclick=async()=>{const p=LP||prompt('Mot de passe du lieu sûr :');if(!p)return;
 try{const{list}=await load('lieu',p);LP=p;lcur=list;renderLieu()}catch(e){msg(bad(e))}};
$('#llist').onclick=ev=>treeAction(ev,'lieu');
// Camembert de mémoire (site principal) et sauvegarde
const LIMIT=1000000,COL={main:'var(--accent)'};
function pie(list,size){
 const by={main:0};let P=0;
 list.forEach(t=>{const b=JSON.stringify(t).length;by.main+=b;P+=b});
 let acc=0;const st=[],sh={};
 for(const k in by){sh[k]=P?size*by[k]/P:0;st.push(`${COL[k]} ${acc/LIMIT*100}% ${(acc+sh[k])/LIMIT*100}%`);acc+=sh[k]}
 st.push(`var(--line) ${Math.min(acc/LIMIT*100,100)}% 100%`);
 $('#pie').style.background=`conic-gradient(${st.join(',')})`;
 const ko=n=>fr(Math.round(n/1024))+' Ko';
 $('#leg').innerHTML=`<b>${ko(size)} utilisés sur ${ko(LIMIT)} (${Math.round(size/LIMIT*100)} %)</b><br>`
  +Object.keys(by).map(k=>`<i style="background:${COL[k]}"></i>${CATN[k]} : ${ko(sh[k])}`).join('<br>')
  +`<br><i style="background:var(--line)"></i>Espace libre : ${ko(Math.max(LIMIT-size,0))}`
  +(size>LIMIT*.7?'<br>⚠ Bientôt plein : il faudra passer à un fichier par texte.':'')}
$('#bk').onclick=ev=>{const b=ev.target.closest('button');if(b)exportCat(b.dataset.x)};
async function exportCat(x){
 const rn=t=>(catsOf(cur,'main').find(c=>c.id===t.cat)||{name:TIROIR}).name;
 let items=(x==='grivois'?[]:textsOf(cur).filter(t=>t.category!=='grivois')).map(t=>({...t,rub:rn(t)}));
 if(x==='grivois'||x==='all'){const p=prompt('Mot de passe du lieu sûr (laisser vide pour ignorer le lieu sûr) :');
  if(p){try{const L=await load('lieu',p);items=items.concat(L.list.filter(t=>!isCat(t)).map(t=>({...t,category:'grivois',body:isDuo(t)?t.parts.map(p=>(p.by==='moi'?'[Moi] ':'[Invité] ')+p.body).join('\n\n'):t.body})))}catch(e){return msg(bad(e))}}}
 items.sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 if(!items.length)return msg('Rien à exporter.');
 const out=items.map(t=>`${t.category==='grivois'?CATN.grivois:(t.rub||CATN.main)} — ${t.title}\n${t.date||''}\n\n${t.body}`);
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([out.join('\n\n\n'+'='.repeat(40)+'\n\n\n')],{type:'text/plain;charset=utf-8'}));
 a.download=`sauvegarde-${x}-${today()}.txt`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 msg(`${out.length} texte(s) exporté(s). Ce fichier n’est pas chiffré : rangez-le en lieu sûr.`)}

// Supprimer : texte en cours de modification -> suppression définitive ; nouveau texte -> vide le formulaire
async function delOrClear(){
 if(DU.on()&&DU.pid()){await DU.delPart(DU.pid());return}
 const L=$('#cat').value==='grivois';
 if(editId){
  const t=(L?lcur:cur).find(x=>x.id===editId),pw=L?($('#pw').value||LP):PW;
  if(L&&(!pw||pw.length<10))return msg('Saisissez le mot de passe du lieu sûr (10 caractères minimum).');
  if(!await confirmBox('Supprimer définitivement « '+(t?t.title:'ce texte')+' » ?','Supprimer'))return;
  try{const store=L?'lieu':'main',{list,sha}=await load(store,pw),nl=list.filter(x=>x.id!==editId);await save(nl,sha,'Mise a jour',store,pw);
   if(L){lcur=nl;renderLieu()}else await refresh();
   reset();msg('Texte supprimé.');ED.exitFull();view('list');scrollTo(0,0)}catch(e){msg(bad(e))}
 }else{
  if((ED.text()||$('#title').value.trim())&&!await confirmBox('Vider le formulaire ? Le texte saisi sera perdu.','Vider le formulaire'))return;
  reset();msg('Formulaire vidé.');ED.exitFull()}}

// Écriture à deux voix (logique commune dans duo.js)
let pc='main';
const lp=()=>$('#pw').value||LP||'';
const DU=makeDuo({who:'moi',ED,get:()=>lcur,bad,msg,upd,today,
 reset:()=>reset(),view:v=>view(v),date:()=>$('#date').value||today(),
 async ld(){const p=lp();if(p.length<10)throw new Error('Mot de passe du lieu sûr : 10 caractères minimum.');return load('lieu',p)},
 async sv(list,sha){await save(list,sha,'Mise a jour','lieu',lp())},
 done(list){LP=lp()||LP;lcur=list;renderLieu()},
 page:S=>{const c=$('#cat');
  if(S.on){if(!c.disabled)pc=c.value;c.value='grivois';c.disabled=true}else if(c.disabled){c.disabled=false;c.value=pc}
  c.onchange();
  if(S.on&&S.tid&&LP)$('#pwrow').hidden=true;
  $('#rowpd').hidden=!!S.tid},
 guard:()=>GD.abandon(),loaded:()=>GD.mark()});
$('#duo').onchange=()=>DU.toggle();

// Session : verrouillage après 5 minutes d'inactivité, bouton Verrouiller (le texte en cours est conservé), mots de passe transmis aux pages ouvertes d'ici (voir session.js)
let lpSaved=null;
const SE=makeSession({
 isOn:()=>!!PW&&!$('#app').hidden,
 creds:()=>({sp:PW,lp:LP,cp:CP}),
 async onLP(pw){if(LP||!PW||pw.length<10)return;try{const r=await load('lieu',pw);if(!r.sha)return;LP=pw;lcur=r.list;renderLieu()}catch{}},
 beforeLock:()=>{GD.flush();ED.exitFull();try{CALED.exitFull()}catch{}},
 clear:()=>{PW=null;TOK='';LP=null;lpSaved=null;CP=null},
 async restore(p){const t=(await unlock(S.tok,p)).t;TOK=t;PW=p;if(S.lp){try{LP=(await unlock(S.lp,p)).l}catch{}}if(S.cp){try{CP=(await unlock(S.cp,p)).c}catch{}}}});
SE.wireLinks('.menu a.mbtn,#calprev');
$('#lock button').onclick=()=>SE.lock();
// Le mot de passe du lieu est mémorisé sur cet appareil, chiffré par le mot de passe du site (comme le jeton)
async function saveLP(){try{const e=await lock({l:LP},PW);S.lp=e;const c=JSON.parse(localStorage.getItem('cfg')||'{}');c.lp=e;localStorage.setItem('cfg',JSON.stringify(c))}catch{}}
async function autoLieu(){try{const{list}=await load('lieu',LP);lcur=list;renderLieu()}catch{LP=null}}
// Fichier acces.json (dépôt du lieu) : le mot de passe du site, chiffré par le mot de passe du lieu, pour que l'invité ouvre aussi le site sans le retaper
async function syncAcces(){try{if(!PW||!LP||!TOK)return;const c=cfg(),u=`https://api.github.com/repos/${c.o}/${c.r2}/contents/acces.json`;
 const r=await fetch(u+'?ref='+c.b+'&_='+Date.now(),{headers:hd(c)});let sha=null;
 if(r.ok){const j=await r.json();sha=j.sha;try{const o=JSON.parse(new TextDecoder().decode(fromB64(j.content.replace(/\n/g,''))));if((await unlock(o.enc,LP)).sp===PW)return}catch{}}
 else if(r.status!==404)return;
 const b={message:'Acces',branch:c.b,content:toB64(new TextEncoder().encode(JSON.stringify({v:2,enc:await lock({sp:PW},LP)})))};if(sha)b.sha=sha;
 await fetch(u,{method:'PUT',headers:hd(c),body:JSON.stringify(b)})}catch{}}

// Statistiques d'écriture : les miennes (site principal + mes textes du lieu + mes passages à quatre mains)
function renderStats(){
 const mc=catsOf(cur,'main'),lt=textsOf(lcur);
 const entries=[...textsOf(cur).filter(t=>t.category!=='grivois').map(t=>({t,rub:(mc.find(c=>c.id===t.cat)||{}).name||TIROIR})),
  ...lt.filter(t=>ownerOf(t)!=='invite'&&!isDuo(t)).map(t=>({t,rub:'Le lieu sûr'})),
  ...lt.filter(isDuo).map(t=>({t,rub:'À quatre mains'}))];
 statsRender({box:$('#statsbox'),entries,who:'moi',note:LP?'':'Le lieu sûr n’est pas encore pris en compte : ouvrez-le une fois (page « Consultation des textes », bouton « Afficher les textes du lieu sûr »).'})}

// Minuteur tomate et suivi de la session d'écriture (voir pomo.js)
const PO=makePomo({ED,key:'pomo',msg});

// Garde-fou : copie de secours et alertes (voir garde.js)
const GD=makeGarde({ED,pw:()=>PW,snap,fail:msg});
GD.mark();

// Arrivée depuis la page d'accueil : le mot de passe est lu une seule fois, effacé, puis la connexion se fait toute seule
addEventListener('DOMContentLoaded',()=>{let v=null;
 try{v=JSON.parse(sessionStorage.getItem('passe'));sessionStorage.removeItem('passe')}catch{}
 if(v&&v.r==='moi'&&Date.now()-v.t<30000){$('#gpw').value=v.p;$('#unlock').click()}});
