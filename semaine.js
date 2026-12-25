// Préparer la semaine : repas à couvrir, envies, budget, choix des plats.
const REPAS=['matin','midi','soir'],NOMK={matin:'Petit-déjeuner',midi:'Déjeuner',soir:'Dîner'},NOMKS={matin:['petit-déjeuner','petits-déjeuners'],midi:['déjeuner','déjeuners'],soir:['dîner','dîners']};
const optSemaine=()=>({mag:'lidl',budget:null,repas:['matin','soir'],envies:[],texte:'',...obj(D.semaine)});
// Les repas que le foyer prépare, toujours dans l'ordre de la journée.
const repasPrevus=()=>{const r=lst(optSemaine().repas);return REPAS.filter(k=>r.includes(k))};
// Ceux d'un jour donné : les repas prévus, plus un plat déjà posé à un autre moment, pour ne jamais l'oublier.
const repasDu=d=>{const p=repasPrevus();return REPAS.filter(k=>p.includes(k)||prevue(d,k))};
const joursSe=l=>[0,1,2,3,4,5,6].map(i=>plus(l,i)),genreK=k=>k==='matin'?'matin':'repas';
// Un repas d'aujourd'hui dont l'heure est passée n'est plus à prévoir.
const passeK=(d,k)=>d<auj()||d===auj()&&new Date().getHours()>={matin:11,midi:15,soir:22}[k];
// Le lundi de la semaine que couvrent les courses : celle en cours, ou la prochaine si on vient de la préparer.
const semaineCourses=()=>{const l=lundi(auj()),c=obj(D.semaine).courses;return c===plus(l,7)?c:l};
const eur0=n=>nf.format(Math.round(n))+'\u00a0€';

/* ---------- Envies ---------- */
// Chaque envie : nom, photo, ce qui la reconnaît. « fond » : une façon de cuisiner, qui peut revenir toute la semaine.
const ENVIES_SE=[['pates','Pâtes','pates',/\b(pates?|spaghetti|penne|tagliatelles?|gnocchi|lasagnes?|macaroni|coquillettes?)\b/],
 ['asie','Asiatique','wok',/\b(wok|soba|miso|tamari|sauce soja|dahl|nouilles?|poke|pak choi|gingembre|thai|udon|ramen)\b/],
 ['poisson','Poisson','saumon',null],
 ['reconfort','Réconfortant','gratin',/\b(gratin|risotto|soupe|veloute|dahl|chili|puree|farcie?s?|parmentier|burger|quiche|curry|mijote|lasagnes?|tajine)\b/,1],
 ['veg','Sans viande','legumes',null,1],['rapide','Rapide','omelette',null,1],
 ['frais','Frais','mangue',/\b(salade|bowl|poke|concombre|froide?|gaspacho|tartare|crudites?)\b/,1],
 ['epice','Épicé','chili',/\b(curry|cumin|chili|piment|harissa|paprika|gingembre|epice)\b/],['viande','Viande','boeuf',null]];
const traits=new WeakMap();
// Ce qu'il faut savoir d'une recette pour composer : envies, source de protéines, ingrédients.
function traitsDe(r){let t=traits.get(r);if(t)return t;const al=alDe(r),n=plat(r.n),ing=r.i.map(x=>{const[q,u,nom,ra]=x.split('|');return{q:+q||0,u:u||'',n:nom||'',r:ra||'Épicerie',k:cleIng(nom||'',u||'')}}),tout=' '+n+' '+ing.map(x=>plat(x.n)).join(' ; ');
 const e=new Set(ENVIES_SE.filter(([k,,,re])=>k==='poisson'?al.includes('poisson'):k==='viande'?al.includes('viande'):k==='veg'?!al.includes('viande')&&!al.includes('poisson'):k==='rapide'?r.t<=20:re.test(['reconfort','frais','pates'].includes(k)?n:tout)).map(x=>x[0]));
 const pr=[['poisson',/\b(saumon|cabillaud|thon|sardines?|crevettes?|truite|maquereau|colin|lieu|merlu|dorade|moules?|haddock)\b/],['volaille',/\b(poulet|dinde|canard|volaille)\b/],['viande',/\b(boeuf|porc|veau|agneau|jambon|steak|lardons?|saucisses?|chorizo)\b/],['soja',/\b(tofu|tempeh|edamame)\b/],['legumineuse',/\b(lentilles?|pois chiches?|haricots (rouges?|blancs?|noirs?)|feves?)\b/],['oeuf',/\boeufs?\b/]].find(x=>x[1].test(tout));
 traits.set(r,t={e,ing,pr:pr?pr[0]:'',frais:new Set(ing.filter(x=>x.r!=='Épicerie').map(x=>x.k))});return t}
const cleIng=(n,u)=>n.toLowerCase().split(' ').map(w=>w.length>3?w.replace(/[sx]$/,''):w).join(' ')+'|'+u;
// Texte libre : « du curry, pas de poivron, pas cher ».
function lireTexte(t){t=' '+plat(t).replace(/’/g,"'");const non=[],mots=new Set('avec sans pour plus moins tres bien plat plats semaine quelque chose peu beaucoup envie envies repas soir midi matin dans chaud chauds bon bons cher chers manger faire aime aimerais voudrais'.split(' '));
 const cher=/\b(pas|rien) (de )?(trop )?cher|economi|petit budget/.test(t);t=t.replace(/\b(pas|rien) (de )?(trop )?chers?\b/g,' ').replace(/\bviandes? rouges?\b/g,'boeuf').replace(/\bfruits? a coques?\b/g,'noix').replace(/\bfruits? de mer\b/g,'crevette');
 // « pas de lentilles ni de tofu », « je n'aime pas les épinards », « allergique aux noix » : tout ce qui est refusé.
 t=t.replace(/\b(?:pas (?:trop |beaucoup )?(?:de |d'|du |des |les? |la |l')|sans |ni (?:de |d'|les? |la |l')?|evite[rz]? (?:le |la |les |l'|de |d')?|zero |(?:deteste|allergi(?:qu)?es?) (?:les? |la |l'|aux? |a la |a l'))([a-z]{3,})((?:(?:,| et) (?:de |d')[a-z]{3,}| ou (?:de |d')?[a-z]{3,})*)/g,(_,m,s)=>{for(const x of[m,...s.split(/, | et | ou /).map(y=>y.replace(/^(de |d')/,'').trim()).filter(Boolean)])non.push(x==='noix'?x:x.replace(/[sx]$/,''));return' '});
 return{non,cher,oui:[...new Set(t.split(/[^a-z]+/).filter(m=>m.length>3&&!mots.has(m)).map(m=>m.replace(/[sx]$/,'')))].slice(0,12)}}
const contient=(r,m)=>new RegExp('\\b'+m).test(plat([r.n,...r.i.map(x=>x.split('|')[2]||'')].join(' ; ')));

// Un mot refusé peut nommer toute une famille : « fromage » écarte aussi la feta, « porc » le jambon.
const FAMILLES_NON={fromage:'feta|mozzarella|parmesan|emmental|comte|cheddar|chevre|ricotta|halloumi|gorgonzola|gruyere|roquefort',porc:'jambon|lardon|saucisse|chorizo|bacon|filet mignon',laitage:'lait\\b(?! de (?:coco|soja|amande))|yaourt|creme|skyr|feta|mozzarella|parmesan|emmental|beurre\\b(?! de cac)',legumineuse:'lentille|pois chiche|haricots (?:rouge|blanc)|edamame'};
const refuse=(r,m)=>contient(r,m)||!!FAMILLES_NON[m]&&contient(r,'(?:'+FAMILLES_NON[m]+')')||!!MOTS[m]&&alDe(r).includes(m);

/* ---------- Ce qui se cuisine, et combien ---------- */
// Tout le foyer compte : un aliment évité par une personne écarte le plat.
const mangeable=r=>{if(!permis(r))return false;const e=personnes().flatMap(p=>lst(p.evite)).concat(typeof evitesFoyer==='function'?[...evitesFoyer()]:[]).map(x=>EVITE[x]||x);return!e.length||!alDe(r).some(a=>e.includes(a))};
const adapteSe=()=>obj(D.rythme).adapte!==false;
const accordSe=(r,d)=>{if(!adapteSe())return{n:0,pourquoi:''};const a=obj(accord(r,d));return{n:num(a.n,0,3)||0,pourquoi:txt(a.pourquoi)}};
const partsSe=(r,d,k)=>num(portions(r,d,k),.25,40)||1;
const prixPlat=(r,d,k,mag)=>{const p=partsSe(r,d,k),c=coutRecette(r,p,mag);return Number.isFinite(c)?c:Number.isFinite(r.cout)?r.cout*p/2:null};
// Prix des paquets à acheter, avec le même calcul que la liste de courses. null si trop d'articles sont sans prix.
function prixPlan(plan,mag){const plats=[];for(const d in plan)for(const k in plan[d]){const r=recette(plan[d][k]);if(r)plats.push([d,k,r])}
 // Ce qui est noté « déjà à la maison » cette semaine-là ne compte pas ici non plus.
 let t=0,sans=0,ok=0;for(const x of listeC(plats,[],plats.length?lundi(plats[0][0]):undefined)){if(etatC(x)==='m'){ok++;continue}const v=prixLigne(x,mag).prix;if(Number.isFinite(v)){t+=v;ok++}else sans++}
 return{total:ok&&ok>=sans?cent(t):null,sans,n:plats.length}}

/* ---------- Le moteur ---------- */
const hasard=g=>()=>{g=g+0x6D2B79F5|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const grainede=t=>[...String(t)].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261);
const LIMITE={'Moins de 15 min':25,'15 à 30 min':35};
// Note d'un plat pour un repas, sans regarder les autres repas.
function noteSe(r,d,k,o,tx){const t=traitsDe(r),lim=k==='matin'?15:(LIMITE[obj(D.profil).temps]||60)+([0,6].includes(pd(d).getDay())?10:0);
 // « Proposer autre chose » : les plats déjà montrés passent après, sans jamais descendre sous ce qui convient à un jour de placebo ou de règles.
 const n=accordSe(r,d).n,vus=lst(o.vus),dejaVu=!vus.length?0:(vus.includes(r.id)?5:0)+(n<2&&adapteSe()&&(rythme(d)||{}).confort?7:0);
 let s=n*2.2+(favori(r.id)?2:0)+(r.s-7)*.3+(o.neuves.includes(r.id)?4:0)-dejaVu-Math.max(0,Math.min(5,(r.t-lim)/6));
 for(const[e,,,,fond]of ENVIES_SE)if(fond&&o.envies.includes(e)&&t.e.has(e))s+=1.6;
 return s+Math.min(6,tx.oui.filter(m=>contient(r,m)).length*3)}
/* composer({l, cases:[[date,repas]], envies, texte, budget, mag, graine, garde:{'date|repas':id}, ecarte:[ids], neuves:[ids]})
   rend {plan, total, sans, budget, ecart, mini, vides}. Même graine et mêmes réglages : même semaine. */
const composer=o=>finirG(composerPas(o)),finirG=g=>{let r;do r=g.next();while(!r.done);return r.value};
// Le même calcul par petits morceaux : chaque « yield » est un endroit où l'écran peut passer devant.
function* composerPas(o={}){
 o={...optSemaine(),garde:{},ecarte:[],neuves:[],...o};const l=o.l||lundi(auj()),cases=o.cases||joursSe(l).flatMap(d=>repasPrevus().map(k=>[d,k])),tx=lireTexte(o.texte),rnd=hasard(grainede(l+'|'+(o.graine||0))),mag=o.mag,budget=o.budget>0?o.budget:null;
 const interdit=r=>tx.non.some(m=>refuse(r,m)),bons=toutesR().filter(r=>r.m!=='encas'&&!o.ecarte.includes(r.id)&&mangeable(r)&&!interdit(r)),veg=o.envies.includes('veg');
 const pool={};for(const m of['matin','repas']){let a=bons.filter(r=>r.m===m);if(veg){const b=a.filter(r=>!alDe(r).includes('viande'));if(b.length)a=b}pool[m]=a}
 const themes=ENVIES_SE.filter(e=>!e[4]&&o.envies.includes(e[0])).map(e=>e[0]),hier=joursSe(plus(l,-7)).map(d=>obj(D.plan[d])),recent=new Set(hier.flatMap(x=>[x.midi,x.soir]));
 const C=cases.map(([d,k])=>({d,k,m:genreK(k),fixe:!!recette(o.garde[d+'|'+k]),r:null})),V0=C.map(c=>c.d+'|'+c.k),I0=new Map(V0.map((x,i)=>[x,i]));
 // Bruit par recette et par case : la graine change les choix entre plats qui se valent.
 const N=C.map(()=>new Map()),note=(i,r)=>{let v=N[i].get(r);if(v===undefined){const c=C[i];N[i].set(r,v=noteSe(r,c.d,c.k,o,tx)-(c.m==='repas'&&recent.has(r.id)?1.5:0)+rnd()*1.8)}return v},P=C.map(()=>new Map()),parts=(i,r)=>{let v=P[i].get(r);if(v===undefined)P[i].set(r,v=partsSe(r,C[i].d,C[i].k)/2);return v};
 for(let i=0;i<C.length;i++){for(const r of pool[C[i].m])note(i,r);yield}
 // État tenu à jour à chaque échange : quantités, coût, doublons, envies.
 const st=stockF(l>auj()?l:auj()),pF=new Map([...st].map(([k,s])=>[k,poidsF(s)])),usF=new Map(),numF=new Map(),besF=new Map(),besoins1=r=>{let v=besF.get(r);if(!v){v=[];for(const x of traitsDe(r).ing){const id=cleI(x.n);if(st.has(id)){const e=trouveI(x.n);v.push([id,e?enBaseI(x.q,x.u,e,x.n)||0:1])}}besF.set(r,v)}return v};
 const num1=new Map(),Q=[],memo=[],vu=[],L=new Map(),fr=new Map(),nb=new Map(),th={};let cout=0,base=0,paquets=true;
 // Chaque ingrédient a un numéro ; son prix pour une quantité donnée n'est demandé qu'une fois.
 const lignes=r=>{let v=L.get(r);if(!v)L.set(r,v=traitsDe(r).ing.map(x=>{let j=num1.get(x.k);if(j===undefined){num1.set(x.k,j=Q.length);Q.push(0);vu.push(0);memo.push(new Map())}return[j,x.q,x]}));return v};
 const prixQ=(j,x,q)=>{const c=Math.round(q*100);let v=memo[j].get(c);if(v===undefined){const id=cleI(x.n),f=st.get(id);let q1=q;if(f){if(!numF.has(id))numF.set(id,j);if(numF.get(id)===j){const e=f.e,b=e?enBaseI(q,x.u,e,x.n):0;q1=!e||b&&b-f.q<=e.t*.03+.01?0:b?q*(b-f.q)/b:q}}
  v=q1<=0||dejaLa(x.n)?0:obj(prixLigne({n:x.n,u:x.u,q:x.u?q1:Math.ceil(q1-.01),r:x.r},mag)).prix;memo[j].set(c,v=Number.isFinite(v)?v:0)}return v};
 {let a=0,b=0;for(const r of bons)for(const x of traitsDe(r).ing){Number.isFinite(obj(prixLigne({n:x.n,u:x.u,q:x.q||1,r:x.r},mag)).prix)?a++:b++}paquets=a>=b&&a>0}
 const DUP=[0,0,.8,3,8,16,26,40],dup=(m,n)=>m==='matin'?DUP[Math.min(7,n)]:n>1?1000*(n-1):0,gain=n=>[0,4,7,8,8][Math.min(4,n)]-Math.max(0,n-3)*1.5;
 function met(i,r,s){const c=C[i],t=traitsDe(r),p=parts(i,r);base+=s*note(i,r);
  // Un reste utilisé compte jusqu'à ce qu'il soit fini, pas au-delà.
  if(st.size)for(const[id,b]of besoins1(r)){const q=st.get(id).q,a=usF.get(id)||0,z=Math.max(0,a+s*b*p);base+=pF.get(id)*(Math.min(1,z/q)-Math.min(1,a/q));usF.set(id,z)}
  const n=nb.get(r.id)||0;base+=dup(c.m,n)-dup(c.m,n+s);nb.set(r.id,n+s);
  if(paquets)for(const[j,q,x]of lignes(r)){const v=vu[j]?prixQ(j,x,Q[j]):0;Q[j]+=s*q*p;vu[j]+=s;cout+=(vu[j]?prixQ(j,x,Q[j]):0)-v}else cout+=s*(prixPlat(r,c.d,c.k,mag)||0);
  if(!n&&s>0||n===1&&s<0)for(const x of t.frais){const q=fr.get(x)||0;base+=.8*(Math.max(0,q+s-1)-Math.max(0,q-1));fr.set(x,q+s)}
  if(c.m==='repas')for(const e of themes)if(t.e.has(e)){const q=th[e]||0;base+=gain(q+s)-gain(q);th[e]=q+s}}
 C.forEach(c=>{c.v={};for(const j of[-1,0,1])for(const k of REPAS)c.v[k+j]=C[I0.get(plus(c.d,j)+'|'+k)]});const voisin=(i,dj,k)=>{const c=C[i].v[k+dj];return c?c.r:null},hierSoir=C.length?recette(obj(D.plan[plus(C[0].d,-1)]).soir):null;
 // Même source de protéines deux soirs de suite : à éviter. Au déjeuner et au dîner du même jour : un peu moins grave.
 const suite=i=>{const c=C[i];if(!c.r)return 0;if(c.k==='matin')return[-1,1].filter(x=>voisin(i,x,'matin')===c.r).length*1.2;const p=traitsDe(c.r).pr;if(!p)return 0;const meme=r=>r&&traitsDe(r).pr===p,av=voisin(i,-1,'soir')||(i<2&&c.k==='soir'?hierSoir:null);return c.k==='soir'?(meme(av)?400:0)+(meme(voisin(i,1,'soir'))?400:0)+(meme(voisin(i,0,'midi'))?4:0):meme(voisin(i,0,'soir'))?4:0};
 let mu=tx.cher?.6:.25,trop=5;const valeur=()=>base-mu*cout-(budget?trop*Math.max(0,cout-budget):0);
 const pose=(i,r)=>{const c=C[i];if(c.r){base+=suite(i);const x=c.r;c.r=null;met(i,x,-1)}if(r){met(i,r,1);c.r=r;base-=suite(i)}};
 C.forEach((c,i)=>{if(c.fixe)pose(i,recette(o.garde[V0[i]]))});
 const libres=C.map((c,i)=>i).filter(i=>!C[i].fixe&&pool[C[i].m].length);
 const essaie=(i,l)=>{let b=C[i].r,vb=b?valeur():-1e9;for(const r of l){if(r===C[i].r)continue;pose(i,r);const v=valeur();if(v>vb+1e-9){vb=v;b=r}}if(C[i].r!==b)pose(i,b);return b};
 const ameliore=function*(){for(let t=0;t<5;t++){const a=valeur();for(const i of libres){essaie(i,pool[C[i].m]);yield}
   for(let x=0;x<libres.length;x++,yield)for(let y=x+1;y<libres.length;y++){const i=libres[x],j=libres[y],a=C[i].r,b=C[j].r;if(C[i].m!==C[j].m||a===b)continue;const v=valeur();pose(i,null);pose(j,a);pose(i,b);if(valeur()<=v+1e-9){pose(i,null);pose(j,b);pose(i,a)}}
   // Un petit-déjeuner qui revient plusieurs fois change partout d'un coup.
   const mat=libres.filter(i=>C[i].m==='matin');for(const u of new Set(mat.map(i=>C[i].r)))for(const n of pool.matin){const w=mat.filter(i=>C[i].r===u);if(n===u||w.length<2)continue;const v=valeur();for(const i of w)pose(i,n);if(valeur()<=v+1e-9)for(const i of w)pose(i,u);else break;yield}
   if(valeur()<=a+1e-6)break}};
 for(const i of libres){essaie(i,pool[C[i].m]);yield}yield*ameliore();
 let mini=!!o.mini;if(mini||budget&&cout>budget+.005){mu=3;trop=25;if(!mini)yield*ameliore();
  // Le budget ne tient pas : on repart de plusieurs semaines différentes et on garde la moins chère, sans jamais répéter un dîner.
  if(mini||cout>budget+.005){mini=true;mu=25;trop=0;let v=-1e9,b=null;const garde=()=>{const x=valeur();if(x>v){v=x;b=C.map(c=>c.r)}};
   for(let t=0;t<(o.essais||(C.length>14?3:6));t++){if(t){for(const i of libres)pose(i,null);for(const i of libres.map(i=>[t>1?rnd():0,i]).sort((x,y)=>x[0]-y[0]).map(x=>x[1])){essaie(i,pool[C[i].m]);yield}}yield*ameliore();garde()}
   for(const i of libres)pose(i,null);for(const i of libres)pose(i,b[i])}}
 const plan={};C.forEach(c=>{if(c.r)(plan[c.d]=plan[c.d]||{})[c.k]=c.r.id});const px=prixPlan(plan,mag);
 return{plan,...px,budget,ecart:budget&&px.total!=null?px.total-budget:null,mini:mini&&budget!=null&&px.total>budget+.005,vides:C.filter(c=>!c.r).map(c=>[c.d,c.k])}}

/* Les calculs lourds se font d'avance, entre deux images, pendant que la personne lit l'étape. Arrivée plus tôt, elle attend seulement la fin. */
const avance=new Map();let avanceT=0,avanceF=null;
const cleA=o=>jeton+JSON.stringify([o,D.prix,D.achats,D.foyer,D.favoris]);
const composeA=o=>{const c=cleA(o),x=avance.get(c);if(!x)return composer(o);if(!x.r)x.r=finirG(x.g);return structuredClone(x.r)},pretA=o=>{const x=avance.get(cleA(o));return!!x&&!!x.r};
// Prépare la liste dans l'ordre, puis appelle « fini ». Un nouvel appel remplace le précédent, sauf si un écran attend celui-ci.
function preparer(l,fini){if(avanceF&&!fini)return;clearTimeout(avanceT);avanceF=fini||null;const f=l.map(o=>{const c=cleA(o);let x=avance.get(c);if(!x){if(avance.size>7)avance.delete(avance.keys().next().value);avance.set(c,x={g:composerPas(o)})}return x});
 const pas=()=>{const t=performance.now();for(const x of f)while(!x.r){const r=x.g.next();if(r.done)x.r=r.value;else if(performance.now()-t>6)return avanceT=setTimeout(pas,4)}if(fini){avanceF=null;fini();anticiper()}};avanceT=setTimeout(pas,fini?0:200)}
// Ce que l'appui suivant demandera sans doute.
let antiT=0;const anticiper=()=>{clearTimeout(antiT);antiT=setTimeout(anticipe,260)};
function anticipe(){const p=S.v==='semaine'&&!S.seFin&&brouillonSe();if(!p)return;const o=reglSe(p),e=p.etape|0;if(!o.cases.length)return;
 preparer(e<2?[{...o,budget:null,mini:true},{...o,budget:null}]:e<3?[{...o,garde:gardeSe(p,o).g}]:[...(bilanSe(p).ecart>.5&&!p.mini?[{...o,garde:{}}]:[]),{...o,graine:p.graine+1,garde:gardeSe(p,o,1).g}])}

/* ---------- La préparation en cours ---------- */
const lunSe=()=>{const l=lundi(auj());return joursSe(l).some(d=>repasPrevus().some(k=>!passeK(d,k)))&&ecart(l,auj())<4?l:plus(l,7)};
const brouillonSe=()=>{const p=obj(D.semaine).prep;return p&&p.l>=lundi(auj())&&joursSe(p.l).some(d=>d>=auj())?p:null};
function prepSe(){let p=brouillonSe();if(!p){p={l:lunSe(),etape:0,sans:[],garde:[],ecarte:[],neuves:[],graine:0,plan:{},sig:''};dejaSe(p);D.semaine={...obj(D.semaine),prep:p}}return p}
// Un plat déjà prévu cette semaine-là reste en place, on part de lui.
const dejaSe=p=>{p.plan={};p.garde=[];p.sig='';for(const d of joursSe(p.l))for(const k of REPAS){const r=prevue(d,k);if(r&&!passeK(d,k)&&mangeable(r)){(p.plan[d]=p.plan[d]||{})[k]=r.id;p.garde.push(d+'|'+k)}}};
const casesSe=p=>joursSe(p.l).filter((_,i)=>!p.sans.includes(i)).flatMap(d=>repasPrevus().filter(k=>!passeK(d,k)).map(k=>[d,k]));
const compteSe=c=>{const n=REPAS.map(k=>[k,c.filter(x=>x[1]===k).length]).filter(x=>x[1]).map(([k,v])=>`${v}\u00a0${NOMKS[k][v>1?1:0]}`);return n.length>1?n.slice(0,-1).join(', ')+' et '+n.at(-1):n[0]||''};
const reglSe=p=>{const o=optSemaine();return{l:p.l,cases:casesSe(p),envies:lst(o.envies),texte:o.texte,budget:o.budget,mag:o.mag,ecarte:p.ecarte,neuves:p.neuves,vus:lst(p.vus),graine:p.graine}};
// Propose les plats manquants : au premier passage, après un réglage changé, ou si une recette a disparu.
const gardeSe=(p,o,force)=>{const vaut=([d,k])=>{const r=recette(obj(p.plan[d])[k]);return r&&mangeable(r)&&!p.ecarte.includes(r.id)},sig=JSON.stringify([o.l,o.cases,o.envies,o.texte,o.budget,o.mag,o.neuves,o.graine,personnes().length,adapteSe(),[...new Set(o.cases.map(c=>c[0]))].map(d=>{const y=rythme(d);return y?txt(y.ph)+(y.confort?'+':''):''}).join(),[...stockF(o.l>auj()?o.l:auj())].map(([k,s])=>k+Math.round(s.q)).join()]),neuf=force||sig!==p.sig,g={};for(const c of o.cases){const q=c.join('|');if(vaut(c)&&(!neuf||p.garde.includes(q)))g[q]=p.plan[c[0]][c[1]]}
 return{g,sig,bon:!neuf&&o.cases.every(c=>vaut(c)||p.vide)}};
function assureSe(p){const o=reglSe(p),{g,sig,bon}=gardeSe(p,o);if(bon)return;
 const r=composeA({...o,garde:g});p.plan=r.plan;p.mini=r.mini;p.vide=r.vides.length>0;p.sig=sig;p.garde=p.garde.filter(q=>g[q])}
// Le total suit chaque changement ; « mini » dit que rien de moins cher n'a été trouvé.
const bilanSe=p=>{const px=prixPlan(p.plan,optSemaine().mag),b=optSemaine().budget;return{...px,budget:b>0?b:null,ecart:b>0&&px.total!=null?px.total-b:null}};
// Une fourchette pour aider à choisir un budget : au plus juste, et sans se limiter.
function fourchette(p){const o={...reglSe(p),budget:null,vus:[]},c=JSON.stringify([o.cases,o.envies,o.texte,o.mag,D.foyer.length]);if(S.seEst&&S.seEst.c===c)return S.seEst;const m={...o,mini:true};
 // Déjà sur l'étape du budget : l'ancienne fourchette reste, la nouvelle la remplace dès qu'elle est prête.
 if(S.seEst&&corpsDe()&&corpsDe().dataset.cle==='se2'&&!(pretA(m)&&pretA(o))){const t=jeton;preparer([m,o],()=>{if(t===jeton&&S.v==='semaine'&&prepSe().etape===2)render()});return S.seEst}
 const a=composeA(m).total,b=composeA(o).total;return S.seEst={c,a,b:b==null?null:Math.max(a,b)}}
const cinq=n=>Math.max(10,Math.min(250,Math.ceil(n/5)*5));
const magSe=()=>MAGASINS.find(m=>m.id===optSemaine().mag)||MAGASINS[0];
// Pourquoi ce plat, en quelques mots.
function raisonSe(r,d,k,plan){const o=optSemaine(),t=traitsDe(r),a=accordSe(r,d),y=rythme(d),fort=y&&(y.saigne||y.avant||/placebo|pause|regles/.test(txt(y.ph)));
 if(a.n&&a.pourquoi&&fort)return a.pourquoi;const e=ENVIES_SE.find(e=>o.envies.includes(e[0])&&t.e.has(e[0]));const ox=lireTexte(o.texte).oui.find(m=>contient(r,m));
 if(ox)return'Tu l\'as demandé';const fin=pourFinir(r,stockF(d>auj()?lundi(d)>auj()?lundi(d):auj():auj()),d,k);if(fin)return fin;if(e)return{pates:'Envie de pâtes',asie:'Envie d\'Asie',poisson:'Envie de poisson',reconfort:'Un plat réconfortant',veg:'Sans viande',rapide:`Prêt en ${fd(r.t)}`,frais:'Frais',epice:'Épicé',viande:'Envie de viande'}[e[0]];
 if(favori(r.id))return'Dans tes favoris';if(a.n>1&&a.pourquoi)return a.pourquoi;
 for(const dd in plan||{})for(const kk in plan[dd])if(dd!==d&&kk!=='matin'&&k!=='matin'){const q=recette(plan[dd][kk]);if(!q||q===r)continue;const c=t.ing.find(x=>x.r!=='Épicerie'&&!/ail|oignon|citron/.test(plat(x.n))&&traitsDe(q).frais.has(x.k));if(c)return`${maj(c.n)} en commun avec ${dl(dd,{weekday:'long'})}`}
 return`Prêt en ${fd(r.t)}`}

/* ---------- Morceaux d'écran ---------- */
const nomJ=d=>d===auj()?'Aujourd\'hui':d===plus(auj(),1)?'Demain':maj(dl(d,{weekday:'long',day:'numeric'}));
// L'étiquette du cycle ou de la pilule, seulement quand elle change quelque chose à table.
const rytSe=(d,avant)=>{if(!adapteSe()||!montreRythme())return'';const y=rythme(d);if(!y||!y.titre)return'';const v=avant&&rythme(avant),fort=y.saigne||y.avant||/placebo|pause/.test(txt(y.ph));return fort||y.mode==='cycle'&&(!v||v.ph!==y.ph)?`<span class="se-ryt ${fort?'fort':''}">${y.ph==='placebo'&&y.jv?`Placebo ${y.jv} sur ${PILULES[y.type].v}`:esc(y.titre)}</span>`:''};
Object.assign(VUES,{semaine:()=>vueSemaine(),menus:()=>vueMenus()});
// Un grand dîner ouvre la liste, un autre le dimanche ; les autres repas tiennent sur une ligne.
const ligneSe=(d,k,r,plan,prep,un)=>{const id=`m-${d}-${k}`,q=d+'|'+k,o=optSemaine(),px=r&&prixPlat(r,d,k,o.mag),gros=k==='soir'&&(un||pd(d).getDay()===0);
 if(!r)return`<button id="${id}" class="se-vide" data-glisse data-a="choisir" data-v="${q}"><span class="rond">${I('plus')}</span><span>${passeK(d,k)?'Ajouter':'Choisir'} un ${NOMKS[k][0]}</span></button>`;
 const g=prep&&prep.garde.includes(q),dit=k==='soir'?`<span class="se-pq">${esc(raisonSe(r,d,k,plan))}</span>`:'';
 return`<div class="se-repas ${gros?'se-grand':''}" data-glisse data-echange="${esc(r.id)}" data-cle="${id}"><button id="${id}" class="se-corps" data-a="${prep?'choisir':'rec'}" data-v="${prep?q:esc(r.id)}" aria-label="${NOMK[k]} : ${esc(r.n)}${prep?', changer':', voir la recette'}">${photo(r)}<span class="se-txt"><span class="se-k">${NOMK[k]}</span><b>${esc(r.n)}</b>${dit}${px==null?'':`<span class="se-px">${eur(px)}</span>`}</span></button>${prep?`<button class="se-acte" data-a="seGarde" data-v="${q}" aria-pressed="${g}" aria-label="${g?'Ne plus garder':'Garder'} : ${esc(r.n)}">${I('epingle')}</button>`:`<button class="se-acte" data-a="choisir" data-v="${q}" aria-label="Changer : ${esc(r.n)}">${I('echange')}</button>`}</div>`};
const totalSe=b=>{if(b.total==null)return`<div class="se-total"><p class="petit">Pas encore de prix pour ce magasin. ${b.budget?`Garde ${eur0(b.budget)} en tête au moment des courses.`:''}</p></div>`;const trop=b.ecart>.5;
 return`<div class="se-total ${trop?'trop':''}"><div class="ligne"><b class="se-somme">${roule(eur0(b.total),'seT')}</b><span class="petit">${b.budget?trop?`${eur0(b.ecart)} de trop sur ${eur0(b.budget)}`:-b.ecart<1?`pile sur ${eur0(b.budget)}`:`reste ${eur0(-b.ecart)} sur ${eur0(b.budget)}`:'estimés pour la semaine'}</span></div>${b.budget?`<div class="barre ${trop?'':'bleue'}"><i data-m="seB" style="transform:translateX(${(Math.min(100,b.total/b.budget*100)-100).toFixed(1)}%)"></i></div>`:''}${b.sans?`<p class="doux petit">Sans compter ${b.sans} article${b.sans>1?'s':''} sans prix.</p>`:''}</div>`};

/* ---------- Le parcours ---------- */
const autoF=()=>lst(D.foyer).every(x=>/^se\d$/.test(x.id)&&/^Personne \d$/.test(x.nom)),persSe=()=>D.foyer.length?D.foyer.length+1:obj(D.semaine).pers||2;
const listeP=l=>l.length>1?l.slice(0,-1).join(', ')+' et '+l.at(-1):l[0]||'';
const grosSe=v=>`<p class="se-gros">${v?roule(eur0(v),'seU'):'Sans limite'}</p>`,parSe=x=>eur(x)+' par personne et par repas';let budT=0;
const pasSe=[
 // Quels repas, quels jours, pour qui.
 p=>{const l=lundi(auj()),r=repasPrevus(),c=casesSe(p),n=persSe(),cette=joursSe(l).some(d=>REPAS.some(k=>!passeK(d,k)));
  return`${titre('Quels repas prévoir ?')}<div class="se-seg" role="group" aria-label="Semaine">${[[l,'Cette semaine',cette],[plus(l,7),'La prochaine',true]].map(([x,t,ok])=>`<button data-a="seSem" data-v="${x}" aria-pressed="${p.l===x}" ${ok?'':'disabled'}>${t}</button>`).join('')}</div>
  <div class="se-moments">${REPAS.map(k=>`<button data-a="seRepas" data-v="${k}" aria-pressed="${r.includes(k)}"><img src="photos/${{matin:'porridge',midi:'poke',soir:'currytofu'}[k]}.webp" width="768" height="768" alt="" decoding="async"><b>${NOMK[k]}</b></button>`).join('')}</div>
  <div class="se-jours" role="group" aria-label="Jours">${joursSe(p.l).map((d,i)=>`<button data-a="seJour" data-v="${i}" aria-pressed="${d>=auj()&&!p.sans.includes(i)}" aria-label="${dl(d)}" ${d<auj()?'disabled':''}>${'LMMJVSD'[i]}<b>${pd(d).getDate()}</b></button>`).join('')}</div>
  <div class="se-qui">${autoF()?`<span><b>${n>1?`Pour ${n} personnes`:'Pour toi'}</b><br><button class="lien" data-a="va" data-v="${V.foyer?'foyer':'moi'}">Préciser qui</button></span><span class="portions"><button class="rond" data-a="sePers" data-v="-1" aria-label="Une personne de moins" ${n<2?'disabled':''}>−</button><b>${roule(n,'seN')}</b><button class="rond" data-a="sePers" data-v="1" aria-label="Une personne de plus" ${n>7?'disabled':''}>+</button></span>`:`<b>Pour ${esc(listeP(personnes().map(x=>x.nom||'toi')))}</b><button class="lien" data-a="va" data-v="${V.foyer?'foyer':'moi'}" aria-label="Modifier le foyer">Modifier</button>`}</div>
  <p class="doux se-compte" aria-live="polite">${c.length?maj(compteSe(c))+'.':r.length?'Choisis au moins un jour.':'Choisis au moins un repas.'}</p>`},
 // Envies.
 ()=>{const o=optSemaine();return`${titre('Des envies ?')}<div class="se-envies">${ENVIES_SE.map(([k,n,im])=>`<button data-a="seEnvie" data-v="${k}" aria-pressed="${o.envies.includes(k)}"><img src="photos/${im}.webp" width="768" height="768" alt="" decoding="async"><span>${n}</span></button>`).join('')}</div>
  ${entreeF()}<label>Autre chose<textarea id="se-texte" rows="2" maxlength="300" placeholder="Un curry, pas de poivron">${esc(o.texte)}</textarea></label>`},
 // Budget et magasin.
 p=>{const o=optSemaine(),b=o.budget,c=casesSe(p),e=fourchette(p),n=c.length*persSe(),v=b>0?b:cinq(e.b??n*2.5),f=e.a==null?'':Math.round(e.a)===Math.round(e.b)?`Compte environ <span data-roule>${eur0(e.a)}</span> pour ces ${c.length} repas.`:`Compte entre <span data-roule>${eur0(e.a)}</span> et <span data-roule>${eur0(e.b)}</span> pour ces ${c.length} repas.`;
  return`${titre('Quel budget pour la semaine ?')}<div class="se-budget ${b>0?'':'libre'}" id="se-bud">${grosSe(b>0?v:0)}<p class="doux">${b>0?parSe(v/Math.max(1,n)):'On regardera seulement l\'équilibre et tes envies.'}</p>
  <div class="se-regle"><button class="rond" data-a="seBudget" data-v="-5" aria-label="5 euros de moins" ${b>0&&v>10?'':'disabled'}>−</button><span class="glis" style="--p:${((v/5-2)/48).toFixed(4)};--n:48"><input id="se-montant" type="range" min="2" max="50" step="1" value="${v/5}" aria-label="Budget de la semaine" aria-valuetext="${v} euros"><span class="rail"><i></i></span><span class="pouce"></span></span><button class="rond" data-a="seBudget" data-v="5" aria-label="5 euros de plus" ${b>0&&v<250?'':'disabled'}>+</button></div>
  <button class="lien" data-a="seLimite" aria-pressed="${!(b>0)}">${b>0?'Sans limite':'Fixer un budget'}</button></div>
  ${f?`<p class="se-four">${f} <span class="doux">Prix estimés.</span></p>`:''}
  <div class="bloc"><h2>Où fais-tu tes courses ?</h2><div class="puces">${MAGASINS.map(m=>`<button class="puce" data-a="seMag" data-v="${esc(m.id)}" aria-pressed="${magSe().id===m.id}">${esc(m.n)}</button>`).join('')}</div></div>`},
 // Les plats proposés.
 p=>{assureSe(p);const b=bilanSe(p),c=casesSe(p),js=[...new Set(c.map(x=>x[0]))],vides=c.filter(([d,k])=>!recette(obj(p.plan[d])[k])),lib=c.length-p.garde.filter(q=>c.some(x=>x.join('|')===q)).length;
  return`${titre('Voilà ta semaine')}${vides.length===c.length?`<p>Aucune recette ne convient à la fois à tes envies et aux aliments évités.</p><button class="btn sec" data-a="seVers" data-v="1">Changer mes envies</button>${p.ecarte.length?'<button class="btn sec" data-a="seRemet">Reprendre les plats écartés</button>':''}`:`${totalSe(b)}
  ${b.ecart>.5?`<div class="se-franc"><p>${p.mini?`C'est le moins cher que j'ai trouvé pour ces ${c.length} repas.`:'Tes choix dépassent le budget.'}</p><div class="puces"><button class="puce" data-a="seMonte" data-v="${cinq(b.total)}">Passer à ${eur0(cinq(b.total))}</button>${p.mini?'<button class="puce" data-a="seVers" data-v="0">Moins de repas</button>':'<button class="puce" data-a="seMoins">Trouver moins cher</button>'}</div></div>`:''}
  ${vides.length?`<p class="doux">Il manque ${vides.length} repas : aucune recette ne convient à tout le monde. Tu peux continuer sans.</p>`:''}
  ${js.map((d,i)=>`<div class="se-j" data-glisse data-cle="j${d}"><div class="ligne"><h2>${nomJ(d)}</h2>${rytSe(d,js[i-1])}</div>${c.filter(x=>x[0]===d).map(([,k])=>ligneSe(d,k,recette(obj(p.plan[d])[k]),p.plan,p,!i)).join('')}</div>`).join('')}
  <button class="btn sec" data-a="seAutres">${lib&&lib<c.length?'Changer les plats non gardés':'Proposer autre chose'}</button>
  ${D.gh.jeton?`<div class="se-claude" data-cle="cl"><p>Envie de nouveauté ? Claude écrit cinq recettes selon tes envies, ton budget et ces jours-là.</p>${demander('menus','Demander à Claude').replace('class="btn"','class="btn sec"')}</div>`:''}`}`}];
function vueSemaine(){
 if(S.seFin){const f=S.seFin,ps=[...new Set(f.ids)].map(recette).filter(Boolean).slice(0,5);return`<section class="quiz se se-fini">${vague(0,'#17608d','#0f4a72')}<div class="ligne"><span></span><button class="rond" data-a="va" data-v="menus" aria-label="Fermer">${I('x')}</button></div><div class="corps" data-cle="fin"><div class="se-tas n${ps.length}">${ps.map(r=>photo(r,'direct')).join('')}</div>${titre('Ta semaine est prête')}<p>${maj(compteSe(f.cases))}${persSe()>1?` pour ${persSe()}`:''}${f.total==null?'':`, environ ${eur0(f.total)}`}.</p></div><div class="se-bas"><button class="btn" data-a="seCourses" data-v="${f.l}">Voir la liste de courses</button><button class="btn sec" data-a="va" data-v="menus">Voir le planning</button></div></section>`}
 const p=prepSe(),e=p.etape=Math.max(0,Math.min(3,p.etape|0)),c=casesSe(p),o=optSemaine();
 const plein=e===3&&c.some(([d,k])=>obj(p.plan[d])[k]),corps=pasSe[e](p),ok=e?e<3||c.some(([d,k])=>recette(obj(p.plan[d])[k])):c.length>0;
 return`<section class="quiz se"><div class="ligne"><button class="rond" data-a="seRet" aria-label="Étape précédente">${I('ret')}</button><div class="barre" style="flex:1" role="progressbar" aria-label="Étape ${e+1} sur 4" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${e+1}"><i style="transform:translateX(${(e+1)*25-100}%)"></i></div><button class="rond" data-a="seQuitte" aria-label="Fermer, je reprendrai plus tard">${I('x')}</button></div><div class="corps ${S.seSens||''}" data-cle="se${e}">${corps}</div><button class="btn" data-a="seOk" ${ok?'':'disabled'}>${e===3?'Valider ces repas':e===1&&!o.envies.length&&!txt(o.texte).trim()?'Surprends-moi':'Continuer'}</button></section>`}
// Changer d'étape garde tout, et l'écran repart du haut.
const allerSe=(e,s)=>{const p=prepSe();p.etape=e;S.seSens=s;S.err='';save();render();scrollTo(0,0);anticiper()},regleSe=x=>{D.semaine={...obj(D.semaine),...x};save();render();anticiper()},majPrep=f=>{f(prepSe());save();render();anticiper()};
function ouvreSe(l){S.seFin=null;S.seSens='';const p=prepSe();if(l&&p.l!==l){p.l=l;p.sans=[];p.etape=0;dejaSe(p)}save();va('semaine');anticiper()}
function finirSe(){const p=prepSe(),c=casesSe(p),avant=D.plan,sem=D.semaine,ids=[],pl={...D.plan};
 for(const[d,k]of c){const r=recette(obj(p.plan[d])[k]);pl[d]={...obj(pl[d])};if(r){pl[d][k]=r.id;if(k!=='matin')ids.push(r.id);else ids.push(r.id)}else delete pl[d][k]}
 const b=bilanSe(p);D.plan=pl;const{prep:_,...o}=obj(D.semaine);D.semaine={...o,courses:p.l};
 if(!save()){D.plan=avant;D.semaine=sem;return}
 ids.sort((a,b)=>(recette(b).m==='repas')-(recette(a).m==='repas'));S.semM=p.l;S.seFin={l:p.l,cases:c.filter(([d,k])=>pl[d][k]),total:b.total,ids};S.seSens='av';render();scrollTo(0,0)}
Object.assign(ACTIONS,{
 seOuvre(v){ouvreSe(v||null)},seQuitte(){save();va(dou.semaine||'menus')},
 seRet(){const e=prepSe().etape;e?allerSe(e-1,'ar'):ACTIONS.seQuitte()},seVers(v){allerSe(+v,'ar')},
 seOk(){const p=prepSe();if(p.etape===3)return finirSe();
  if(!p.etape&&autoF()){const n=persSe();D.foyer=Array.from({length:n-1},(_,i)=>D.foyer[i]||{id:'se'+(i+2),nom:'Personne '+(i+2),but:'forme',evite:[]})}
  if(p.etape===1&&!('budget'in obj(D.semaine))){const e=fourchette(p);D.semaine.budget=cinq(e.b??casesSe(p).length*persSe()*2.5)}
  allerSe(p.etape+1,'av')},
 seSem(l){majPrep(p=>{if(p.l===l)return;p.l=l;p.sans=[];dejaSe(p)})},
 seRepas(k){const r=repasPrevus();regleSe({repas:REPAS.filter(x=>x===k?!r.includes(k):r.includes(x))})},
 seJour(i){majPrep(p=>{p.sans=p.sans.includes(+i)?p.sans.filter(x=>x!==+i):p.sans.concat(+i)})},
 sePers(v){const n=Math.max(1,Math.min(8,persSe()+ +v));if(D.foyer.length)D.foyer=n>1?Array.from({length:n-1},(_,i)=>D.foyer[i]||{id:'se'+(i+2),nom:'Personne '+(i+2),but:'forme',evite:[]}):[];regleSe({pers:n})},
 seEnvie(k){const e=lst(optSemaine().envies),x={veg:'viande',viande:'veg'}[k];regleSe({envies:e.includes(k)?e.filter(y=>y!==k):e.filter(y=>y!==x).concat(k)})},
 seBudget(v){regleSe({budget:Math.max(10,Math.min(250,(optSemaine().budget||50)+ +v))})},
 seLimite(){const o=optSemaine();regleSe(o.budget>0?{budget:null,avant:o.budget}:{budget:o.avant>0?o.avant:cinq(fourchette(prepSe()).b??50)})},
 seMag(v){regleSe({mag:v})},
 seMonte(v){const p=prepSe();D.semaine={...D.semaine,budget:+v};p.mini=false;p.sig=JSON.stringify(Object.assign(JSON.parse(p.sig),{4:+v}));save();render()},
 seMoins(){majPrep(p=>{p.garde=[];p.sig=''})},
 seGarde(q){majPrep(p=>{p.garde=p.garde.includes(q)?p.garde.filter(x=>x!==q):p.garde.concat(q)})},
 seEcarte(){const{d,k}=S.pick;majPrep(p=>{const id=obj(p.plan[d])[k];p.ecarte=[...new Set(p.ecarte.concat(id))];p.garde=p.garde.filter(q=>obj(p.plan[q.slice(0,10)])[q.slice(11)]!==id);S.pick=null})},
 seRemet(){majPrep(p=>{p.ecarte=[];p.sig=''})},
 // Ce qui vient d'être montré sans être gardé passe après le reste.
 seAutres(){majPrep(p=>{if(casesSe(p).every(c=>p.garde.includes(c.join('|'))))p.garde=[];p.vus=[...new Set(casesSe(p).filter(c=>!p.garde.includes(c.join('|'))).map(([d,k])=>obj(p.plan[d])[k]).filter(Boolean))];p.graine++});scrollTo({top:0,behavior:calme()?'auto':'smooth'})},
 seCourses(l){D.semaine={...obj(D.semaine),courses:l||S.semM||lundi(auj())};save();va('courses')},
 seSemM(l){S.semM=l;render()},
 choisir(v){const[d,k]=v.split('|');S.pick={d,k};S.cherM='';render()},
 prend(id){const{d,k}=S.pick;if(S.v==='semaine')majPrep(p=>{(p.plan[d]=p.plan[d]||{})[k]=id;p.garde=[...new Set(p.garde.concat(d+'|'+k))];p.mini=false;S.pick=null});else{(D.plan[d]=D.plan[d]||{})[k]=id;save();S.pick=null;render()}},
 libre(){const{d,k}=S.pick;delete obj(D.plan[d])[k];save();S.pick=null;render()},
 // Complète les repas vides de la semaine affichée, sans toucher aux autres.
 remplir(){const l=S.v==='menus'&&S.semM||lundi(auj()),g={},cases=joursSe(l).flatMap(d=>REPAS.filter(k=>repasPrevus().includes(k)||obj(D.plan[d])[k]).filter(k=>!passeK(d,k)).map(k=>[d,k]));for(const[d,k]of cases){const r=prevue(d,k);if(r&&mangeable(r))g[d+'|'+k]=r.id}
  const r=composer({l,cases,garde:g});if(!Object.keys(r.plan).length)return toast('Aucune recette compatible');for(const[d,k]of cases){const id=obj(r.plan[d])[k];if(id)(D.plan[d]=D.plan[d]||{})[k]=id}save();render();if(r.vides.length)toast('Il manque des recettes compatibles pour tout remplir')}});
ACTIONS_TACTILES.push('seSem','seRepas','seJour','sePers','seEnvie','seBudget','seLimite','seMag','seGarde','seEcarte','seAutres','seMonte');
document.addEventListener('input',e=>{const t=e.target;if(t.id==='se-montant'){const n=t.value*5;D.semaine={...obj(D.semaine),budget:n};clearTimeout(budT);budT=setTimeout(save,160);const b=page.querySelector('#se-bud');
  // Seuls les textes changent sous le doigt, le curseur garde sa prise.
  if(b){const c=t.parts||(t.parts=Math.max(1,casesSe(prepSe()).length*persSe()));fondre(b.querySelector('.se-gros'),lireHTML(grosSe(n)).firstChild,[]);b.querySelector('.doux').textContent=parSe(n/c);b.classList.remove('libre');b.querySelectorAll('[data-a=seBudget]').forEach((x,i)=>x.disabled=i?n>=250:n<=10);t.setAttribute('aria-valuetext',n+' euros');b.querySelector('[data-a=seLimite]').textContent='Sans limite';page.html=''}anticiper()}
 if(t.id==='se-texte'){D.semaine={...obj(D.semaine),texte:t.value.slice(0,300)};save();const b=page.querySelector('[data-a=seOk]');if(b)b.textContent=t.value.trim()||optSemaine().envies.length?'Continuer':'Surprends-moi';anticiper()}});

/* ---------- Le planning ---------- */
function vueMenus(){const l0=lundi(auj()),l1=plus(l0,7),l=S.semM=S.semM===l1||!S.semM&&!platsPrevus(l0).length&&platsPrevus(l1).length?l1:l0,js=joursSe(l),av=js.filter(d=>d>=auj()),pose=av.flatMap(d=>repasDu(d).map(k=>[d,k])),aV=pose.filter(([d,k])=>prevue(d,k)),vides=pose.filter(([d,k])=>!prevue(d,k)&&!passeK(d,k)),br=brouillonSe(),e=D.envois.some(x=>x.k==='menus');
 const plan={};for(const[d,k]of aV)(plan[d]=plan[d]||{})[k]=D.plan[d][k];const o=optSemaine(),px=prixPlan(plan,o.mag),jourM=(d,i,a)=>`<div class="se-j" data-glisse data-cle="j${d}"><div class="ligne"><h2>${nomJ(d)}</h2>${rytSe(d,i?a[i-1]:null)}</div>${(d<auj()?REPAS.filter(k=>recette(obj(D.plan[d])[k])):repasDu(d).filter(k=>prevue(d,k)||!passeK(d,k))).map(k=>ligneSe(d,k,d<auj()?recette(D.plan[d][k]):prevue(d,k),plan,null,!i)).join('')||'<p class="doux petit">Plus rien à prévoir aujourd\'hui.</p>'}</div>`;
 const passes=js.filter(d=>d<auj()&&Object.values(obj(D.plan[d])).some(recette)),env=lst(o.envies).map(k=>(ENVIES_SE.find(x=>x[0]===k)||[])[1]).filter(Boolean);
 return`<section class="vue menusV">${tete('Menus de la semaine',['cuisine'])}<div class="se-seg" role="group" aria-label="Semaine">${[[l0,'Cette semaine'],[l1,'La prochaine']].map(([x,t])=>`<button data-a="seSemM" data-v="${x}" aria-pressed="${l===x}">${t}</button>`).join('')}</div>
 ${aV.length?`<div class="se-resume" data-cle="res"><p>${maj(compteSe(aV))}${px.total==null?'':`, <b>environ <span data-roule>${eur0(px.total)}</span></b>`}.</p><div class="deux"><button class="btn" data-a="seCourses" data-v="${l}">Mes courses</button><button class="btn sec" data-a="seOuvre" data-v="${l}">${br&&br.l===l?'Reprendre':'Tout revoir'}</button></div></div>`:entreeSe(l)}
 ${av.map(jourM).join('')}${vides.length&&aV.length?'<button class="btn sec" data-a="remplir">Compléter les repas vides</button>':''}
 <div class="creer" data-cle="cm">${formes}<h2>Des recettes neuves</h2>${e||!D.gh.jeton?'':`<p class="petit">Claude tient compte ${listeP([persSe()>1?`de ${persSe()} personnes`:'de tes besoins',...(o.budget>0?[`d'un budget de ${eur0(o.budget)}`]:[]),...(adapteSe()&&av.some(rythme)?['des jours à venir']:[]),...(env.length?['de tes envies']:[])])}.</p><label>À ajouter<textarea id="envie" maxlength="300" placeholder="Un plat au four, des courgettes">${esc(S.texte)}</textarea></label>`}${demander('menus','Demander cinq recettes')}${S.err?`<p class="rec" role="alert">${esc(S.err)}</p>`:''}</div>
 ${passes.length?`<details><summary>Jours passés</summary><div class="passes">${passes.map(jourM).join('')}</div></details>`:''}</section>`}
// L'entrée du parcours, sur Cuisine et sur un planning vide.
function entreeSe(l){const br=brouillonSe(),o=optSemaine(),l0=lundi(auj()),plein=x=>joursSe(x).some(d=>d>=auj()&&repasPrevus().some(k=>prevue(d,k)));let t,s,v=l||'';
 if(br&&(!l||br.l===l)&&br.etape){t='Reprendre ma semaine';s=['','Il reste à choisir tes envies','Il reste le budget et les plats','Il reste à valider les plats'][br.etape];v=br.l}
 else if(l)t=l===l0?'Préparer ma semaine':'Préparer la semaine prochaine';
 else{const x=lunSe();if(!plein(x)){t=x===l0?'Préparer ma semaine':'Préparer la semaine prochaine';v=x}else if(x===l0&&!plein(plus(l0,7))&&ecart(l0,auj())>2){t='Préparer la semaine prochaine';v=plus(l0,7)}else return''}
 s=s||`Plats et courses en une minute`;const im=['saumon','dahl','mangue'];
 return`<button class="se-entree" data-cle="entree" data-a="seOuvre" data-v="${v}"><span><b>${t}</b><span>${s}</span></span><span class="se-trio" aria-hidden="true">${im.map(k=>`<img src="photos/${k}.webp" width="768" height="768" alt="" decoding="async">`).join('')}</span></button>`}
// Choix d'un plat, dans une feuille : du plus indiqué au moins indiqué pour ce repas-là.
const choixMenu=()=>{const{d,k}=S.pick,prep=S.v==='semaine'?prepSe():null,plan=prep?prep.plan:D.plan,a=prep?recette(obj(prep.plan[d])[k]):prevue(d,k),q=S.cherM.trim(),o=optSemaine(),tx=lireTexte(o.texte),m=genreK(k),opt={envies:lst(o.envies),neuves:prep?prep.neuves:[]};
 const pris=new Map();for(const x of joursSe(lundi(d)))for(const y of REPAS){const id=obj(plan[x])[y];if(id&&!(x===d&&y===k))pris.set(id,x)}
 const l=toutesR().filter(r=>r.m===m&&mangeable(r)&&r!==a&&(!q||trouve(r,q))).map(r=>{const px=prixPlat(r,d,k,o.mag);return{r,px,n:noteSe(r,d,k,opt,tx)-(m==='repas'&&pris.has(r.id)?20:0)-(prep&&prep.ecarte.includes(r.id)?10:0)-(px||0)*.15-(tx.non.some(z=>refuse(r,z))?15:0)}}).sort((x,y)=>y.n-x.n);
 return`<section class="vue choixM se-choix"><div class="ligne teteF">${titre(d===auj()?{matin:'Ce matin',midi:'Ce midi',soir:'Ce soir'}[k]:maj(dl(d,{weekday:'long'}))+' '+k)}<button class="rond" data-a="pickx" data-ferme aria-label="Fermer">${I('x')}</button></div>
 ${a?`<div class="actuel" data-cle="act">${photo(a)}<div><b>${esc(a.n)}</b><span class="ligne"><button class="lien" data-a="rec" data-v="${esc(a.id)}">Voir la recette</button>${prep?'<button class="lien" data-a="seEcarte">Écarter</button>':'<button class="lien" data-a="libre">Retirer</button>'}</span></div></div>`:''}
 ${champCherche('chercheM',S.cherM,'Un plat, un ingrédient')}${l.length?`<div class="se-alt">${l.map(({r,px})=>`<button data-cle="${esc(r.id)}" data-a="prend" data-v="${esc(r.id)}">${photo(r)}<span><b>${esc(r.n)}</b><span class="doux petit">${pris.has(r.id)&&m==='repas'?`Déjà ${dl(pris.get(r.id),{weekday:'long'})}`:esc(raisonSe(r,d,k,plan===D.plan?null:plan))}</span></span>${px==null?'':`<span class="se-px">${eur(px)}</span>`}</button>`).join('')}</div>`:`<p class="doux">Aucun plat${q?` avec « ${esc(q)} »`:' compatible'}.</p>`}</section>`};

/* ---------- Claude ---------- */
// Aucun prénom ne part : ils deviennent « personne 1 », « personne 2 ».
const sansNoms=t=>personnes().map((p,i)=>[txt(p.nom).trim(),i+1]).filter(x=>x[0].length>1).sort((a,b)=>b[0].length-a[0].length).reduce((s,[n,i])=>s.replace(new RegExp('(?<![\\p{L}])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}])','giu'),'personne '+i),txt(t));
// L'objectif réellement suivi : jamais de perte de poids avant 18 ans, enceinte, avec un trouble alimentaire ou sans marge.
const butSur=x=>foReserve(x)||x.age&&x.age<18||(energie(x)||{}).bas?'forme':x.but;
function demandeSe(){const p=brouillonSe(),l=p?p.l:S.semM||lundi(auj()),o=optSemaine(),c=p?casesSe(p):joursSe(l).flatMap(d=>repasPrevus().filter(k=>!passeK(d,k)).map(k=>[d,k])),n=persSe(),ps=personnes(),ev=[...new Set(ps.flatMap(x=>lst(x.evite)))].filter(x=>EVITE[x]),env=lst(o.envies).map(k=>(ENVIES_SE.find(x=>x[0]===k)||[])[1]).filter(Boolean),libre=[o.texte,S.texte].map(x=>txt(x).trim()).filter(Boolean).join('. ');
 const buts={masse:'prise de masse',perte:'perte de poids en douceur',forme:'rester en forme',maintien:'maintien'},tca=sansCal();let ry='';
 if(adapteSe()){const g=[];for(const d of[...new Set(c.map(x=>x[0]))]){const y=rythme(d);if(!y)continue;const p=y.mode==='pilule',cle=txt(y.ph)+txt(y.manger),z=g.at(-1);if(z&&z.c===cle)z.b=d;else g.push({c:cle,a:d,b:d,t:p?(y.vert?(PILULES[y.type].arret?'pause sans comprimé':'comprimés placebo'):'comprimés actifs')+(y.saigne?', saignements notés':''):PHASES[y.ph].n,m:y.manger})}ry=g.map(z=>`${z.a===z.b?'le '+dl(z.a):`du ${dl(z.a)} au ${dl(z.b)}`}, ${txt(z.t)}${z.m?` (${txt(z.m).replace(/\.$/,'')})`:''}`).join(' ; ')}
 const mat=repasPrevus().every(k=>k==='matin');
 return sansNoms(`\nRepas à prévoir : ${compteSe(c)||'la semaine'}, pour ${n} personne${n>1?'s':''}.${ps.length>1&&!tca?' Objectifs : '+ps.map((x,i)=>`personne ${i+1}, ${buts[butSur(x)]||'rester en forme'}`).join(' ; ')+'.':''}${(f=>f.size?` À finir en priorité, déjà à la maison : ${resteTexte(f)}.`:'')(stockF(l>auj()?l:auj()))}${ev.length?` Interdit dans tous les plats : ${ev.join(', ')}.`:''}\nEnvies : ${env.join(', ')||'libres'}.${libre?` Précisions : ${libre}.`:''}\n${o.budget>0?`Budget : ${o.budget} € pour toute la semaine chez ${magSe().n}, soit environ ${eur(o.budget/Math.max(1,c.length*n))} par personne et par repas. Ne le dépasse pas.`:'Budget libre, ingrédients courants.'}${ry?`\nJours à respecter : ${ry}. Reste modeste, aucune promesse de soulagement.`:''}`)+`\nPropose 5 plats ${mat?'de petit-déjeuner':'principaux'} différents, avec des ingrédients qui se recoupent pour limiter les courses. Écris les quantités pour 2 personnes, l'app les adapte. `+J+'{"recettes":[5 fois '+FR+' Ajoute à chaque recette "cout":coût estimé en euros pour 2 personnes.]}'}
// Chaque recette reçue est vérifiée : complète, sans aliment évité par le foyer, pas déjà connue.
function recevoirSe(t,ici,e){const l=lst(obj(extraire(t)).recettes),ids=[],noms=new Set(toutesR().map(r=>plat(r.n)));let refus=0;
 for(const r of l.slice(0,7)){let id;try{if(noms.has(plat(obj(r).n)))continue;id=rangerRecette({...r,m:r.m==='matin'&&repasPrevus().includes('matin')?'matin':'repas'});const x=recette(id);if(!mangeable(x)){D.recettes=D.recettes.filter(y=>y!==x);refus++;continue}const c=num(r.cout,.5,60);if(c)x.cout=c;ids.push(id)}catch(x){refus++}}
 if(!ids.length)throw new Err(refus?'Les recettes reçues étaient incomplètes ou contenaient un aliment évité. Réessaie.':'Aucune recette nouvelle. Réessaie.');
 const mag=optSemaine().mag,p=brouillonSe(),n=ids.length,cs=ids.map(id=>prixPlat(recette(id),auj(),'soir',mag)).filter(x=>x!=null),dit=`${n} recette${n>1?'s':''} neuve${n>1?'s':''}${cs.length?`, environ ${eur(moy(cs)/Math.max(1,persSe()))} par personne`:''}${refus?`, ${refus} écartée${refus>1?'s':''}`:''}`;
 if(p){p.neuves=ids;return toast(dit+(p.etape===3?'. Tes propositions en tiennent compte':'. Tu les verras dans les propositions'))}
 const w=S.semM||e&&e.sem||lundi(auj()),vides=joursSe(w).flatMap(d=>repasPrevus().filter(k=>!passeK(d,k)&&!prevue(d,k)).map(k=>[d,k]));let i=0;
 for(const m of['matin','repas']){const f=ids.filter(id=>recette(id).m===m);for(const[d,k]of vides.filter(x=>genreK(x[1])===m)){const id=f.shift();if(!id)break;(D.plan[d]=D.plan[d]||{})[k]=id;i++}}
 toast(i?dit:'Ta semaine est déjà complète, les nouvelles recettes sont dans Cuisine')}

/* ---------- Données relues ---------- */
VERIFIE.push(d=>{const s=obj(d.semaine),o={...s,envies:lst(s.envies).filter(k=>ENVIES_SE.some(e=>e[0]===k)),texte:txt(s.texte).slice(0,300)};
 if('repas'in s){o.repas=REPAS.filter(k=>lst(s.repas).includes(k))}else delete o.repas;if('budget'in s)o.budget=num(s.budget,10,1000);if(typeof s.mag!=='string'||!s.mag)delete o.mag;if(s.pers!=null)o.pers=Math.round(num(s.pers,1,8)||2);if(!estDate(txt(s.courses)))delete o.courses;
 const p=s.prep;delete o.prep;if(p&&typeof p==='object'&&estDate(txt(p.l))&&p.l===lundi(p.l)&&p.l>=lundi(auj())&&p.l<=plus(lundi(auj()),7))o.prep={l:p.l,etape:Math.round(num(p.etape,0,3)||0),sans:lst(p.sans).filter(i=>i>=0&&i<7),garde:lst(p.garde).filter(x=>typeof x==='string'),ecarte:lst(p.ecarte).filter(x=>typeof x==='string'),neuves:lst(p.neuves).filter(x=>typeof x==='string'),vus:lst(p.vus).filter(x=>typeof x==='string'),graine:Math.round(num(p.graine)||0),plan:parDate(p.plan,obj),sig:txt(p.sig),mini:!!p.mini,vide:!!p.vide};
 d.semaine=o});
