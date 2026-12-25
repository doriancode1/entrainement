// Cycle naturel ou pilule, et ce que cela change dans l'assiette. Tout part de D.rythme :
// {qui, mode:'cycle'|'pilule', type, debut (premier comprimé d'une plaquette), adapte, pris:[jours cochés], saign:[jours de saignements]}.
// a = comprimés actifs, v = jours sans hormones (comprimés placebo, ou pause si arret). Une plaquette compte toujours 28 jours.
const PILULES={
 slinda:{n:'Slinda',d:'24 blancs, puis 4 verts',a:24,v:4},
 24:{n:'24 comprimés actifs, 4 placebo',d:'Plaquette de 28',a:24,v:4},
 28:{n:'21 comprimés actifs, 7 placebo',d:'Plaquette de 28',a:21,v:7},
 21:{n:'21 comprimés, 7 jours d\'arrêt',d:'Plaquette de 21',a:21,v:7,arret:1},
 prog:{n:'Progestatif seul, sans pause',d:'28 comprimés tous actifs',a:28,v:0},
 continu:{n:'Prise en continu, sans pause',d:'Les plaquettes s\'enchaînent',a:28,v:0}};
const ryAttend=n=>n===1?'demain':'dans '+n+' jours',ryMod=(a,b)=>((a%b)+b)%b;
const ryGens=()=>[{id:'moi',nom:(D.profil||{}).nom||''},...lst(D.foyer).filter(x=>x&&x.id)];
// Le suivi en cours, ou null s'il n'y en a pas ou si la personne ne fait plus partie du foyer. Un ancien profil avec cycle continue de marcher.
const suivi=()=>{const r=D.rythme;if(!r)return D.profil&&D.profil.cycle?{qui:'moi',mode:'cycle',adapte:true,saign:[]}:null;return ryGens().some(x=>x.id===(r.qui||'moi'))?r:null};
const ryNom=()=>{const r=suivi();return r&&r.qui&&r.qui!=='moi'?(ryGens().find(x=>x.id===r.qui)||{}).nom||'':''};
const sousPilule=()=>(suivi()||{}).mode==='pilule';
const deQui=n=>n?(/^[aeiouyhàâéèêëîïôöùûü]/i.test(n)?'d\'':'de ')+n:'';
const MANGER={confort:'Des plats chauds et faciles à digérer, avec du fer, un peu moins salés. De la vitamine C quand le plat s\'y prête.',actif:'De tout, avec des protéines et des fibres à chaque repas.'};
// Où en est-on ce jour-là ? null sans suivi. ph : regles, folli, ovul, lute (cycle) ou active, approche, placebo (pilule).
const rythme=(d=auj())=>{const s=suivi();if(!s)return null;const no=lst(s.saign),note=no.includes(d);
 if(s.mode==='pilule'){const p=PILULES[s.type]||PILULES.slinda;if(!s.debut||s.debut>auj()&&d<s.debut)return null;
  const e=ecart(s.debut,d),j=ryMod(e,28)+1,ph=j>p.a?'placebo':p.v&&j>p.a-2?'approche':'active',plaq=plus(d,1-j),
   // Des saignements notés hier ou avant-hier peuvent encore durer : l'assiette continue de suivre.
   saigne=note||d>=auj()&&[1,2].some(n=>no.includes(plus(d,-n)));
  return{mode:'pilule',type:s.type,qui:s.qui||'moi',ph,j,len:28,actifs:p.a,vert:j>p.a,blanc:j<=p.a,avantVert:p.v&&j<=p.a?p.a+1-j:null,reste:p.v&&j<=p.a?p.a+1-j:null,jv:j>p.a?j-p.a:0,plaquette:plaq,suivante:plus(plaq,28),saigne,note,avant:ph==='approche',
   confort:saigne||ph!=='active',titre:p.arret&&j>p.a?`Pause, jour ${j-p.a} sur ${p.v}`:'Comprimé '+j,manger:saigne||ph!=='active'?MANGER.confort:MANGER.actif}}
 let c=cycle(d);if(!c)return null;const t=auj();
 // Au-delà du cycle en cours, on prolonge avec la même durée, sauf si les règles sont déjà en retard.
 if(d>t&&c.j>c.len){const n=cycle(t);if(!n||n.j>n.len)return null;const j=(c.j-1)%c.len+1,o=c.len-14;c={...c,j,ph:j<=c.dur?'regles':j<o-1?'folli':j<=o+1?'ovul':'lute',reste:c.len-j+1,retard:0,attendu:false}}
 const saigne=c.ph==='regles'||note;return{...c,mode:'cycle',qui:s.qui||'moi',saigne,note,avant:c.reste<=3,confort:saigne,titre:PHASES[c.ph].n+', jour '+c.j,manger:saigne?MANGER.confort:PHASES[c.ph].manger}};

/* ---------- Profil d'un plat, lu dans ses ingrédients ---------- */
// Pour 100 g : fer utile en mg (la viande et le poisson comptent plus, le fer y est mieux absorbé), vitamine C en mg après cuisson éventuelle, sel en g. Ordres de grandeur, arrondis.
const RY_AL=[[/lentilles?.*cuit/,3.2],[/lentille/,6.5],[/haricots? (rouge|blanc|noir)/,2.3],[/pois chiche/,1.6],[/(boeuf|steak|bavette|rumsteck|agneau)/,5],[/(boudin|moule|palourde)/,8],[/(tofu|tempeh)/,2.5,0,.1],[/edamame/,2.3,8],[/quinoa/,4],[/(boulgour|orge|soba|sarrasin|epeautre)/,2.4],[/avoine/,4],[/chia/,7],[/graines? de (courge|sesame|tournesol)|tahin/,8],[/cacao/,12],[/oeuf/,1.9],[/epinard/,1.6,18],[/sardine/,3.5,0,1],[/(maquereau|thon)/,1.8,0,1],
 [/poivron/,.4,90],[/brocoli/,.7,45],[/chou fleur|chou-fleur/,.4,40],[/(chou|pak)/,.5,38],[/(orange|clementine|mandarine|citron)/,.2,50],[/kiwi/,.3,85],[/fraise/,.4,60],[/(fruits? rouge|framboise|groseille|cassis)/,.6,28],[/mangue/,.2,35],[/(patates? douce|petits? pois|courgette|radis)/,.6,14],[/tomate/,.4,14],[/(persil|coriandre|ciboulette)/,2,45],
 [/miso/,2,0,11],[/(tamari|sauce soja|soja sale|nuoc)/,1,0,15],[/(feta|roquefort|halloumi)/,.3,0,2.6],[/(saumon|truite) fume/,.4,0,3],[/(jambon|lardon|bacon|saucisse|chorizo|charcuterie|anchois)/,1,0,3.5],[/(parmesan|comte|emmental|gruyere|cheddar|chevre)/,.3,0,1.5],[/bouillon/,0,0,.7],[/olives? (noire|verte)|capres/,1,0,3],[/moutarde/,1,0,5],[/pain/,1.5,0,1.1]];
const RY_POIDS={'':70,'g':1,'ml':1,'kg':1000,'cl':10,'l':1000,'c. a s.':12,'c. a c.':4,'tranches':40,'tranche':40,'boites':90,'boite':90,'botte':20,'bottes':20,'gousses':4,'gousse':4,'poignee':30,'poignees':30};
const RY_CHAUD=/\b(four|enfourn|mijot|casserole|poele|bouill|vapeur|grill|wok|saisi|saisis|revenir|fremi|rechauff|cuis|cuire|dorer)/,RY_FROID=/\b(salade|tartine|toast|sandwich|smoothie|pudding|froid|glace|carpaccio|tartare|poke|bowl|wrap|houmous|ceviche|gaspacho|yaourt|skyr|fromage blanc)/;
const ryProfils=new WeakMap();
// Des mots courts : chaud, digeste, fer, vitC, sale, magnesium, vegetal, crucifere, omega3, complet, pamplemousse.
function profilPlat(r){let o=ryProfils.get(r);if(o)return o;const nom=plat(r.n),et=plat(lst(r.e).join(' ')),t={fer:0,c:0,sel:0},l=lst(r.i).map(x=>{const[q,u,n]=x.split('|'),k=plat(u).trim();return{n:plat(n||x),g:(+q||(k===''?0:1))*(RY_POIDS[k]??(k?20:70))/2}}),tout=nom+' '+l.map(x=>x.n).join(' ');
 for(const x of l){const a=RY_AL.find(a=>a[0].test(x.n));if(!a)continue;t.fer+=a[1]*x.g/100;t.c+=(a[2]||0)*x.g/100;t.sel+=(a[3]||0)*x.g/100}
 const chaud=!RY_FROID.test(nom)&&RY_CHAUD.test(et);
 o={chaud,fer:t.fer>=(r.m==='repas'?3.6:2.4),vitC:t.c>=20,sale:t.sel>=1.4,digeste:chaud&&+r.f<=24&&+r.fi<=16&&!/haricots? (rouge|blanc|noir)|chou rouge|frit|raclette/.test(tout),magnesium:/cacao|chocolat|amande|noix\b|cajou|graines? de|lentille|pois chiche|haricots? (rouge|blanc|noir)|complet|avoine|sarrasin|quinoa/.test(tout),crucifere:/brocoli|chou|pak|roquette|cresson/.test(tout),omega3:/saumon|sardine|maquereau|hareng|truite|noix\b|chia|lin\b/.test(tout),complet:/complet|avoine|quinoa|sarrasin|orge|boulgour|lentille|pois chiche|haricots? (rouge|blanc|noir)|patates? douce|seigle/.test(tout),pamplemousse:/pamplemousse|pomelo/.test(tout+' '+et)};
 ryProfils.set(r,o);return o}
// Sous pilule, la notice demande d'éviter le pamplemousse : ces plats sont écartés pour tout le foyer.
const ryEcarte=r=>sousPilule()&&profilPlat(r).pamplemousse;
// Note de 0 à 3 : à quel point une recette convient ce jour-là, et pourquoi en quelques mots.
const accord=(r,d=auj())=>{const rien={n:0,pourquoi:''},s=suivi();if(!r||!s||s.adapte===false||ryEcarte(r))return rien;const y=rythme(d);if(!y)return rien;
 const p=profilPlat(r),ph=lst(r.ph),repas=r.m==='repas',pr=+r.p||0,fi=+r.fi||0,note=(n,t)=>{n=Math.max(0,Math.min(3,n));return{n,pourquoi:n?t:''}};
 if(y.confort){let n=(p.chaud?1:0)+(p.fer?1:0)+(p.fer&&p.vitC||p.digeste&&(p.fer||p.vitC||ph.includes('regles'))?1:0)-(p.sale?1:0);if(r.m==='encas'&&p.vitC)n++;
  // Un plat froid ou salé ne monte pas plus haut, même riche en fer ; un plat très fibreux passe après les plus digestes.
  if(p.sale||!p.chaud&&r.m!=='encas')n=Math.min(n,1);else if(fi>18)n=Math.min(n,2);
  const q=[p.fer&&'du fer',p.vitC&&'de la vitamine C'].filter(Boolean).join(' et ');
  return note(n,p.chaud?(q?'Chaud, avec '+q:p.digeste?'Chaud et facile à digérer':'Un plat chaud'):q?maj(q):'')}
 if(y.mode==='pilule'||y.ph==='folli'){const P=repas?20:r.m==='matin'?15:9,F=repas?7:5,a=pr>=P,b=fi>=F;return note((a?1:0)+(b?1:0)+(a&&b&&(+r.s||0)>=9?1:0),a&&b?'Protéines et fibres':a?'Riche en protéines':'Riche en fibres')}
 const m=ph.includes(y.ph);
 if(y.ph==='ovul')return note((fi>=8?1:0)+(p.crucifere||p.omega3?1:0)+(m?1:0),p.omega3?'Bons gras et fibres':p.crucifere?'Légumes verts et fibres':'Fibres et couleurs');
 return note((p.complet?1:0)+(p.magnesium?1:0)+(m||p.chaud&&y.avant?1:0),p.magnesium?'Glucides complets et magnésium':p.complet?'Glucides complets':'Convient à cette phase')};
// Les plats qui conviennent le mieux ce jour-là ; l'ordre change chaque jour.
const ryPlats=(m,d,n)=>{const l=toutesR().filter(r=>r.m===m&&permis(r)).map(r=>({r,a:accord(r,d)})).filter(x=>x.a.n>1);return tourne(l,numJour()).sort((x,y)=>y.a.n-x.a.n).slice(0,n)};
// Une phrase pour Claude, sans prénom.
const phraseRythme=(d=auj())=>{const s=suivi(),y=rythme(d);if(!s)return'';if(s.mode==='pilule'){const p=PILULES[s.type]||PILULES.slinda,ou=!y?'':` Aujourd'hui : ${y.vert?(p.arret?`pause, jour ${y.jv} sur ${p.v}`:`comprimé ${y.j} sur 28, placebo`):`comprimé ${y.j} sur 28, actif${y.avantVert?`, ${p.arret?'pause':'placebo'} ${ryAttend(y.avantVert)}`:''}`}${y.saigne?', avec saignements':''}.`;
  return` Une personne à table prend une pilule${s.type==='slinda'?' (Slinda, 24 comprimés actifs puis 4 placebo)':''}.${ou}${s.adapte===false||!y?'':y.confort?' Propose des plats chauds, digestes, peu salés, avec du fer et de la vitamine C.':' Propose des plats variés, avec protéines et fibres.'} Jamais de pamplemousse ni de son jus. Ne promets aucun effet sur les règles.`}
 return y?` Phase du cycle estimée d'une personne à table : ${PHASES[y.ph].n}, jour ${y.j}.${s.adapte===false?'':' À privilégier : '+y.manger}`:''};

/* ---------- La plaquette ---------- */
const RY_COCHE='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.500l4 4 8-9"/></svg>',RY_GOUTTE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c4 4.600 6.500 8 6.500 11.200a6.500 6.500 0 0 1-13 0C5.500 11 8 7.600 12 3z"/></svg>';
// Chaque colonne est un jour de la semaine : la première lettre dépend du jour où la plaquette a commencé.
function plaquette(type,debut,choix){const p=PILULES[type]||PILULES.slinda,s=suivi(),pris=lst(s&&s.pris),t=auj(),j0=choix===undefined?null:choix;
 return`<div class="ry-plaq ${j0===null?'':'ry-choix'}" data-cle="plaq${j0===null?debut:'choix'+type}"><div class="ry-lettres" aria-hidden="true">${Array.from({length:7},(_,i)=>`<span>${debut?'DLMMJVS'[pd(plus(debut,i)).getDay()]:''}</span>`).join('')}</div><div class="ry-grille">${Array.from({length:28},(_,i)=>{const n=i+1,d=debut&&plus(debut,i),v=n>p.a,vide=v&&p.arret,ici=j0===null?d===t:n===j0,ok=j0===null?pris.includes(d)&&!vide:!!j0&&n<j0,loin=j0===null&&d>t;
  return`<button class="ry-c ${v?'vert':''} ${vide?'arret':''} ${ici?'ici':''} ${j0===null&&d<t&&!ok&&!vide?'manque':''} ${j0!==null&&ok?'passe':''}" data-a="${j0===null?'ryPris':'ryN'}" data-v="${j0===null?d:n}" aria-pressed="${j0===null?ok:ici}" ${loin||vide&&j0===null?'disabled':''} aria-label="${vide?'Pause, jour '+(n-p.a):'Comprimé '+n+(p.v?v?(type==='slinda'?', vert':', placebo'):type==='slinda'?', blanc':', actif':'')}${j0===null?', '+dl(d)+(ok?', pris':''):''}"><i><s>${n}</s></i>${RY_COCHE}</button>`}).join('')}</div></div>`}

/* ---------- Écran ---------- */
const jrs=n=>n+' jour'+(n>1?'s':''),jourCourt=d=>dl(d,{weekday:'long',day:'numeric',month:'long'});
function ryDit(y,court){const s=y.type==='slinda',p=PILULES[y.type]||PILULES.slinda,V=p.arret?'La pause':s?'Premier vert':'Premier placebo';
 if(!p.v)return court?'Sans pause':'Sans pause : la plaquette suivante s\'enchaîne '+(y.suivante===plus(auj(),1)?'demain':jourCourt(y.suivante))+'.';
 if(y.vert){const n=29-y.j,q=ryAttend(n);if(court)return`Nouvelle plaquette ${q}`;return(p.arret?'':`${s?'Vert':'Placebo'}, sans hormone. `)+`Nouvelle plaquette ${q}${n>1?', '+jourCourt(y.suivante):', sans interruption'}.`}
 const n=y.avantVert,q=ryAttend(n);if(court)return p.arret?`Pause ${q}`:`${V} ${q}`;
 return(n===1?`Dernier comprimé ${s?'blanc':'actif'}. `:n===2?`Avant-dernier comprimé ${s?'blanc':'actif'}. `:s?'Blanc, actif. ':'')+`${V}${p.arret?' commence':''} ${q}${n>1?', '+jourCourt(plus(y.plaquette,y.actifs)):''}.`}
const ryTitreCycle=c=>c.attendu?'Règles attendues aujourd\'hui':c.retard?`Règles attendues il y a ${jrs(c.retard)}`:PHASES[c.ph].n+', jour '+c.j;
// Plus souvent, moins souvent : la liste respecte les aliments évités par la table.
const RY_PLUS={confort:[['lentilles'],['bœuf','viande'],['tofu','soja'],['brocoli'],['poivron'],['orange'],['soupes maison']],actif:[['poisson','poisson'],['œufs','oeuf'],['pois chiches'],['légumes de saison'],['céréales complètes'],['fruits']]};
const ryEvites=()=>new Set([...lst((D.profil||{}).evite),...lst(D.foyer).flatMap(x=>lst(x&&x.evite))].map(x=>EVITE[x]));
function assietteDuJour(y){const s=suivi();if(s.adapte===false)return`<div class="bloc" data-cle="ry-ass"><h2>Dans l'assiette</h2><p class="doux">Les repas ne suivent pas ${s.mode==='pilule'?'la pilule':'le cycle'} pour le moment.</p><button class="btn sec" data-a="ryAdapte">Adapter les repas</button></div>`;
 const e=ryEvites(),k=y.confort?'confort':'actif',l=[...ryPlats('matin',auj(),2),...ryPlats('repas',auj(),5)],pil=y.mode==='pilule',lignes=pil||y.confort?[['Plus souvent',maj(RY_PLUS[k].filter(x=>!e.has(x[1])).map(x=>x[0]).join(', '))],...(y.confort?[['Moins souvent','Charcuterie, bouillon cube, sauce soja']]:[]),...(pil?[['À éviter','Pamplemousse et son jus']]:[])]:[];
 return`<div data-glisse class="bloc ry-ass" data-cle="ry-ass"><h2>Dans l'assiette aujourd'hui</h2><p class="ry-dit">${esc(y.manger)}</p>${l.length?`<div class="rangee ry-plats">${l.map(({r,a})=>`<div class="carteR" data-cle="${esc(r.id)}"><button data-a="rec" data-v="${esc(r.id)}">${photo(r)}<span class="surR"><span>${r.m==='matin'?'Petit-déjeuner':'Repas'}</span><b>${esc(r.n)}</b><span>${esc(a.pourquoi)}</span></span></button></div>`).join('')}</div>`:''}
 <button class="btn sec" data-a="ryCuisine">Voir tous les plats adaptés</button>${lignes.length?`<div class="ry-savoir"><details data-cle="ry-al"><summary><span>Aliments à choisir</span>${I('av')}</summary><dl class="ry-liste">${lignes.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></details></div>`:''}</div>`}
function ryMois(pil){const m=S.moisC,p1=m+'-01',nb=new Date(+m.slice(0,4),+m.slice(5),0).getDate(),t=auj(),no=lst((suivi()||{}).saign),av=plus(p1,-1).slice(0,7),ap=plus(m+'-28',5).slice(0,7);
 return`<div data-glisse class="bloc" data-cle="ry-cal"><div class="ligne"><button class="rond" data-a="moisC" data-v="${av}" aria-label="Mois précédent">${I('ret')}</button><h2>${maj(dl(p1,{month:'long',year:'numeric'}))}</h2><button class="rond" data-a="moisC" data-v="${ap}" aria-label="Mois suivant">${I('av')}</button></div>
 <div class="ry-mois">${[...'LMMJVSD'].map(x=>`<span>${x}</span>`).join('')}${'<i></i>'.repeat((pd(p1).getDay()+6)%7)}${Array.from({length:nb},(_,i)=>{const d=m+'-'+p2(i+1),y=rythme(d),deb=!pil&&D.cycles.includes(d),sg=pil?no.includes(d):deb,c=!y?'':pil?(y.ph==='placebo'?'vert':''):y.ph;return`<button data-a="${pil?'rySaigne':'regle'}" data-v="${d}" class="${c} ${d===t?'auj':''} ${sg?'sg':''}" ${d>t?'disabled':''} aria-pressed="${sg}" aria-label="${dl(d)}${!y?'':pil?', '+(y.vert?(PILULES[y.type].arret?'pause':'placebo'):'comprimé actif'):', '+PHASES[y.ph].n}${sg?pil?', saignements notés':', début des règles':''}">${i+1}${sg?RY_GOUTTE:''}</button>`}).join('')}</div>
 <p class="ry-leg petit doux">${pil?`${(PILULES[(suivi()||{}).type]||{}).v?`<span><i class="vert"></i>${PILULES[suivi().type].arret?'Pause':'Placebo'}</span>`:''}<span>${RY_GOUTTE}Saignements</span>`:Object.entries(PHASES).map(([k,x])=>`<span><i class="${k}"></i>${x.n}</span>`).join('')}</p><p class="doux petit">${pil?'Touche un jour passé pour noter des saignements.':'Touche le premier jour des règles pour l\'ajouter ou le retirer.'}</p></div>`}
const ryTete=(t,k)=>`<div class="tete2" data-cle="t${esc(k)}"><div class="ligne ry-haut"><button class="rond" data-a="va" data-v="${dou.cyc||'corps'}" aria-label="Retour">${I('ret')}</button><button class="lien" data-a="ryRegle">Régler</button></div>${titre(t)}</div>`;
const ryPlus=(t,p)=>`<details><summary>${t}${I('av')}</summary><div class="doux">${p.map(x=>`<p>${x}</p>`).join('')}</div></details>`;
function ecranPilule(s){const t=auj(),y=rythme(t),nom=ryNom(),p=PILULES[s.type]||PILULES.slinda,qui=`${p.n==='Slinda'?'Slinda':'Pilule'}${nom?' '+esc(deQui(nom)):''}`;
 if(!y)return`<section class="vue">${ryTete('Pilule','att')}<p>${s.debut?`La plaquette commence ${jourCourt(s.debut)}. Les repas suivront à partir de ce jour.`:'Il manque le comprimé du jour.'}</p><button class="btn" data-a="ryRegle">Régler</button></section>`;
 const pris=lst(s.pris).includes(t),pause=y.vert&&p.arret,sl=y.type==='slinda',oublis=Array.from({length:y.j-1},(_,i)=>plus(y.plaquette,i)).filter((d,i)=>!lst(s.pris).includes(d)&&!(p.arret&&i>=p.a));
 return`<section class="vue ry">${ryTete(y.titre,y.titre)}<div class="ry-etat"><p class="doux petit">${qui}</p><p>${ryDit(y)}</p></div>
 <div class="bloc" data-cle="ry-pl">${plaquette(s.type,y.plaquette)}${pause?'':`<button class="btn ${pris?'sec':''}" data-a="ryPris" data-v="${t}" data-cle="ry-b" aria-pressed="${pris}">${pris?`Pris aujourd'hui`:`J'ai pris le comprimé ${y.j}`}</button>`}${oublis.length?`<p class="doux petit">${oublis.length===1?`Le comprimé ${ecart(y.plaquette,oublis[0])+1} n'est pas coché. Touche-le s'il a été pris.`:`${oublis.length} comprimés à cocher s'ils ont été pris.`}</p>`:''}</div>
 <button data-glisse class="ry-saigne" data-a="rySaigne" data-v="${t}" data-cle="ry-sg" aria-pressed="${y.note}"><span class="ry-gt">${RY_GOUTTE}</span><span><b>Saignements aujourd'hui</b><span class="doux petit">${y.note?'Notés, les repas en tiennent compte.':!y.vert?'Touche pour noter.':sl?'Possibles ces jours-ci. Ne pas en avoir est fréquent aussi.':'Fréquents ces jours-ci, mais pas systématiques.'}</span></span></button>
 ${assietteDuJour(y)}${ryMois(1)}
 <div data-glisse class="ry-savoir" data-cle="ry-sav">${ryPlus('Oubli ou retard',sl?['D\'après la notice de Slinda, un retard de moins de 24 heures ne diminue pas la protection.','Au-delà, suis la notice ou demande à un pharmacien ou à un médecin. L\'app ne peut pas te dire quoi faire.']:['Le délai dépend de la pilule. Regarde la notice, ou demande à un pharmacien ou à un médecin.'])}${ryPlus('Saignements',sl?['Avec Slinda, ils peuvent être irréguliers et arriver à tout moment. Pendant les comprimés verts, ils concernent moins de 4 personnes sur 10, et moins encore après quelques mois.','S\'ils sont abondants, durent ou t\'inquiètent, parles-en à un médecin.']:['Ils varient d\'une personne et d\'une pilule à l\'autre. S\'ils sont abondants, durent ou t\'inquiètent, parles-en à un médecin.'])}${ryPlus('Aliments et compléments',['Le pamplemousse et son jus sont à éviter. Les recettes qui en contiennent sont masquées.','Le millepertuis peut diminuer l\'efficacité de la pilule : demande à ton pharmacien.',...(sl?['Les sels de substitution au potassium ne sont pas conseillés ici sans avis médical, surtout en cas de maladie des reins ou de traitement qui agit sur le potassium.']:[]),'Aucun aliment ne remplace un traitement. Ces repas visent le confort.'])}</div>
 <p class="doux petit">Marée ne remplace pas la notice et ne gère pas la contraception.</p></section>`}
function ecranCycle(s){const c=rythme(auj()),nom=ryNom(),ph=c&&PHASES[c.ph];if(!c)return`<section class="vue ry">${ryTete(nom?'Cycle '+deQui(nom):'Ton cycle','c0')}<p>Touche le premier jour des dernières règles pour commencer.</p>${ryMois(0)}</section>`;
 const tt=ryTitreCycle(c),retard=c.retard||c.attendu;
 return`<section class="vue ry">${ryTete(tt,tt)}<div class="ry-anneau">${roueC(c,'grandeR')}<div class="ry-etat"><p class="doux petit">${nom?'Cycle '+esc(deQui(nom))+', '+dl(auj()):maj(dl(auj()))}</p><p>${retard?'Les cycles varient. Touche le jour où elles arrivent dans le calendrier.':ph.corps}</p>${retard?'':`<p class="doux">Prochaines règles dans ${jrs(c.reste)} environ.</p>`}</div></div>
 ${c.ph==='regles'?'':`<button class="ry-saigne" data-a="regle" data-v="${auj()}" data-cle="ry-sg" aria-pressed="false"><span class="ry-gt">${RY_GOUTTE}</span><span><b>Les règles commencent aujourd'hui</b><span class="doux petit">Touche pour noter.</span></span></button>`}
 ${assietteDuJour(c)}${ryMois(0)}<p class="doux petit">Phases estimées d'après les derniers cycles, très approximatives s'ils sont irréguliers. Ce calendrier n'est pas une contraception. Consulte en cas de douleurs fortes ou d'absence de règles.</p></section>`}
VUES.cyc=()=>{const s=suivi();if(S.ryR&&S.ryR.t!==jeton)S.ryR=null;if(!s&&!S.ryR)S.ryR=ryDepart();if(S.ryR)return ryReglage();return s.mode==='pilule'?ecranPilule(s):ecranCycle(s)};

/* ---------- Carte sur Jour et Bien-être, ligne des réglages ---------- */
function carteRythme(d=auj(),partout){if(!montreRythme())return'';const s=suivi(),y=rythme(d),nom=ryNom();
 if(!s)return partout||!D.rythmeNon&&d===auj()?`<div class="ry-carte" data-cle="ry-carte"><span class="ry-mini" aria-hidden="true">${ryMini('slinda')}</span><button class="ry-va" data-a="va" data-v="cyc"><h2>Pilule ou cycle</h2><p class="doux petit">Des repas adaptés aux jours de placebo et aux règles.</p></button>${partout?`<span class="ry-fl">${I('av')}</span>`:`<button class="rond ry-non" data-a="ryNon" aria-label="Ne plus proposer">${I('x')}</button>`}</div>`:'';
 if(s.mode==='pilule'){if(!y)return`<button class="phase" data-a="va" data-v="cyc"><span><h2>Pilule</h2><p>${s.debut?'La plaquette commence '+jourCourt(s.debut)+'.':'Indique le comprimé du jour.'}</p></span></button>`;
  const ok=lst(s.pris).includes(d),p=PILULES[y.type],pause=y.vert&&p.arret;
  return`<div class="ry-carte" data-cle="ry-carte">${pause?`<span class="ry-c vert arret grand" aria-hidden="true"><i><s>${y.jv}</s></i></span>`:`<button class="ry-c grand ici ${y.vert?'vert':''}" data-a="ryPris" data-v="${d}" aria-pressed="${ok}" ${d>auj()?'disabled':''} aria-label="Comprimé ${y.j}${y.vert?', '+(y.type==='slinda'?'vert':'placebo'):''}, ${ok?'pris':'à prendre'}"><i><s>${y.j}</s></i>${RY_COCHE}</button>`}<button class="ry-va" data-a="va" data-v="cyc"><h2>${pause?y.titre:d>auj()?y.titre:ok?`Comprimé ${y.j} pris`:`Comprimé ${y.j} à prendre`}</h2><p class="doux petit">${nom?esc(nom)+'. ':''}${ryDit(y,1)}.</p></button><span class="ry-fl">${I('av')}</span></div>`}
 if(!y)return partout?`<button class="phase" data-a="va" data-v="cyc"><span><h2>${nom?'Cycle '+esc(deQui(nom)):'Ton cycle'}</h2><p>Indique les dernières règles pour commencer.</p></span></button>`:'';
 return`<button class="phase" data-a="va" data-v="cyc">${roueC(y)}<span><h2>${ryTitreCycle(y)}</h2><p>${y.retard||y.attendu?'Les cycles varient. En cas de doute, fais un test ou demande conseil.':PHASES[y.ph].t+'. Prochaines règles dans '+jrs(y.reste)+' environ.'}</p></span></button>`}
const ligneRythme=()=>{const s=suivi(),nom=ryNom(),y=s&&rythme(auj());return`<button class="ligne" data-a="va" data-v="cyc"><span>Cycle ou pilule</span><span class="ligne ry-val"><span class="doux">${!s?'Pas de suivi':(s.mode==='pilule'?(s.type==='slinda'?'Slinda':'Pilule'):'Cycle')+(nom?' '+esc(deQui(nom)):'')}</span>${I('av')}</span></button>`};
// Sur la fiche d'une recette : une ligne, seulement si le plat convient vraiment.
const pourquoiPlat=r=>{if(!montreRythme())return'';const a=accord(r,auj()),s=suivi();return a.n>1?`<p class="ry-pq">${s.mode==='pilule'?`<i class="ry-pt ${(rythme(auj())||{}).vert?'vert':''}" aria-hidden="true"></i>`:RY_GOUTTE}<span>${esc(a.pourquoi)}. Adapté ${s.mode==='pilule'?'à la pilule':'au cycle'} aujourd'hui.</span></p>`:''};
const ryMini=k=>{const p=PILULES[k];return`<svg viewBox="0 0 74 44" aria-hidden="true"><rect width="74" height="44" rx="9" fill="#2a3d59"/>${Array.from({length:28},(_,i)=>{const v=i>=p.a,x=10+i%7*9,y=8+Math.floor(i/7)*9.3;return v&&p.arret?`<circle cx="${x}" cy="${y}" r="2.600" fill="none" stroke="#9fb3c4" stroke-width="1"/>`:`<circle cx="${x}" cy="${y}" r="3.100" fill="${v?'#7fd3a0':'#eef4f8'}"/>`}).join('')}</svg>`};

/* ---------- Réglage : une question à la fois ---------- */
const ryDepart=(menu)=>{const s=D.rythme||{},c=suivi(),y=c&&rythme(auj());return{t:jeton,pas:menu?'menu':'qui',menu:!!menu,qui:c?c.qui||'moi':'',nom:'',mode:c?c.mode:'',type:c&&c.type||'',n:y&&y.mode==='pilule'?y.j:0,adapte:s.adapte!==false,der:'',duree:(D.profil||{}).duree||28,regles:(D.profil||{}).regles||5,sens:'av'}};
const ryCase=(l,v,on,a,extra='')=>`<button class="choix ${extra?'ry-ch':''}" data-a="${a}" data-v="${esc(v)}" aria-pressed="${on}">${extra}<span>${l}</span></button>`;
const ryTypes=r=>`<div class="choixs">${['slinda','24','28','21','prog','continu'].map(k=>ryCase(`<b>${PILULES[k].n}</b><br><span class="petit">${PILULES[k].d}</span>`,k,r.type===k,'ryType',ryMini(k))).join('')}</div>`;
const ryQuandVert=r=>{const p=PILULES[r.type]||PILULES.slinda;if(!r.n)return'Touche-le sur la plaquette.';if(!p.v)return'Sans pause, les plaquettes s\'enchaînent.';const y={type:r.type,j:r.n,vert:r.n>p.a,actifs:p.a,avantVert:p.a+1-r.n,plaquette:plus(auj(),1-r.n),suivante:plus(auj(),29-r.n)};return ryDit(y)};
const ryChoixN=r=>plaquette(r.type,r.n?plus(auj(),1-r.n):'',r.n||0)+`<p class="ry-quand" aria-live="polite">${ryQuandVert(r)}</p>`;
const ryBascule=r=>`<button class="coche ry-bas" data-a="ryAdapte" aria-pressed="${r.adapte}"><span>Adapter les repas<br><span class="doux petit">Les plats proposés suivent ces jours.</span></span></button>`;
const ryDates=(r,x='ry')=>`<label>Premier jour des dernières règles<input id="${x}-der" type="date" max="${auj()}" value="${esc(r.der)}"></label><div class="deux"><label>Durée du cycle<input id="${x}-duree" inputmode="numeric" value="${esc(r.duree)}"></label><label>Jours de règles<input id="${x}-regles" inputmode="numeric" value="${esc(r.regles)}"></label></div>`;
const ryQui=(r,a='ryQui')=>`<div class="choixs">${ryGens().map(x=>ryCase(esc(x.nom||'Moi')+(x.id==='moi'&&x.nom?' (moi)':''),x.id,r.qui===x.id,a)).join('')}${lst(D.foyer).length<7?ryCase('Une autre personne','autre',r.qui==='autre',a):''}</div>${r.qui==='autre'?`<label>Son prénom<input id="ry-nom" maxlength="40" autocomplete="off" value="${esc(r.nom)}"></label>`:''}`;
function ryReglage(){const r=S.ryR,s=suivi(),nomP=(ryGens().find(x=>x.id===r.qui)||{}).nom||'Moi',p=PILULES[r.type];let q='',c='',b='';
 if(r.pas==='menu'){const L=(t,v,k)=>`<button class="ligne" data-a="ryPas" data-v="${k}"><span>${t}</span><span class="ligne ry-val"><span class="doux">${v}</span>${I('av')}</span></button>`;q='Réglages du suivi';
  c=`<div class="groupe">${L('Personne',esc(nomP),'qui')}${L('Suivi',s.mode==='pilule'?'Pilule':'Cycle naturel','mode')}${s.mode==='pilule'?L('Pilule',p&&r.type==='slinda'?'Slinda':p?p.n:'À choisir','type')+L('Aujourd\'hui',r.n?(PILULES[r.type]||{}).arret&&r.n>21?'Pause, jour '+(r.n-21):'Comprimé '+r.n:'À choisir','n'):L('Durée du cycle',jrs((D.profil||{}).duree||28),'cycle')}</div>${ryBascule(r)}<button class="lien" data-a="ryStop">Arrêter le suivi</button>`}
 else if(r.pas==='qui'){q='Qui est concerné ?';c=ryQui(r);if(r.qui==='autre')b='Continuer'}
 else if(r.pas==='mode'){q='Que veux-tu suivre ?';c=`<div class="choixs">${ryCase('<b>Une pilule</b><br><span class="petit">Les repas suivent la plaquette, placebo compris.</span>','pilule',r.mode==='pilule','ryMode')}${ryCase('<b>Un cycle naturel</b><br><span class="petit">Les repas suivent les règles et les phases.</span>','cycle',r.mode==='cycle','ryMode')}</div>`}
 else if(r.pas==='type'){q='Quelle pilule ?';c=ryTypes(r)}
 else if(r.pas==='n'){q='Quel comprimé aujourd\'hui ?';c=ryChoixN(r)+(r.menu?'':ryBascule(r));b='Enregistrer'}
 else{q='Où en est le cycle ?';c=ryDates(r)+(r.menu?'':ryBascule(r))+'<p class="doux petit">Les phases sont estimées. Ce n\'est pas un moyen de contraception.</p>';b='Enregistrer'}
 const deb=r.pas==='qui'&&!r.menu,sortie=r.pas==='menu'||deb&&!s;
 return`<section class="vue ry-regl"><div class="tete2">${sortie?`<button class="rond" data-a="va" data-v="${r.pas==='menu'?'cyc':dou.cyc||'corps'}" aria-label="Retour">${I('ret')}</button>`:`<button class="rond" data-a="ryRet" aria-label="Étape précédente">${I('ret')}</button>`}</div><div class="corps ${r.sens}" data-cle="ry${r.pas}">${titre(q)}${c}</div>${b?`<button class="btn" data-a="ryOk" data-cle="ryb" ${r.pas==='n'&&!r.n?'disabled':''}>${b}</button>`:''}</section>`}

/* ---------- Enregistrer ---------- */
const rySur=f=>{const a=JSON.stringify([D.rythme,D.foyer,D.cycles,D.profil,D.rythmeNon]);f();if(save())return true;[D.rythme,D.foyer,D.cycles,D.profil,D.rythmeNon]=JSON.parse(a);return false};
// Applique un réglage (écran ou questionnaire). Choisir le comprimé du jour coche les précédents : ils sont déjà sortis de la plaquette.
function ryPose(r){const a=D.rythme||{};if(r.mode!=='cycle'&&r.mode!=='pilule'){D.rythme=null;D.profil.cycle=false;D.rythmeNon=true;return}
 let qui=r.qui||'moi';if(qui==='autre'){const x={id:uid(),nom:r.nom,base:'f',evite:[]};D.foyer=[...lst(D.foyer),x];qui=r.qui=x.id}
 const meme=!a.qui||a.qui===qui,o={qui,mode:r.mode,type:r.type||a.type||'slinda',debut:a.debut||null,adapte:r.adapte!==false,pris:meme?lst(a.pris):[],saign:meme?lst(a.saign):[]};
 if(r.mode==='pilule'&&r.n){const deb=plus(auj(),1-r.n);if(deb!==a.debut||!meme){o.debut=deb;const v=Array.from({length:r.n-1},(_,i)=>plus(deb,i));o.pris=[...new Set([...o.pris.filter(d=>d<deb||d===auj()),...v])].sort()}}
 if(r.mode==='cycle'){if(r.der)D.cycles=(meme?D.cycles:[]).filter(x=>Math.abs(ecart(x,r.der))>10).concat(r.der).sort();D.profil.duree=r.duree||28;D.profil.regles=r.regles||5}
 D.rythme=o;D.profil.cycle=r.mode==='cycle';D.rythmeNon=false}
const ryLis=(r,x='ry')=>{const v=k=>$('#'+x+'-'+k);if($('#ry-nom')){r.nom=$('#ry-nom').value.trim();if(!r.nom)return'Écris son prénom'}if(!v('der'))return'';r.der=v('der').value;if(r.der>auj())return'Cette date est dans le futur';const l=saisie(v('duree').value,18,60),g=saisie(v('regles').value,1,12);if(l===undefined)return'La durée du cycle va de 18 à 60 jours';if(g===undefined)return'Les règles durent de 1 à 12 jours';r.duree=l||28;r.regles=g||5;return!r.der&&!D.cycles.length?'Indique le premier jour des dernières règles':''};
const ryVers=(pas,sens='av')=>{S.ryR.pas=pas;S.ryR.sens=sens;render();scrollTo(0,0)};
const ryFini=()=>{const r=S.ryR;if(!rySur(()=>ryPose(r)))return;if(r.menu){S.ryR=ryDepart(1);S.ryR.sens='ar'}else S.ryR=null;S.moisC=auj().slice(0,7);render();scrollTo(0,0)};
// Après chaque réponse : la question suivante, ou l'enregistrement quand il ne manque rien.
const rySuite=()=>{const r=S.ryR,p=r.pas;if(p==='qui'){if(r.menu&&(r.mode!=='cycle'||(D.rythme||{}).qui===r.qui))return ryFini();return ryVers(r.menu?'cycle':'mode')}if(p==='mode'){if(r.mode==='pilule')return r.menu&&r.type&&r.n?ryFini():ryVers('type');return r.menu&&D.cycles.length?ryFini():ryVers('cycle')}if(p==='type')return ryVers('n');ryFini()};
const ryDoux=f=>{const n=S.ryR&&S.ryR.pas,t=jeton;render();setTimeout(()=>{if(S.v==='cyc'&&S.ryR&&S.ryR.pas===n&&t===jeton)f()},180)};
// Dans le questionnaire, les réponses attendent la fin dans S.q.ry.
const ryQuiz=()=>{const q=S.q;if(!q.ry){const s=ryDepart();q.ry={...s,mode:s.mode||(q.cycle?'cycle':'non'),qui:s.qui||'moi',type:s.type||'slinda',duree:q.duree||28,regles:q.regles||5}}return q.ry};
function etapeRythme(){const r=ryQuiz(),b=(v,l)=>ryCase(l,v,r.mode==={0:'non',1:'cycle',2:'pilule'}[v],'qcyc');
 return`<div class="choixs">${b(0,'Rien')}${b(1,'Un cycle naturel')}${b(2,'Une pilule')}</div>${r.mode==='non'?'':`<h3>Pour qui ?</h3>${ryQui(r,'ryQqui')}`}${r.mode==='cycle'?ryDates(r,'q')+'<p class="doux petit">Les phases sont estimées. Ce n\'est pas un moyen de contraception.</p>':r.mode==='pilule'?`<label>Quelle pilule ?<select id="ry-type">${['slinda','24','28','21','prog','continu'].map(k=>`<option value="${k}" ${r.type===k?'selected':''}>${PILULES[k].n}</option>`).join('')}</select></label><h3>Quel comprimé aujourd'hui ?</h3>${ryChoixN(r)}`:''}`}
// Vérifie l'étape avant de continuer : rend un message, ou rien si tout va bien.
const etapeRythmeOk=()=>{const r=ryQuiz();if(r.mode==='non')return'';if(r.mode==='pilule'&&!r.n)return'Touche le comprimé du jour sur la plaquette';const m=ryLis(r,'q');if(m&&!/^Indique/.test(m))return m;S.q.duree=r.duree;S.q.regles=r.regles;return''};
document.addEventListener('change',e=>{if(e.target.id==='ry-type'&&S.q.ry){ryLis(S.q.ry,'q');S.q.ry.type=e.target.value;S.q.ry.n=0;render()}});

// Le comprimé coché : le relief s'écrase, l'aluminium plie, le comprimé tombe. Court, sans retour élastique.
function ryPresse(d){const la=()=>[...page.querySelectorAll(`.ry-c[data-v="${d}"]:not(.ry-choix *)`)],av=la().map(c=>[c,c.getAttribute('aria-pressed'),poseDe(c.querySelector('i'))]);render();if(calme())return;
 for(const[c,p,de]of av){const ok=c.getAttribute('aria-pressed');if(!c.isConnected||ok===p)continue;const i=c.querySelector('i');i.getAnimations().forEach(a=>a.id==='presse'&&a.cancel());if(ok!=='true')continue;
  const a=i.animate([{transform:de.transform==='none'?'matrix(1,0,0,1,0,0)':de.transform,opacity:de.opacity,filter:'brightness(1)',easing:'ease-out'},{offset:.42,transform:'matrix(.9,0,0,.8,0,3)',opacity:1,filter:'brightness(.72)',easing:'cubic-bezier(.5,0,.9,.6)'},{transform:'matrix(.5,0,0,.5,0,9)',opacity:0,filter:'brightness(.5)'}],{duration:230});a.id='presse';
  c.animate([{transform:'none'},{offset:.4,transform:'scale(.95)'},{transform:'none'}],{duration:260,easing:'ease-out',pseudoElement:'::before'})}}

Object.assign(ACTIONS,{
 ryPris(d){const s=D.rythme;if(!s||d>auj())return;rySur(()=>{const l=lst(s.pris);D.rythme={...s,pris:l.includes(d)?l.filter(x=>x!==d):l.concat(d).sort().slice(-400)}});ryPresse(d)},
 rySaigne(d){const s=D.rythme;if(!s||d>auj())return;rySur(()=>{const l=lst(s.saign);D.rythme={...s,saign:l.includes(d)?l.filter(x=>x!==d):l.concat(d).sort().slice(-400)}});render()},
 ryAdapte(){if(S.ryR){S.ryR.adapte=!S.ryR.adapte;if(!S.ryR.menu)return render()}const s=suivi();if(!s)return;rySur(()=>{D.rythme={...s,qui:s.qui||'moi',adapte:S.ryR?S.ryR.adapte:s.adapte===false}});render()},
 ryCuisine(){S.cher='';S.filtre='phase';va('cuisine')},
 ryNon(){D.rythmeNon=true;save();render()},
 ryRegle(){S.ryR=ryDepart(suivi()?1:0);render();scrollTo(0,0)},
 ryPas(p){ryVers(p)},
 ryRet(){const r=S.ryR,o=['qui','mode','type','n'];if(r.menu){S.ryR=ryDepart(1);S.ryR.sens='ar';render();return scrollTo(0,0)}if(r.pas==='qui'){S.ryR=null;return render()}ryVers(r.pas==='cycle'?'mode':o[o.indexOf(r.pas)-1],'ar')},
 ryQui(v){S.ryR.qui=v;if(v==='autre'){render();const c=$('#ry-nom');if(c)c.focus();return}ryDoux(rySuite)},
 ryMode(v){S.ryR.mode=v;ryDoux(rySuite)},
 ryType(v){if(S.ryR.type!==v)S.ryR.n=S.ryR.n&&(PILULES[S.ryR.type]||{}).a===PILULES[v].a?S.ryR.n:0;S.ryR.type=v;ryDoux(rySuite)},
 ryN(v){const r=S.v==='quiz'?ryQuiz():S.ryR;if(!r)return;if(S.v==='quiz')ryLis(r,'q');r.n=+v;render()},
 ryOk(){const m=ryLis(S.ryR);if(m)return toast(m);rySuite()},
 ryStop(){const p=sousPilule();confirmer('Arrêter le suivi ?',p?'La plaquette, les prises et les saignements notés seront effacés. Les repas ne s\'adapteront plus.':'Les dates de règles restent enregistrées. Les repas ne s\'adapteront plus.','Arrêter',()=>{if(rySur(()=>ryPose({mode:'non'}))){S.ryR=null;va(dou.cyc||'corps')}})},
 ryQqui(v){const r=ryQuiz();ryLis(r,'q');r.qui=v;render();const c=$('#ry-nom');if(c)c.focus()},
 qcyc(v){lireQ();const r=ryQuiz();ryLis(r,'q');r.mode=['non','cycle','pilule'][+v]||'non';S.q.cycle=r.mode==='cycle';render()}});
ACTIONS_TACTILES.push('ryPris','rySaigne','ryN','ryAdapte','ryQui','ryMode','ryType');
// Données relues au démarrage ou après une restauration : tout champ abîmé reprend une valeur sûre.
VERIFIE.push(d=>{const r=d.rythme,ok=x=>[...new Set(lst(x).filter(estDate))].sort().slice(-400);d.rythmeNon=d.rythmeNon===true;
 if(!r||typeof r!=='object'||Array.isArray(r)||!['cycle','pilule'].includes(r.mode)){d.rythme=null;return}
 d.rythme={...r,qui:txt(r.qui)||'moi',type:PILULES[r.type]?String(r.type):'slinda',debut:estDate(r.debut)?ymd(pd(r.debut)):null,adapte:r.adapte!==false,pris:ok(r.pris),saign:ok(r.saign)}});
