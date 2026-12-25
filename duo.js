// Un foyer, plusieurs téléphones : ce qui est commun (plats, courses, budget, prix, plans d'entraînement) passe par le fichier commun.json du dépôt privé.
// Chaque morceau porte l'heure de son dernier changement. Le plus récent l'emporte, morceau par morceau : deux personnes peuvent modifier la même liste en même temps.
const CCM='maree-commun',FCM='commun.json',GID=/^[\w-]{1,40}$/;
let COM={m:{}};
const duo=()=>!!D.moi,duoLie=()=>duo()&&!!D.gh.depot&&!!D.gh.jeton;
// Même valeur, même texte, quel que soit l'ordre des champs.
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>[k,x[k]])):x);
const gens=()=>Object.keys(COM.m).filter(k=>k.startsWith('g/')&&COM.m[k][0]).map(k=>({id:k.slice(2),...COM.m[k][0]})).sort((a,b)=>a.nom.localeCompare(b.nom,'fr'));
const nomDe=id=>id===(D.moi||'moi')?txt(obj(D.profil).nom)||'Toi':(lst(D.foyer).find(x=>x.id===id)||{}).nom||'';
const VIEUXD=()=>plus(lundi(auj()),-14);
// Une date passée depuis longtemps n'intéresse plus personne : elle sort du fichier.
const perimee=k=>{const m=/^[pcw]\/(?:[\w-]+\/)?(\d{4}-\d\d-\d\d)/.exec(k);return!!m&&m[1]<(k[0]==='w'?plus(auj(),-400):VIEUXD())};
const SEMC=['mag','budget','repas','envies','texte','courses'];
const fichePers=p=>({nom:txt(p.nom).trim(),base:p.base||'',age:p.age??null,taille:p.taille??null,poids:p.poids??null,but:p.but||'forme',sport:p.sport||'',evite:lst(p.evite),...(foReserve(p)?{chiffres:false}:{})});

/* ---------- Découper et recoller ---------- */
function aPlat(){
 const o={},g=D.moi,qui=x=>x==='moi'?g:x;
 if(D.profil)o['g/'+g]=fichePers(foMoi());for(const p of lst(D.foyer))o['g/'+p.id]=fichePers(p);
 for(const d in D.plan)for(const k in obj(D.plan[d]))if(D.plan[d][k])o[`p/${d}/${k}`]=D.plan[d][k];
 for(const k in D.courses)o['c/'+k]=D.courses[k];
 const a=achats();for(const k in a.maison)o['a/maison/'+k]=a.maison[k];for(const x of a.plus)o['a/plus/'+x.id]=x;for(const k in a.frigo)o['f/frigo/'+k]=a.frigo[k];
 for(const m in obj(D.prix))for(const k in obj(D.prix[m]))o[`x/${m}/${k}`]=D.prix[m][k];
 for(const k of SEMC)if(obj(D.semaine)[k]!=null)o['s/'+k]=D.semaine[k];
 for(const r of lst(D.recettes))o['r/'+r.id]=r;
 if(obj(D.couverts).l)o['t/couverts']=D.couverts;
 // De la pilule ou du cycle, seul ce qui change les repas est partagé. Les comprimés cochés et les saignements restent sur le téléphone.
 const y=D.rythme;if(y)o['y/suivi']={qui:qui(y.qui||'moi'),mode:y.mode,type:y.type,debut:y.debut||null,adapte:y.adapte!==false,...(y.mode==='cycle'?{cycles:D.cycles.slice(-6)}:{})};
 const e=entr();for(const p in e.s)for(const k in e.s[p])o[`m/${qui(p)}/${k}`]=e.s[p][k];for(const p in e.w)for(const d in e.w[p])o[`w/${qui(p)}/${d}`]=e.w[p][d];
 for(const k in o)if(perimee(k))delete o[k];return o}
function recoller(cles){
 const g=D.moi,poser=(o,k,v)=>{if(v==null)delete o[k];else o[k]=v},E=entr();D.semaine={...obj(D.semaine)};D.prix={...obj(D.prix)};const a=achats(),A2={maison:{...a.maison},plus:a.plus.slice(),frigo:{...a.frigo}};
 for(const c of cles){const v=COM.m[c][0],i=c.indexOf('/'),t=c.slice(0,i),r=c.slice(i+1),j=r.indexOf('/'),x=r.slice(0,j),z=r.slice(j+1);
  if(t==='g'){if(r===g){if(v&&D.profil){const{but,chiffres,...q}=v;D.profil={...D.profil,...q,butR:but,sport:v.sport||null}}}
   else if(GID.test(r)){const l=lst(D.foyer).filter(p=>p.id!==r);D.foyer=v?lst(D.foyer).some(p=>p.id===r)?D.foyer.map(p=>p.id===r?{...v,id:r}:p):[...l,{...v,id:r}]:l}}
  else if(t==='p'){D.plan[x]={...obj(D.plan[x])};poser(D.plan[x],z,v)}
  else if(t==='c')poser(D.courses,r,v);
  else if(t==='f'&&x==='frigo')poser(A2.frigo,z,v);
  else if(t==='a'&&x==='maison')poser(A2.maison,z,v);
  else if(t==='a'){const k=A2.plus.findIndex(y=>y.id===z);if(v==null){if(k>=0)A2.plus.splice(k,1)}else if(k>=0)A2.plus[k]=v;else A2.plus.push(v)}
  else if(t==='x'){D.prix[x]={...obj(D.prix[x])};poser(D.prix[x],z,v)}
  else if(t==='s'&&SEMC.includes(r))poser(D.semaine,r,v);
  else if(t==='r'){const k=D.recettes.findIndex(y=>y.id===r),n=v&&okRecette(v);if(!n){if(k>=0)D.recettes.splice(k,1)}else if(k>=0)D.recettes[k]=n;else D.recettes.push(n)}
  else if(t==='t')D.couverts=v||{l:'',n:{}};
  else if(t==='y'){if(!v){D.rythme=null}else{const q=v.qui===g?'moi':v.qui,av=obj(D.rythme),meme=(av.qui||'moi')===q,{cycles,...y}=v;D.rythme={...y,qui:q,pris:meme?lst(av.pris):[],saign:meme?lst(av.saign):[]};if(cycles&&(q!=='moi'||!D.cycles.length))D.cycles=lst(cycles).filter(estDate)}}
  else if(t==='m'||t==='w'){const b=t==='m'?E.s:E.w,p=x===g?'moi':x;b[p]={...obj(b[p])};poser(b[p],z,v)}}
 D.achats=A2;D.entr=E;D=okD(D);refaireC()}

/* ---------- Dater les changements ---------- */
const heureC=()=>COM.t=Math.max(Date.now(),(COM.t||0)+1);
// Appelé à chaque enregistrement : tout ce qui diffère de la dernière version connue est daté de maintenant.
function noterC(){if(!duo())return false;const o=aPlat();let t=0;
 for(const k in o){const l=COM.m[k];if(!l||canon(l[0])!==canon(o[k])){t||=heureC();COM.m[k]=[JSON.parse(JSON.stringify(o[k])),t]}}
 for(const k in COM.m)if(perimee(k))delete COM.m[k];else if(!(k in o)&&COM.m[k][0]!=null&&(k[0]!=='f'||k.startsWith('f/frigo/'))){t||=heureC();COM.m[k]=[null,t]}
 if(t)garderC();return!!t}
const garderC=()=>{try{localStorage.setItem(CCM,JSON.stringify(COM))}catch(e){}};
function lireC(t){const o={m:{}};let j;try{j=JSON.parse(t)}catch(e){return null}if(!j||typeof j!=='object'||!j.m||typeof j.m!=='object')return null;
 for(const[k,v]of Object.entries(j.m))if(/^[a-z]\/./.test(k)&&!/__proto__|constructor|prototype/.test(k)&&Array.isArray(v)&&Number.isFinite(v[1])&&!perimee(k))o.m[k]=[v[0]??null,Math.min(v[1],Date.now()+864e5)];o.t=Math.max(0,...Object.values(o.m).map(x=>x[1]));return o}
// Garde le plus récent de chaque morceau et rend ceux qui viennent d'ailleurs.
function fondreC(R){const l=[];for(const k in R.m){const a=COM.m[k],b=R.m[k];if(!a||b[1]>a[1]||b[1]===a[1]&&canon(b[0])>canon(a[0])){if(!a||canon(a[0])!==canon(b[0]))l.push(k);COM.m[k]=b}}COM.t=Math.max(COM.t||0,R.t);return l}

/* ---------- Échanger avec le dépôt ---------- */
let duoOcc=false,duoRe=false,duoT=0,duoErr='',duoVu=0;
async function lireCommun(){const r=await gh(FCM);if(r.status===404)return{R:{m:{},t:0}};if(!r.ok)throw new Err('GitHub a répondu '+r.status+'.');const j=await r.json(),R=lireC(deb64(txt(j.content)));if(!R)throw new Err('Le fichier commun est illisible, je n\'y touche pas.');return{R,sha:j.sha}}
function appliquerC(l){if(!l.length)return;recoller(l);
 // La valeur gardée est celle que l'app utilise vraiment, à la même heure : rien ne repart pour une simple mise en forme.
 const o=aPlat();for(const k of l)if(k in o)COM.m[k]=[JSON.parse(JSON.stringify(o[k])),COM.m[k][1]];garderC();save()}
async function duoSync(){
 if(!duoLie())return;if(duoOcc){duoRe=true;return}duoOcc=true;clearTimeout(duoT);const g=D.moi;let change=false;
 try{for(let n=0;n<5;n++){const{R,sha}=await lireCommun();if(D.moi!==g)return;noterC();const l=fondreC(R);if(l.length){appliquerC(l);change=true}
   if(!Object.keys(COM.m).some(k=>!R.m[k]||COM.m[k][1]>R.m[k][1])){break}
   const r=await gh(FCM,{req:{method:'PUT',headers:{...enT(),'Content-Type':'application/json'},body:JSON.stringify({message:'Foyer',content:b64(JSON.stringify({v:1,m:COM.m})),...(sha?{sha}:{})})}});
   if(r.ok)break;if(r.status!==409&&r.status!==422)throw new Err(r.status===404?'Dépôt introuvable, ou clé sans droit d\'écriture.':'GitHub a répondu '+r.status+'.');
   if(n===4)throw new Err('Le partage a échoué, il sera retenté.');await new Promise(z=>setTimeout(z,250*(n+1)+Math.random()*400))}
  duoErr='';duoVu=Date.now()}catch(e){duoErr=e instanceof Err?e.message:'Le partage a échoué, il sera retenté.';if(!(e instanceof Err))console.error(e)}
 finally{duoOcc=false}
 if(change&&calmeEcran()&&!S.brouillon&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName))render();
 if(duoRe){duoRe=false;duoVite()}else duoPlus()}
const duoVite=()=>{clearTimeout(duoT);duoT=setTimeout(duoSync,1200)};
// Écrans communs : on regarde souvent, pour voir l'autre cocher ses courses. Ailleurs, une fois par minute.
const duoPlus=()=>{clearTimeout(duoT);if(duoLie()&&!document.hidden)duoT=setTimeout(duoSync,duoErr?45000:['courses','menus','semaine','frigo'].includes(S.v)?7000:60000)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)duoSync();else if(duoLie()&&duoT)duoSync()});
addEventListener('online',()=>duoSync());

/* ---------- Choisir sa personne ---------- */
// Ce qui n'appartient qu'à une personne. Le reste est commun.
const PERSO=['jours','cycles','recu','question','favoris','attente','envois','debut','rythme','rythmeNon'];
const cleP2=g=>'maree-p-'+g;
function rejoindre(g,R){
 const neuf=!D.moi,p0=D.profil&&fichePers(foMoi()),plein=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v!=null&&v!==''&&!(Array.isArray(v)&&!v.length)));
 if(neuf){// Une personne déjà ajoutée sur ce téléphone retrouve sa fiche commune par son prénom.
  const noms=Object.fromEntries(Object.entries(R.m).filter(([k,v])=>k[0]==='g'&&v[0]).map(([k,v])=>[plat(txt(v[0].nom)),k.slice(2)]));
  D.foyer=lst(D.foyer).map(x=>{const id=noms[plat(x.nom)];if(!id||id===g||lst(D.foyer).some(y=>y.id===id))return x;if(D.rythme&&D.rythme.qui===x.id)D.rythme.qui=id;const c=R.m['g/'+id];return{...x,...plein(c&&c[0]),id}});
  // Le suivi de la pilule ou du cycle rejoint la bonne personne.
  const autres=lst(D.foyer).filter(x=>x.id!==g);D.foyer=autres}
 D.moi=g;COM={m:{},t:R.t};const fiche=obj((R.m['g/'+g]||[])[0]);
 if(!D.profil)D.profil={base:'',diag:[],evite:[],sympt:[]};
 const locaux=new Map(lst(D.foyer).map(x=>[x.id,x]));appliquerC(fondreC(R));
 const f={...fichePers({}),...plein(fiche),...plein(p0),nom:fiche.nom||(p0||{}).nom||''},{but,chiffres,...q}=f;D.profil={...D.profil,...q,butR:but,sport:f.sport||null};
 D.foyer=D.foyer.map(x=>({...plein(locaux.get(x.id)),...plein(x),id:x.id,evite:lst(x.evite).length?x.evite:lst(obj(locaux.get(x.id)).evite)}));D.debut=D.debut||auj();D=okD(D);refaireC();return save()}
function changerProfil(g){const p=gens().find(x=>x.id===g);if(!p||g===D.moi)return;
 try{localStorage.setItem(cleP2(D.moi),JSON.stringify({...Object.fromEntries(PERSO.map(k=>[k,D[k]])),profil:D.profil}))}catch(e){return toast('Stockage plein, le profil n\'a pas changé.')}
 let b={};try{b=JSON.parse(localStorage.getItem(cleP2(g)))||{}}catch(e){}
 const v=vide();for(const k of PERSO)D[k]=b[k]!==undefined?b[k]:v[k]??null;D.moi=g;D.profil={diag:[],sympt:[],...obj(b.profil),evite:[]};D.foyer=[];D.entr={s:{},w:{}};S.brouillon=null;S.quiS=null;S.pers=null;S.entrF=null;lireCoros();
 appliquerC(Object.keys(COM.m));S.jour=auj();va('jour');sync().catch(()=>{}).then(()=>calmeEcran()&&render())}

VUES.duo=()=>{const q=S.duo||{},h=location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]+'/entrainement-donnees':'',R=q.R&&Object.entries(q.R.m).filter(([k,v])=>k[0]==='g'&&v[0]).map(([k,v])=>({id:k.slice(2),nom:txt(v[0].nom)})).filter(p=>GID.test(p.id)&&p.nom).sort((a,b)=>a.nom.localeCompare(b.nom,'fr'));
 const ret=`<div class="tete2"><button class="rond" data-a="${q.R&&!D.moi?'duoRet':'va'}" data-v="${D.profil?'moi':'accueil'}" aria-label="Retour">${I('ret')}</button>`,liste=(l,a,ici)=>`<div class="duo-gens">${l.map((p,i)=>`<button class="fo-ligne" data-a="${a}" data-v="${esc(p.id)}" ${ici?`aria-pressed="${p.id===ici}"`:''}>${foRond(p,i)}<span><b>${esc(p.nom)}</b>${p.id===ici?'<span class="doux petit">Sur ce téléphone</span>':''}</span>${p.id===ici?I('ok'):I('av')}</button>`).join('')}</div>`;
 if(D.moi)return`<section class="vue">${ret}${titre('Qui utilise ce téléphone ?')}</div><p class="doux">Les repas, l'eau et la forme de chacun restent séparés.</p>${liste(gens(),'duoChange',D.moi)}<p class="doux petit">${duoErr?`<span class="rec">${esc(duoErr)}</span>`:duoVu?'Tout est à jour.':'Partage en cours.'} Les menus, les courses, le budget et les plans d'entraînement sont communs.${montreRythme()?' Les comprimés cochés et les saignements restent sur ce téléphone.':''}</p></section>`;
 if(R&&R.length)return`<section class="vue">${ret}${titre('Qui es-tu ?')}</div><p class="doux">Ce téléphone s'ouvrira sur ton profil.</p>${liste(R,'duoQui')}</section>`;
 return`<section class="vue">${ret}${titre('Rejoindre notre foyer')}</div><p class="doux">Les deux téléphones partagent les menus et les courses par ton dépôt GitHub privé.</p>
 <div class="bloc serre"><label>Dépôt GitHub privé<input id="duo-depot" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" value="${esc(q.depot??(D.gh.depot||h))}" placeholder="compte/depot"></label><label>Clé GitHub limitée à ce dépôt<input id="duo-jeton" type="password" autocomplete="off" value="${esc(q.jeton??D.gh.jeton)}"></label></div>
 ${S.err?`<p class="rec" role="alert">${esc(S.err)}</p>`:''}<button class="btn" data-a="duoVa" ${S.busy?'disabled':''} data-att>${S.busy==='duo'?'Connexion':'Continuer'}</button><p class="doux petit">La clé reste sur ce téléphone. Ne l'envoie à personne par message.</p></section>`};
const ligneDuo=()=>duo()?`<button class="ligne" data-a="va" data-v="duo"><span>Profil de ce téléphone</span><span class="fo-val"><span class="doux">${esc(nomDe(D.moi))}</span>${I('av')}</span></button>`:`<button class="ligne" data-a="va" data-v="duo"><span>Partager avec un autre téléphone</span>${I('av')}</button>`;
Object.assign(ACTIONS,{
 duoVa(){const q=S.duo={depot:$('#duo-depot').value.trim(),jeton:$('#duo-jeton').value.trim()};if(!/^[\w.-]+\/[\w.-]+$/.test(q.depot))return S.err='Le dépôt doit être écrit compte/nom.',render();if(!q.jeton)return S.err='Il manque la clé GitHub.',render();
  return faire('duo',async ici=>{const av=D.gh;D.gh={depot:q.depot,jeton:q.jeton};try{const{R}=await lireCommun();if(!ici())return D.gh=av;
   if(!Object.entries(R.m).some(([k,v])=>k[0]==='g'&&v[0])){if(!D.profil){D.gh=av;throw new Err('Aucun foyer dans ce dépôt. Commence par le créer sur le premier téléphone.')}const g=uid();rejoindre(g,R);COM.m['f/racine']=[g,heureC()];garderC();duoSync();toast('Foyer partagé')}else S.duo={...q,R}}catch(e){D.gh=av;throw e}})},
 duoRet(){S.duo={...S.duo,R:null};render()},
 duoQui(g){const q=S.duo;if(!q||!q.R)return;D.gh={depot:q.depot,jeton:q.jeton};if(!rejoindre(g,q.R))return;S.duo=null;duoSync();const p=D.profil;if(!p.age||!p.taille||!p.poids||!p.base){A.quiz()}else va('jour');sync().catch(()=>{}).then(()=>calmeEcran()&&render())},
 duoChange(g){const p=gens().find(x=>x.id===g);if(p&&g!==D.moi)confirmer(`Passer au profil de ${p.nom} ?`,`Les données de ${nomDe(D.moi)} restent gardées sur ce téléphone.`,'Changer',()=>changerProfil(g))}});
// La pilule et le cycle ne se montrent que chez la personne concernée. Ailleurs, les plats en tiennent compte sans le dire.
// Un profil peut se passer entièrement de la pilule et du cycle : les menus en tiennent compte sans rien afficher.
const sansRythme=()=>duo()&&lst((COM.m['f/sans']||[])[0]).includes(D.moi);
const montreRythme=()=>{if(!duo())return true;if(sansRythme())return false;const s=suivi();return s?(s.qui||'moi')==='moi':obj(D.profil).base!=='h'};
VERIFIE.push(d=>{d.moi=GID.test(txt(d.moi))&&d.moi?txt(d.moi):null});
