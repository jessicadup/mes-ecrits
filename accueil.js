// Page d'accueil des pages d'écriture : reconnaît le mot de passe, demande la clé d'accès à la première connexion, puis ouvre la bonne page.
const $=s=>document.querySelector(s);
const host=location.hostname.endsWith('github.io')?location.hostname.split('.')[0]:'';
const PAGE={moi:'admin.html',invite:'lieu.html'},STORE={moi:'cfg',invite:'cfgL'};
let role=null; // connu seulement quand la clé d'accès est demandée
const msg=t=>{$('#msg').textContent=t};
const lire=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch{return{}}};
// réglages de l'appareil, sinon les mêmes valeurs par défaut que les pages d'écriture
function reglages(r){const S=lire(STORE[r]);let g=location.pathname.split('/')[1];if(!g||g.endsWith('.html'))g=host?host+'.github.io':'';
 return{S,o:S.owner||CFG.owner||host,r:S.repo||g,r2:S.repo2||CFG.lieu,b:S.branch||CFG.branch}}

// le mot de passe est passé à la page suivante dans cet onglet ; elle l'efface dès son arrivée
function ouvrir(r,p){
 sessionStorage.setItem('passe',JSON.stringify({r,p,t:Date.now()}));
 $('#mdp').value='';$('#cle').value='';location.assign(PAGE[r])}

// appareil déjà configuré : le mot de passe déchiffre la clé enregistrée
async function connu(p){for(const r of['moi','invite']){const{S}=reglages(r);if(S.tok){try{await unlock(S.tok,p);return r}catch{}}}return null}

// appareil nouveau : le mot de passe doit ouvrir les textes du site (le mien) ou ceux du lieu (invité)
async function reconnaitre(p){
 const m=reglages('moi'),l=reglages('invite');let lus=0;
 for(const[r,url]of[['moi','content/texts.json?_='+Date.now()],['invite',`https://raw.githubusercontent.com/${l.o||m.o}/${l.r2}/${l.b}/lieu.json?_=${Date.now()}`]]){
  try{const x=await fetch(url);if(!x.ok)continue;const o=await x.json();lus++;await unlock(o.enc,p);return r}catch{}}
 if(!lus)throw new Error('Connexion impossible pour le moment. Réessayez dans un instant.');
 return null}

async function enregistrer(r,p,t){
 const c=reglages(r),f=r==='moi'?`repos/${c.o}/${c.r}/contents/content/texts.json`:`repos/${c.o}/${c.r2}/contents/lieu.json`;
 const x=await fetch(`https://api.github.com/${f}?ref=${c.b}&_=${Date.now()}`,{headers:{Authorization:'Bearer '+t,Accept:'application/vnd.github+json'}});
 if(!x.ok)throw new Error('Cette clé d’accès n’est pas acceptée. Vérifiez-la.');
 const tok=await lock({t},p),base=r==='moi'?{owner:c.o,repo:c.r,repo2:c.r2,branch:c.b}:{owner:c.o,repo2:c.r2};
 localStorage.setItem(STORE[r],JSON.stringify({...c.S,...base,tok}))}

$('#ecrire').onclick=()=>{$('#form').hidden=false;$('#ecrire').setAttribute('aria-expanded','true');$('#mdp').focus()};
$('#voir').onchange=e=>['mdp','cle'].forEach(k=>{$('#'+k).type=e.target.checked?'text':'password'});
$('#mdp').oninput=()=>{role=null;$('#premier').hidden=true;msg('')};
$('#form').onsubmit=async e=>{e.preventDefault();
 const p=$('#mdp').value;
 if(p.length<10)return msg('Mot de passe : 10 caractères minimum.');
 if($('#ok').disabled)return;$('#ok').disabled=true;msg('Vérification…');
 try{
  if(role){const t=$('#cle').value.trim();if(!t){msg('Collez votre clé d’accès.');return}
   await enregistrer(role,p,t);ouvrir(role,p);return}
  const deja=await connu(p);if(deja){ouvrir(deja,p);return}
  role=await reconnaitre(p);
  if(!role){msg('Mot de passe incorrect.');return}
  $('#premier').hidden=false;msg('');$('#cle').focus()
 }catch(err){msg(err.message)}
 finally{$('#ok').disabled=false}};
// rien ne reste d'une visite précédente (bouton « retour » compris)
sessionStorage.removeItem('passe');
addEventListener('pageshow',e=>{if(e.persisted){role=null;$('#mdp').value='';$('#cle').value='';$('#premier').hidden=true;msg('')}});
