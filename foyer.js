// Les personnes qui mangent, leurs besoins et leurs parts.
const FO_BUTS=[['forme','Rester en forme'],['perte','Perdre du poids'],['masse','Prendre du muscle'],['maintien','Garder mon poids']];
const FO_SPORT={'Presque jamais':1.4,'1 à 2 fois':1.5,'3 à 4 fois':1.6,'5 fois ou plus':1.75};
const FO_MAX=7,TROUBLE='Trouble alimentaire, actuel ou passé',GROSSESSE='Grossesse ou allaitement';
const foSport=s=>Object.keys(FO_SPORT).includes(s)?s:'',foButOk=b=>FO_BUTS.some(x=>x[0]===b),foBut=b=>(FO_BUTS.find(x=>x[0]===b)||FO_BUTS[0])[1];
// Un prénom vide, une mesure hors bornes ou un aliment inconnu ne bloquent rien : ils sont simplement ignorés.
const foBorne=(v,a,b)=>{v=num(v,-1e6);return v!=null&&v>=a&&v<=b?v:null};
VERIFIE.push(d=>{const vus=new Set(['moi']);
 d.foyer=lst(d.foyer).filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).slice(0,FO_MAX).map((x,i)=>{
  let id=txt(x.id);if(!/^[\w-]{1,40}$/.test(id)||vus.has(id))id=uid()+i;vus.add(id);
  return{id,nom:txt(x.nom).trim().slice(0,40)||'Personne '+(i+2),base:['h','f'].includes(x.base)?x.base:'',age:foBorne(x.age,1,110),taille:foBorne(x.taille,50,230),poids:foBorne(x.poids,3,300),but:foButOk(x.but)?x.but:'forme',sport:foSport(x.sport),evite:lst(x.evite).filter(e=>Object.keys(EVITE).includes(e)),...(x.chiffres===false?{chiffres:false}:{})}});
 const p=d.profil;if(p&&typeof p==='object'&&p.butR!=null&&!foButOk(p.butR))delete p.butR;
 const c=obj(d.couverts);const n=x=>Object.fromEntries(Object.entries(obj(x)).filter(([,v])=>Number.isInteger(v)&&v>0&&v<=12));d.couverts={l:estDate(c.l)?c.l:'',n:n(c.n),p:n(c.p)}});

/* ---------- Besoins ---------- */
// Avant un choix d'objectif, un ancien poids visé dit encore ce qui était voulu.
const butMoi=p=>foButOk(p.butR)?p.butR:p.vise&&p.poids?p.vise<p.poids-1?'perte':p.vise>p.poids+1?'masse':'forme':'forme';
// Grossesse, allaitement ou trouble alimentaire : ni chiffres, ni objectif de poids.
const foReserve=p=>p.chiffres===false||lst(p.diag).some(x=>x===TROUBLE||x===GROSSESSE);
// Repos selon Mifflin-St Jeor, multiplié par l'activité. Déficit de 12 % ou surplus de 10 %, jamais sans garde-fou.
function energie(p,plus=0){
 const g=+p.age,t=+p.taille,m=+p.poids;if(!(g>=18&&g<=110&&t>=120&&t<=230&&m>=30&&m<=300)||!['h','f'].includes(p.base)||foReserve(p))return null;
 const h=p.base==='h',repos=10*m+6.25*t-5*g+(h?5:-161),stable=repos*(FO_SPORT[p.sport]||1.5),imc=m/(t/100)**2,but=foButOk(p.but)?p.but:'forme';
 // Perte : seulement avec une marge au-dessus du seuil de dénutrition (18,5, ou 22 dès 70 ans), et jamais sous 1 200 ou 1 500 kcal ni sous le repos.
 const bas=imc<(g>=70?23:20),perte=but==='perte'&&!bas,masse=but==='masse'&&imc<30;
 let k=stable;if(perte)k=Math.min(stable,Math.max(stable*.88,h?1500:1200,repos));if(masse)k+=Math.min(350,stable*.1);k+=plus;
 const ref=Math.min(m,30*(t/100)**2),actif=['3 à 4 fois','5 fois ou plus'].includes(p.sport);
 const pr=Math.min(ref*Math.max(masse?1.7:perte||actif?1.4:1.2,g>=65?1.2:0),k*.25/4);
 return{k,p:pr,but:perte?'perte':masse?'masse':'forme',bas:but==='perte'&&bas};
}
const besoinsDe=p=>{const e=energie(p);if(!e)return null;const k=e.k;return{k:Math.round(k/10)*10,p:Math.round(e.p),f:Math.round(k*.35/9),c:Math.round((k*.65-e.p*4)/4),fi:30}};
const foMoi=()=>{const p=obj(D.profil);return{...p,id:'moi',nom:txt(p.nom).trim()||'Toi',base:p.base==='h'?'h':'f',but:butMoi(p),evite:lst(p.evite).filter(x=>EVITE[x])}};
const personnes=()=>[foMoi(),...lst(D.foyer)].map(p=>({...p,besoins:p.id==='moi'&&sansCal(p)?null:besoinsDe(p)}));
const evitesFoyer=()=>[...new Set(personnes().flatMap(p=>p.evite))];

/* ---------- Parts ---------- */
// Avant 18 ans, la part suit seulement l'âge ; sans mesures, elle vaut une portion.
const partAge=(a,h)=>a<4?.5:a<7?.65:a<11?.8:a<14?1:h?1.2:1;
// En fin de cycle naturel, l'appétit monte souvent un peu : environ 100 kcal sur la journée. Rien sous pilule.
const foCycle=(p,d)=>{const y=d&&rythme(d);return y&&y.mode==='cycle'&&y.ph==='lute'&&(y.qui||'moi')===p.id&&obj(D.rythme).adapte!==false?100:0};
function partDe(p,r,d){
 if(foReserve(p))return 1;const a=+p.age;if(a&&a<18)return partAge(a,p.base==='h');
 const e=energie(p,foCycle(p,d));if(!e)return 1;
 // Un plat léger se sert un peu plus, un plat riche un peu moins.
 const type={matin:400,encas:290}[r&&r.m]||500,kc=r?kR(r):type,plat=kc>0?Math.max(.9,Math.min(1.1,Math.sqrt(type/kc))):1;
 return Math.round(Math.max(.5,Math.min(1.6,e.k/2100*plat))*20)/20;
}
// Nombre de personnes à table : le foyer, sauf réglage pour cette semaine, sur un plat ou sur toutes les courses.
// D.couverts : l = un lundi, n = réglages de cette semaine-là, p = ceux de la suivante. Préparer dimanche pour lundi ne perd donc rien.
const foRegles=(d=auj())=>{const c=obj(D.couverts),l=lundi(d);return c.l===l?obj(c.n):c.l&&plus(c.l,7)===l?obj(c.p):{}};
// Les semaines où un plat est prévu, en cours de préparation compris ; sans date précise, on parle de la première.
const foSemaines=id=>{const l=lundi(auj()),s=[l,plus(l,7)],b=brouillonSe(),l2=id==null?[]:s.filter(w=>joursSe(w).some(d=>d>=auj()&&[D.plan,b&&b.plan].some(p=>Object.values(obj(obj(p)[d])).includes(id))));return id==null?s:l2.length?l2:[l]};
const foPlat=()=>['recette','pas'].includes(S.v)?S.arg:null;
const couverts=(id,d)=>{const n=foRegles(d||foSemaines(id)[0]);return(id!=null&&Object.hasOwn(n,id)?n[id]:n['*'])||personnes().length};
const poserCouverts=v=>{const id=foPlat(),l=lundi(auj()),s=foSemaines(id);v=Math.max(1,Math.min(12,Math.round(+v)||1));const[n,p]=[l,plus(l,7)].map(w=>{const n={...foRegles(w)};if(!s.includes(w))return n;delete n[id??'*'];const defaut=(id!=null&&n['*'])||personnes().length;if(v!==defaut)n[id??'*']=v;return n});D.couverts={l,n,p};save()};
// Part de chacun pour un plat, en portions de la recette (1 = une portion). « d » sert à suivre le cycle.
const partsDe=(r,d,k)=>{const l=personnes(),n=couverts(r&&r.id,d);d=d||auj();return[...l.slice(0,n).map(p=>({id:p.id,nom:p.nom,part:partDe(p,r,d)})),...Array.from({length:Math.max(0,n-l.length)},(_,i)=>({id:'invite'+(i+1),nom:'Invité'+(n-l.length>1?' '+(i+1):''),part:1,invite:true}))]};
// Nombre de portions à cuisiner ce jour-là, à ce moment-là.
const portions=(r,d,k)=>Math.round(som(partsDe(r,d,k),x=>x.part)*100)/100||1;
const partMoi=r=>partDe(foMoi(),r,auj());
// Quantités faciles à mesurer quand le total des parts n'est pas rond.
const pratique=(v,u)=>u==='g'||u==='ml'?v>=20?Math.round(v/5)*5:v:v<1?Math.max(.25,Math.round(v*4)/4):v<4?Math.round(v*2)/2:Math.round(v);
// L'aliment qu'on pèse pour partager : viande ou poisson, sinon la source de protéines, sinon le féculent.
const FO_PESE=[/^(tofu|lentilles|pois chiches|haricots (rouges|blancs)|edamame)/,/^(œ|oe)ufs/,/(quinoa|riz|pates|nouilles|orge|avoine|chia|yaourt|fromage blanc|boulgour)/];
const aPeser=r=>{const l=r.i.map(x=>x.split('|')).filter(([q,u])=>+q&&(u==='g'||!u&&+q>=3));return l.find(x=>/^(Viande|Poisson)$/.test(x[3])&&x[1]==='g')||FO_PESE.reduce((t,re)=>t||l.find(x=>re.test(plat(x[2]))),null)||null};

/* ---------- Dessin ---------- */
const FO_COUL=['#ff8a4c','#4aa9d8','#bfe3f4','#ffc58a','#7cc7ab','#ff8a70','#9ec3ee','#e6d3b0'];
const foInitiale=n=>esc(([...txt(n).trim()][0]||'?').toUpperCase());
const foRond=(p,i,cl='')=>`<span class="fo-rond ${cl}" style="background:${FO_COUL[i%8]}" aria-hidden="true">${foInitiale(p.nom)}</span>`;
const foNoms=l=>l.length<2?(l[0]||''):l.slice(0,-1).join(', ')+' et '+l[l.length-1];
const plusRonds=l=>`<span class="fo-ronds">${l.slice(0,4).map((p,i)=>foRond(p,i,'petit')).join('')}</span>`;
// Une ligne à poser où l'on veut : qui est à table, et un appui pour changer.
const ligneFoyer=()=>{const l=personnes();return`<button class="fo-ligne" data-a="va" data-v="foyer">${plusRonds(l)}<span><b>${l.length>1?esc(foNoms(l.map(p=>p.nom))):'Tu manges avec quelqu\'un ?'}</b><span class="doux petit">${l.length>1?'Parts adaptées':'Ajoute la personne, les quantités suivront'}</span></span>${I('av')}</button>`};
// Qui prend quoi : une ligne par personne, une assiette à la taille de sa part.
function partage(r){
 const l=partsDe(r),t=som(l,x=>x.part),fin=S.v==='pas';if(l.length<2)return'';
 // Des pourcentages faciles à servir, dont la somme fait cent.
 const pas=l.length===2?5:1,pc=l.map(x=>x.part/t*100/pas),e=pc.map(Math.floor);let reste=Math.round(100/pas-som(e));for(const i of pc.map((x,i)=>i).sort((a,b)=>pc[b]-e[b]-pc[a]+e[a]))if(reste-->0)e[i]++;
 const a=fin?null:aPeser(r),mx=Math.max(...l.map(x=>x.part)),im=photo(r).replace(/ data-partage="[^"]*"/,''),egal=l.every(x=>x.part===l[0].part);
 const q=x=>{if(!a)return'';const v=pratique(+a[0]/2*x.part,a[1]);return enQ(v,a[1])+(a[1]?' '+a[1]:'')};
 return`<div class="bloc fo-partage"><div class="ligne"><h2>Qui prend quoi</h2>${a?`<span class="doux petit">${esc(maj(a[2]))}</span>`:''}</div><div class="fo-lignes">${l.map((x,i)=>`<div class="fo-part" data-cle="pt-${esc(x.id)}"><span class="fo-assiette" aria-hidden="true"><span style="transform:scale(${Math.sqrt(x.part/mx).toFixed(3)})">${im}</span></span><span class="fo-nom"><b>${esc(x.nom)}</b>${a?`<span class="doux petit">${e[i]*pas} % du plat</span>`:''}</span><b class="fo-q">${a?esc(q(x)):e[i]*pas+' %'}</b></div>`).join('')}</div>${a&&a[1]==='g'&&r.m==='repas'?'<p class="doux petit">Poids avant cuisson. Pour servir, fie-toi au pourcentage.</p>':''}${egal&&S.v==='recette'&&!l.some(x=>x.invite)?'<button class="lien" data-a="va" data-v="foyer">Adapter la part de chacun</button>':''}</div>`}

/* ---------- Écran du foyer ---------- */
const foDetail=(p,court)=>maj([(!court||foReserve(p)||p.age<18)&&p.age&&p.age+' ans',!foReserve(p)&&!(p.age&&p.age<18)&&foBut(p.but).toLowerCase().replace('mon poids','son poids')].filter(Boolean).join(', ')||'À compléter');
VUES.foyer=()=>{const l=personnes(),seul=l.length<2,cal=!sansCal(),mx=Math.max(...l.map(p=>partDe(p)));
 return`<section class="vue fo-vue">${tete('Foyer',['moi','foyer'])}<p class="doux">${seul?'Ajoute la personne qui mange avec toi : chaque plat sera partagé selon vos besoins.':'Un même plat, une part pour chacun.'}</p>
 <div class="fo-table">${l.map((p,i)=>`<button class="fo-place" data-glisse data-cle="fo-${esc(p.id)}" data-a="pers" data-v="${esc(p.id)}" aria-label="Modifier ${esc(p.nom)}"><span class="fo-plat"><span style="background:${FO_COUL[i%8]};transform:scale(${Math.sqrt(partDe(p)/mx).toFixed(3)})"><b>${foInitiale(p.nom)}</b></span></span><b>${esc(p.nom)}</b><span class="doux petit">${esc(foDetail(p,1))}</span>${cal&&p.besoins?`<span class="petit">${f0(p.besoins.k)} kcal par jour</span>`:''}</button>`).join('')}
 ${l.length<=FO_MAX&&l.length%2?`<button class="fo-place vide" data-glisse data-cle="fo-plus" data-a="pers" data-v=""><span class="fo-plat"><span>${I('plus')}</span></span><b>${seul?'La deuxième personne':'Ajouter'}</b><span class="doux petit">${seul?'Son prénom suffit':'Une personne'}</span></button>`:''}</div>
 ${l.length<=FO_MAX&&l.length%2===0?'<button class="btn sec" data-a="pers" data-v="">Ajouter une personne</button>':''}
 ${evitesFoyer().length?`<div class="bloc serre"><h3>Absents de vos plats</h3><p class="doux">${esc(evitesFoyer().join(', '))}</p></div>`:''}
 <p class="doux petit">Des repères estimés, pas un avis médical.</p></section>`};

/* ---------- Feuille d'une personne ---------- */
const foChoix=(k,v,l,cl='')=>`<div class="fo-choix ${cl}">${l.map(([x,n])=>`<button class="choix" data-a="persv" data-v="${k}|${esc(x)}" aria-pressed="${v===x}">${esc(n)}</button>`).join('')}</div>`;
const foChamp=(k,n,v,err,u,mode='numeric')=>`<label>${n}<span class="fo-champ"><input id="fo-${k}" inputmode="${mode}" autocomplete="off" maxlength="6" value="${esc(v)}" ${err?'aria-invalid="true"':''}><i>${u}</i></span></label>`;
function foValeurs(q){const f=(v,a,b,m)=>{let x=saisie(v,0,1e4);if(m&&x>=.5&&x<2.5)x=Math.round(x*100);return x==null||x>=a&&x<=b?x:undefined},moi=q.id==='moi';
 return{age:f(q.age,moi?10:1,110),taille:f(q.taille,moi?100:50,230,1),poids:f(q.poids,moi?25:3,300)}}
const feuillePers=()=>{const q=S.pers,moi=q.id==='moi',v=foValeurs(q),mineur=v.age!=null&&v.age<18,res=foReserve(q),e=res?null:energie({...q,...v}),b=e&&!sansCal()&&(!moi||q.calories!==false)?besoinsDe({...q,...v}):null,E=q.err||{};
 const info=res?'Aucun chiffre ni objectif de poids. La part reste celle de la recette.':mineur?'Avant 18 ans, la part suit l\'âge, sans objectif de poids ni calories.':e&&e.bas?'Avec ces mesures, l\'app ne réduit pas les repas. Un médecin peut conseiller au mieux.':e&&q.but==='masse'&&e.but!=='masse'?'Avec ces mesures, l\'app mise sur les protéines sans ajouter de calories.':b?`Environ ${f0(b.k)} kcal et ${b.p} g de protéines par jour.`:e?'La part est calculée avec ces mesures.':v.age&&v.taille&&v.poids&&!q.base?'Choisis une formule pour calculer sa part.':'Avec l\'âge, la taille et le poids, la part s\'adapte.';
 const err=k=>E[k]?`<p class="rec petit" role="alert">${E[k]}</p>`:'';
 return`<section class="vue fo-feuille"><div class="ligne teteF">${titre(q.id?moi?'Toi':q.titre:S.v==='quiz'||!lst(D.foyer).length?'Qui mange avec toi ?':'Nouvelle personne')}<button class="rond" data-a="persx" data-ferme aria-label="Fermer">${I('x')}</button></div>
 <div class="bloc serre"><label>Prénom<input id="fo-nom" value="${esc(q.nom)}" autocomplete="off" autocapitalize="words" maxlength="40" enterkeyhint="done" ${E.nom?'aria-invalid="true"':''}></label>${err('nom')}</div>
 <div class="bloc serre"><div class="fo-trois ${res?'deuxC':''}">${foChamp('age','Âge',q.age,E.age,'ans')}${foChamp('taille','Taille',q.taille,E.taille,'cm')}${res?'':foChamp('poids','Poids',q.poids,E.poids,'kg','decimal')}</div>${err('age')||err('taille')||err('poids')}</div>
 ${res?'':`<div class="bloc serre"><h3>Formule de calcul</h3>${foChoix('base',q.base,[['f','Femme'],['h','Homme']])}${err('base')}</div>`}
 ${res||mineur?'':`<div class="bloc serre"><h3>Objectif</h3>${foChoix('but',q.but,moi?FO_BUTS:FO_BUTS.map(([k,n])=>[k,n.replace('mon','son')]))}</div><div class="bloc serre"><h3>Sport par semaine</h3>${foChoix('sport',q.sport,Object.keys(FO_SPORT).map(x=>[x,x]))}</div>`}
 <p class="fo-info petit" aria-live="polite">${info}</p>
 <div class="bloc serre"><h3>Aliments évités</h3><div class="puces">${Object.keys(EVITE).map(x=>`<button class="puce" data-a="perse" data-v="${esc(x)}" aria-pressed="${q.evite.includes(x)}">${esc(x)}</button>`).join('')}</div></div>
 ${moi?lst(q.diag).includes(TROUBLE)?'':`<button class="coche fo-coche" data-a="persv" data-v="calories|" aria-pressed="${q.calories!==false}">Afficher les calories</button>`:`<button class="coche fo-coche" data-a="persv" data-v="chiffres|" aria-pressed="${q.chiffres===false}"><span>Sans chiffres<br><span class="doux petit">Grossesse, allaitement ou trouble alimentaire</span></span></button>`}
 <div class="fo-bas"><button class="btn" data-a="persok">${q.id?'Enregistrer':'Ajouter'}</button></div>${q.id&&!moi?'<button class="lien" data-a="persup">Retirer du foyer</button>':''}</section>`};
// Un second appui pendant que la feuille se ferme ne trouve plus personne : il ne fait rien.
const lirePers=()=>{if(!S.pers)return null;for(const k of['nom','age','taille','poids']){const c=$('.feuille:not(.part) #fo-'+k);if(c)S.pers[k]=c.value}return S.pers};
const foChange=()=>{D.couverts={l:'',n:{}}};
// Dans le questionnaire : qui d'autre est à table.
const foQuiz=()=>{const l=lst(D.foyer);return`<div class="bloc serre"><h3>Qui mange avec toi ?</h3><div class="fo-avec">${l.map((p,i)=>`<button class="fo-ligne" data-glisse data-cle="fq-${esc(p.id)}" data-a="pers" data-v="${esc(p.id)}">${foRond(p,i+1)}<span><b>${esc(p.nom)}</b><span class="doux petit">${esc(foDetail(p))}</span></span>${I('av')}</button>`).join('')}${l.length<FO_MAX?`<button class="fo-ligne ajout" data-glisse data-cle="fq-plus" data-a="pers" data-v=""><span class="fo-rond vide">${I('plus')}</span><span><b>${l.length?'Ajouter quelqu\'un':'Ajouter la deuxième personne'}</b></span></button>`:''}</div></div>`};
// Réglages : la première ligne ouvre sa fiche, la suivante mène au foyer.
const foResume=()=>{const y=obj(suivi()),p=y.qui&&personnes().find(x=>x.id===y.qui),pour=p&&p.id!=='moi'?', '+p.nom:'';return y.mode==='pilule'?({slinda:'Slinda'}[y.type]||'Pilule')+pour:y.mode==='cycle'||obj(D.profil).cycle?'Cycle'+pour:'Pas suivi'};
Object.assign(ACTIONS,{
 pers(id){if(S.v==='quiz')lireQ();const p=id&&personnes().find(x=>x.id===id);if(!p&&lst(D.foyer).length>=FO_MAX)return toast('Huit personnes au plus');
  const v=x=>x==null?'':String(x).replace('.',',');S.pers=p?{...p,besoins:0,nom:p.id==='moi'?txt(obj(D.profil).nom):p.nom,titre:p.nom,age:v(p.age),taille:v(p.taille),poids:v(p.poids),evite:[...p.evite]}:{id:'',nom:'',base:'',age:'',taille:'',poids:'',but:'forme',sport:'',evite:[]};render()},
 persx(){S.pers=null;render()},
 persv(v){const q=lirePers(),i=v.indexOf('|'),k=v.slice(0,i),x=v.slice(i+1);if(!q)return;if(k==='chiffres'||k==='calories')q[k]=q[k]===false?undefined:false;else q[k]=k==='sport'&&q[k]===x?'':x;if(q.err)delete q.err[k];render()},
 perse(v){const q=lirePers();if(!q)return;q.evite=q.evite.includes(v)?q.evite.filter(x=>x!==v):q.evite.concat(v);render()},
 persok(){const q=lirePers();if(!q)return;const v=foValeurs(q),moi=q.id==='moi',E=q.err={};if(!moi&&!q.nom.trim())E.nom='Un prénom suffit pour commencer.';
  if(v.age===undefined)E.age=`Vérifie l'âge, entre ${moi?10:1} et 110 ans.`;if(v.taille===undefined)E.taille=`Vérifie la taille, entre ${moi?100:50} et 230 cm.`;if(v.poids===undefined)E.poids=`Vérifie le poids, entre ${moi?25:3} et 300 kg.`;
  if(!foReserve(q)&&!q.base&&v.age>=18&&v.taille&&v.poids)E.base='Choisis une formule pour calculer sa part.';
  const k=['nom','age','taille','poids','base'].find(x=>E[x]);if(k){render();const c=$('.feuille:not(.part) '+(k==='base'?'[data-v^=base]':'#fo-'+k));if(c)c.focus();return}
  const av=JSON.stringify([D.foyer,D.profil,obj(D.couverts)]),nom=q.nom.trim().slice(0,40);
  if(moi){D.profil={...D.profil,nom,base:q.base,...v,butR:q.but,sport:q.sport||null,evite:q.evite,...(lst(q.diag).includes(TROUBLE)?{}:{calories:q.calories!==false})}}
  else{const p={id:q.id||uid(),nom,base:q.base,...v,but:q.but,sport:q.sport,evite:q.evite,...(q.chiffres===false?{chiffres:false}:{})};D.foyer=q.id?D.foyer.map(x=>x.id===q.id?p:x):[...lst(D.foyer),p];if(!q.id)foChange()}
  if(!save()){const[f,p,c]=JSON.parse(av);D.foyer=f;D.profil=p;D.couverts=c;return}
  S.pers=null;render()},
 persup(){if(!lirePers())return;const{id,titre:n}=S.pers,y=obj(D.rythme).qui===id;confirmer(`Retirer ${n} ?`,y?'Son suivi de pilule ou de cycle sera retiré aussi.':'Ses réglages seront supprimés. Les quantités s\'adaptent.','Retirer',()=>{const f=D.foyer,r=D.rythme,c=D.cycles,p=D.profil,n=D.couverts;D.foyer=f.filter(x=>x.id!==id);
  // Ses règles notées partent avec son suivi : sinon son cycle passerait à la première personne.
  if(y){D.rythme=null;if(r.mode==='cycle'){D.cycles=[];D.profil={...p,cycle:false}}}
  foChange();if(save())S.pers=null;else{D.foyer=f;D.rythme=r;D.cycles=c;D.profil=p;D.couverts=n}})},
 qset(v){lireQ();const[k,x]=v.split('|');S.q[k]=x;render()}});
ACTIONS_TACTILES.push('persv','perse','persok','qset');
// Les mesures saisies mettent à jour l'estimation dès qu'on quitte le champ.
document.addEventListener('change',e=>{if(S.pers&&/^fo-(age|taille|poids)$/.test(e.target.id)){const q=lirePers();if(q.err)delete q.err[e.target.id.slice(3)];render()}});
