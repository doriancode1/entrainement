// Les entraînements de chacun : séances de la montre, séances notées à la main et plan écrit par la personne. L'app affiche ce plan, elle n'en propose jamais.
const GENRES=[['run','Course'],['bike','Vélo'],['muscu','Muscu'],['stretch','Étirements'],['cardio','Cardio']];
const JOURS7=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const entr=()=>{const e=obj(D.entr);return{s:{...obj(e.s)},w:{...obj(e.w)}}};
// Sur ce téléphone, la personne qui l'utilise s'appelle toujours « moi ».
const MONTRES={},cleCoros=g=>g==='moi'||!g?CC:'maree-coros-'+g;let CB={seances:{},plan:{},recup:{},semaines:{},forme:{}};
const okPrevu=x=>{x=obj(x);const t=txt(x.titre).trim().slice(0,80);return t?{titre:t,g:GENRES.some(y=>y[0]===x.g)?x.g:genre({nom:t}),min:num(x.min,1,600)||0,detail:txt(x.detail).trim().slice(0,1500)}:null};
const okFaite=x=>{x=obj(x);if(!estDate(x.date))return null;return{date:x.date,nom:txt(x.nom).trim().slice(0,80)||'Séance',g:GENRES.some(y=>y[0]===x.g)?x.g:'cardio',min:num(x.min,1,600)||0,km:num(x.km,.1,500)||null}};
VERIFIE.push(d=>{const e=obj(d.entr),o={s:{},w:{}},ok=k=>/^[\w-]{1,40}$/.test(k);
 for(const g in obj(e.s))if(ok(g))o.s[g]=Object.fromEntries(Object.entries(obj(e.s[g])).filter(([k])=>ok(k)).map(([k,v])=>[k,okFaite(v)]).filter(x=>x[1]));
 for(const g in obj(e.w))if(ok(g))o.w[g]=parDate(e.w[g],okPrevu);
 d.entr=o});

/* ---------- Réunir la montre et la main ---------- */
function composerC(b,g){const e=entr(),s={...b.seances},parJ=new Set(Object.values(s).map(x=>x.date+genre(x)));
 for(const[id,x]of Object.entries(obj(e.s[g])))if(!parJ.has(x.date+x.g))s['main-'+id]={labelId:'main-'+id,main:id,date:x.date,nom:x.nom,g:x.g,duree:hms(x.min*60),km:x.km,fc:null,debut:pd(x.date).getTime()/1000+43200,exercices:null};
 const p={...b.plan};for(const[d,x]of Object.entries(obj(e.w[g])))p[d]={...obj(p[d]),libre:x};return{...b,seances:s,plan:p}}
const refaireC=()=>{C=composerC(CB,'moi');for(const g in MONTRES)delete MONTRES[g].c};
const videC=()=>({seances:{},plan:{},recup:{},semaines:{},forme:{}});
const montreDe=g=>{const m=MONTRES[g]||(MONTRES[g]=(()=>{try{return{b:normaliser(JSON.parse(localStorage.getItem(cleCoros(g))||'{}'))}}catch(e){return{b:videC()}}})());return m.c||(m.c=composerC(m.b,g))};
// Chacun a sa copie sur le téléphone. Sans partage, le nom d'origine reste.
function lireCoros(){CB=videC();for(const k in MONTRES)delete MONTRES[k];try{const t=localStorage.getItem(cleCoros(D.moi))||(D.moi&&racineC()===D.moi?localStorage.getItem(CC):null);if(t)CB=normaliser(JSON.parse(t))}catch(e){}refaireC()}
// Les fichiers de la première personne sont à la racine du dépôt, ceux des autres dans un dossier à leur nom.
const racineC=()=>txt((COM.m['f/racine']||[])[0])||D.moi;
const cheminC=(g,f)=>!g||g==='moi'||g===racineC()?f:g+'/'+f;
// Seule la première personne est reliée par Coros.
const autreMontre=()=>duo()&&racineC()!==D.moi;
async function syncAutres(){if(!duo())return;for(const p of gens())if(p.id!==D.moi)try{const[j,pl]=await Promise.all([fichier(cheminC(p.id,'coros.json')),fichier(cheminC(p.id,'plan.json'))]);if(!j&&!pl)continue;const b=j?normaliser(j):videC();if(pl)b.plan=parDate(pl,okPlan);MONTRES[p.id]={b};localStorage.setItem(cleCoros(p.id),JSON.stringify(b))}catch(e){if(e.fin||e.pause)throw e}}

/* ---------- Regarder l'autre ---------- */
const autresS=()=>duo()?lst(D.foyer).filter(p=>!(p.age&&p.age<13)):[];
const quiS=()=>S.quiS&&autresS().some(p=>p.id===S.quiS)?S.quiS:'moi';
// Le même écran, avec les séances d'une autre personne. La forme et le bilan de chacun restent les siens.
const avecPers=(g,f)=>{if(g==='moi')return f();const a=C,j=D.jours,r=D.recu,t=D.attente;C={...montreDe(g),forme:{},recup:{}};D.jours={};D.recu={...r,bilans:{}};D.attente=[];try{return f()}finally{C=a;D.jours=j;D.recu=r;D.attente=t}};
const segS=()=>{const l=autresS(),q=quiS();return l.length?`<div class="se-seg en-seg" role="group" aria-label="Personne" style="--n:${l.length+1}">${[{id:'moi',nom:nomDe(D.moi)},...l].map(p=>`<button data-a="enQui" data-v="${esc(p.id)}" aria-pressed="${p.id===q}">${esc(p.nom)}</button>`).join('')}</div>`:''};
const minT=x=>x.min?fd(x.min):'';
// Le programme écrit à la main, sur la carte du jour et dans Sport.
const cartePrevu=(x,d,fait)=>`<div class="en-carte"><span class="rond" style="background:${CG[x.g]}">${I(x.g)}</span><div><h3>${esc(x.titre)}</h3>${x.min?`<p class="doux petit">${minT(x)}</p>`:''}</div>${fait||d>auj()||quiS()!=='moi'&&S.v==='sport'?'':`<button class="btn sec court" data-a="enFait" data-v="${d}">C'est fait</button>`}${x.detail?`<p class="en-det">${esc(x.detail)}</p>`:''}</div>`;
const autresJour=d=>S.v!=='jour'?'':autresS().map(p=>{const c=montreDe(p.id),s=Object.values(c.seances).filter(x=>x.date===d),l=obj(c.plan[d]).libre,x=s[0]?{g:genre(s[0]),t:(s[0].nom||GN[genre(s[0])]),m:fd(durMin(s[0])),f:1}:l?{g:l.g,t:l.titre,m:minT(l)}:null;return x?`<button class="ligne en-autre" data-a="enVoir" data-v="${esc(p.id)}"><span class="rond">${I(x.g)}</span><span style="flex:1"><b>${esc(p.nom)}</b><br><span class="doux petit">${esc(x.t)}${x.m?', '+x.m:''}${x.f?', faite':''}</span></span>${I('av')}</button>`:''}).join('');
function semainePlan(){const l=S.sem,j=[0,1,2,3,4,5,6].map(i=>plus(l,i)),a=j.filter(d=>{const p=C.plan[d];return p&&(p.libre||p.forme||p.fatigue)});
 return`<div class="bloc" data-cle="en-plan"><div class="ligne"><h2>Plan de la semaine</h2>${a.length?`<button class="lien" data-a="va" data-v="plan">Modifier</button>`:''}</div>${a.length?`<div class="liste">${a.map(d=>{const p=C.plan[d],x=p.libre||{titre:(p.forme||p.fatigue).titre,g:genre({nom:(p.forme||p.fatigue).titre}),min:0},f=seancesDu(d).length;return`<button class="ligne" ${p.libre?`data-a="enJour" data-v="${d}"`:'disabled'}><span class="rond ${f?'en-ok':''}">${I(f?'ok':x.g)}</span><span style="flex:1"><b>${esc(x.titre)}</b><br><span class="doux petit">${maj(dl(d,{weekday:'long'}))}${x.min?', '+minT(x):''}${f?', faite':''}</span></span></button>`}).join('')}</div>`:`<p class="doux">Aucune séance prévue cette semaine.</p><button class="btn sec" data-a="va" data-v="plan">Écrire le plan</button>`}</div>`}

/* ---------- Écrire le plan ---------- */
VUES.plan=()=>{const g=quiS(),nom=g==='moi'?'':nomDe(g),l=S.semP||lundi(auj()),w=obj(entr().w[g]),n=[0,1,2,3,4,5,6].filter(i=>w[plus(l,i)]).length;
 return`<section class="vue">${tete('Plan d\'entraînement',['sport'])}${segS()}
 <div class="ligne"><button class="rond" data-a="enSem" data-v="-7" aria-label="Semaine précédente">${I('ret')}</button><h2>${l===lundi(auj())?'Cette semaine':'Semaine du '+dl(l,{day:'numeric',month:'long'})}</h2><button class="rond" data-a="enSem" data-v="7" aria-label="Semaine suivante">${I('av')}</button></div>
 <div class="liste en-sem">${JOURS7.map((x,i)=>{const d=plus(l,i),p=w[d];return`<button class="ligne" data-a="enJour" data-v="${d}" data-cle="en-${d}"><span class="rond ${p?'':'vide'}">${I(p?p.g:'plus')}</span><span style="flex:1"><b>${p?esc(p.titre):x}</b><br><span class="doux petit">${p?`${x} ${pd(d).getDate()}${p.min?', '+minT(p):''}`:pd(d).getDate()+' '+dl(d,{month:'long'})}</span></span></button>`}).join('')}</div>
 ${n?`<div class="bloc serre"><h3>Répéter cette semaine</h3><div class="puces">${[1,3,7,11].map(k=>`<button class="puce" data-a="enRep" data-v="${k}">${k===1?'La suivante':`${k} semaines`}</button>`).join('')}</div></div>`:''}
 <details data-cle="en-coller"><summary>Coller un plan écrit${I('av')}</summary><div class="bloc serre"><label>${nom?`Le plan ${esc(deQui(nom))}`:'Ton plan'}, un jour par ligne<textarea id="en-texte" rows="6" maxlength="4000" placeholder="Lundi : haut du corps, 1 h&#10;Mercredi : course facile 45 min&#10;Samedi : jambes, 1 h 10">${esc(S.enTexte||'')}</textarea></label><button class="btn" data-a="enLire">Remplir la semaine</button></div></details></section>`};
function feuilleEntr(){const f=S.entrF,E=f.err||{},fait=f.t==='s';return`<section class="vue fo-feuille"><div class="ligne teteF">${titre(fait?'Séance faite':maj(dl(f.d,{weekday:'long',day:'numeric',month:'long'})))}<button class="rond" data-a="enX" data-ferme aria-label="Fermer">${I('x')}</button></div>
 <div class="en-genres" role="radiogroup" aria-label="Type">${GENRES.map(([k,n])=>`<button data-a="enG" data-v="${k}" role="radio" aria-checked="${f.g===k}"><span class="rond">${I(k)}</span><span>${n}</span></button>`).join('')}</div>
 <label>Nom<input id="en-nom" value="${esc(f.nom)}" maxlength="80" autocomplete="off" placeholder="${(GENRES.find(x=>x[0]===f.g)||[])[1]||'Séance'}"></label>
 <div class="fo-trois deuxC"><label>Durée<span class="fo-champ"><input id="en-min" inputmode="numeric" maxlength="3" value="${esc(f.min)}" ${E.min?'aria-invalid="true"':''}><i>min</i></span></label>${fait&&['run','bike'].includes(f.g)?`<label>Distance<span class="fo-champ"><input id="en-km" inputmode="decimal" maxlength="5" value="${esc(f.km)}"><i>km</i></span></label>`:''}</div>${E.min?`<p class="rec petit" role="alert">${E.min}</p>`:''}
 ${fait?`<label>Date<input id="en-date" type="date" value="${f.d}" max="${auj()}"></label>`:`<label>Déroulé, si tu veux<textarea id="en-det" rows="4" maxlength="1500">${esc(f.detail)}</textarea></label>`}
 <div class="fo-bas"><button class="btn" data-a="enOk">Enregistrer</button></div>${f.id?`<button class="lien" data-a="enSup">${fait?'Supprimer la séance':'Retirer du plan'}</button>`:''}</section>`}
const lireEn=()=>{const f=S.entrF;if(f)for(const[k,c]of[['nom','nom'],['min','min'],['km','km'],['detail','det'],['d','date']]){const e=$('.feuille:not(.part) #en-'+c);if(e)f[k]=e.value}return f};
const poserEn=(g,t,k,v)=>{const av=D.entr,e=entr();e[t][g]={...obj(e[t][g])};if(v)e[t][g][k]=v;else delete e[t][g][k];D.entr=e;if(!save()){D.entr=av;return false}refaireC();return true};
// Un plan en texte libre : un jour ouvre une séance, les lignes suivantes en sont le déroulé.
function lirePlan(t){const J=['lun','mar','mer','jeu','ven','sam','dim'],o=[];let c=null;
 for(const li of txt(t).split(/\n+/)){const s=li.replace(/^[\s\-*•]+/,'').trim();if(!s)continue;const m=/^(lun|mar|mer|jeu|ven|sam|dim)[a-zé]*\.?\s*(?:[:,\-–—]|\s)\s*(.*)$/i.exec(s);
  if(!m){if(c)c.detail+=(c.detail?'\n':'')+s;continue}
  let r=m[2].trim();c=null;if(!r||/^(repos|off|rien)\b/i.test(r))continue;let min=0;const h=/(\d{1,2})\s*h(?:eures?)?\s*(\d{1,2})?(?:\s*min(?:utes?)?)?/i.exec(r),n=h||/(\d{1,3})\s*(?:min(?:utes?)?|mn|')(?![a-z])/i.exec(r);
  if(n){min=h?+h[1]*60+(+h[2]||0):+n[1];r=(r.slice(0,n.index)+r.slice(n.index+n[0].length)).replace(/\(\s*\)/g,'').replace(/\s*[,;:\-–—]\s*(?=[,;:]|$)/g,'').replace(/^\s*[,;:\-–—]\s*/,'').replace(/\s{2,}/g,' ').trim()}
  const i=r.search(/[,;:.](\s|$)/),ti=(i>2?r.slice(0,i):r)||'Séance',re=i>2?r.slice(i+1).trim():'';
  c={i:J.indexOf(m[1].toLowerCase()),titre:maj(ti).slice(0,80),min,detail:re?maj(re):''};c.g=genre({nom:ti+' '+re});o.push(c)}
 return o}
Object.assign(ACTIONS,{
 enQui(g){S.quiS=g==='moi'?null:g;render()},enVoir(g){S.quiS=g;S.sem=lundi(auj());va('sport')},enX(){S.entrF=null;render()},
 enSem(v){S.semP=plus(S.semP||lundi(auj()),+v);render()},
 enJour(d){const p=obj(obj(entr().w[quiS()])[d]);S.entrF={t:'w',d,id:p.titre?d:'',nom:p.titre||'',g:p.g||'muscu',min:p.min||'',detail:p.detail||''};render()},
 enNote(){S.entrF={t:'s',d:auj(),id:'',nom:'',g:'muscu',min:'',km:''};render()},
 enModif(id){const x=obj(entr().s[quiS()])[id];if(!x)return;va(S.v==='seance'&&page?page.dataset.vue:S.v);S.entrF={t:'s',d:x.date,id,nom:x.nom,g:x.g,min:x.min||'',km:x.km?String(x.km).replace('.',','):''};render()},
 enG(g){const f=lireEn();if(f){f.g=g;render()}},
 enOk(){const f=lireEn();if(!f)return;const n=txt(f.nom).trim()||(GENRES.find(x=>x[0]===f.g)||[])[1],m=txt(f.min).trim(),min=m?num(m,1,600):null,g=quiS();if(m&&!min||!m&&f.t==='s'){f.err={min:'Entre une durée de 1 à 600 minutes.'};render();const c=$('.feuille:not(.part) #en-min');if(c)c.focus();return}
  if(f.t==='s'){const d=estDate(f.d)&&f.d<=auj()?f.d:auj();if(!poserEn(g,'s',f.id||uid(),okFaite({date:d,nom:n,g:f.g,min,km:['run','bike'].includes(f.g)?num(f.km,.1,500):null})))return}
  else if(!poserEn(g,'w',f.d,okPrevu({titre:n,g:f.g,min,detail:f.detail})))return;S.entrF=null;render()},
 enSup(){const f=S.entrF;if(f&&f.id&&poserEn(quiS(),f.t,f.id,null)){S.entrF=null;render()}},
 enFait(d){const p=obj(entr().w.moi)[d]||obj(C.plan[d]).libre;if(!p)return;if(!p.min){S.entrF={t:'s',d,id:'',nom:p.titre,g:p.g,min:'',km:''};return render()}if(poserEn('moi','s',uid(),okFaite({date:d,nom:p.titre,g:p.g,min:p.min})))render()},
 enRep(k){const g=quiS(),l=S.semP||lundi(auj()),av=D.entr,e=entr(),w={...obj(e.w[g])};let n=0;for(let s=1;s<=+k;s++)for(let i=0;i<7;i++){const x=w[plus(l,i)],d=plus(l,i+7*s);if(x&&!w[d]){w[d]={...x};n++}}e.w[g]=w;D.entr=e;if(!save()){D.entr=av;return}refaireC();render();toast(n?`${n} séance${n>1?'s ajoutées':' ajoutée'} au plan`:'Ces semaines sont déjà remplies')},
 enLire(){const t=$('#en-texte').value,o=lirePlan(t);S.enTexte=t;if(!o.length)return toast('Commence chaque ligne par un jour, par exemple « Lundi : course 45 min »');const g=quiS(),l=S.semP||lundi(auj()),av=D.entr,e=entr(),w={...obj(e.w[g])};
  for(const x of o){const d=plus(l,x.i),a=o.filter(y=>y.i===x.i);if(a[0]!==x)continue;w[d]=okPrevu(a.length>1?{titre:a.map(y=>y.titre).join(' puis '),g:x.g,min:som(a,y=>y.min),detail:a.map(y=>y.detail).filter(Boolean).join('\n')}:x)}
  e.w[g]=w;D.entr=e;if(!save()){D.entr=av;return}S.enTexte='';refaireC();render();toast(`${new Set(o.map(x=>x.i)).size} jour${new Set(o.map(x=>x.i)).size>1?'s remplis':' rempli'}`)}});
