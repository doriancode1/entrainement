'use strict';
/* Marée : mouvement. Transitions entre écrans, feuilles, gestes, haptique et mise à jour du HTML sans tout recréer.
   Les écrans restent décrits dans app.js ; ici on ne touche qu'à la façon dont ils apparaissent. */
const doux=matchMedia('(prefers-reduced-motion:reduce)'),calme=()=>doux.matches;
const autonome=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
const iphone=()=>/iPhone|iPod/.test(navigator.userAgent);
const GLISSE='cubic-bezier(.32,.72,0,1)';
// Une animation qui rend toujours la main, même si elle est coupée ou si les animations sont réduites.
const joue=(el,etapes,ms,opt={})=>{if(calme()||!el.animate)return Promise.resolve();const a=el.animate(etapes,{duration:ms,easing:GLISSE,fill:'both',...opt});return a.finished.catch(()=>{}).then(()=>{try{a.cancel()}catch(e){}})};

// Ressort amorti sans rebond. La même courbe sert au CSS (linear) et aux images calculées ici.
const elan=t=>{const k=8.2,f=x=>1-(1+k*x)*Math.exp(-k*x);return t<=0?0:t>=1?1:f(t)/f(1)};
const RESSORT=window.CSS&&CSS.supports('transition-timing-function','linear(0,1)')?`linear(${Array.from({length:25},(_,i)=>elan(i/24).toFixed(4))})`:GLISSE;
const poseDe=e=>{const c=getComputedStyle(e);return{transform:c.transform,opacity:+c.opacity}},mele=(a,b,p)=>a+(b-a)*p;
// « Réduire les animations » : un fondu bref, rien d'autre.
const bref=e=>{if(!e.animate)return;const a=e.animate([{opacity:0},{opacity:1}],{duration:140,easing:'linear'});a.id='bref'};

/* ---------- Haptique ---------- */
// Safari n'a pas navigator.vibrate. De iOS 17.4 à 26.4, basculer un interrupteur natif donne un léger retour ; ailleurs il ne se passe rien.
let inter=null;
function tac(){
 try{if(navigator.vibrate){if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;navigator.vibrate(8);return}
  if(!('switch'in HTMLInputElement.prototype))return;
  if(!inter){inter=document.createElement('label');inter.setAttribute('aria-hidden','true');inter.style.display='none';inter.innerHTML='<input type="checkbox" switch tabindex="-1">';for(const t of['click','input','change'])inter.addEventListener(t,e=>e.stopPropagation());document.body.append(inter)}
  inter.click()}catch(e){}
}

/* ---------- Mise à jour du HTML en place ---------- */
// Compare l'écran affiché au nouveau HTML et ne change que ce qui diffère : la saisie, le défilement et les animations en cours survivent.
const cleDe=e=>e.nodeType!==1?'':e.dataset.cle?'c'+e.dataset.cle:e.id?'#'+e.id:e.dataset.m?'m'+e.dataset.m:e.dataset.a?'a'+e.dataset.a+'|'+(e.dataset.v||''):'';
const parle=e=>e.nodeType===1?e.tagName+'.'+(e.getAttribute('class')||''):e.nodeType;
function fondre(a,b,neufs){
 if(a.nodeType!==1){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return}
 if(a.namespaceURI!=='http://www.w3.org/1999/xhtml'){if(a.dataset.cle&&a.dataset.cle===b.dataset.cle)return;if(!a.isEqualNode(b))a.replaceWith(b);return}
 if(a.id==='cam'&&a.srcObject)return;
 const avant=a.getAttribute('value');
 for(const{name,value}of[...b.attributes])if(a.getAttribute(name)!==value&&!(name==='open'&&a.tagName==='DETAILS'))a.setAttribute(name,value);
 for(const{name}of[...a.attributes])if(!b.hasAttribute(name)&&name!=='open')a.removeAttribute(name);
 if(a.tagName==='TEXTAREA'){const t=b.textContent;if(a.textContent!==t)a.textContent=t;if((a.id==='msg'||a.id==='envie')&&a.value!==t)a.value=t;return}
 enfants(a,b,neufs);
 if(a.tagName==='SELECT'){const s=b.querySelector('option[selected]')||b.options[0];if(s&&a.value!==s.value)a.value=s.value}
 // Un champ garde ce qui vient d'y être tapé, sauf si la valeur enregistrée a changé.
 if(a.tagName==='INPUT'&&a.type!=='file'){const v=b.getAttribute('value')||'',garde=avant===b.getAttribute('value')&&(a===document.activeElement||a.id.startsWith('s-'));if(!garde&&a.value!==v)a.value=v}
}
function enfants(a,b,neufs){
 const nv=[...b.childNodes],cles=new Set(nv.map(cleDe).filter(Boolean));let cur=a.firstChild;
 for(let i=0;i<nv.length;i++){const n=nv[i],k=cleDe(n);
  while(cur&&cleDe(cur)&&!cles.has(cleDe(cur))){const x=cur;cur=cur.nextSibling;x.remove()}
  // Un bloc disparu est retiré au lieu de décaler tous les suivants.
  while(!k&&cur&&!cleDe(cur)&&parle(cur)!==parle(n)&&!nv.slice(i+1,i+8).some(z=>!cleDe(z)&&parle(z)===parle(cur))){const x=cur;cur=cur.nextSibling;x.remove()}
  let m=null;
  if(k){for(let x=cur;x;x=x.nextSibling)if(cleDe(x)===k&&x.nodeName===n.nodeName){m=x;break}}
  else if(cur&&!cleDe(cur)&&parle(cur)===parle(n))m=cur;
  if(!m){a.insertBefore(n,cur);if(n.nodeType===1)neufs.push(n);continue}
  if(m!==cur)a.insertBefore(m,cur);
  // Un bloc suivi (data-glisse) n'a pas de champ de saisie : identique, il est laissé tel quel.
  const suite=m.nextSibling;if(!(n.nodeType===1&&'glisse'in n.dataset&&m.isEqualNode(n)))fondre(m,n,neufs);cur=suite}
 while(cur){const x=cur;cur=cur.nextSibling;x.remove()}
}
const lireHTML=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content};

/* ---------- Valeurs qui reprennent là où elles étaient ---------- */
// Vague, chiffres et barres : la dernière valeur vue est gardée, l'écran suivant part de là.
const vues=new Map([['vague','transform:translateY(100%)']]);
function reprendre(r){
 const l=[...r.querySelectorAll('[data-m]')],part=calme()?[]:l.filter(e=>{if(/^sc\d$/.test(e.dataset.m)&&!vues.has(e.dataset.m))vues.set(e.dataset.m,'--d:0');return vues.has(e.dataset.m)&&vues.get(e.dataset.m)!==e.getAttribute('style')});
 const but=part.map(e=>e.getAttribute('style'));part.forEach(e=>e.setAttribute('style',vues.get(e.dataset.m)));
 l.forEach(e=>{const i=part.indexOf(e);vues.set(e.dataset.m,i<0?e.getAttribute('style'):but[i])});
 // À appeler une fois l'écran mesuré : le navigateur a alors vu la valeur de départ.
 return()=>part.forEach((e,i)=>e.setAttribute('style',but[i]));
}
let oeil=null;
// Une courbe se dessine quand elle arrive à l'écran, une seule fois.
function courbes(r){
 if(calme())return;const g=[...r.querySelectorAll('svg.graphe:not(.vu)')];if(!g.length)return;
 oeil=oeil||new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){oeil.unobserve(e.target);e.target.classList.remove('attend');e.target.classList.add('trace')}}),{threshold:.25});
 for(const s of g){const b=s.getBoundingClientRect(),ici=b.top<innerHeight-40;s.classList.add('vu',ici?'trace':'attend');if(!ici)oeil.observe(s)}
}

// Barres et anneaux se remplissent en arrivant à l'écran, une seule fois. Un anneau porte data-revele="longueur" (1 si pathLength vaut 1).
let oeil2=null;const remplis=new WeakSet(),rempliesM=new Set(),attendus=new WeakMap();
function remplirBarres(r){
 if(calme()||!window.IntersectionObserver)return;
 oeil2=oeil2||new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;oeil2.unobserve(e.target);for(const a of attendus.get(e.target)||[]){const m=a.effect.target.dataset.m;if(m)rempliesM.add(m);a.play();a.finished.then(()=>a.cancel()).catch(()=>{})}attendus.delete(e.target)}),{threshold:.2,rootMargin:'0px 0px -40px'});
 for(const i of r.querySelectorAll('.barre>i,[data-revele]')){
  if(remplis.has(i)||i.closest('.quiz'))continue;remplis.add(i);const m=i.dataset.m;if(m&&rempliesM.has(m))continue;
  const arc='revele'in i.dataset,a=i.animate([arc?{offset:0,strokeDashoffset:i.dataset.revele||1}:{offset:0,transform:'translateX(-101%)'}],{duration:arc?900:700,easing:'cubic-bezier(.3,.8,.2,1)',fill:'backwards'}),b=arc?i.closest('svg'):i.parentNode;
  a.pause();attendus.set(b,(attendus.get(b)||[]).concat(a));oeil2.observe(b)}
}

/* ---------- Élément partagé ---------- */
/* data-partage="cle" : un élément qui porte la même clé sur l'écran quitté et sur l'écran ouvert voyage de l'un à l'autre, à l'aller, au retour et sous le doigt.
   Sans jumeau à l'arrivée, l'élément touché s'agrandit jusqu'à devenir l'écran ou la feuille. Les lignes et cartes à toucher le font sans attribut. */
const fant=document.querySelector('#fantomes'),vol=document.createElement('div');vol.id='vol';vol.setAttribute('aria-hidden','true');fant.after(vol);
const CARTES='button.ligne,button.phase,button.avis,.fait',cleP=e=>e.dataset.partage||(e.matches(CARTES)?'@'+e.dataset.a+'|'+e.dataset.v:'');
const porteurs=(r,c)=>[...r.querySelectorAll('[data-partage],'+CARTES)].filter(e=>!c||cleP(e)===c);
const boite=e=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height,r:Math.min(r.height/2,parseFloat(getComputedStyle(e).borderTopLeftRadius)||0)}};
const enVue=b=>b.w>8&&b.h>8&&b.y<innerHeight-70&&b.y+b.h>60&&b.x<innerWidth-8&&b.x+b.w>8;
let vols=[],appui=null,appuiT=0;
document.addEventListener('click',e=>{appui=e.target.closest?e.target.closest('[data-a]'):null;appuiT=performance.now()},true);
const touche=r=>{if(!appui||performance.now()-appuiT>700||!r.contains(appui))return null;return appui.dataset.partage?appui:appui.querySelector('[data-partage]')||(cleP(appui)?appui:null)};
// Le départ, mesuré avant tout changement. Un vol en cours repart d'où il est.
function depart(a,b,retour){
 let src=retour?null:touche(a),c=src&&cleP(src);const doigt=!!src;
 if(!src){const o=a.dataset.origine;if(retour&&!o)return null;c=retour?o.slice(o.indexOf(' ')+1):'';
  if(retour)src=porteurs(a,c).find(e=>enVue(boite(e)));else{const la=porteurs(a).filter(e=>e.dataset.partage),lb=new Set(porteurs(b).map(cleP));src=la.find(e=>lb.has(cleP(e))&&enVue(boite(e)));c=src&&cleP(src)}}
 if(!c)return null;const f=vols.find(x=>x.cle===c),A=f?f.ici():src&&boite(src);if(!f&&src&&!enVue(A))src=null;
 return{cle:c,doigt,src,A:src||f?A:null,i:src?porteurs(a,c).indexOf(src):0}}
// L'arrivée, mesurée une fois l'écran en place.
function arrivee(P,b,i){const l=porteurs(b,P.cle),v=l.map(boite),j=i!=null&&v[i]&&enVue(v[i])?i:v.findIndex(enVue);if(j<0)return false;P.dst=l[j];P.B=v[j];return true}
const estImage=e=>e.matches('img,svg');
// L'élément volant : un cadre mis à l'échelle, dont le contenu garde ses proportions. Seuls transform, opacity et l'arrondi changent.
function decoller(P){
 const{src,dst,A,B}=P,o=document.createElement('div'),couches=[];o.className='envol';o.style.width=B.w+'px';o.style.height=B.h+'px';
 const met=(e,w,h)=>{const c=e.cloneNode(true);c.removeAttribute('data-partage');c.removeAttribute('loading');c.style.cssText+=`;visibility:visible;position:absolute;left:0;top:0;margin:0;max-width:none;min-height:0;aspect-ratio:auto;border-radius:0;transform-origin:0 0;width:${w}px;height:${h}px`;if(c.decoding)c.decoding='sync';o.append(c);return c};
 if(estImage(src||dst)){const e=src||dst,a=e.naturalWidth?e.naturalWidth/e.naturalHeight:1,W=Math.max(B.w,B.h*a),pos=getComputedStyle(e).objectPosition.split(' ').map(x=>/%$/.test(x)?parseFloat(x)/100:.5);
  couches.push([met(e,W,W/a),b=>{const cw=Math.max(b.w,b.h*a);return[(b.w-cw)*pos[0],(b.h-cw/a)*(pos[1]??.5),cw/W]}])}
 else{o.style.background=getComputedStyle(dst).backgroundColor;couches.push([met(dst,B.w,B.h),b=>[0,0,b.w/B.w],p=>Math.min(1,p*2)]);if(src)couches.push([met(src,A.w,A.h),b=>[0,0,b.w/A.w],p=>Math.max(0,1-p*2.5)])}
 vol.append(o);if(src)src.style.visibility='hidden';dst.style.visibility='hidden';dst.removeAttribute('loading');
 const vue=p=>{const b={};for(const k of'xywhr')b[k]=mele(A[k],B[k],p);const sx=b.w/B.w,sy=b.h/B.h;return{o:{transform:`translate3d(${b.x}px,${b.y}px,0) scale(${sx},${sy})`},r:{borderRadius:`${b.r/sx}px / ${b.r/sy}px`},c:couches.map(([,f,op])=>{const[x,y,k]=f(b);return{transform:`translate3d(${x/sx}px,${y/sy}px,0) scale(${k/sx},${k/sy})`,...(op?{opacity:op(p)}:{})}})}};
 let t0=0,ms=1,p0=0,p1=0;const N=20,moment=()=>mele(p0,p1,elan((performance.now()-t0)/ms));
 const f={cle:P.cle,o,avance:moment,ici:()=>({...boite(o),r:mele(A.r,B.r,moment())}),
  pose(p){const v=vue(p);Object.assign(o.style,v.o,v.r);couches.forEach(([e],i)=>Object.assign(e.style,v.c[i]));p0=p1=p},
  anime(a,b,duree){p0=a;p1=b;ms=duree;t0=performance.now();const v=Array.from({length:N+1},(_,i)=>vue(mele(a,b,elan(i/N)))),opt={duration:duree,fill:'both',easing:'linear'};couches.forEach(([e],i)=>e.animate(v.map(x=>x.c[i]),opt));o.animate(v.map(x=>x.r),opt);
   // Sur la fin, la vraie photo prend le relais en fondu, avec ce qui est posé dessus.
   if(b===1&&estImage(dst))setTimeout(()=>{if(!o.isConnected||p1!==1||dst.matches('img')&&!dst.complete)return;dst.style.visibility='';o.animate([{opacity:1},{opacity:0}],{duration:110,delay:30,fill:'both'})},duree-150);
   return o.animate(v.map(x=>x.o),opt).finished.catch(()=>{}).then(()=>dst.matches('img')&&!dst.complete?Promise.race([dst.decode().catch(()=>{}),new Promise(z=>setTimeout(z,300))]):0)},
  rend(){if(src)src.style.visibility='';dst.style.visibility=''}};
 vols.push(f);return f}
// Sans jumeau : une plaque de la couleur de la carte s'agrandit jusqu'aux bords, ou l'inverse.
function etaler(P,A,fond,ouvre,ms){
 const o=document.createElement('div'),W=innerWidth,H=innerHeight,B={x:0,y:0,w:W,h:H,r:0},N=20;o.className='plaque';o.style.background=fond;
 const v=Array.from({length:N+1},(_,i)=>{const p=elan(i/N),b={};A.r=Math.max(A.r,22);for(const k of'xywhr')b[k]=ouvre?mele(A[k],B[k],p):mele(B[k],A[k],p);if(!ouvre)b.r=Math.max(b.r,Math.min(34,i*8));const sx=b.w/W,sy=b.h/H;return{transform:`translate3d(${b.x}px,${b.y}px,0) scale(${sx},${sy})`,borderRadius:`${b.r/sx}px / ${b.r/sy}px`}});
 const f={cle:P.cle,o,ici:()=>({...boite(o),r:20}),rend(){}};vols.push(f);
 o.lancer=()=>{if(!ouvre)o.style.opacity=0;joue(o,ouvre?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],ouvre?70:130,{easing:'linear',delay:ouvre?0:ms-150});return o.animate(v,{duration:ms,fill:'both',easing:'linear'}).finished.catch(()=>{})};return o}
const opaque=e=>{for(let x=e;x&&x!==document.body;x=x.parentNode){const c=getComputedStyle(x).backgroundColor;if(!/^rgba\(.*, (0|0?\.\d+)\)$/.test(c)&&c!=='transparent')return c}return'#132036'};

/* ---------- Écrans ---------- */
const bar=document.querySelector('#barre'),cache=document.querySelector('#cache'),PROF={accueil:0,quiz:1,resultat:2,semaine:2,jour:0,sport:0,scan:0,cuisine:0,corps:0,courses:2};
const prof=v=>PROF[v]??1,hauteurs={};let page=null,sensForce=null,tour=0;
const desarme=e=>{e.querySelectorAll('input[id],textarea[id],select[id]').forEach(x=>x.removeAttribute('id'));e.inert=true;e.setAttribute('aria-hidden','true');return e};
function vider(){vols.forEach(f=>{f.rend();f.o.remove()});vols=[];fant.replaceChildren();fant.className='';if(page){page.getAnimations().forEach(a=>{if(a.id!=='bref')a.cancel()});page.classList.remove('mouv','devant');page.style.transformOrigin=''}}
// D'où l'on vient, pour les écrans ouverts depuis plusieurs endroits : le retour y ramène.
const dou={},racine=v=>RACINE[dou[v]]||RACINE[v];
const sensDe=(de,vers)=>!de?'rien':sensForce||(vers==='guide'?'couvre':de==='guide'?'decouvre':dou[de]===vers?'retour':dou[vers]===de?'pousse':de==='resultat'||racine(vers)&&racine(de)!==racine(vers)&&!prof(vers)?'fondu':prof(vers)>prof(de)||prof(vers)&&racine(de)!==racine(vers)?'pousse':prof(vers)<prof(de)?'retour':'fondu');
const rangOnglet=v=>nav.firstChild?[...nav.querySelectorAll('.nav')].findIndex(b=>b.dataset.v===racine(v)):-1,milieu=y=>`50% ${Math.round(y+innerHeight/2)}px`;
// Le bas d'un rideau en forme de vague : il se lève et découvre l'écran.
const CRETE='<svg viewBox="0 0 800 120" preserveAspectRatio="none"><path fill="#329dd2" d="M0 0H800V84C750 112 700 114 600 92S450 60 400 84 300 114 200 92 50 60 0 84Z"/><path fill="#17608d" d="M0 0H800V66C730 88 670 86 600 66S470 44 400 66 270 88 200 66 70 44 0 66Z"/><path fill="#080f1b" d="M0 0H800V38C750 60 700 62 600 42S450 14 400 38 300 62 200 42 50 14 0 38Z"/></svg>';
const crete=()=>{const c=document.createElement('div');c.className='crete';c.innerHTML=CRETE;return c};
const lever=(l,ms)=>{const h=innerHeight+130;return Promise.all(l.map(e=>joue(e,[{transform:'translate3d(0,0,0)'},{transform:`translate3d(0,${-h}px,0)`}],ms,{easing:'cubic-bezier(.45,.05,.25,1)'})))};
// Le contenu arrive en deux ou trois groupes, une fois par ouverture. Le titre a déjà son mouvement et compte pour le premier.
function grouper(n,delai,sauf){
 const c=n.querySelector('.vue,.seance,.quiz .corps');if(!c)return;const l=[];for(const e of c.children){const b=e.getBoundingClientRect();if(b.top>innerHeight)break;if(b.height&&b.bottom>0&&!(sauf&&sauf!==1&&e.contains(sauf))&&!e.matches('.eau,.fond'))l.push(e)}
 let k=0;for(const e of l){if(e.matches('.titre,.tete2')){k=1;continue}joue(e,[{opacity:sauf===1?.25:0,transform:`translate3d(0,${14+k*7}px,0)`},{opacity:1,transform:'none'}],340,{delay:delai+k*50});if(k<2)k++}
}
function montrer(v,cle,html,haut){
 const vieille=page,de=vieille&&vieille.dataset.vue,t=++tour,y=scrollY,anime=!!vieille&&sensForce!=='rien'&&!calme();let sens=sensDe(de,v);
 const n=document.createElement('div');n.className='page'+(sensForce==='rien'?' net':'');n.dataset.vue=v;n.dataset.ecran=cle;n.innerHTML=n.html=html;
 // Tout ce qui bouge déjà est lu avant d'être remplacé : le mouvement suivant part de là.
 let P=null,ou=null,ouN=null,reste=null,houle=[];
 if(anime){
  if(sens==='fondu'&&de!=='resultat'){const a=rangOnglet(de),b=rangOnglet(v);if(a>=0&&b>=0&&a!==b)sens=v==='scan'?'ajout':de==='scan'?'range':a<b?'droite':'gauche'}
  if(de==='quiz'&&v==='resultat')sens='bilan';if(de==='resultat'&&v==='jour')sens='maree';
  if(['pousse','couvre','fondu'].includes(sens))P=depart(vieille,n,false);else if(['retour','decouvre'].includes(sens))P=depart(vieille,n,true);
  if(P&&!P.A&&!['retour','decouvre'].includes(sens))P=null;
  ou=poseDe(vieille);const r=[...fant.children].find(g=>g.dataset.ecran===cle);if(r)ouN=poseDe(r);else if(fant.className==='sous'&&fant.lastChild&&fant.lastChild.matches('.page')){reste=fant.lastChild;reste.etat=poseDe(reste)}
  houle=[...vieille.querySelectorAll('.eau svg,.formes i')].map(e=>{const a=e.getAnimations()[0];return[e,a&&a.currentTime]});
 }
 vider();if(de)hauteurs[de]=y;
 if(anime){vieille.style.cssText=`margin-top:${-y}px;transform-origin:${milieu(y)}`;if(reste)fant.append(reste);fant.append(desarme(vieille));for(const[e,h]of houle){const a=h&&e.getAnimations()[0];if(a)a.currentTime=h}}else if(vieille)vieille.remove();else app.replaceChildren();
 // Au retour, les blocs différés sont mesurés pour de vrai : l'élément partagé et le défilement tombent juste.
 if(sensForce==='rien'||sens==='retour')n.classList.add('vrai');
 app.prepend(n);page=n;if(P&&!['retour','decouvre'].includes(sens))n.dataset.origine=P.i+' '+P.cle;
 const suite=reprendre(n);
 scrollTo(0,haut||['pousse','couvre'].includes(sens)||P&&sens==='fondu'||v==='quiz'?0:hauteurs[v]||0);reperer();
 courbes(n);remplirBarres(n);surSport(n);titreBarre();suite();onglet(rangOnglet(v),anime);
 if(!anime){if(vieille&&sensForce!=='rien')bref(n);return}
 const yn=scrollY;n.classList.add('mouv');n.style.transformOrigin=milieu(yn);const fin=()=>{if(t===tour)vider()};
 // Position et opacité vont chacune à leur rythme ; l'écran sortant garde sa pose finale jusqu'à son retrait.
 const T=(e,a,b,ms,delay=0)=>{if(e!==n)e.style.transform=b;return joue(e,[{transform:a},{transform:b}],ms,{easing:RESSORT,delay})},O=(e,a,b,ms,delay=0)=>{if(e!==n)e.style.opacity=b;return joue(e,[{opacity:a},{opacity:b}],ms,{easing:'ease-out',delay})};
 const dN=(tr,o)=>ouN||{transform:tr,opacity:o};
 if(reste)O(reste,reste.etat.opacity,0,140),T(reste,reste.etat.transform,reste.etat.transform,440);
 if(P&&['retour','decouvre'].includes(sens)){
  const i=+vieille.dataset.origine.split(' ')[0],ok=arrivee(P,n,i);
  if(ok&&P.A&&(estImage(P.dst)||P.src&&P.src.dataset.partage&&P.dst.dataset.partage)){
   fant.className='entre';const d=dN('scale(.94)',.35);T(n,d.transform,'none',400);O(n,d.opacity,1,260);O(vieille,ou.opacity,0,200);T(vieille,ou.transform,'translate3d(0,22px,0)',400);
   return decoller(P).anime(0,1,400).then(fin)}
  if(ok&&!estImage(P.dst)){const pl=etaler(P,P.B,opaque(vieille.querySelector('.seance')||P.dst),false,400);fant.className=sens==='decouvre'?'sur':'entre';vieille.before(pl);vieille.style.background='none';const d=dN('scale(.94)',.5);T(n,d.transform,'none',400);O(n,d.opacity,1,260);O(vieille,ou.opacity,0,120);T(vieille,ou.transform,'scale(.94)',400);
   return pl.lancer().then(fin)}
 }
 // Sans jumeau à l'écran, seule la carte touchée du doigt s'agrandit ; sinon, un passage simple.
 const jumeau=P&&!['retour','decouvre'].includes(sens)&&arrivee(P,n);if(P&&!jumeau&&!P.doigt&&P.src){P=null;delete n.dataset.origine}
 if(P&&!['retour','decouvre'].includes(sens)){
  fant.className='sous';if(sens==='couvre')n.classList.add('devant');
  if(jumeau){const d=dN('translate3d(0,22px,0)',0);T(vieille,ou.transform,'scale(.94)',400);O(vieille,ou.opacity,.15,260);T(n,d.transform,'none',400);O(n,d.opacity,1,220,30);grouper(n,90,P.dst);
   return decoller(P).anime(0,1,420).then(fin)}
  const pl=etaler(P,P.A,sens==='couvre'&&n.querySelector('.seance')?opaque(n.querySelector('.seance')):P.src?opaque(P.src):'#132036',true,420);fant.append(pl);
  T(vieille,ou.transform,'scale(.94)',400);O(vieille,ou.opacity,.3,260);O(n,ouN?ouN.opacity:0,1,170,130);grouper(n,150);
  return pl.lancer().then(fin)}
 const W=34;
 if(sens==='droite'||sens==='gauche'){const s=sens==='droite'?1:-1,d=dN(`translate3d(${s*W}%,0,0) scale(.92)`,0);fant.className='sous';T(vieille,ou.transform,`translate3d(${-s*W}%,0,0) scale(.92)`,420);O(vieille,ou.opacity,0,250);O(n,d.opacity,1,170);grouper(n,20,1);T(n,d.transform,'none',420).then(fin)}
 else if(sens==='ajout'){const d=dN('translate3d(0,90px,0) scale(.82)',0);n.style.transformOrigin=`50% ${Math.round(yn+innerHeight-60)}px`;fant.className='sous';T(vieille,ou.transform,'scale(.92)',400);O(vieille,ou.opacity,0,240);O(n,d.opacity,1,170);grouper(n,30,1);T(n,d.transform,'none',420).then(fin)}
 else if(sens==='range'){const d=dN('scale(.92)',0);vieille.style.transformOrigin=`50% ${Math.round(y+innerHeight-60)}px`;fant.className='entre';T(vieille,ou.transform,'translate3d(0,90px,0) scale(.82)',400);O(vieille,ou.opacity,0,190);O(n,d.opacity,1,180);grouper(n,30,1);T(n,d.transform,'none',420).then(fin)}
 else if(sens==='pousse'){const d=dN('translate3d(100%,0,0)',1);fant.className='sous';T(vieille,ou.transform,'translate3d(-28%,0,0)',440);O(vieille,ou.opacity,.45,300);O(n,d.opacity,1,150);grouper(n,60);T(n,d.transform,'none',440).then(fin)}
 else if(sens==='retour'){const d=dN('translate3d(-28%,0,0)',.45);fant.className='sur';T(n,d.transform,'none',420);O(n,d.opacity,1,300);T(vieille,ou.transform,'translate3d(100%,0,0)',420).then(fin)}
 else if(sens==='couvre'){fant.className='sous';n.classList.add('devant');T(vieille,ou.transform,'scale(.94)',440);T(n,dN('translate3d(0,100%,0)').transform,'none',450).then(fin)}
 else if(sens==='decouvre'){const h=Math.round(innerHeight+20);fant.className='sur';T(n,dN('scale(.94)').transform,'none',400);T(vieille,ou.transform,`translate3d(0,${h}px,0)`,400).then(fin)}
 else if(sens==='bilan'){fant.className='sous';T(vieille,ou.transform,'translate3d(0,-60px,0) scale(.94)',420);O(vieille,ou.opacity,0,220);O(n,0,1,220,60);grouper(n,140);T(n,'translate3d(0,70px,0)','none',450).then(fin)}
 else if(sens==='maree'){const c=crete();fant.className='sur';fant.append(c);vieille.style.cssText+=`;height:${y+innerHeight}px;min-height:0;padding:0;overflow:hidden`;O(vieille.querySelector('.quiz')||vieille,1,.2,380);lever([vieille,c],680).then(fin)}
 else{const d=dN('scale(.97)',0);fant.className='sous';O(vieille,ou.opacity,0,200);O(n,d.opacity,1,240);T(n,d.transform,'none',340).then(fin)}
}
/* ---------- Ce qui bouge dans un écran ---------- */
/* data-glisse : un bloc rejoint sa nouvelle place, un bloc parti s'efface là où il était.
   data-echange="id" : quand l'id change, l'ancien contenu cède la place au nouveau, dans le même cadre.
   data-roule : un montant dont le texte change fait rouler ses chiffres.
   .corps[data-cle] av ou ar : une étape remplacée glisse d'un côté, la nouvelle la suit, et tout peut repartir en arrière en route. */
const placesM=new WeakMap(),decalX=e=>new DOMMatrix(getComputedStyle(e).transform).e,corpsDe=()=>page.querySelector('.corps[data-cle]');
const pose0=e=>{const f=placesM.get(e);if(f){placesM.delete(e);f()}};
function reperes(){
 const c=corpsDe();if(calme())return()=>{const n=corpsDe();if(c&&n&&n!==c)bref(n)};
 const vu=b=>b.bottom>-80&&b.top<innerHeight+80,av=new Map(),ech=[],rou=[];let E=null;
 for(const e of page.querySelectorAll('[data-glisse]'))av.set(e,e.getBoundingClientRect());
 for(const e of page.querySelectorAll('[data-echange]')){const b=e.getBoundingClientRect();if(vu(b))ech.push([e,e.dataset.echange,e.firstElementChild.cloneNode(true),b.height])}
 for(const e of page.querySelectorAll('[data-roule]'))if(vu(e.getBoundingClientRect()))rou.push([e,e.textContent]);
 if(c){const b=c.getBoundingClientRect(),x=decalX(c);E={x,l:b.left-x,t:b.top,w:b.width,y:scrollY}}
 return neufs=>{
  const n=corpsDe(),attend=app.querySelector('.feuille:not([data-cle=conf])')?140:0;if(c&&n&&n!==c&&!c.isConnected)return etape(c,E,n);
  const l=[...page.querySelectorAll('[data-glisse]')];l.forEach(pose0);
  const ap=l.map(e=>e.getBoundingClientRect()),D=new Map(),va=[];
  // Un bloc dans un bloc ne compte que son propre déplacement.
  l.forEach((e,i)=>{const o=av.get(e),p=e.parentNode.closest('[data-glisse]'),q=D.get(p)||[0,0],d=o?[o.left-ap[i].left,o.top-ap[i].top]:q;D.set(e,d);const x=d[0]-q[0],y=d[1]-q[1];if(o&&Math.abs(x)+Math.abs(y)>.5&&(vu(o)||vu(ap[i])))va.push([e,x,y])});
  // Un grand bloc envoyé loin réapparaît sur place au lieu de traverser l'écran.
  for(let i=va.length;i--;)if(Math.abs(va[i][2])>innerHeight*.5&&!va[i][0].matches('.co-ligne')){joue(va[i][0],[{opacity:0},{opacity:1}],260,{delay:attend,easing:'ease-out'});va.splice(i,1)}
  // Celui qui va le plus loin passe devant les autres, sur un fond plein.
  const lg=va.map(([,x,y])=>Math.hypot(x,y)).sort((a,b)=>b-a),loin=lg.length>1&&lg[0]>lg[1]*1.4?lg[0]:0;
  // La coche se voit d'abord, le départ suit.
  for(const[e,x,y]of va){const dev=Math.hypot(x,y)===loin,a=e.animate([{transform:`translate3d(${x}px,${y}px,0)`},{transform:'none'}],{duration:dev?440:400,delay:attend||(loin?110:0),easing:RESSORT,fill:'backwards'}),st=e.style;if(dev){st.position='relative';st.zIndex=1;st.background=opaque(e)}
   const fin=()=>{if(dev)st.position=st.zIndex=st.background=''};placesM.set(e,()=>{fin();a.cancel()});a.finished.then(()=>{if(placesM.has(e)){placesM.delete(e);fin()}}).catch(()=>{})}
  for(const[e,b]of av){if(e.isConnected||!vu(b)||[...av.keys()].some(p=>p!==e&&p.contains(e)))continue;pose0(e);
   const g=document.createElement('div');g.className=e.matches('.co-ligne')?'rayons parti':'parti';g.style.cssText=`left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;g.append(desarme(e));vol.append(g);joue(g,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.94)'}],180,{easing:'ease-out',delay:attend/2}).then(()=>g.remove())}
  for(const e of neufs)if(e.matches('[data-glisse]')&&!e.matches('.se-j'))joue(e,[{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'none'}],300,{delay:attend+60});
  for(const[e,id,v,h]of ech)if(e.isConnected&&e.dataset.echange!==id)echanger(e,v,h,attend);
  const roulent=rou.filter(([e,t])=>e.isConnected&&e.textContent!==t&&/\d/.test(t)&&/\d/.test(e.textContent));if(roulent.length)rouler(roulent,attend)}}
// L'ancien plat s'efface d'un côté pendant que le nouveau arrive de l'autre. Le cadre ne bouge pas, et on attend que la photo soit prête.
function echanger(e,v,h,attend){
 e.querySelectorAll('.ancien').forEach(x=>x.remove());const neuf=[...e.firstElementChild.children],im=e.querySelector('img');
 for(const x of[v,...v.querySelectorAll('*')])for(const a of['id','data-a','data-v','data-partage','data-cle','aria-label'])x.removeAttribute(a);
 v.classList.add('ancien');v.inert=true;v.setAttribute('aria-hidden','true');v.style.height=h+'px';e.append(v);
 const A=neuf.map(x=>x.animate([{opacity:0,transform:'translate3d(22px,0,0)'},{opacity:1,transform:'none'}],{duration:300,delay:90,easing:GLISSE,fill:'backwards'}));A.forEach(a=>a.pause());
 Promise.all([new Promise(z=>setTimeout(z,attend)),im&&!im.complete?Promise.race([im.decode().catch(()=>{}),new Promise(z=>setTimeout(z,350))]):0]).then(()=>{A.forEach(a=>a.play());Promise.all([...v.children].map(x=>{x.style.opacity=0;return joue(x,[{opacity:1,transform:'none'},{opacity:0,transform:'translate3d(-22px,0,0)'}],170,{easing:'ease-out'})})).then(()=>v.remove())})}
// Le texte redevient du texte à l'arrivée.
function rouler(liste,attend){
 const R=liste.map(([e,t])=>{const a=e.textContent,d=[...t].reverse();e.innerHTML=roule(a,'').replace(/ data-m="[^"]*"/g,'');const s=e.firstChild,l=[...s.children].reverse().map((x,i)=>[x,x.getAttribute('style'),d[i]]).filter(x=>x[1]);
  for(const[x,,c]of l)x.setAttribute('style','--d:'+(/\d/.test(c||'')?c:0));return{e,a,s,l}});
 void page.offsetWidth;setTimeout(()=>R.forEach(r=>r.l.forEach(([x,b])=>x.setAttribute('style',b))),attend);
 setTimeout(()=>R.forEach(r=>{if(r.s.parentNode===r.e)r.e.textContent=r.a}),attend+800)}
// Les deux étapes avancent comme une seule bande : reculer en route la ramène d'où elle est.
function etape(c,E,n){
 const s=n.classList.contains('ar')?-1:n.classList.contains('av')?1:0,W=innerWidth;page.classList.add('net');if(!s)return joue(n,[{opacity:0},{opacity:1}],200,{easing:'ease-out'});
 const r=[...fant.children].find(g=>g.dataset.etape===n.dataset.cle),x1=r?decalX(r.firstChild):E.x+s*W,g=document.createElement('div'),haut=E.t+E.y;if(r)r.remove();
 g.className=(n.closest('.quiz,.vue')||n).className+' etapeF';g.dataset.etape=c.dataset.cle;g.style.top=haut+'px';c.getAnimations().forEach(a=>a.cancel());
 c.style.cssText=`position:absolute;margin:0;left:${E.l}px;top:${E.t-haut}px;width:${E.w}px`;c.querySelectorAll('[data-a]').forEach(x=>x.removeAttribute('data-a'));g.append(desarme(c));fant.append(g);
 const fin=`translate3d(${-s*W}px,0,0)`;c.style.transform=fin;joue(c,[{transform:`translate3d(${E.x}px,0,0)`},{transform:fin}],420,{easing:RESSORT}).then(()=>g.remove());
 joue(n,[{transform:`translate3d(${x1}px,0,0)`},{transform:'none'}],420,{easing:RESSORT})}
function actualiser(html){
 if(page.html===html)return;page.html=html;
 const neufs=[],suite=reperes(),avant=page.firstElementChild,b=avant&&avant.getBoundingClientRect();enfants(page,lireHTML(html),neufs);
 // Tout l'écran change d'un coup : l'ancien s'efface sous le nouveau au lieu de laisser un trou noir.
 if(avant&&!avant.isConnected&&!calme()){const g=document.createElement('div');g.className='parti';g.style.cssText=`left:0;top:${b.top}px;width:${b.width}px;height:${b.height}px`;g.append(desarme(avant));vol.append(g);joue(g,[{opacity:1},{opacity:0}],260,{easing:'ease-in'}).then(()=>g.remove())}
 page.querySelectorAll('[data-m]').forEach(e=>vues.set(e.dataset.m,e.getAttribute('style')));
 arriver(neufs);suite(neufs);courbes(page);remplirBarres(page);titreBarre();
}
// Une réponse de Claude arrive du flou au net ; tout autre ajout se fond simplement.
function arriver(neufs){
 for(const n of neufs){const r=n.matches('[data-arrive]')?[n]:[...n.querySelectorAll('[data-arrive]')];
  if(r.length)r.forEach(x=>joue(x,[{opacity:0,filter:'blur(7px)',transform:'translateY(10px)'},{opacity:1,filter:'blur(0)',transform:'none'}],520,{easing:'cubic-bezier(.2,.8,.2,1)'}));
  else if(!n.matches('.corps,[data-glisse]:not(.se-j)'))joue(n,[{opacity:0},{opacity:1}],200,{easing:'ease-out'})}
 const d=neufs.flatMap(n=>n.matches('[data-arrive]')?[n]:[...n.querySelectorAll('[data-arrive]')]).pop();
 if(d){const b=d.getBoundingClientRect();if(b.bottom>innerHeight-90||b.top<90)scrollTo({top:Math.max(0,scrollY+b.top-150),behavior:calme()?'auto':'smooth'})}
}

/* ---------- Feuilles ---------- */
function feuille(cle,corps,role,nom){
 const html=`<div class="fondF"></div><div class="panneau" role="${role}" aria-modal="true" aria-label="${esc(nom)}" tabindex="-1"><div class="poignee" aria-hidden="true"></div><div class="defilant">${corps}</div></div>`;
 let f=app.querySelector(`.feuille[data-cle="${cle}"]`);
 if(f){const neufs=[];enfants(f,lireHTML(html),neufs);arriver(neufs);return f}
 f=document.createElement('div');f.className='voile feuille';f.dataset.cle=cle;f.innerHTML=html;app.append(f);tirer(f);
 const p=f.children[1],src=page&&page.isConnected?touche(page):null,A=src&&boite(src);
 if(calme())bref(f);
 else{joue(f.children[0],[{opacity:0},{opacity:1}],300,{easing:'ease-out'});
  if(A&&enVue(A)){f.origine=[cleP(src),porteurs(page,cleP(src)).indexOf(src)];f.source=src;p.classList.add('nait');joue(p,[{transform:versBoite(p,A)},{transform:'none'}],440,{easing:RESSORT}).then(()=>p.classList.remove('nait'));joue(p,[{opacity:0},{opacity:1}],90,{easing:'linear'});joue(p.children[1],[{opacity:0},{opacity:1}],210,{easing:'ease-out',delay:110})}
  else joue(p,[{transform:'translate3d(0,100%,0)'},{transform:'none'}],440,{easing:RESSORT})}
 p.focus({preventScroll:true});return f}
// La feuille naît de l'élément touché et y retourne.
const versBoite=(p,A)=>{const w=p.offsetWidth,h=p.offsetHeight,x=(innerWidth-w)/2,y=innerHeight-h;return`translate3d(${A.x-x}px,${A.y-y}px,0) scale(${A.w/w},${A.h/h})`};
function ranger(f,vite){
 if(!f)return;const p=f.children[1],e=poseDe(p),de=e.transform,fo=poseDe(f.children[0]).opacity,s=!vite&&f.origine&&page&&!calme()?porteurs(page,f.origine[0])[f.origine[1]]||(f.source.isConnected?f.source:null):null,A=s&&boite(s),ici=A&&enVue(A);
 desarme(f);f.dataset.cle='';f.classList.add('part');document.body.append(f);if(calme())return f.remove();const ms=vite||(ici?380:340);p.classList.add('nait');
 if(ici){p.style.opacity=p.children[1].style.opacity=0;joue(p.children[1],[{opacity:1},{opacity:0}],110,{easing:'ease-out'});joue(p,[{opacity:e.opacity},{opacity:0}],130,{easing:'linear',delay:ms-190})}
 Promise.all([joue(f.children[0],[{opacity:fo},{opacity:0}],ms,{easing:'ease-out'}),joue(p,[{transform:de},{transform:ici?versBoite(p,A):'translate3d(0,105%,0)'}],ms,{easing:vite?GLISSE:RESSORT})]).then(()=>f.remove())}
// Fermer en glissant vers le bas. Le doigt tient la feuille, la vitesse décide.
function tirer(f){
 const p=f.children[1],s=p.children[1],fond=f.children[0];let y0=0,x0=0,d=0,mode=0,tr=[];
 fond.addEventListener('click',()=>quitter(f));
 f.addEventListener('touchstart',e=>{if(mode===1){fin(e);mode=-1;return}mode=0;d=0;if(e.touches.length>1||e.target.closest('.glis,textarea'))return mode=-1;y0=e.touches[0].clientY;x0=e.touches[0].clientX;tr=[[e.timeStamp,y0]];if(e.target===fond)mode=-1},{passive:true});
 f.addEventListener('touchmove',e=>{const t=e.touches[0];if(e.target===fond){if(e.cancelable)e.preventDefault();return}if(mode<0)return;
  const dy=t.clientY-y0;if(!mode){if(Math.abs(dy)<4&&Math.abs(t.clientX-x0)<4)return;if(dy>0&&dy>Math.abs(t.clientX-x0)&&(s.scrollTop<=0||!s.contains(e.target))){mode=1;y0=t.clientY-saisir(p);if(document.activeElement&&document.activeElement.matches('input,textarea'))document.activeElement.blur()}else return mode=-1}
  if(e.cancelable)e.preventDefault();d=t.clientY-y0;if(d<0)d=-Math.pow(-d,.6);tr.push([e.timeStamp,t.clientY]);tr=tr.filter(q=>e.timeStamp-q[0]<90);
  p.style.transform=`translate3d(0,${d}px,0)`;fond.style.opacity=Math.max(0,1-Math.max(0,d)/p.offsetHeight)},{passive:false});
 const fin=e=>{if(mode!==1)return;mode=0;const a=tr[0],b=tr[tr.length-1],v=b[0]>a[0]&&e.timeStamp-b[0]<90?(b[1]-a[1])/(b[0]-a[0]):0,h=p.offsetHeight;
  if(v>.35&&d>12||d>h*.4&&v>-.2){quitter(f,Math.max(140,Math.min(320,(h-d)/Math.max(v,.9))));return}
  const de=p.style.transform;p.style.transform='';fond.style.opacity='';joue(p,[{transform:de},{transform:'none'}],340)};
 f.addEventListener('touchend',fin);f.addEventListener('touchcancel',fin)}
// Une feuille attrapée en plein mouvement reste sous le doigt.
const saisir=p=>{const m=new DOMMatrix(getComputedStyle(p).transform);p.getAnimations().forEach(a=>a.cancel());p.classList.remove('nait');return Math.max(0,m.f)};
let sortie=0;
function quitter(f,vite){if(!f.isConnected||f.inert)return;tac();sortie=vite||0;const b=f.querySelector('[data-ferme]');if(b)A[b.dataset.a](b.dataset.v);sortie=0}

/* ---------- Barre d'onglets ---------- */
// L'indicateur : ses deux bords suivent le même ressort, l'un en avance sur l'autre. Il s'étire puis se resserre, et repart toujours d'où il est.
let trajet={de:[0,1],a:[0,1],t:0,ms:1},anP=null;
const bords=(q,t)=>{const s=q.a[0]>=q.de[0],av=elan(Math.min(1,t*1.3)),ar=elan(Math.max(0,(t-.07)/.93));return[mele(q.de[0],q.a[0],s?ar:av),mele(q.de[1],q.a[1],s?av:ar)]};
const verre=([g,d])=>{const l=d-g;return`translate3d(${(g+d-1)*50}%,0,0) scale(${l},${1-.13*Math.min(1,Math.abs(l-1))})`};
function onglet(i,anime){
 const p=nav.querySelector('.pastille');if(!p||i<0)return;nav.querySelectorAll('svg:not([data-prete])').forEach(x=>{x.dataset.prete='';x.querySelectorAll('*').forEach(y=>y.setAttribute('pathLength',1))});
 const ici=bords(trajet,Math.min(1,(performance.now()-trajet.t)/trajet.ms));if(anP)anP.cancel();anP=null;p.style.transform='';trajet={de:ici,a:[i,i+1],t:performance.now(),ms:1};
 if(!anime||calme()||Math.abs(ici[0]-i)+Math.abs(ici[1]-i-1)<.02){trajet.de=[i,i+1];return}
 trajet.ms=460;const a=anP=p.animate(Array.from({length:25},(_,k)=>({transform:verre(bords(trajet,k/24))})),{duration:460,easing:'linear',fill:'both'});a.finished.then(()=>{a.cancel();if(anP===a)anP=null}).catch(()=>{})}
// Balayer la barre : l'indicateur suit le doigt, l'onglet visé s'éclaire, lâcher l'ouvre.
{let x0=0,y0=0,mode=-1,r=null,u=0,vise=-1;const l=()=>[...nav.querySelectorAll('.nav')];
 nav.addEventListener('touchstart',e=>{if(mode===1)fin({type:'touchcancel'});mode=e.touches.length===1&&!nav.inert&&nav.firstChild?0:-1;x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
 nav.addEventListener('touchmove',e=>{if(mode<0)return;const t=e.touches[0];
  if(!mode){const dx=Math.abs(t.clientX-x0);if(dx<9){if(Math.abs(t.clientY-y0)>14)mode=-1;return}mode=1;r=nav.firstChild.getBoundingClientRect();vise=-1;const p=nav.querySelector('.pastille'),ici=bords(trajet,Math.min(1,(performance.now()-trajet.t)/trajet.ms));if(anP)anP.cancel();anP=null;p.style.transition='none';p.style.transform=verre(ici);void p.offsetWidth;p.style.transition='';nav.classList.add('tenu')}
  if(e.cancelable)e.preventDefault();u=Math.max(-.12,Math.min(4.12,(t.clientX-r.left)/r.width*5-.5));nav.querySelector('.pastille').style.transform=`translate3d(${u*100}%,0,0) scale(1.14,1.08)`;
  const j=Math.max(0,Math.min(4,Math.round(u)));if(j!==vise){if(vise>=0)tac();vise=j;l().forEach((b,i)=>b.classList.toggle('vise',i===j))}},{passive:false});
 const fin=e=>{if(mode!==1)return;mode=-1;nav.classList.remove('tenu');l().forEach(b=>b.classList.remove('vise'));trajet={de:[u,u+1],a:[u-.07,u+1.07],t:0,ms:1};const i=rangOnglet(page.dataset.vue),b=l()[vise];
  if(e.type==='touchend'&&vise!==i&&b){tac();A.nav(b.dataset.v)}else onglet(i,true)};
 nav.addEventListener('touchend',fin);nav.addEventListener('touchcancel',fin)}
// Elle se réduit quand on descend et revient dès qu'on remonte.
let yVu=0,cumul=0;const reperer=()=>{yVu=scrollY;cumul=0;nav.classList.remove('mini')};
addEventListener('scroll',()=>{const y=scrollY,d=y-yVu;if(!d)return;yVu=y;cumul=d*cumul>0?cumul+d:d;const m=nav.classList.contains('mini');
 if(!m&&cumul>26&&y>110)nav.classList.add('mini');else if(m&&(y<50||cumul<-16&&y+innerHeight<document.documentElement.scrollHeight-4))nav.classList.remove('mini')},{passive:true});

/* ---------- Séance guidée ---------- */
const nette=(e,k=0)=>e&&joue(e,[{opacity:0,filter:'blur(8px)',transform:'translate3d(0,10px,0)'},{opacity:1,filter:'blur(0)',transform:'none'}],420,{delay:k,easing:'cubic-bezier(.2,.8,.2,1)'});
// Au départ, le compte apparaît du flou au net ; à la fin, la marée monte derrière le mot.
const departGuide=()=>{if(!page)return;const b=page.querySelector('#bulle');nette(page.querySelector('#g-t'));nette(page.querySelector('#g-n'),b?0:60);nette(page.querySelector('#g-r'),120)};
function finSeance(){const s=page&&page.querySelector('.seance');if(!s)return;const c=s.querySelector('#g-n');if(c)c.textContent='';departGuide();nette(s.querySelector('#g-d'),80);if(calme()||s.querySelector('.eau'))return;
 const t=lireHTML(vague(100,'#1f7db0','#17608d')).firstChild;t.classList.add('fin');s.prepend(t);void t.offsetWidth;t.style.transform='translateY(66%)'}

/* ---------- Titre compact ---------- */
let guet=null,vise=null,viseT='';
function titreBarre(){
 cache.hidden=!page||!!page.querySelector('.mer,.grande,.accueil,.seance');
 const h=page&&page.querySelector('.mer,.titre'),r=page&&RACINE[page.dataset.vue];if(h&&h===vise&&h.dataset.titre===viseT)return;vise=h;viseT=h&&h.dataset.titre;if(guet)guet.disconnect();
 if(!h||!r){bar.classList.remove('on');bar.inert=true;return}
 const nom=h.dataset.titre||h.getAttribute('aria-label')||'',ret=page.querySelector('[aria-label="Retour"]'),v=ret?ret.dataset.v:'';
 const ecrire=()=>{if(vise!==h||bar.dataset.de===nom+'|'+v)return;bar.dataset.de=nom+'|'+v;bar.innerHTML=`${ret?`<button class="rond" data-a="va" data-v="${esc(v)}" aria-label="Retour">${I('ret')}</button>`:''}<b>${esc(nom)}</b>`};
 const haut=parseFloat(getComputedStyle(bar).paddingTop)||0,pose=b=>{const on=b<=haut+6;if(on)ecrire();bar.classList.toggle('on',on);bar.inert=!on;if(h.matches('.mer'))h.classList.toggle('loin',on)};
 // Le titre qui s'efface garde son texte jusqu'au bout.
 if(bar.classList.contains('on'))setTimeout(ecrire,220);else ecrire();
 pose(h.getBoundingClientRect().bottom);
 guet=new IntersectionObserver(es=>{const e=es[es.length-1];if(e.target.isConnected&&page&&page.contains(e.target))pose(e.isIntersecting?1e4:e.boundingClientRect.bottom)},{rootMargin:`-${Math.round(haut+6)}px 0px 0px 0px`});guet.observe(h);
}

/* ---------- Geste de retour depuis le bord gauche ---------- */
const bord=document.querySelector('#bord');
{let x0=0,y0=0,x=0,mode=0,tr=[],b=null,corps=null,F=null;
 // Aperçu de l'écran parent, dessiné sans changer l'état de l'app.
 const apercu=v=>{const s={...S};try{Object.assign(S,{v,arg:null,scanRes:null,err:''});return V[v]()}catch(e){return''}finally{Object.assign(S,s)}};
 const pose=()=>{if(corps){corps.style.transform=`translate3d(${Math.max(0,x)*.6}px,0,0)`;corps.style.opacity=1-Math.min(.6,x/innerWidth);return}const p=Math.max(0,Math.min(1,x/innerWidth)),g=fant.firstChild;if(F){const s=suit(p);Object.assign(page.style,s[0]);Object.assign(g.style,s[1]);F.pose(p);if(bar.classList.contains('on'))bar.style.opacity=1-p;return}page.style.transform=`translate3d(${p*100}%,0,0)`;if(g){g.style.transform=`translate3d(${-28*(1-p)}%,0,0)`;g.style.opacity=.45+.55*p}if(bar.classList.contains('on'))bar.style.opacity=1-p};
 // Avec un élément partagé, l'écran s'efface sous le doigt pendant que la photo rejoint sa carte.
 const suit=p=>[{transform:`translate3d(${p*46}%,0,0) scale(${1-.1*p})`,opacity:1-Math.pow(p,1.4)},{transform:`scale(${.94+.06*p})`,opacity:.35+.65*p}];
 bord.addEventListener('touchstart',e=>{if(mode===1){fin(e);mode=-1;return}mode=-1;if(e.touches.length>1||!page||app.querySelector('.feuille'))return;corps=['quiz','semaine'].includes(S.v)?page.querySelector('.corps'):null;b=corps?page.querySelector('[data-a=qret],[data-a=seRet]'):page.querySelector('[aria-label="Retour"]');if(!b)return;x0=e.touches[0].clientX;y0=e.touches[0].clientY;x=0;tr=[[e.timeStamp,x0]];mode=0},{passive:true});
 bord.addEventListener('touchmove',e=>{if(mode<0)return;const t=e.touches[0],dx=t.clientX-x0,dy=t.clientY-y0;
  if(!mode){if(Math.abs(dx)<5&&Math.abs(dy)<5)return;if(dx<=Math.abs(dy))return mode=-1;mode=1;
   if(!corps){const f0=vols[0],m=new DOMMatrix(getComputedStyle(page).transform);x0-=f0&&f0.avance?(1-f0.avance())*innerWidth:m.a===1?Math.max(0,m.e):0;tour++;vider();F=null;const v=b.dataset.v,g=document.createElement('div');g.className='page net vrai';g.innerHTML=apercu(v);g.style.marginTop=-(hauteurs[v]||0)+'px';fant.append(desarme(g));fant.className='sous';page.classList.add('mouv');
    const P=calme()?null:depart(page,g,true);if(P&&P.A&&P.src&&estImage(P.src)&&arrivee(P,g,+page.dataset.origine.split(' ')[0])){F=decoller(P);page.style.transformOrigin=milieu(scrollY);g.style.transformOrigin=milieu(hauteurs[v]||0)}}}
  if(e.cancelable)e.preventDefault();x=dx;tr.push([e.timeStamp,t.clientX]);tr=tr.filter(q=>e.timeStamp-q[0]<90);pose()},{passive:false});
 const fin=ev=>{if(mode!==1)return;mode=-1;const a=tr[0],z=tr[tr.length-1],v=z[0]>a[0]&&ev.timeStamp-z[0]<90?(z[1]-a[1])/(z[0]-a[0]):0,w=innerWidth,oui=ev.type==='touchend'&&(v>.35||x>w*.45&&v>-.2);
  if(corps){const c=corps;if(oui){tac();A[b.dataset.a]()}else{const de=c.style.cssText;c.style.cssText='';joue(c,[{transform:`translate3d(${Math.max(0,x)*.6}px,0,0)`,opacity:.8},{transform:'none',opacity:1}],260)}return}
  const p=page,g=fant.firstChild,t=tour,k=Math.max(0,Math.min(1,x/w)),ms=oui?Math.max(140,Math.min(340,w*(1-k)/Math.max(v,.8))):300,fini=()=>{p.style.transform='';bar.style.opacity='';if(t!==tour)return;if(oui){sensForce='rien';try{const w=b.dataset.v;va(w)}finally{sensForce=null}}vider()};
  if(oui)tac();
  if(F){const f=F,s=suit(oui?1:0),de=[p,g].map(e=>({transform:e.style.transform,opacity:e.style.opacity}));F=null;[p,g].forEach((e,i)=>Object.assign(e.style,s[i]));const d=Math.max(240,ms);joue(p,[de[0],s[0]],d,{easing:RESSORT});joue(g,[de[1],s[1]],d,{easing:RESSORT});f.anime(k,oui?1:0,d).then(()=>{p.style.opacity='';fini()});return}
  if(g)joue(g,[{transform:g.style.transform,opacity:g.style.opacity},{transform:oui?'none':'translate3d(-28%,0,0)',opacity:oui?1:.45}],ms);
  if(calme())return fini();
  const an=p.animate([{transform:p.style.transform},{transform:oui?'translate3d(100%,0,0)':'none'}],{duration:ms,easing:GLISSE,fill:'both'});an.finished.then(()=>{fini();an.cancel()}).catch(()=>{p.style.transform='';bar.style.opacity=''})};
 bord.addEventListener('touchend',fin);bord.addEventListener('touchcancel',fin);
 // Un simple appui sur le bord revient à l'élément placé dessous.
 bord.addEventListener('click',e=>{bord.style.pointerEvents='none';const u=document.elementFromPoint(e.clientX,e.clientY);bord.style.pointerEvents='';const c=u&&u.closest('button,summary,label,input,select');if(c)c.click()});
}

/* ---------- Tirer pour synchroniser, sur Sport ---------- */
const anneau=document.querySelector('#tirage');
function surSport(p){
 anneau.className='';if(p.dataset.vue!=='sport')return;let y0=0,x0=0,d=0,mode=-1,pret=false;const cercle=anneau.querySelector('circle');
 p.addEventListener('touchstart',e=>{if(mode===1){mode=-1;remet();return}mode=e.touches.length===1&&scrollY<=0&&!S.busy&&D.gh.jeton&&!e.target.closest('input,select')?0:-1;y0=e.touches[0].clientY;x0=e.touches[0].clientX;d=0;pret=false},{passive:true});
 p.addEventListener('touchmove',e=>{if(mode<0)return;const t=e.touches[0],dy=t.clientY-y0;
  if(!mode){if(Math.abs(dy)<4)return;if(dy<0||Math.abs(t.clientX-x0)>dy||scrollY>0)return mode=-1;mode=1;y0=t.clientY}
  if(e.cancelable)e.preventDefault();const brut=Math.max(0,t.clientY-y0);d=130*(1-Math.exp(-brut/190));p.style.transform=`translate3d(0,${d}px,0)`;
  const k=Math.min(1,d/66);anneau.className='on';anneau.style.opacity=k;cercle.style.strokeDashoffset=1-k*.86;anneau.firstElementChild.style.transform=`rotate(${k*200}deg)`;
  if((k===1)!==pret){pret=k===1;if(pret)tac()}},{passive:false});
 const remet=()=>{const de=p.style.transform;p.style.transform='';anneau.className='';anneau.style.opacity='';anneau.firstElementChild.style.transform='';joue(p,[{transform:de||'none'},{transform:'none'}],360)};
 const fin=async()=>{if(mode!==1)return;mode=-1;if(!pret)return remet();
  const de=p.style.transform;p.style.transform='translate3d(0,58px,0)';joue(p,[{transform:de},{transform:'translate3d(0,58px,0)'}],240);anneau.className='on tourne';anneau.firstElementChild.style.transform='';
  const t=Date.now();await A.sync();const r=600-(Date.now()-t);if(r>0)await new Promise(z=>setTimeout(z,r));if(p.isConnected&&p===page){tac();remet()}};
 p.addEventListener('touchend',fin);p.addEventListener('touchcancel',fin);
}

/* ---------- Curseurs à crans ---------- */
// Le doigt peut partir de n'importe où sur la ligne ; le pouce glisse d'un cran à l'autre.
const curseur=(id,min,max,val,mots,nom)=>{const n=max-min;return`<span class="glis" style="--p:${(val-min)/n};--n:${n}"><input id="${id}" type="range" min="${min}" max="${max}" step="1" value="${val}" aria-label="${esc(nom)}" ${mots?`data-w="${esc(mots.join('|'))}" aria-valuetext="${esc(mots[val-min])}"`:''}><span class="rail"><i></i></span><span class="crans">${'<i></i>'.repeat(n+1)}</span><span class="pouce"></span></span>`};
const placer=t=>{const g=t.closest('.glis');if(!g)return;const p=(t.value-t.min)/(t.max-t.min);if(g.style.getPropertyValue('--p')===String(p))return;g.style.setProperty('--p',p);if(t.dataset.w)t.setAttribute('aria-valuetext',t.dataset.w.split('|')[t.value-t.min]);tac()};
{let g=null,x0=0,y0=0,mode=0;
 const met=x=>{const i=g.querySelector('input'),r=g.getBoundingClientRect(),v=Math.round(+i.min+Math.max(0,Math.min(1,(x-r.left-15)/(r.width-30)))*(i.max-i.min));if(+i.value!==v){i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))}};
 document.addEventListener('pointerdown',e=>{g=e.target.closest&&e.target.closest('.glis');if(!g)return;x0=e.clientX;y0=e.clientY;mode=0;g.classList.add('tenu')},{passive:true});
 document.addEventListener('pointermove',e=>{if(!g)return;if(!mode&&Math.abs(e.clientX-x0)<4)return;mode=1;met(e.clientX)},{passive:true});
 const fin=e=>{if(!g)return;if(!mode&&e.type==='pointerup'&&Math.abs(e.clientY-y0)<8)met(e.clientX);g.classList.remove('tenu');g=null};
 document.addEventListener('pointerup',fin);document.addEventListener('pointercancel',fin)}

/* ---------- Clavier, veille, démarrage ---------- */
document.addEventListener('touchstart',()=>{},{passive:true});
if(window.visualViewport){let grand=innerHeight,large=innerWidth;const vv=visualViewport,voir=()=>{const e=document.activeElement,saisit=!!e&&e.matches('input:not([type=range]):not([type=checkbox]),textarea');document.documentElement.classList.toggle('clavier',saisit&&grand-vv.height*vv.scale>140)};
 vv.addEventListener('resize',voir);addEventListener('resize',()=>{if(innerWidth!==large){large=innerWidth;grand=innerHeight}grand=Math.max(grand,innerHeight)});document.addEventListener('focusin',voir);
 // Certaines versions d'iOS gardent un écran raccourci après le clavier : on force une nouvelle mesure.
 document.addEventListener('focusout',()=>setTimeout(()=>{voir();const e=document.activeElement;if(!autonome()||e&&e.matches('input,textarea,select')||grand-innerHeight<5)return;const y=scrollY;app.style.display='none';void app.offsetHeight;app.style.display='';scrollTo(0,y)},180))}
document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('pause',document.hidden));
function ouvrir(){const d=$('#demarrage');if(!d)return;if(getComputedStyle(d).display==='none')return d.remove();const f=()=>{if(calme())return joue(d,[],0).then(()=>d.remove());const c=crete(),i=d.querySelector('img');d.append(c);if(i){i.style.opacity=0;joue(i,[{opacity:1,transform:'none'},{opacity:0,transform:'translate3d(0,-26px,0) scale(.9)'}],300,{easing:'ease-in'})}if(page)grouper(page,260);lever([d],700).then(()=>d.remove())};Promise.race([document.fonts?document.fonts.ready:0,new Promise(z=>setTimeout(z,600))]).then(()=>requestAnimationFrame(()=>requestAnimationFrame(f)))}
