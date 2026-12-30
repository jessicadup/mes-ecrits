// Garde-fou de la page admin : copie de secours chiffrée sur l'appareil, alerte avant tout écrasement, choix en cas de conflit entre deux appareils.
// Utilise lock / unlock (crypto.js). À charger avant admin.js.
function choix(text,opts){return new Promise(res=>{
 const d=document.createElement('div');d.className='dlg';
 d.innerHTML='<div role="dialog" aria-modal="true"><p class="t"></p><p class="row" style="flex-wrap:wrap"></p></div>';
 d.querySelector('.t').textContent=text;const p=d.querySelector('.row');
 opts.forEach(([v,l],i)=>{const b=document.createElement('button');b.type='button';b.textContent=l;if(i)b.className='ghost';b.onclick=()=>{d.remove();res(v)};p.appendChild(b)});
 (document.fullscreenElement||document.webkitFullscreenElement||document.body).appendChild(d);p.lastChild.focus()})}

// empreinte d'un texte enregistré : sert à savoir s'il a changé depuis qu'on l'a ouvert
const empreinte=t=>t?JSON.stringify([t.title,t.html||t.body,t.date||'',!!t.draft,t.lh||''].concat(t.rev?[t.rev]:[])):'';

// o:{ED, pw:()=>mot de passe, snap:()=>état du formulaire, fail:message}
function makeGarde(o){
 const KEY='secours';let clean='',last='',gen=0,hold=true;
 const sigOf=s=>JSON.stringify([s.title,s.html,s.lh,s.date,s.cat,s.catg]);
 const sig=()=>sigOf(o.snap());
 const dirty=()=>sig()!==clean&&!!(o.snap().title.trim()||o.ED.text());
 const drop=()=>{gen++;last='';if(!hold)try{localStorage.removeItem(KEY)}catch{}};
 async function flush(){
  const pw=o.pw();if(!pw||hold||!dirty())return;
  const s=o.snap(),k=sigOf(s);if(k===last)return;const g=gen;
  try{const e=await lock({...s,t:Date.now()},pw);if(g!==gen)return;localStorage.setItem(KEY,JSON.stringify(e));last=k}
  catch{o.fail('La copie de secours n’a pas pu être faite sur cet appareil : enregistrez votre texte.')}}
 setInterval(flush,3000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}});
 // à la connexion : proposer la copie retrouvée
 async function offer(restore){
  let s=null;try{const e=JSON.parse(localStorage.getItem(KEY)||'null');if(e)s=await unlock(e,o.pw())}catch{}
  if(!s){hold=false;return}
  const d=new Date(s.t),quand=d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  const r=await choix('Un texte non enregistré a été retrouvé : « '+(s.title.trim()||'Sans titre')+' » ('+quand+').',[['oui','Le reprendre'],['non','Supprimer cette copie']]);
  hold=false;
  if(r!=='oui'){drop();return}
  await restore(s);clean='';last='';await flush()}
 return{sig,dirty,flush,offer,
  // le formulaire correspond à ce qui est enregistré (ou a été volontairement vidé)
  mark:s=>{clean=s==null?sig():s;drop()},
  abandon:async()=>!dirty()||await choix('Votre texte en cours n’est pas enregistré. L’abandonner ?',[['oui','Abandonner'],['non','Le garder']])==='oui'}
}
