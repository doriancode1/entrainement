// Mon frigo : ce qu'il reste à la maison, noté par quantité. La liste de courses le retire, les menus le finissent d'abord.
// D.achats.frigo = {id: {n, q, le, m}} : quantité dans l'unité de l'ingrédient (g, ml, pièce) au jour « le », avant le repas numéro m. q = 0 : fini.
// Rien n'est décompté à la main : les plats prévus depuis ce jour-là font baisser le stock tout seuls.
const okFrigo=x=>{x=obj(x);const n=txt(x.n).trim().slice(0,60);return n&&estDate(x.le)?{n,q:num(x.q,0,2e4)||0,le:x.le,m:num(x.m,0,3)||0}:null};
const repasPasses=()=>REPAS.filter(k=>passeK(auj(),k)).length;
const besoinF=(r,d,k)=>{const f=portions(r,d,k)/2,o=[];for(const x of r.i){const[q,u,n]=x.split('|');if(!n||estEau(n))continue;const e=trouveI(n);o.push([cleI(n),e?enBaseI((+q||0)*f,txt(u).trim(),e,n)||0:1,e?cleI(n):cleI(n)+'|'+txt(u).trim()])}return o};
// Ce qui restera au matin du jour demandé, une fois mangés les plats prévus d'ici là.
function stockF(jusque=auj()){
 const F=achats().frigo,S0=new Map();let debut=jusque;for(const id in F)if(F[id].q>0){S0.set(id,{...F[id],e:trouveI(F[id].n)});if(F[id].le<debut)debut=F[id].le}
 if(!S0.size)return S0;
 for(let l=lundi(debut);l<jusque;l=plus(l,7)){const B=new Map(),K=new Map();
  for(const d of joursSe(l))if(d>=debut&&d<jusque)REPAS.forEach((k,i)=>{const r=recette(obj(D.plan[d])[k]);if(r)for(const[id,b,c]of besoinF(r,d,k)){const s=S0.get(id);if(!s||d<s.le||d===s.le&&i<s.m)continue;B.set(id,(B.get(id)||0)+b);K.set(id,c)}});
  for(const[id,b]of B){const s=S0.get(id);if(!s.e){s.q=0;continue}
   // Acheté cette semaine-là : le paquet a servi d'abord, le frigo a complété.
   let achete=0;if(D.courses[l+K.get(id)]===true){const net=Math.max(0,b-s.q);achete=!net?0:s.e.c==='vrac'?net:Math.ceil(net/s.e.t-.05)*s.e.t}
   s.q=Math.max(0,s.q-Math.max(0,b-achete))}}
 for(const[id,s]of S0)if(s.q<=(s.e?s.e.t*.01:0))S0.delete(id);return S0}
// Avant d'oublier les courses d'une semaine passée, le stock repart du lundi.
function figeF(){const l=lundi(auj()),F=achats().frigo;if(!Object.values(F).some(x=>x.le<l))return;const s=stockF(l);ecrisA(a=>{for(const id in a.frigo){const x=a.frigo[id];if(x.le>=l)continue;const y=s.get(id);if(y)a.frigo[id]={n:x.n,q:rondF(y.q),le:l,m:0,vu:x.vu||x.le};else delete a.frigo[id]}})}
const rondF=q=>Math.round(q*100)/100;
/* ---------- Comprendre ce qui est écrit ou dicté ---------- */
const NOMBRES={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,douze:12,quinze:15,vingt:20,cent:100},UNITESF='kg|kilos?|g|gr|grammes?|ml|cl|dl|litres?|l|tranches?|gousses?|paquets?|sachets?|bo[iî]tes?|bouteilles?|pots?|briques?|barquettes?|bottes?|brins?|feuilles?|poign[ée]es?|verres?|morceaux?|filets?|pav[ée]s?|steaks?|portions?';
function lireFrigo(t){const o=[];
 for(let s of txt(t).replace(/’/g,"'").split(/[;\n]+|\.(?!\d)|,(?!\d)|,(?=\d+\s*(?:kg|g|ml|cl|l)\b)(?<=[a-zà-ÿœ] ?,)|(?<=[a-zà-ÿœ] ?),|\s(?:et|puis|plus)\s(?!demi)/i)){
  s=s.replace(/\s+/g,' ').trim().replace(/^(?:et |puis |aussi )+/i,'').replace(/^(?:il (?:me|nous|m'en|nous en|y a|en) ?(?:reste|a)?|j'ai|on a|nous avons)\s*(?:encore |aussi |plus que )*/i,'').replace(/^(?:environ|à peu près|presque|encore)\s+/i,'');if(!s)continue;
  let q=null,u='',m;
  if(m=/^(?:la |une )?moiti[ée] (?:d'un[e]? |d'|du |de la |de l'|des |de )/i.exec(s)){q=.5;s=s.slice(m[0].length)}
  else if(m=/^(?:un |une )?demi[- ]?e?\s?/i.exec(s)){q=.5;s=s.slice(m[0].length)}
  else if(m=/^(\d+(?:[.,]\d+)?)\s*/.exec(s)){q=+m[1].replace(',','.');s=s.slice(m[0].length)}
  else if(m=/^([a-zé]+)\s+/i.exec(s)){const v=NOMBRES[m[1].toLowerCase()];if(v){q=v;s=s.slice(m[0].length);if(v===100||(m=/^cents?\s+/i.exec(s))){if(v!==100){q=v*100;s=s.slice(m[0].length)}}}}
  if(m=new RegExp('^('+UNITESF+')(?![a-zà-ÿœ])\\s*(?:et demie?\\s*)?(?:de la |de l\'|du |des |de |d\')?','i').exec(s)){if(/et demie?/i.test(m[0])&&q)q+=.5;u=m[1].toLowerCase();s=s.slice(m[0].length);if(q==null)q=1}
  if(m=/^(?:un |le )?(?:petit )?(?:peu|reste|fond|bout) (?:de la |de l'|du |des |de |d')/i.exec(s)){s=s.slice(m[0].length);q=null;u=''}
  s=s.replace(/^(?:de la |de l'|du |des |de |d'|le |la |les |l')/i,'').trim().slice(0,60);if(/[a-zà-ÿœ]{2}/i.test(s)&&!(q!=null&&q<=0))o.push({n:s,q,u})}
 return o.slice(0,40)}
// Sans quantité dite : un demi-paquet, ou deux pièces.
const doseF=e=>!e?1:e.b==='p'?e.t>1?Math.ceil(e.t/2):1:e.c==='vrac'?(e.pi?e.pi*2:300):e.t/2;
const pasF=e=>!e?1:e.b==='p'?1:e.c==='vrac'&&e.pi?e.pi:[500,250,100,50,25,10].find(x=>x<=e.t/4)||5;
const parPiece=e=>!!e&&(e.b==='p'||e.c==='vrac'&&e.pi>0);
const combienF=(e,q)=>!e?'Oui':parPiece(e)?enQ(Math.max(.25,Math.round((e.b==='p'?q:q/e.pi)*4)/4),''):poidsT(q>=20?Math.round(q/5)*5:q,e.b);
// Quantité et nom : « 3 œufs », « 200 g de feta ».
const direF=(e,q,n)=>{const v=combienF(e,q);return!e?n:parPiece(e)?`${v} ${e.b==='p'&&q<2||e.b!=='p'&&q/e.pi<1.9?seul(e.n):e.n}`:`${v} ${/^[aeiouyhâéèêœ]/i.test(e.n)?'d\'':'de '}${e.n}`};
/* ---------- Ce que les dernières courses ont laissé ---------- */
function probableF(){const F=achats().frigo,l0=lundi(auj()),o=new Map();
 for(const l of[plus(l0,-7),l0]){if(!Object.keys(D.courses).some(k=>k.startsWith(l)&&D.courses[k]===true))continue;
  const plats=joursSe(l).flatMap(d=>REPAS.map(k=>[d,k,recette(obj(D.plan[d])[k])])).filter(x=>x[2]);
  const encore=new Map();for(const[d,k,r]of plats)if(d>=auj())for(const[id,b]of besoinF(r,d,k))encore.set(id,(encore.get(id)||0)+b);
  for(const x of listeC(plats,[],l,true)){const e=trouveI(x.n);if(!e||e.pl||F[x.id]||D.courses[x.k]!==true)continue;const p=prixLigne(x,optSemaine().mag),q=p.reste+(p.reste>0?encore.get(x.id)||0:0);if(p.reste>0&&p.reste/p.contenu>=.15)o.set(x.id,{id:x.id,e,q:rondF(q),v:p.prix/p.paquets*p.reste/p.contenu})}}
 return[...o.values()].sort((a,b)=>b.v-a.v).slice(0,6)}
/* ---------- Finir les restes ---------- */
// Poids d'un reste dans le choix des plats : le frais qui coûte passe avant l'épicerie qui se garde.
const poidsF=s=>{if(!s.e)return 2;const v=s.e.p*s.q/s.e.t,w=Math.max(2,Math.min(8,2+v*2.5));return'ES'.includes(s.e.r)||s.e.pl?w*.25:w};
const utiliseF=(r,st,d=auj(),k='soir')=>{if(!st.size)return[];const m=new Map();for(const[id,b]of besoinF(r,d,k))if(st.has(id))m.set(id,(m.get(id)||0)+b);return[...m].map(([id,b])=>{const s=st.get(id);return{s,v:poidsF(s)*Math.min(1,b/s.q)}}).sort((a,b)=>b.v-a.v)};
const nomsF=l=>enPhrase(l.map(x=>x.s.e?x.s.e.n:x.s.n));
const pourFinir=(r,st,d,k)=>{const l=utiliseF(r,st,d,k).filter(x=>x.v>=.6).slice(0,2);return l.length?'Pour finir : '+nomsF(l):''};
const ideesF=st=>toutesR().filter(r=>r.m!=='encas'&&mangeable(r)).map(r=>({r,l:utiliseF(r,st)})).map(x=>({...x,v:som(x.l,y=>y.v)})).filter(x=>x.v>=.6).sort((a,b)=>b.v-a.v).slice(0,6);
/* ---------- Écran ---------- */
const nbF=()=>stockF().size;
const entreeF=()=>{const n=nbF();return`<button class="ligne fr-entree" data-cle="fr-e" data-a="va" data-v="frigo"><span class="rond">${I('frigo')}</span><span><b>Mon frigo</b><br><span class="doux petit">${n?`${n} reste${n>1?'s':''} à utiliser`:'Dis ce qu\'il te reste'}</span></span>${I('av')}</button>`};
VUES.frigo=()=>{const st=stockF(),F=achats().frigo,l=[...st].sort((a,b)=>(a[1].e?a[1].e.n:a[1].n).localeCompare(b[1].e?b[1].e.n:b[1].n,'fr')),pr=probableF(),id=ideesF(st),hab=['Œufs','Carottes','Oignons','Tomates','Crème','Riz','Pâtes','Fromage râpé','Yaourt nature','Pommes de terre'].filter(n=>{const e=trouveI(n);return e&&!st.has(e.id)&&!pr.some(x=>x.id===e.id)}).slice(0,8);
 return`<section class="vue frigoV">${tete('Mon frigo',['courses','frigo'])}
 <p class="doux">La liste de courses retire ce que tu as, et tes menus le finissent d'abord.</p>
 <div class="co-ajout" data-cle="fr-aj"><div class="co-champ"><input id="fr-nom" maxlength="300" enterkeyhint="done" autocomplete="off" placeholder="3 œufs, 200 g de feta" aria-label="Ce qu'il te reste"><button class="rond" data-a="frAjout" aria-label="Ajouter au frigo">${I('plus')}</button></div><div class="defile">${hab.map(n=>`<button class="puce" data-a="frAjout" data-v="${n}">${n}</button>`).join('')}</div></div>
 ${l.length?`<div class="liste fr-liste">${l.map(([k,s])=>{const n=s.e?s.e.n:s.n,j=ecart(F[k].vu||F[k].le,auj()),v=s.e&&s.e.c==='vrac'&&s.e.pi?'Environ '+poidsT(Math.round(s.q/10)*10,'g'):'',vieux=j>6&&!(s.e&&'ES'.includes(s.e.r))?`Noté il y a ${j} jours, à vérifier`:'';return`<div class="fr-ligne" data-glisse data-cle="fr-${esc(k)}"><span><b>${esc(maj(n))}</b>${v||vieux?`<small class="${vieux?'rec':'doux'}">${vieux||v}</small>`:''}</span>${s.e?`<button class="rond" data-a="frMoins" data-v="${esc(k)}" aria-label="Moins : ${esc(n)}">−</button><b class="fr-q" aria-live="polite">${combienF(s.e,s.q)}</b><button class="rond" data-a="frPlus" data-v="${esc(k)}" aria-label="Plus : ${esc(n)}">+</button>`:`<button class="rond" data-a="frMoins" data-v="${esc(k)}" aria-label="Retirer : ${esc(n)}">${I('x')}</button>`}</div>`}).join('')}</div>`:''}
 ${pr.length?`<div class="bloc" data-cle="fr-pr"><h2>Sans doute encore là</h2><p class="doux petit">D'après tes dernières courses et les plats prévus. Touche ce qu'il te reste vraiment.</p><div class="puces">${pr.map(x=>`<button class="puce" data-a="frProb" data-v="${esc(x.id)}">${esc(direF(x.e,x.q))}</button>`).join('')}</div></div>`:''}
 ${id.length?`<div class="bloc" data-cle="fr-id"><h2>Pour ne rien perdre</h2><div class="rangee platsC fr-idees">${id.map(x=>`<button data-cle="fi-${esc(x.r.id)}" data-a="rec" data-v="${esc(x.r.id)}">${photo(x.r)}<span>${esc(x.r.n)}</span><small class="doux">${esc(maj(nomsF(x.l.filter(y=>y.v>=.3).slice(0,3))))}</small></button>`).join('')}</div><button class="btn" data-a="seOuvre">Prévoir ma semaine avec</button></div>`:''}
 ${st.size&&D.gh.jeton?`<button class="btn sec" data-a="frClaude">Demander une recette à Claude</button>`:''}</section>`};
// Pour Claude : les restes en toutes lettres, sans rien d'autre.
const resteTexte=st=>[...st.values()].slice(0,15).map(s=>s.e?direF(s.e,s.q):s.n).join(', ');
/* ---------- Actions ---------- */
const poserF=(id,n,q)=>ecrisA(a=>{a.frigo[id]={n:txt(n).slice(0,60),q:rondF(Math.max(0,Math.min(2e4,q))),le:auj(),m:repasPasses()}});
const bougeF=(id,s)=>{const x=stockF().get(id);if(!x)return;const p=pasF(x.e),q=s<0&&x.q<=p*1.01?0:x.q+s*p;poserF(id,x.n,x.e?q:0);save();render()};
Object.assign(ACTIONS,{
 frAjout(v){const c=$('#fr-nom'),l=lireFrigo(v||c.value);if(!l.length){if(c)c.focus();return}const st=stockF(),dits=[];
  for(const x of l){const e=trouveI(x.n),id=cleI(x.n);let q=x.q==null?doseF(e):e?enBaseI(x.q,/^(morceau|filet|pav|steak|portion)/.test(plat(x.u))?'':x.u,e,x.n):1;if(!(q>0))q=doseF(e);
   // Dire deux fois le même aliment dans une phrase additionne ; le redire plus tard corrige.
   if(dits.includes(id)&&e)q+=st.get(id).q;st.set(id,{q});dits.push(id);poserF(id,e?e.n:x.n.toLowerCase(),q)}
  if(!save())return;if(!v)c.value='';render()},
 frClaude(){brouillons.cuisine=('Utiliser : '+resteTexte(stockF())).slice(0,300);S.filtre='tout';S.cher='';va('cuisine');const c=$('#creer');if(c)c.scrollIntoView({block:'center'})},
 frPlus(id){bougeF(id,1)},frMoins(id){bougeF(id,-1)},
 frProb(id){const x=probableF().find(y=>y.id===id);if(!x)return;poserF(id,x.e.n,x.q);save();render()}});
ACTIONS_TACTILES.push('frAjout','frPlus','frMoins','frProb');
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='fr-nom'){e.preventDefault();A.frAjout()}});
