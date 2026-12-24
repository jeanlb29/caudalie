/* Caudalie — phase 1 : scanner et journal de dégustation. Données enregistrées sur l'appareil. */
{
const {COL, COLNAME, TYPES, WHEEL, ROBE, MOUTH, OCCASIONS, APPS, GRAPES, PROFILES, SERVED, profileKey} = REF;
const VERSION = '1.7.3';
const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const pad2 = n => String(n).padStart(2,'0');
const today = () => { const d=new Date(); return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; };
const YEAR = () => new Date().getFullYear();
const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const str = v => v==null ? '' : String(v).trim();
const num = v => { if(v==null||v==='') return null; const n = parseFloat(String(v).replace(',','.')); return isFinite(n) ? n : null; };
const arr = v => Array.isArray(v) ? v : [];
const IN_CLAUDE = !!(window.claude && window.claude.use);

/* ---------- état ---------- */
const S = {
  tab:'journal', stack:[], jseg:'deg', q:'', flt:[],
  set:{ key:'', pref:'fast', models:null, scale:'100', people:[], lastBackup:null, scans:{d:'',n:0} },
  scan:{ mode:'etiq', busy:false, steps:[], step:0, photo:null },
  draft:null, ts:null, edit:null, pendingCode:null, engine:null,
  cseg:'carte', map:{id:'world', sel:null, kind:'tout', mode:'goutes', cam:null}, profBy:'n',
  L:{done:{}, levels:{}, quiz:{}, blind:[]}, F:{}, lq:{}, aq:'', gq:'', vsel:null, quiz:null, dailyQ:null, daily:null,
  fq:{}, acc:{seg:'plat', q:'', cats:[], wine:null, menu:['','','',''], ai:{}, busy:null}
};
let W = new Map(), T = [], E = [], Q = [];

/* ---------- icônes ---------- */
const sv = (d,w=22,sw=1.8) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  journal:sv('<path d="M5 3h14v18H5z"/><path d="M9 7h6M9 11h6M9 15h4"/>'),
  carte:sv('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  scan:sv('<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/>',24,2),
  accords:sv('<path d="M8 3v8a3 3 0 0 0 6 0V3"/><path d="M11 14v7M8 21h6"/><path d="M18 3v18M18 3c2 2 2 6 0 8"/>'),
  learn:sv('<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>'),
  search:sv('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',18,2),
  gear:sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',18,1.8),
  back:sv('<path d="M15 18l-6-6 6-6"/>',18,2),
  close:sv('<path d="M6 6l12 12M18 6L6 18"/>',18,2),
  chev:sv('<path d="M9 6l6 6-6 6"/>',16,2),
  mark:sv('<path d="M6 3h12v18l-6-4-6 4z"/>',18,2),
  markOn:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  check:sv('<path d="M5 12l5 5 9-10"/>',14,2.5),
  clock:sv('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',22,2),
  cloud:sv('<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/><path d="M12 12v6M9 15l3 3 3-3"/>',22,2),
  img:sv('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>',20),
  pen:sv('<path d="M4 20h4L19 9l-4-4L4 16z"/>',20),
  key:sv('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',22,2),
  wifi:sv('<path d="M2 8a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><path d="M2 2l20 20"/>',22,2),
  warn:sv('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',22,2),
  trash:sv('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',18,2),
  spark:sv('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',20,2),
  bar:sv('<path d="M4 5v14M7 5v14M10 5v14M14 5v14M16 5v14M20 5v14"/>',20,2),
  pin:sv('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',18,2),
};
const bottleSVG = (c='#3A3F47', lab='#C9CED5', w=42, h=112) => `<svg width="${w}" height="${h}" viewBox="0 0 96 240" aria-hidden="true"><path d="M38 0h20v52c0 12 26 22 26 52v126a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10V104c0-30 26-40 26-52z" fill="${c}"/><rect x="18" y="128" width="60" height="70" rx="4" fill="${lab}"/><rect x="28" y="146" width="40" height="5" rx="2" fill="#0E1013" opacity=".5"/><rect x="34" y="158" width="28" height="4" rx="2" fill="#0E1013" opacity=".35"/></svg>`;
const spiritSVG = (w=56,h=100) => `<svg width="${w}" height="${h}" viewBox="0 0 120 220" aria-hidden="true"><path d="M48 0h24v40h10a14 14 0 0 1 14 14v152a14 14 0 0 1-14 14H38a14 14 0 0 1-14-14V54a14 14 0 0 1 14-14h10z" fill="#4A3A28"/><rect x="34" y="110" width="52" height="62" rx="4" fill="#D9C7A6"/><rect x="44" y="126" width="32" height="5" rx="2" fill="#0E1013" opacity=".5"/></svg>`;
const glassCol = w => w.color==='blanc'||w.color==='bulles' ? '#4C5A3A' : w.color==='rose' ? '#C98A94' : '#3A2228';
const thumb = w => w.photos && w.photos[0] ? `<img data-ph="${esc(w.photos[0])}" alt="">` : (w.kind==='spirit' ? spiritSVG(26,48) : bottleSVG(glassCol(w),'#C9CED5',20,48));
const big = w => w.photos && w.photos[0] ? `<img data-ph="${esc(w.photos[0])}" alt="Étiquette">` : (w.kind==='spirit' ? spiritSVG() : bottleSVG(glassCol(w)));

/* ---------- photos ---------- */
const PH = new Map();
async function hydrate(){
  document.querySelectorAll('img[data-ph]:not([src])').forEach(async im=>{
    const id = im.dataset.ph; let u = PH.get(id);
    if(!u){ const r = await DB.get('photos', id).catch(()=>null); if(!r || !r.blob) return; u = URL.createObjectURL(r.blob); PH.set(id, u); }
    im.src = u;
  });
}
async function addPhoto(blob, w, h){ const id = 'p'+uid(); await DB.put('photos', {id, blob, w, h, date: Date.now()}); PH.set(id, URL.createObjectURL(blob)); return id; }

/* ---------- formats ---------- */
const MOIS = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const MOISL = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const fd = d => { if(!d) return ''; const [y,m,dd]=d.split('-').map(Number); return `${dd} ${MOIS[m-1]}${y!==YEAR()?' '+y:''}`; };
const fdl = ts => { const d=new Date(ts); return `${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`; };
const title = w => w.producer || w.name || 'Vin sans nom';
const label = w => `${title(w)}${w.vintage?' '+w.vintage:''}`;
const subtitle = w => [w.producer && w.name ? w.name : '', w.kind==='spirit' ? [w.age, w.region].filter(Boolean).join(' · ') : w.appellation].filter(Boolean).join(' · ');
const wc = w => COL[w.color] || COL.rouge;
const typeName = w => w.kind==='spirit' ? (w.category ? w.category[0].toUpperCase()+w.category.slice(1) : 'Spiritueux') : (COLNAME[w.color]||'Vin');
const tastingsOf = id => T.filter(t=>t.wine===id).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
const avg = a => a.length ? Math.round(a.reduce((s,x)=>s+x,0)/a.length) : null;
const fmtScore = s => s==null ? '–' : S.set.scale==='5' ? (Math.max(0,(s-50)/10)).toFixed(1).replace('.',',') : s;
const grapesTxt = w => arr(w.grapes).map(g=>g.n+(g.p?` ${g.p} %`:'')).join(', ');
const isEnv = id => E.some(e=>e.wine===id);
function status(w){
  if(!w.drinkFrom || !w.drinkTo) return null;
  const a=w.drinkFrom, b=w.drinkTo, y=YEAR();
  if(y<a) return {t:'Trop jeune', c:''};
  if(y>b) return {t:'Peut-être passé', c:'red'};
  if(b-y<=1) return {t:'À boire vite', c:'red'};
  if(y>=a+(b-a)*0.35 && y<=a+(b-a)*0.75) return {t:'À son apogée', c:'ok'};
  return {t:'À boire', c:'ok'};
}
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2600); }

/* ---------- sauvegarde des réglages ---------- */
const saveSet = () => DB.kvSet('settings', S.set);
function bumpScans(){ const d=today(); if(S.set.scans.d!==d) S.set.scans={d,n:0}; S.set.scans.n++; saveSet(); }
const aiCfg = () => ({key:S.set.key, pref:S.set.pref, models:S.set.models});

/* ---------- navigation ---------- */
function push(v){ S.stack.push(v); render(true); }
function pop(){ S.stack.pop(); render(true); }
function goTab(t){ S.tab=t; S.stack=[]; render(true); }
const top = () => S.stack[S.stack.length-1];

function hdr(t, opts={}){
  const left = opts.back!==false && S.stack.length ? `<button class="ib" data-act="back" aria-label="Retour">${I.back}</button>` : '';
  const ttl = opts.small ? `<div class="ttl"><small>${opts.small}</small><b>${t}</b></div>` : `<h1>${t}</h1>`;
  return `<div class="hdr">${left}${ttl}${opts.right||''}</div>`;
}
function wineRow(w, right, sub, act='wine', id){
  return `<button class="row" data-act="${act}" data-id="${esc(id||w.id)}">
    <span class="th">${thumb(w)}</span>
    <span class="m"><b>${esc(label(w))}</b><span><i class="dot" style="background:${wc(w)};width:8px;height:8px;margin-right:6px"></i>${esc(sub!=null?sub:subtitle(w))}</span></span>
    ${right||''}<span class="chev">${I.chev}</span></button>`;
}

/* ================= JOURNAL ================= */
function vJournal(){
  let h = hdr('Journal',{right:`<button class="ib" data-act="search" aria-label="Rechercher">${I.search}</button><button class="ib" data-act="settings" aria-label="Réglages">${I.gear}</button>`});
  h += `<div class="seg" role="tablist">
    <button class="${S.jseg==='deg'?'on':''}" data-act="jseg" data-v="deg">Dégustations · ${T.length}</button>
    <button class="${S.jseg==='vins'?'on':''}" data-act="jseg" data-v="vins">Bouteilles · ${W.size}</button>
    <button class="${S.jseg==='env'?'on':''}" data-act="jseg" data-v="env">Envies · ${E.length}</button></div>`;
  if(!DB.persistent) h += `<div class="banner amb"><span style="color:var(--warn)">${I.warn}</span><span class="t"><b>Rien n’est conservé ici</b><span>${IN_CLAUDE?'Dans l’aperçu Claude, le navigateur refuse le stockage : tes essais disparaissent à la fermeture. Sur l’iPhone, tout reste enregistré.':'Ce navigateur refuse le stockage local. Utilise Safari, hors navigation privée.'}</span></span></div>`;
  if(S.jseg==='deg') h += journalList();
  if(S.jseg==='vins') h += winesList();
  if(S.jseg==='env') h += enviesList();
  return h;
}
function backupBanner(){
  if(!DB.persistent || (!T.length && !W.size)) return '';
  const last = S.set.lastBackup, days = last ? Math.floor((Date.now()-last)/864e5) : null;
  if(days!=null && days<7) return '';
  return `<button class="banner info" data-act="backup"><span style="color:#7FA7D9">${I.cloud}</span><span class="t"><b>${days==null?'Aucune sauvegarde pour l’instant':`Dernière sauvegarde il y a ${days} jours`}</b><span>Enregistrer une copie dans iCloud Drive</span></span><span class="chev">${I.chev}</span></button>`;
}
function emptyStart(msg){
  return `<div class="card" style="text-align:center;padding:26px 18px"><div style="display:flex;justify-content:center">${bottleSVG('#3A2228','#C9CED5',40,100)}</div>
    <h3 style="margin-top:12px">${msg}</h3><p class="prose" style="font-size:14px">Photographie une étiquette : Caudalie identifie le vin, puis tu le notes.</p>
    <div class="stack" style="padding:6px 0 0"><button class="btn" data-act="goscan">Scanner une bouteille</button><button class="btn alt" data-act="manual">Saisir un vin à la main</button></div></div>`;
}
function journalList(){
  if(!T.length) return backupBanner() + emptyStart('Ton journal est vide');
  const grapes={}; T.forEach(t=>{ const w=W.get(t.wine); const g=w&&w.grapes&&w.grapes[0]; if(g) grapes[g.n]=(grapes[g.n]||0)+1; });
  const fav = Object.entries(grapes).sort((a,b)=>b[1]-a[1])[0];
  let h = `<div class="tiles"><div class="tile"><b>${T.length}</b><span>dégustation${T.length>1?'s':''}</span></div><div class="tile"><b>${fmtScore(avg(T.map(t=>t.score)))}</b><span>note moyenne</span></div><div class="tile"><b class="${fav&&fav[0].length>7?'sm':''}">${fav?esc(fav[0]):'–'}</b><span>cépage favori</span></div></div>`;
  h += backupBanner();
  const sorted = T.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
  let cur='';
  sorted.forEach(t=>{
    const m=t.date.slice(0,7), w=W.get(t.wine); if(!w) return;
    if(m!==cur){ if(cur) h+='</div>'; cur=m; const [y,mm]=m.split('-').map(Number); h+=`<div class="lbl">${MOISL[mm-1]}${y!==YEAR()?' '+y:''}</div><div class="pad">`; }
    h += wineRow(w, `<span class="score">${fmtScore(t.score)}</span>`, `${w.appellation?w.appellation+' · ':''}${fd(t.date)}${t.mode==='guidé'?' · guidée':''}`, 'tasting', t.id);
  });
  return h + (cur?'</div>':'');
}
function winesList(){
  if(!W.size) return emptyStart('Aucune bouteille pour l’instant');
  const list = [...W.values()].sort((a,b)=>b.updated-a.updated);
  return `<div class="pad" style="margin-top:8px">${list.map(w=>{ const ts=tastingsOf(w.id);
    const right = w.review ? `<span class="pill warn">à vérifier</span>` : ts.length ? `<span class="score">${fmtScore(avg(ts.map(t=>t.score)))}</span>` : '';
    return wineRow(w, right); }).join('')}</div>`;
}
function enviesList(){
  if(!E.length) return `<div class="empty">Ta liste d’envies est vide. Après un scan, touche « Je veux le goûter ».</div>`;
  return `<div class="pad" style="margin-top:8px">${E.slice().sort((a,b)=>b.created-a.created).map(e=>{ const w=W.get(e.wine); return w ? wineRow(w, '', `Ajouté le ${fd(e.date)}${e.where?' · '+e.where:''}`) : ''; }).join('')}</div>`;
}

/* ---------- recherche ---------- */
function vSearch(){
  let h = hdr('Recherche',{small:'Vins, domaines, régions, arômes, notes'});
  h += `<div class="pad" style="margin-top:8px"><div class="srch">${I.search}<input id="search-q" data-in="q" value="${esc(S.q)}" placeholder="Ex. poivre, Rhône, magret…" autocomplete="off"></div></div>`;
  const chips = [['rouge','Rouge'],['blanc','Blanc'],['rose','Rosé'],['bulles','Bulles'],['spirit','Spiritueux'],['s90','90 et plus'],['s80','80 et plus'],['y','Cette année']]
    .concat(S.set.people.map(p=>['p:'+p,'Avec '+p])).concat(OCCASIONS.filter(o=>T.some(t=>t.occasion===o)).map(o=>['o:'+o,o]));
  h += `<div class="chips scroll pad" style="margin-top:10px">${chips.map(([k,l])=>`<button class="chip sm ${S.flt.includes(k)?'on':''}" data-act="flt" data-v="${esc(k)}">${esc(l)}</button>`).join('')}</div>`;
  return h + `<div class="pad" id="searchres">${searchRes()}</div>`;
}
function searchRes(){
  const q = S.q.toLowerCase().trim(), cols = S.flt.filter(f=>COL[f]);
  const ts = T.slice().sort((a,b)=>b.date.localeCompare(a.date)).filter(t=>{
    const w = W.get(t.wine); if(!w) return false;
    if(cols.length && !cols.includes(w.color)) return false;
    if(S.flt.includes('s90') && t.score<90) return false;
    if(S.flt.includes('s80') && t.score<80) return false;
    if(S.flt.includes('y') && !t.date.startsWith(String(YEAR()))) return false;
    for(const f of S.flt){ if(f.startsWith('p:') && !arr(t.with).includes(f.slice(2))) return false; if(f.startsWith('o:') && t.occasion!==f.slice(2)) return false; }
    if(!q) return true;
    const hay = [w.producer,w.name,w.appellation,w.region,w.country,arr(w.aromas).join(' '),grapesTxt(w),t.note,t.dish,t.place,arr(t.nez&&t.nez.ar).join(' '),w.vintage].join(' ').toLowerCase();
    return hay.includes(q);
  });
  let h = `<div class="lbl" style="margin-left:0">Dégustations · ${ts.length}</div>`;
  h += ts.length ? ts.map(t=>{ const w=W.get(t.wine); return wineRow(w,`<span class="score">${fmtScore(t.score)}</span>`, `${fd(t.date)}${t.note?' · '+t.note:''}`,'tasting',t.id); }).join('') : '<div class="empty">Rien trouvé.</div>';
  if(q){ const ws=[...W.values()].filter(w=>[w.producer,w.name,w.appellation,w.region,grapesTxt(w)].join(' ').toLowerCase().includes(q) && !tastingsOf(w.id).length);
    if(ws.length) h += `<div class="lbl" style="margin-left:0">Vins pas encore dégustés · ${ws.length}</div>` + ws.map(w=>wineRow(w)).join(''); }
  return h;
}

/* ================= FICHE VIN ================= */
const SRC = {etiquette:'étiquette', ia:'IA', jean:'toi', off:'Open Food Facts', manuel:'toi'};
/* ---------- note sur 5 et conseil d'achat (façon Vivino) ---------- */
const s5 = sc => Math.max(1, Math.min(5, (sc-50)/10));
const f5 = x => x.toFixed(1).replace('.',',');
/* note « pour toi » : ce vin déjà goûté, sinon des vins proches de ton journal, sinon ton profil de goût */
function persoNote(w){
  const mine = T.filter(t=>t.score!=null);
  if(!mine.length) return null;
  const same = mine.filter(t=>{ const x=W.get(t.wine); return x && x.id!==w.id && cuveeKey(x)===cuveeKey(w) && cuveeKey(w)!=='|'; }).concat(mine.filter(t=>t.wine===w.id));
  if(same.length) return {v:s5(avg(same.map(t=>t.score))), why:`tu as noté cette cuvée ${f5(s5(avg(same.map(t=>t.score))))} en moyenne`};
  const near = (k, lab) => { const v=norm(w[k]); if(!v) return null; const ts=mine.filter(t=>{ const x=W.get(t.wine); return x && x.id!==w.id && norm(x[k])===v; }); return ts.length ? {v:s5(avg(ts.map(t=>t.score))), n:ts.length, lab} : null; };
  const g0 = arr(w.grapes)[0] && norm(w.grapes[0].n);
  const gt = g0 ? mine.filter(t=>{ const x=W.get(t.wine); return x && x.id!==w.id && arr(x.grapes).some(g=>norm(g.n)===g0); }) : [];
  const r = near('appellation', w.appellation) || (gt.length ? {v:s5(avg(gt.map(t=>t.score))), n:gt.length, lab:w.grapes[0].n} : null) || near('region', w.region);
  if(r) return {v:r.v, why:`tes ${r.n} dégustation${r.n>1?'s':''} de ${r.lab} : ${f5(r.v)} en moyenne`};
  const p = tasteProfile(), pr = w.prof||{};
  if(p && w.kind==='vin' && Object.keys(pr).length){
    const d = AXES.map(([k],i)=>pr[k]&&p.val[i]?Math.abs(pr[k]-p.val[i]):null).filter(x=>x!=null);
    if(d.length>=3){ const m=d.reduce((a,b)=>a+b,0)/d.length; const v=Math.max(2.5, Math.min(4.7, 4.6-m*.8)) - (p.col!==w.color?.2:0); return {v, why: m<.8?'très proche de ton profil de goût':m<1.4?'assez proche de ton profil de goût':'éloigné de ton profil de goût'}; }
  }
  return null;
}
function verdict(w){
  const r = w.rating, me = persoNote(w);
  if(r==null && !me) return null;
  let v = r!=null && me ? r*.5+me.v*.5 : (r!=null ? r : me.v);
  v += {excellent:.15, bon:.05, correct:0, cher:-.2}[w.value]||0;
  const lab = v>=4.2 ? ['Fonce','ok'] : v>=3.8 ? ['Bon achat','ok'] : v>=3.4 ? ['Pourquoi pas',''] : ['Passe ton tour','red'];
  const why = [r!=null?`les amateurs lui donnent environ ${f5(r)}`:'', me?me.why:'', w.value?{excellent:'excellent rapport qualité-prix',bon:'bon rapport qualité-prix',correct:'prix correct',cher:'cher pour ce que c’est'}[w.value]:''].filter(Boolean);
  return {v, lab, why, r, me};
}
const starsSm = v => { let o=''; for(let i=1;i<=5;i++) o += v>=i-.25 ? '★' : v>=i-.75 ? '⯪' : '☆'; return o; };
function verdictCard(w, canAsk){
  const V = verdict(w);
  if(!V) return canAsk && w.kind ? `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>Faut-il l’acheter ?</b><div style="font-size:13px;color:var(--mute)">Pas encore de note pour ce vin.</div></div><button class="btn sm" data-act="complete" data-id="${esc(w.id)}">${I.spark} Estimer</button></div></div>` : '';
  return `<div class="card verdict"><div style="display:flex;align-items:center;gap:14px">
    <div style="text-align:center;min-width:74px"><div style="font:700 34px/1 var(--hd)">${f5(V.v)}</div><div style="color:var(--blanc);font-size:13px;letter-spacing:1px;margin-top:4px">${starsSm(V.v)}</div></div>
    <div style="flex:1"><span class="pill ${V.lab[1]}" style="font-size:13px">${V.lab[0]}</span>
    <div style="display:flex;gap:14px;margin-top:8px;font-size:12px;color:var(--mute)">${V.r!=null?`<span>Amateurs <b style="color:var(--ink)">${f5(V.r)}</b></span>`:''}${V.me?`<span>Pour toi <b style="color:var(--ink)">${f5(V.me.v)}</b></span>`:''}</div></div></div>
    <p class="prose" style="font-size:13px;margin:10px 0 0">${esc(cap(V.why.join(' ; ')))}${w.ratingWhy?'. '+esc(w.ratingWhy):''}</p>
    <div style="font-size:11px;color:var(--dim);margin-top:6px">Note estimée par l’IA et par ton journal, pas une note d’une communauté.</div></div>`;
}
function vWine(v){
  const w = W.get(v.id); if(!w) return hdr('Vin introuvable');
  const ts = tastingsOf(w.id), s = status(w), env = isEnv(w.id);
  let h = `<div class="hdr"><button class="ib" data-act="back" aria-label="Retour">${I.back}</button><span style="flex:1;display:flex;justify-content:center">${w.review?`<span class="pill warn">${I.pen} À vérifier</span>`:''}</span>
    <button class="ib ${env?'on':''}" data-act="envie" data-id="${esc(w.id)}" aria-label="Liste d’envies">${env?I.markOn:I.mark}</button></div>`;
  h += `<div class="hero"><div class="bottle">${big(w)}</div><div>
    <div class="meta"><span class="dot" style="background:${wc(w)}"></span>${esc(typeName(w))}${w.vintage?' · '+w.vintage:''}${w.region?' · '+esc(w.region):''}</div>
    <h1>${esc(title(w))}</h1><div class="sub">${esc(subtitle(w)||'—')}</div></div></div>`;
  if(w.review) h += `<button class="banner amb" data-act="editwine" data-id="${esc(w.id)}"><span style="color:var(--warn)">${I.pen}</span><span class="t"><b>Identifié hors ligne, à vérifier</b><span>Touche pour relire et corriger la fiche</span></span><span class="chev">${I.chev}</span></button>`;
  const g0 = arr(w.grapes)[0];
  const t1 = w.kind==='spirit' ? [w.age||'—','âge'] : g0 ? [g0.n, w.grapes.length>1?'assemblage':(g0.p?g0.p+' %':'cépage')] : ['—','cépage'];
  const t2 = w.drinkTo ? [w.drinkTo,'à boire avant'] : [w.abv?String(w.abv).replace('.',',')+' %':'—','degré'];
  const t3 = w.paid ? [w.paid+' €','prix payé'] : w.priceMin ? [`${w.priceMin}–${w.priceMax||w.priceMin} €`,'prix estimé'] : ['—','prix'];
  h += `<div class="tiles"><div class="tile"><b class="${String(t1[0]).length>8?'sm':''}">${esc(t1[0])}</b><span>${t1[1]}</span></div><div class="tile"><b>${esc(t2[0])}</b><span>${t2[1]}</span></div><div class="tile"><b class="sm">${esc(t3[0])}</b><span>${t3[1]}</span></div></div>`;
  h += verdictCard(w, true);
  h += grapesBlock(w, true);
  h += `<div class="btns"><button class="btn" data-act="taste" data-id="${esc(w.id)}">Déguster et noter</button><button class="btn alt" style="flex:0 0 120px" data-act="editwine" data-id="${esc(w.id)}">Modifier</button></div>`;
  if(!ts.length && (arr(w.grapes).length || arr(w.aromas).length || w.drinkTo)) h += `<button class="banner info" data-act="guessw" data-id="${esc(w.id)}"><span style="color:#7FA7D9">${I.spark}</span><span class="t"><b>Défi : devine ce vin</b><span>Teste tes connaissances avant de le goûter</span></span><span class="chev">${I.chev}</span></button>`;
  if(w.drinkFrom && w.drinkTo){
    const a=Math.min(w.drinkFrom, YEAR())-2, b=Math.max(w.drinkTo, YEAR())+3, P=y=>((y-a)/(b-a)*100).toFixed(1)+'%';
    h += `<div class="sec"><div class="sh">Garde <span>${s?`<span class="pill ${s.c}">${s.t}</span>`:''} <span class="pill">estimation</span></span></div>
      <div class="garde"><div class="tl"></div><div class="win" style="left:${P(w.drinkFrom)};width:${((w.drinkTo-w.drinkFrom)/(b-a)*100).toFixed(1)}%;background:${wc(w)}"></div><div class="now" style="left:${P(YEAR())}"></div>
      <span class="yr" style="left:${P(w.drinkFrom)}">${w.drinkFrom}</span><span class="yr" style="left:${P(w.drinkTo)}">${w.drinkTo}</span></div></div>`;
  }
  const pr = w.prof || {};
  if(Object.keys(pr).length){
    const bar=(l,r,k)=>pr[k]?`<div class="bar"><span>${l}</span><span class="track"><i style="width:${pr[k]*20}%;background:${wc(w)}"></i></span><span>${r}</span></div>`:'';
    h += `<div class="sec"><div class="sh">Profil de goût <span class="pill">estimation</span></div><div class="bars">${bar('Léger','Corsé','corps')}${w.kind==='vin'?bar('Souple','Tannique','tanins'):''}${bar('Sec','Sucré','sucre')}${w.kind==='vin'?bar('Rond','Vif','acidite'):bar('Fruité','Boisé','boise')}${w.kind==='spirit'?bar('Sans fumée','Tourbé','tourbe'):''}</div>
      ${w.style?`<div class="prose" style="font-size:14px;margin-top:12px">${esc(w.style)}</div>`:''}</div>`;
  }
  if(arr(w.aromas).length) h += `<div class="sec"><div class="sh">Arômes typiques <span class="pill">estimation</span></div><div class="chips" style="margin-top:10px">${w.aromas.map(a=>`<span class="tag">${esc(a)}</span>`).join('')}</div></div>`;
  const src = k => w.src && w.src[k] ? ` <span class="pill" style="font-size:10px;padding:2px 6px">${SRC[w.src[k]]||''}</span>` : '';
  const id = w.kind==='spirit'
    ? [['Catégorie',cap(w.category),'category'],['Distillerie',w.producer,'producer'],['Expression',w.name,'name'],['Distillé en',w.vintage,'vintage'],['Mention',w.appellation,'appellation'],['Origine',[w.region,w.country].filter(Boolean).join(' › '),'region'],['Âge',w.age||'Sans mention d’âge','age'],['Fût',w.cask,'cask'],['Degré',w.abv?w.abv+' %':'','abv']]
    : [['Appellation',w.appellation,'appellation'],['Région',[w.region,w.subregion].filter(Boolean).join(' › '),'region'],['Pays',w.country,'country'],['Cépages',grapesTxt(w),'grapes'],['Degré',w.abv?String(w.abv).replace('.',',')+' %':'','abv'],['Type',w.type||typeName(w),'']];
  if(w.volume) id.push(['Contenance', w.volume+' cl','']);
  if(w.barcode) id.push(['Code-barres', w.barcode,'']);
  const wn = PLACES.locate(w);
  if(wn) id.push(['Sur la carte', PLACES.anc(wn).slice(1).map(x=>PLACES.G[x].name).join(' › '), '']);
  const vq = LEARN.vintOf(w); if(vq) id.push(['Millésime '+w.vintage, vq.l+' en '+vq.row, '']);
  h += `<div class="sec"><div class="sh">Identité <button data-act="mapto" data-id="${esc(w.id)}">${I.pin} Voir sur la carte</button></div><div class="kv">${id.filter(r=>r[1]).map(([k,v,f])=>`<span>${k}</span><span>${esc(v)}${f?src(f):''}</span>`).join('')||'<span>—</span><span></span>'}</div></div>`;
  if(w.temp||w.decant||w.glass||w.water) h += `<div class="sec"><div class="sh">Service <span class="pill">estimation</span></div></div><div class="tiles" style="padding-top:10px"><div class="tile"><b style="font-size:18px">${esc(w.temp||'—')}</b><span>température</span></div>${w.kind==='spirit'?`<div class="tile"><b style="font-size:15px;white-space:normal">${esc(w.water||'Pur')}</b><span>avec de l’eau ?</span></div>`:`<div class="tile"><b style="font-size:18px">${esc(w.decant||'—')}</b><span>en carafe</span></div>`}<div class="tile"><b style="font-size:15px;white-space:normal">${esc(w.glass||'—')}</b><span>verre</span></div></div>`;
  if(arr(w.pairings).length) h += `<div class="sec"><div class="sh">Accords suggérés <button data-act="accfrom" data-id="${esc(w.id)}">Plus d’accords</button></div><div class="pad" style="padding:0">${w.pairings.map(p=>`<div class="row"><span class="m"><b>${esc(p.dish)}</b><em>${esc(p.why)}</em></span></div>`).join('')}</div></div>`;
  if(!arr(w.aromas).length && !w.drinkTo) h += `<div class="stack"><button class="btn alt" data-act="complete" data-id="${esc(w.id)}">${I.spark} Compléter la fiche avec l’IA</button></div>`;
  h += `<div class="sec"><div class="sh">Mes dégustations ${ts.length?`<span class="score" style="font-size:15px">moy. ${fmtScore(avg(ts.map(t=>t.score)))}</span>`:''}</div>
    ${ts.length ? ts.map(t=>`<button class="row" data-act="tasting" data-id="${esc(t.id)}"><span class="m"><b>${fd(t.date)} · ${t.mode==='guidé'?'guidée':'rapide'}${arr(t.with).length?' · avec '+esc(t.with.join(', ')):''}</b>${t.note?`<em>${esc(t.note)}</em>`:''}${t.dish?`<span>Avec ${esc(t.dish)}${t.accord?' · accord '+t.accord:''}</span>`:''}</span><span class="score">${fmtScore(t.score)}</span><span class="chev">${I.chev}</span></button>`).join('') : `<div class="empty">Pas encore dégusté.</div>`}</div>`;
  if(arr(w.photos).length>1) h += `<div class="sec"><div class="sh">Photos</div><div class="pgrid">${w.photos.map(p=>`<img data-ph="${esc(p)}" alt="">`).join('')}</div></div>`;
  h += `<p class="note">${w.engine?`Identifié par ${w.engine==='gemini'?'Gemini':w.engine==='claude'?'Claude':w.engine==='off'?'Open Food Facts':'toi'} · `:''}ajouté le ${fdl(w.created)}</p>`;
  h += `<div class="stack"><button class="btn alt sm" data-act="delwine" data-id="${esc(w.id)}" style="color:var(--rouge)">${I.trash} Supprimer ce vin</button></div>`;
  return h;
}

/* répartition des cépages : barre empilée quand les pourcentages sont connus */
const GCOL = ['#E0566B','#E3C35A','#7FA7D9','#7FB685','#D9923B','#F29AAB','#B08A6A','#8FA3B8'];
function grapesBlock(w, withBtn){
  const gs = arr(w.grapes).filter(g=>g.n); if(!gs.length || w.kind==='spirit') return '';
  const known = gs.filter(g=>+g.p>0), tot = known.reduce((a,g)=>a+(+g.p),0);
  let h = `<div class="sec"><div class="sh">Cépages${known.length?'':' <span class="pill">répartition inconnue</span>'}</div>`;
  if(known.length){
    const rest = Math.max(0, 100-tot), segs = known.map((g,i)=>[g.n, +g.p, GCOL[i%GCOL.length]]).concat(rest>=1 && gs.length>known.length ? [[gs.filter(g=>!(+g.p>0)).map(g=>g.n).join(', '), rest, '#3A4048']] : rest>=1 ? [['Autres', rest, '#3A4048']] : []);
    const sum = segs.reduce((a,s)=>a+s[1],0);
    h += `<div class="gbar">${segs.map(([n,p,c])=>`<i style="width:${(p/sum*100).toFixed(1)}%;background:${c}"></i>`).join('')}</div><div class="glist">${segs.map(([n,p,c])=>`<span><i style="background:${c}"></i>${esc(cap(n))}<b>${Math.round(p)} %</b></span>`).join('')}</div>`;
  } else {
    h += `<div class="chips" style="margin-top:10px">${gs.map(g=>`<span class="tag">${esc(cap(g.n))}</span>`).join('')}</div>`;
    if(withBtn && gs.length>1) h += `<div class="btns" style="padding:10px 0 0"><button class="btn alt sm" data-act="complete" data-id="${esc(w.id)}">${I.spark} Chercher la répartition avec l’IA</button></div>`;
  }
  return h + `</div>`;
}

/* ================= DÉGUSTATION ================= */
function startTasting(wineId, existing){
  const t = existing ? JSON.parse(JSON.stringify(existing)) : null;
  const pk = profileKey(W.get(wineId)), P = PROFILES[pk];
  const robe = {teinte:null}; P.robeOpts.forEach(o=>robe[o[1]]=o[3]);
  const bouche = {}; P.mouth.forEach(m=>bouche[m[0]]=m[3]);
  if(t){ t.robe = Object.assign(robe, t.robe||{}); t.bouche = Object.assign(bouche, t.bouche||{}); if(!t.nez) delete t.nez; }
  S.ts = Object.assign({
    id:null, wine:wineId, step:0, mode:'guidé', date:today(), robe, nez:{intens:'Moyen', ar:[]}, bouche, served:'',
    score:88, note:'', with:[], occasion:'', dish:'', accord:null, place:'', geo:null, photos:[]
  }, t||{}, {profile:pk, fam:0, sub:0, expect:false, step:0, coach:{fruit:null, bouche:false}});
  push({t:'taste'});
}
function vTaste(){
  const ts=S.ts, w=W.get(ts.wine); if(!w) return '';
  const P = PROFILES[ts.profile] || PROFILES.rouge;
  const steps = ts.mode==='rapide' ? ['Note'] : [w.kind==='spirit'?'Couleur':'Robe','Nez','Bouche','Conclusion'];
  let h = `<div class="hdr"><button class="ib" data-act="tclose" aria-label="Fermer">${I.close}</button><div class="ttl"><small>${ts.blind?'Vin mystère':esc(label(w))}</small><b>${ts.mode==='rapide'?'Dégustation rapide':steps[ts.step]}</b></div>
    <div class="tg"><button class="${ts.mode==='rapide'?'on':''}" data-act="tmode" data-v="rapide">Rapide</button><button class="${ts.mode==='guidé'?'on':''}" data-act="tmode" data-v="guidé">Guidé</button></div></div>`;
  if(ts.step===0) h += `<p class="note" style="padding:10px 16px 0">Fiche ${esc(P.label.toLowerCase())} : critères adaptés à cette boisson.${ts.mode==='guidé'&&!ts.blind?` <button class="lnk" data-act="coachtog">Coach ${coachOn()?'activé · désactiver':'désactivé · activer'}</button>`:''}</p>`;
  if(ts.mode==='guidé') h += `<div class="prog">${steps.map((s,i)=>`<i class="${i<=ts.step?'on':''}"></i>`).join('')}</div>`;
  const st = ts.mode==='rapide' ? 'Note' : steps[ts.step];
  h += `<div class="pad">`;
  if(st==='Robe' || st==='Couleur'){
    h += `<label class="fl">Couleur et nuance</label><div class="sw">${P.robe.map(([n,c])=>`<button class="${ts.robe.teinte===n?'on':''}" data-act="robe" data-k="teinte" data-v="${n}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`;
    P.robeOpts.forEach(([l,k,vals])=>{ h += opt(l,'robe',k,vals,ts.robe[k]); });
  }
  if(st==='Nez'){
    h += opt('Intensité','nez','intens',['Discret','Moyen','Intense'],ts.nez.intens);
    if(P.served) h += opt('Dégusté','served','served',P.servedVals||SERVED,ts.served);
    h += `<label class="fl">Roue des arômes · famille, puis sous-famille, puis arôme</label><div class="wheel">${wheelSVG(ts, P.wheel)}</div>`;
    const F = P.wheel[ts.fam] || P.wheel[0], sub = F.subs[ts.sub] || F.subs[0];
    h += `<div class="chips scroll" style="margin-top:10px">${P.wheel.map((f,i)=>`<button class="chip sm ${i===ts.fam?'on':''}" data-act="fam" data-v="${i}">${f.f}</button>`).join('')}</div>`;
    if(F.subs.length>1) h += `<div class="chips" style="margin-top:8px">${F.subs.map((s,i)=>`<button class="chip sm ${i===ts.sub?'on':''}" data-act="sub" data-v="${i}">${s[0]}</button>`).join('')}</div>`;
    h += `<div class="chips" style="margin-top:10px">${sub[1].map(a=>`<button class="chip ${ts.nez.ar.includes(a)?'on':''}" data-act="arom" data-v="${a}">${a}</button>`).join('')}</div>`;
    h += `<form id="arform" style="display:flex;gap:8px;margin-top:12px"><input class="inp" id="ar-free" placeholder="Autre arôme, ex. réglisse" autocomplete="off" enterkeyhint="done"><button class="ib" style="height:48px;width:48px;flex:none" aria-label="Ajouter l’arôme">+</button></form>`;
    h += `<p class="prose" style="font-size:13px">${ts.nez.ar.length?`Choisis : <b>${esc(ts.nez.ar.join(', '))}</b>`:'Aucun arôme choisi pour l’instant.'}</p>`;
    h += ts.help ? noseHelp(ts, w, P.wheel) : `<button class="btn alt sm" style="width:100%;margin-top:4px" data-act="nosehelp">Je ne sens pas grand-chose : aide-moi</button>`;
  }
  if(st==='Bouche'){
    P.mouth.forEach(([k,l,words])=>{ if(!ts.bouche[k]) ts.bouche[k]=3; h += `<div class="sl"><div class="h"><span>${l}</span><em>${words[ts.bouche[k]-1]}</em></div><input type="range" min="1" max="5" step="1" value="${ts.bouche[k]}" data-in="mouth" data-k="${k}" id="m-${k}" aria-label="${l}"></div>`; });
  }
  if(st==='Conclusion' || st==='Note'){
    h += `<div class="big-score" id="bigscore">${scoreBig(ts.score)}</div><div class="stars" id="stars">${stars(ts.score)}</div>
      <input type="range" min="50" max="100" value="${ts.score}" data-in="score" id="t-score" aria-label="Note sur 100">`;
    if(st==='Conclusion' && ts.blind){
      const gl=[...new Set(LR.GRAPES.map(g=>g[0]).concat(LR.SPIRITS.map(x=>x[1])))], rl=[...new Set(LR.REGIONS.map(r=>r[1]).concat(Object.keys(LR.VINT.rows)))];
      h += `<div class="card" style="margin:16px 0 4px;background:#2A1A1E"><div style="font-size:12px;color:var(--rouge)">TON PRONOSTIC</div>
        <label class="fl" for="b-grape">${w.kind==='spirit'?'Type de spiritueux':'Cépage principal'}</label><input class="inp" id="b-grape" list="dl-grape" data-in="bgrape" value="${esc(ts.blind.grape)}" autocomplete="off" placeholder="Ex. Syrah">
        <label class="fl" for="b-region">Région ou appellation</label><input class="inp" id="b-region" list="dl-region" data-in="bregion" value="${esc(ts.blind.region)}" autocomplete="off" placeholder="Ex. Rhône nord">
        <label class="fl" for="b-vint">Millésime</label><input class="inp" id="b-vint" type="number" inputmode="numeric" min="1950" max="${new Date().getFullYear()}" data-in="bvint" value="${esc(ts.blind.vintage)}" placeholder="Ex. 2019">
        <datalist id="dl-grape">${gl.map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="dl-region">${rl.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>`;
    }
    if(st==='Conclusion' && ts.mode==='guidé' && !ts.blind && coachOn()) h += coachCard(ts, w, st, P);
    if(P.served && st==='Note') h += opt('Dégusté','served','served',P.servedVals||SERVED,ts.served);
    h += `<label class="fl" for="t-note">Commentaire</label><textarea class="inp" id="t-note" data-in="tnote" placeholder="Ce que tu retiens de ce vin…">${esc(ts.note)}</textarea>`;
    h += `<label class="fl" for="t-date">Date</label><input class="inp" type="date" id="t-date" data-in="tdate" value="${esc(ts.date)}" max="${today()}">`;
    h += `<label class="fl">Avec qui</label><div class="chips">${S.set.people.map(p=>`<button class="chip sm ${ts.with.includes(p)?'on':''}" data-act="twith" data-v="${esc(p)}">${esc(p)}</button>`).join('')}<button class="chip sm" data-act="addperson">+ Ajouter</button></div>`;
    h += `<label class="fl">Occasion</label><div class="chips">${OCCASIONS.map(p=>`<button class="chip sm ${ts.occasion===p?'on':''}" data-act="tocc" data-v="${p}">${p}</button>`).join('')}</div>`;
    h += `<label class="fl" for="t-dish">Plat</label><input class="inp" id="t-dish" data-in="tdish" value="${esc(ts.dish)}" placeholder="Ex. magret de canard" autocomplete="off">`;
    if(ts.dish || st==='Conclusion') h += `<label class="fl">L’accord était</label><div class="opt">${['réussi','moyen','raté'].map(a=>`<button class="${ts.accord===a?'on':''}" data-act="tacc" data-v="${a}">${a[0].toUpperCase()+a.slice(1)}</button>`).join('')}</div>`;
    h += `<label class="fl" for="t-place">Lieu</label><div style="display:flex;gap:8px"><input class="inp" id="t-place" data-in="tplace" value="${esc(ts.place)}" placeholder="Restaurant, ville, chez des amis…" autocomplete="off"><button class="ib" style="height:48px;width:48px" data-act="geo" aria-label="Ma position">${I.pin}</button></div>${ts.geo?`<p class="note" style="padding:6px 0 0">Position enregistrée (${ts.geo.lat.toFixed(3)}, ${ts.geo.lon.toFixed(3)})</p>`:''}`;
    h += `<label class="fl">Photos (plat, tablée, bouchon)</label><div class="pgrid">${ts.photos.map(p=>`<button data-act="tdelphoto" data-v="${esc(p)}" aria-label="Retirer la photo"><img data-ph="${esc(p)}" alt=""></button>`).join('')}<label class="padd" aria-label="Ajouter une photo">+<input type="file" accept="image/*" multiple data-in="tphoto"></label></div>`;
    if(st==='Conclusion' && !ts.blind && arr(w.aromas).length && !(ts.mode==='guidé' && coachOn())){
      h += `<div class="card" style="margin:16px 0 0"><div class="sh"><span>Arômes attendus</span><button data-act="expect">${ts.expect?'Masquer':'Comparer'}</button></div>
        ${ts.expect?aromaTags(w.aromas, ts.nez.ar, P.wheel):`<p class="prose" style="font-size:13px;margin-bottom:0">Affichés seulement à la fin, pour ne pas t’influencer.</p>`}</div>`;
    }
  }
  if(ts.mode==='guidé' && !ts.blind && coachOn() && st!=='Conclusion') h += coachCard(ts, w, st, P);
  h += `</div>`;
  const last = ts.mode==='rapide' || ts.step===3;
  h += `<div class="btns" style="padding-bottom:16px">${ts.mode==='guidé'&&ts.step>0?`<button class="btn alt" data-act="tprev">Précédent</button>`:''}<button class="btn ${last?'red':''}" data-act="${last?'tsave':'tnext'}">${last?'Enregistrer':'Suivant'}</button></div>`;
  return h;
}
function opt(l, grp, k, vals, cur){ return `<label class="fl">${l}</label><div class="opt">${vals.map(v=>`<button class="${cur===v?'on':''}" data-act="${grp}" data-k="${k}" data-v="${v}">${v}</button>`).join('')}</div>`; }
const scoreBig = s => S.set.scale==='5' ? `${fmtScore(s)}<small> /5</small>` : `${s}<small> /100</small>`;
function stars(s){ const n=Math.max(0,Math.min(5,(s-50)/10)); const f=Math.round(n*2)/2; let o=''; for(let i=1;i<=5;i++) o+= f>=i?'★':f>=i-.5?'⯪':'☆'; return o+(S.set.scale==='5'?'':` <span style="color:var(--mute);font-size:13px;letter-spacing:0">${n.toFixed(1).replace('.',',')} / 5</span>`); }
function wheelSVG(ts, WHEEL){
  const total = WHEEL.reduce((s,f)=>s+f.subs.length,0), cx=120, cy=120;
  let a0=-Math.PI/2, out=`<svg width="240" height="240" viewBox="0 0 240 240" role="img" aria-label="Roue des arômes">`;
  const arc=(r0,r1,s,e)=>{ const p=(r,a)=>`${(cx+r*Math.cos(a)).toFixed(1)} ${(cy+r*Math.sin(a)).toFixed(1)}`; const lg=e-s>Math.PI?1:0; return `M${p(r0,s)} L${p(r1,s)} A${r1} ${r1} 0 ${lg} 1 ${p(r1,e)} L${p(r0,e)} A${r0} ${r0} 0 ${lg} 0 ${p(r0,s)}Z`; };
  WHEEL.forEach((f,fi)=>{
    const span = f.subs.length/total*Math.PI*2, a1=a0+span, on = fi===ts.fam;
    const cnt = f.subs.reduce((s,sb)=>s+sb[1].filter(a=>ts.nez.ar.includes(a)).length,0);
    out += `<path d="${arc(30,72,a0+.01,a1-.01)}" fill="${f.c}" opacity="${on?1:.45}" data-act="fam" data-v="${fi}"/>`;
    const am=(a0+a1)/2; if(span>.5) out+=`<text x="${(cx+51*Math.cos(am)).toFixed(1)}" y="${(cy+51*Math.sin(am)+3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="600" fill="#0E1013" pointer-events="none">${f.f}</text>`;
    f.subs.forEach((sb,si)=>{ const s0=a0+si*(span/f.subs.length), s1=s0+span/f.subs.length; const has=sb[1].some(a=>ts.nez.ar.includes(a)); const cur=on&&si===ts.sub;
      out += `<path d="${arc(75,112,s0+.01,s1-.01)}" fill="${f.c}" opacity="${cur?1:has?.75:on?.4:.2}" data-act="sub" data-f="${fi}" data-v="${si}"/>`; });
    if(cnt) out+=`<circle cx="${(cx+93*Math.cos(am)).toFixed(1)}" cy="${(cy+93*Math.sin(am)).toFixed(1)}" r="8" fill="#0E1013" pointer-events="none"/><text x="${(cx+93*Math.cos(am)).toFixed(1)}" y="${(cy+93*Math.sin(am)+3.5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#F2F3F5" pointer-events="none">${cnt}</text>`;
    a0=a1;
  });
  return out + `<text x="120" y="117" text-anchor="middle" font-size="18" font-family="Space Grotesk" font-weight="700" fill="#F2F3F5">${ts.nez.ar.length}</text><text x="120" y="132" text-anchor="middle" font-size="9" fill="#9AA3AD">arômes</text></svg>`;
}
async function saveTasting(){
  const ts=S.ts, w=W.get(ts.wine);
  const old = ts.id ? T.find(x=>x.id===ts.id) : null;
  const t = {id: ts.id || 't'+uid(), wine:w.id, date: ts.date || today(), created: old ? old.created : Date.now(), updated: Date.now(), mode: ts.mode,
    profile: ts.profile, served: ts.served || '',
    robe: ts.mode==='guidé' ? ts.robe : null, nez: ts.mode==='guidé' ? {intens:ts.nez.intens, ar:ts.nez.ar.slice()} : null, bouche: ts.mode==='guidé' ? Object.assign({},ts.bouche) : null,
    blind: ts.blind ? Object.assign({}, ts.blind, {res: blindScore(w, ts.blind)}) : (old && old.blind) || null,
    score: ts.score, note: ts.note.trim(), with: ts.with.slice(), occasion: ts.occasion, dish: ts.dish.trim(), accord: ts.accord, place: ts.place.trim(), geo: ts.geo, photos: ts.photos.slice()};
  if(ts.mode==='guidé' && !ts.blind && coachOn()){ const r = coachScore(ts, w); if(r){ t.coach = r.pct; t.coachD = r; if(!old){ Ldef().coach.push({date:t.date, wine:w.id, pct:r.pct, tasting:t.id}); await saveL(); } } }
  else if(old && old.coach!=null){ t.coach = old.coach; t.coachD = old.coachD || null; }
  await DB.put('tastings', t);
  if(old) Object.assign(old, t); else T.push(t);
  for(const e of E.filter(e=>e.wine===w.id)){ await DB.del('envies', e.id); }
  E = E.filter(e=>e.wine!==w.id);
  w.updated = Date.now(); await DB.put('wines', w);
  if(ts.blind && !old){ S.L.blind.push({date:t.date, wine:w.id, score:t.blind.res.score, tasting:t.id}); await saveL(); S.ts=null; S.stack.pop(); push({t:'blindres', id:t.id}); return; }
  S.ts = null; S.stack.pop();
  const tp = top(); if(!(tp && tp.t==='wine' && tp.id===w.id) && !(tp && tp.t==='tasting')) S.stack.push({t:'wine', id:w.id});
  render(true); toast(old ? 'Dégustation modifiée' : 'Dégustation enregistrée');
}
function vTasting(v){
  const t = T.find(x=>x.id===v.id); if(!t) return hdr('Dégustation introuvable');
  const w = W.get(t.wine);
  let h = hdr(esc(label(w)),{small:`${fd(t.date)} · dégustation ${t.mode==='guidé'?'guidée':'rapide'}`});
  h += `<div class="big-score" style="margin-top:18px">${scoreBig(t.score)}</div><div class="stars">${stars(t.score)}</div>`;
  if(t.note) h += `<div class="card"><div class="prose" style="margin:0;white-space:pre-wrap">${esc(t.note)}</div></div>`;
  const rows = [];
  const P = PROFILES[t.profile], mouth = P ? P.mouth : MOUTH;
  if(P) rows.push(['Fiche', P.label]);
  if(t.served) rows.push(['Dégusté', t.served]);
  if(t.robe && t.robe.teinte) rows.push([w.kind==='spirit'?'Couleur':'Robe', [t.robe.teinte].concat(P ? P.robeOpts.map(o=>t.robe[o[1]] ? o[0].toLowerCase()+' '+String(t.robe[o[1]]).toLowerCase() : '').filter(Boolean) : []).join(', ')]);
  if(t.nez) rows.push(['Nez', `${t.nez.intens}${t.nez.ar.length?' · '+t.nez.ar.join(', '):''}`]);
  if(t.bouche) mouth.forEach(([k,l,words])=>{ if(t.bouche[k]) rows.push([l, words[t.bouche[k]-1]]); });
  if(arr(t.with).length) rows.push(['Avec', t.with.join(', ')]);
  if(t.occasion) rows.push(['Occasion', t.occasion]);
  if(t.dish) rows.push(['Plat', t.dish + (t.accord?` · accord ${t.accord}`:'')]);
  if(t.place) rows.push(['Lieu', t.place]);
  if(rows.length) h += `<div class="sec"><div class="kv">${rows.map(([k,v])=>`<span>${k}</span><span>${esc(v)}</span>`).join('')}</div></div>`;
  if(t.mode==='guidé' && (t.robe || t.nez || t.bouche)){
    const tt = Object.assign({}, t, {robe:t.robe||{}, nez:t.nez||{ar:[]}, bouche:t.bouche||{}, coach:{}}), r = t.coachD || coachScore(tt, w), X = expectOf(w), P2 = PROFILES[t.profile] || PROFILES[profileKey(w)] || PROFILES.rouge;
    if(r || X.aromas.length) h += `<div class="card coach" style="margin:12px 16px 0"><div class="ch">${I.spark}<span>Toi et l’attendu</span></div>${r?`<div class="q">${r.pct} % de concordance</div>${coachParts(r)}`:''}${X.aromas.length?`<div class="sub" style="margin-top:12px">Arômes attendus${tt.nez.ar.length?` · tu as noté : ${esc(tt.nez.ar.join(', '))}`:''}</div>${aromaTags(X.aromas, tt.nez.ar, P2.wheel)}`:''}<p class="tip">Profil attendu estimé d’après ${X.src} : un repère, pas une vérité.</p></div>`;
    else h += `<div class="card coach" style="margin:12px 16px 0"><div class="ch">${I.spark}<span>Toi et l’attendu</span></div><div class="q" style="font-weight:500">Pas encore de profil attendu pour ce vin : complète sa fiche pour comparer ta dégustation.</div><div class="btns" style="padding:12px 0 0"><button class="btn alt sm" data-act="complete" data-id="${esc(w.id)}">${I.spark} Compléter la fiche avec l’IA</button></div></div>`;
  }
  if(t.geo) h += `<div class="pad" style="margin-top:10px"><a class="lnk" href="https://www.openstreetmap.org/?mlat=${t.geo.lat}&mlon=${t.geo.lon}#map=15/${t.geo.lat}/${t.geo.lon}" target="_blank" rel="noopener">Voir le lieu sur une carte</a></div>`;
  if(arr(t.photos).length) h += `<div class="sec"><div class="sh">Photos</div><div class="pgrid">${t.photos.map(p=>`<img data-ph="${esc(p)}" alt="">`).join('')}</div></div>`;
  h += `<div class="btns"><button class="btn alt" data-act="wine" data-id="${esc(w.id)}">Fiche du vin</button><button class="btn alt" data-act="tedit" data-id="${esc(t.id)}">Modifier</button></div>`;
  h += `<div class="stack"><button class="btn alt sm" data-act="deltasting" data-id="${esc(t.id)}" style="color:var(--rouge)">${I.trash} Supprimer cette dégustation</button></div>`;
  return h;
}

/* ================= SCANNER ================= */
function vScan(){
  const sc=S.scan;
  let h = hdr('Scanner',{right:`<button class="ib" data-act="settings" aria-label="Réglages">${I.gear}</button>`});
  h += `<div class="chips pad" style="margin-top:12px"><button class="chip ${sc.mode==='etiq'?'on':''}" data-act="smode" data-v="etiq">Étiquette</button><button class="chip ${sc.mode==='code'?'on':''}" data-act="smode" data-v="code">${I.bar} Code-barres</button></div>`;
  const vis = sc.mode==='code'
    ? `<svg width="200" height="110" viewBox="0 0 200 110" aria-hidden="true"><rect width="200" height="110" rx="10" fill="#E9ECEF"/>${Array.from({length:38},(_, i)=>`<rect x="${14+i*4.6}" y="14" width="${[1,2,3][i*7%3]}" height="70" fill="#0E1013"/>`).join('')}<text x="100" y="100" text-anchor="middle" font-size="11" fill="#0E1013">3 760000 000000</text></svg>`
    : bottleSVG('#3A3F47','#C9CED5',110,275);
  h += `<div class="vf">${sc.photo?`<img class="ph" src="${sc.photo}" alt="Photo prise">`:vis}
    ${sc.mode==='code'?'<div class="bc"></div>':'<span class="c c1"></span><span class="c c2"></span><span class="c c3"></span><span class="c c4"></span>'}
    ${sc.busy&&sc.mode!=='code'?'<div class="sweep"></div>':''}
    <div class="help">${sc.busy?'Analyse en cours…':sc.mode==='code'?'Photographie le code-barres, bien net et de près':'Photographie l’étiquette, bien à plat et éclairée'}</div></div>`;
  if(sc.busy){
    h += `<div class="steps">${sc.steps.map((s,i)=>`<div class="${i<sc.step?'done':i===sc.step?'cur':''}">${i<sc.step?`<span style="color:var(--ok)">${I.check}</span>`:i===sc.step?'<span class="spin"></span>':'<span style="width:16px"></span>'}${esc(s)}</div>`).join('')}</div>`;
    return h;
  }
  h += `<div class="shut"><label class="sml" aria-label="Choisir dans mes photos">${I.img}<input type="file" accept="image/*" data-in="scanfile"></label>
    <label class="big" aria-label="Prendre la photo"><span></span><input type="file" accept="image/*" capture="environment" data-in="scanfile"></label>
    <button class="sml" data-act="manual" aria-label="Saisie manuelle">${I.pen}</button></div>`;
  if(S.pendingCode) h += `<div class="banner info"><span style="color:#7FA7D9">${I.bar}</span><span class="t"><b>Code ${esc(S.pendingCode)} en attente</b><span>Il sera attaché au vin de la prochaine photo d’étiquette</span></span><button class="ib" data-act="dropcode" aria-label="Oublier ce code">${I.close}</button></div>`;
  if(S.draft) h += `<button class="banner" data-act="resume"><span style="color:var(--rouge)">${I.pen}</span><span class="t"><b>Scan en cours : ${esc(label(S.draft.w))}</b><span>Reprendre la vérification</span></span><span class="chev">${I.chev}</span></button>`;
  if(!S.engine) h += `<button class="banner amb" data-act="keyhelp"><span style="color:var(--warn)">${I.key}</span><span class="t"><b>Ajoute ta clé Gemini</b><span>Elle est gratuite et permet de lire les étiquettes. Guide pas à pas.</span></span><span class="chev">${I.chev}</span></button>`;
  if(Q.length) h += `<div class="banner amb"><span style="color:var(--amber)">${I.wifi}</span><span class="t"><b>${Q.length} photo${Q.length>1?'s':''} en attente</b><span>Prise${Q.length>1?'s':''} sans réseau. Identification automatique au retour du réseau.</span></span>${navigator.onLine?`<button class="btn sm alt" data-act="runqueue">Lancer</button>`:''}</div>`;
  const rev = [...W.values()].filter(w=>w.review);
  if(rev.length) h += `<div class="lbl">À vérifier</div><div class="pad">${rev.map(w=>wineRow(w,'<span class="pill warn">à vérifier</span>')).join('')}</div>`;
  const recent = [...W.values()].sort((a,b)=>b.created-a.created).slice(0,6);
  if(recent.length) h += `<div class="lbl">Derniers vins</div><div class="chips scroll pad">${recent.map(w=>`<button class="chip" data-act="wine" data-id="${esc(w.id)}"><span class="dot" style="background:${wc(w)}"></span>${esc(title(w))}</button>`).join('')}</div>`;
  h += `<p class="note">${S.engine==='claude'?'Dans cet aperçu, les étiquettes sont lues par Claude. Sur l’iPhone, ce sera Gemini avec ta clé.':S.engine==='gemini'?`Lecture par Gemini ${S.set.pref==='precise'?'Flash (plus précis)':'Flash-Lite (rapide)'} · ${S.set.scans.d===today()?S.set.scans.n:0} scan${S.set.scans.d===today()&&S.set.scans.n>1?'s':''} aujourd’hui`:''}</p>`;
  return h;
}
const sleep = ms => new Promise(r=>setTimeout(r,ms));
function busy(steps){ S.scan.busy=true; S.scan.steps=steps; S.scan.step=0; if(S.tab!=='scan'||S.stack.length){ S.tab='scan'; S.stack=[]; } render(); }
function stepTo(i){ S.scan.step=i; if(S.tab==='scan' && !S.stack.length) render(); }
function idle(){ S.scan.busy=false; S.scan.photo=null; }

/* ---------- construction d'une fiche à partir de la réponse de l'IA ---------- */
const IDF = ['producer','name','vintage','appellation','region','country','grapes','abv','color','age','cask','category'];
function wineFromAI(d, engine){
  const conf = d.confidence||{}, onl = new Set(arr(d.on_label));
  const kind = d.kind==='spirit' || d.color==='spirit' ? 'spirit' : 'vin';
  const pr = {}; const p = d.profile||{}; ['corps','tanins','sucre','acidite','boise','fruite','tourbe'].forEach(k=>{ const n=num(p[k]); if(n) pr[k]=Math.max(1,Math.min(5,Math.round(n))); });
  const w = {id:'w'+uid(), kind, color: kind==='spirit'?'spirit':(COL[d.color]?d.color:'rouge'), type: str(d.type),
    producer: str(d.producer), name: str(d.name), vintage: num(d.vintage), appellation: str(d.appellation), region: str(d.region), subregion: str(d.subregion), country: str(d.country),
    category: str(d.category), age: str(d.age), cask: str(d.cask),
    grapes: arr(d.grapes).map(g=>({n:str(g&&g.name), p:num(g&&g.pct)})).filter(g=>g.n), abv: num(d.abv), volume: num(d.volume_cl),
    aromas: arr(d.aromas).map(str).filter(Boolean).slice(0,8), style: str(d.style), prof: pr,
    temp: str(d.serve_temp), decant: str(d.decant), water: str(d.water), glass: str(d.glass), drinkFrom: num(d.drink_from), drinkTo: num(d.drink_to),
    priceMin: num(d.price_min), priceMax: num(d.price_max), paid: null, lat: num(d.lat), lon: num(d.lon),
    pairings: arr(d.pairings).map(x=>({dish:str(x&&x.dish), why:str(x&&x.why)})).filter(x=>x.dish).slice(0,5),
    rating: (r=>r!=null&&r>=1&&r<=5?Math.round(r*10)/10:null)(num(d.rating)), ratingWhy: str(d.rating_why), value: ['excellent','bon','correct','cher'].includes(str(d.value))?str(d.value):'',
    photos: [], hash: null, barcode: null, src: {}, conf: {}, engine, created: Date.now(), updated: Date.now(), review: false};
  IDF.forEach(f=>{ w.src[f] = onl.has(f) ? 'etiquette' : 'ia'; const c = num(conf[f]); w.conf[f] = c!=null ? c : (onl.has(f) ? .9 : .75); });
  if(w.vintage && (w.vintage<1900 || w.vintage>YEAR())) w.vintage = null;
  return w;
}
const ESTF = ['rating','ratingWhy','value','aromas','style','prof','temp','decant','water','glass','drinkFrom','drinkTo','priceMin','priceMax','pairings','type','subregion','volume','lat','lon'];
const empty = v => v==null || v==='' || (Array.isArray(v)&&!v.length) || (typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length);
/* fusionne une nouvelle lecture dans une fiche existante, sans jamais écraser ce que Jean a saisi */
function mergeInto(w, n){
  IDF.forEach(f=>{ if(w.src[f]==='jean') return; if(!empty(n[f]) && (empty(w[f]) || (n.conf[f]||0) >= (w.conf[f]||0))){ w[f]=n[f]; w.src[f]=n.src[f]; w.conf[f]=n.conf[f]; } });
  if(w.src.color!=='jean' && n.kind) w.kind = n.kind;
  /* garder les cépages déjà validés, mais reprendre leur répartition si l'IA la connaît */
  if(arr(w.grapes).length && !w.grapes.some(g=>g.p) && arr(n.grapes).some(g=>g.p)) w.grapes.forEach(g=>{ const m = n.grapes.find(x=>norm(x.n)===norm(g.n)); if(m && m.p) g.p = m.p; });
  ESTF.forEach(f=>{ if(!empty(n[f]) && !(w.src[f]==='jean')) w[f]=n[f]; });
  return w;
}
const cuveeKey = w => norm(w.producer)+'|'+norm(w.name);
const fullKey = w => cuveeKey(w)+'|'+(w.vintage||'');
/* applique les corrections faites sur un autre millésime de la même cuvée ; renvoie un vin identique s'il existe */
function recall(w){
  const ck = cuveeKey(w); if(ck==='|') return null;
  const same = [...W.values()].filter(x=>cuveeKey(x)===ck);
  for(const x of same) ['producer','name','appellation','region','country','grapes','color','category'].forEach(f=>{ if(x.src&&x.src[f]==='jean' && w.src[f]!=='jean'){ w[f]=JSON.parse(JSON.stringify(x[f])); w.src[f]='jean'; w.conf[f]=1; if(f==='color') w.kind = x.kind; } });
  return same.find(x=>fullKey(x)===fullKey(w)) || null;
}
function needsCheck(w){ return IDF.filter(f=>w.src[f]!=='jean' && !empty(w[f]) && (w.conf[f]||0)<.7 && !(w.kind==='spirit'&&['grapes','appellation'].includes(f)) && !(w.kind==='vin'&&['age','cask','category'].includes(f))); }

/* ---------- photo d'étiquette ---------- */
async function scanLabel(file){
  if(S.scan.busy) return;
  let shot;
  try{ shot = await AI.shrink(file, 1024, .82); }catch(e){ toast('Photo illisible, réessaie'); return; }
  S.scan.photo = URL.createObjectURL(shot.blob);
  const hash = AI.dhash(shot.canvas);
  busy(['Réduction de la photo','Recherche dans tes vins déjà connus', S.engine==='claude'?'Lecture de l’étiquette par Claude':'Lecture de l’étiquette par Gemini']);
  await sleep(250); stepTo(1);
  let best=null, bd=99;
  for(const w of W.values()){ const d = AI.hamming(w.hash, hash); if(d<bd){ bd=d; best=w; } }
  await sleep(250);
  if(best && bd<=5){
    idle(); render();
    return sheetKnown(best, shot, hash);
  }
  await identify(shot, hash);
}
function sheetKnown(w, shot, hash){
  S.known = {shot, hash};
  openSheet(`<h2>Déjà dans tes vins ?</h2><div class="pad"><p class="prose">Cette étiquette ressemble beaucoup à celle de :</p>${wineRow(w,'', subtitle(w), 'sheetwine')}</div>
    <div class="stack"><button class="btn" data-act="sheetwine" data-id="${esc(w.id)}">Oui, ouvrir la fiche</button><button class="btn alt" data-act="notknown">Non, c’est un autre vin</button></div>`);
}
async function identify(shot, hash){
  if(!S.engine){ idle(); render(); openKeySheet(); return; }
  if(S.engine==='gemini' && !navigator.onLine){ await queuePhoto(shot); return; }
  busy(['Réduction de la photo','Recherche dans tes vins déjà connus', S.engine==='claude'?'Lecture de l’étiquette par Claude':'Lecture de l’étiquette par Gemini']);
  stepTo(2);
  const t0 = performance.now();
  try{
    const r = await AI.readLabel(aiCfg(), [shot.blob]);
    bumpScans();
    if(!r.data || r.data.found===false){ idle(); render(); return sheetFail('Étiquette illisible', 'Je n’ai pas reconnu de bouteille sur cette photo. Rapproche-toi de l’étiquette, évite les reflets, ou saisis le vin à la main.'); }
    const w = wineFromAI(r.data, r.engine);
    w.hash = hash;
    if(S.pendingCode){ w.barcode = S.pendingCode; S.pendingCode = null; }
    const pid = 'p'+uid(); PH.set(pid, URL.createObjectURL(shot.blob));
    const match = recall(w);
    S.draft = {w, photos:[{id:pid, blob:shot.blob, w:shot.w, h:shot.h}], matchId: match?match.id:null, secs: ((performance.now()-t0)/1000).toFixed(1), via: r.engine};
    w.photos = [pid];
    idle(); showScanRes();
  }catch(e){
    idle(); render();
    if(e.code==='network' && S.engine==='gemini') return queuePhoto(shot);
    if(e.code==='nokey' || e.code==='badkey') return openKeySheet(e.message);
    sheetFail('Lecture impossible', e.message || 'Une erreur est survenue.');
  }
}
function sheetFail(t, msg){
  openSheet(`<h2>${esc(t)}</h2><div class="pad"><p class="prose">${esc(msg)}</p></div><div class="stack"><button class="btn" data-act="manualsheet">Saisir le vin à la main</button><button class="btn alt" data-act="closesheet">Réessayer avec une autre photo</button></div>`);
}
async function queuePhoto(shot){
  const pid = await addPhoto(shot.blob, shot.w, shot.h);
  const item = {id:'q'+uid(), photo:pid, date:Date.now(), code:S.pendingCode||null};
  S.pendingCode = null;
  await DB.put('queue', item); Q.push(item);
  idle(); S.tab='scan'; S.stack=[]; render(true);
  toast('Pas de réseau : photo gardée, identification plus tard');
}
let qRunning = false;
async function runQueue(){
  if(qRunning || !Q.length || !S.engine || !navigator.onLine) return;
  qRunning = true; let ok = 0;
  for(const item of Q.slice()){
    try{
      const ph = await DB.get('photos', item.photo); if(!ph){ await DB.del('queue', item.id); Q = Q.filter(x=>x.id!==item.id); continue; }
      const r = await AI.readLabel(aiCfg(), [ph.blob]); bumpScans();
      if(!r.data || r.data.found===false) continue;
      const w = wineFromAI(r.data, r.engine); w.photos=[item.photo]; w.review = true; if(item.code) w.barcode = item.code;
      const {canvas} = await AI.shrink(ph.blob, 64); w.hash = AI.dhash(canvas);
      recall(w);
      await DB.put('wines', w); W.set(w.id, w);
      await DB.del('queue', item.id); Q = Q.filter(x=>x.id!==item.id); ok++;
    }catch(e){ if(e.code==='network' || e.code==='quota') break; }
  }
  qRunning = false;
  if(ok){ toast(`${ok} vin${ok>1?'s':''} identifié${ok>1?'s':''}, à vérifier dans Scanner`); render(); }
}

/* ---------- code-barres ---------- */
async function scanCode(file){
  if(S.scan.busy) return;
  S.scan.photo = URL.createObjectURL(file);
  busy(['Lecture du code-barres','Recherche dans tes vins','Recherche dans Open Food Facts']);
  let code = null;
  try{ code = await AI.readBarcode(file); }catch(e){}
  if(!code){ idle(); render(); return sheetCode(); }
  await lookupCode(code);
}
function sheetCode(){
  openSheet(`<h2>Code-barres illisible</h2><div class="pad"><p class="prose">Rapproche-toi, évite le flou et les reflets. Tu peux aussi taper les chiffres sous le code.</p>
    <form id="codeform" autocomplete="off"><label class="fl" for="code-in">Chiffres du code-barres</label><input class="inp" id="code-in" inputmode="numeric" pattern="[0-9]*" placeholder="Ex. 3760000000000"><div class="stack" style="padding:14px 0 0"><button class="btn" type="submit">Rechercher</button><button class="btn alt" type="button" data-act="closesheet">Reprendre une photo</button></div></form></div>`);
}
async function lookupCode(code){
  busy(['Lecture du code-barres','Recherche dans tes vins','Recherche dans Open Food Facts']);
  stepTo(1); await sleep(200);
  const mine = [...W.values()].find(w=>w.barcode===code);
  if(mine){ idle(); S.stack=[]; push({t:'wine', id:mine.id}); toast('Retrouvé dans tes vins'); return; }
  stepTo(2);
  let p = null;
  try{ p = await AI.openFoodFacts(code); }
  catch(e){
    idle(); render();
    return openSheet(`<h2>Open Food Facts injoignable</h2><div class="pad"><p class="prose">${IN_CLAUDE?'L’aperçu Claude bloque les appels vers d’autres sites. Sur l’iPhone, la recherche par code-barres fonctionnera.':esc(e.message)}</p><p class="prose">Le code <b>${esc(code)}</b> est gardé : il sera attaché au vin de ta prochaine photo d’étiquette.</p></div>
      <div class="stack"><button class="btn" data-act="codetolabel" data-v="${esc(code)}">Photographier l’étiquette</button><button class="btn alt" data-act="manualcode" data-v="${esc(code)}">Saisir à la main</button></div>`);
  }
  if(!p){
    idle(); render();
    return openSheet(`<h2>Code inconnu</h2><div class="pad"><p class="prose">Le code <b>${esc(code)}</b> n’est pas dans Open Food Facts, qui couvre surtout les vins de grande distribution. Photographie plutôt l’étiquette : le code sera gardé sur la fiche.</p></div>
      <div class="stack"><button class="btn" data-act="codetolabel" data-v="${esc(code)}">Photographier l’étiquette</button><button class="btn alt" data-act="manualcode" data-v="${esc(code)}">Saisir à la main</button></div>`);
  }
  const w = wineFromAI({kind:p.kind, color:p.color||'rouge', producer:p.producer, name:p.name, vintage:p.vintage, abv:p.abv, volume_cl:p.volume_cl, category:p.category, country:'', confidence:{producer:.8, name:.8, vintage:p.vintage?.9:0, abv:.9, color:p.color?.8:.3}, on_label:[]}, 'off');
  IDF.forEach(f=>{ if(!empty(w[f])) w.src[f]='off'; });
  w.barcode = code;
  /* l'IA complète la fiche (arômes, garde, accords...) si elle est disponible */
  if(S.engine && navigator.onLine){
    S.scan.steps.push('Compléter la fiche avec l’IA'); stepTo(3);
    try{ const r = await AI.complete(aiCfg(), {producteur:w.producer, nom:w.name, millesime:w.vintage, degre:w.abv, origine:p.origins, categorie:p.category||w.color}); bumpScans(); if(r.data && r.data.found!==false) mergeInto(w, wineFromAI(r.data, r.engine)); }catch(e){}
  }
  const match = recall(w);
  S.draft = {w, photos:[], matchId: match?match.id:null, via:'off'};
  idle(); showScanRes();
}

/* ---------- résultat du scan ---------- */
const FLABEL = {producer:'Domaine', name:'Cuvée', vintage:'Millésime', appellation:'Appellation', region:'Région', country:'Pays', grapes:'Cépages', abv:'Degré', color:'Type', age:'Âge', cask:'Fût', category:'Catégorie'};
const flabel = (w,f) => w.kind==='spirit' ? ({producer:'Distillerie', name:'Expression', vintage:'Distillé en', category:'Catégorie'}[f] || FLABEL[f]) : FLABEL[f];
const fval = (w,f) => f==='grapes' ? grapesTxt(w) : f==='abv' ? (w.abv?String(w.abv).replace('.',',')+' %':'') : f==='color' ? typeName(w) : f==='category' ? cap(str(w[f])) : f==='age' && w.kind==='spirit' && !w.age ? 'Sans mention d’âge' : str(w[f]);
function vScanRes(){
  const D = S.draft; if(!D) return hdr('Aucun scan en cours');
  const w = D.w, unc = needsCheck(w), match = D.matchId && W.get(D.matchId);
  const via = D.via==='off' ? 'Trouvé dans Open Food Facts' : D.via==='claude' ? `Lu par Claude${D.secs?' en '+String(D.secs).replace('.',',')+' s':''}` : `Lu par Gemini${D.secs?' en '+String(D.secs).replace('.',',')+' s':''}`;
  const cAvg = Math.round(100*IDF.filter(f=>!empty(w[f])).reduce((s,f,i,a)=>s+(w.src[f]==='jean'?1:(w.conf[f]||0))/a.length,0));
  let h = `<div class="hdr"><button class="ib" data-act="back" aria-label="Retour">${I.back}</button><div class="ttl"><small>${esc(via)}</small><b>Résultat</b></div><span class="pill ${cAvg>=85?'ok':'warn'}">${cAvg} %</span></div>`;
  h += `<div class="hero"><div class="bottle">${big(w)}</div><div><div class="meta"><span class="dot" style="background:${wc(w)}"></span>${esc(typeName(w))}${w.kind==='spirit'?(w.region?' · '+esc(w.region):''):(w.appellation?' · '+esc(w.appellation):'')}</div><h1>${esc(title(w))}</h1><div class="sub">${esc([w.name&&w.producer?w.name:'', w.vintage].filter(Boolean).join(' · '))}</div></div></div>`;
  h += verdictCard(w, false);
  if(!match) h += `<button class="banner info" data-act="guessdraft"><span style="color:#7FA7D9">${I.spark}</span><span class="t"><b>Défi : devine ce vin</b><span>Cépage, style, arômes, garde, prix : réponds avant de lire la suite</span></span><span class="chev">${I.chev}</span></button>`;
  if(match) h += `<button class="banner info" data-act="wine" data-id="${esc(match.id)}"><span style="color:#7FA7D9">${I.check}</span><span class="t"><b>Déjà dans tes vins</b><span>${esc(label(match))} · ${tastingsOf(match.id).length} dégustation${tastingsOf(match.id).length>1?'s':''}</span></span><span class="chev">${I.chev}</span></button>`;
  if(unc.length) h += `<div class="banner amb"><span style="color:var(--warn)">${I.pen}</span><span class="t"><b>${unc.length} champ${unc.length>1?'s':''} à vérifier</b><span>Touche un champ pour le valider ou le corriger. Ta correction servira aux prochains scans.</span></span></div>`;
  const fields = w.kind==='spirit' ? ['producer','name','category','age','cask','region','country','abv'].concat(w.vintage?['vintage']:[]) : ['producer','name','vintage','appellation','region','country','grapes','abv','color'];
  const F = f => { const u = unc.includes(f), v = fval(w,f);
    return `<button class="field ${u?'unc':''}" style="width:100%" data-act="fedit" data-k="${f}"><span>${flabel(w,f)}${w.src[f]?` <span class="pill" style="font-size:10px;padding:2px 6px">${SRC[w.src[f]]}</span>`:''}</span><b>${v?esc(v):'<span style="color:var(--dim)">à compléter</span>'}${u?' · à vérifier':''}</b></button>`; };
  h += `<div class="card" style="padding:2px 14px">${fields.map(F).join('')}${w.barcode?`<div class="field"><span>Code-barres</span><b>${esc(w.barcode)}</b></div>`:''}</div>`;
  if(arr(w.grapes).some(g=>+g.p>0)) h += grapesBlock(w, false);
  const est = [['Arômes',arr(w.aromas).join(', ')],['Style',w.style],['Service',[w.temp,w.kind==='spirit'?w.water:(w.decant&&w.decant!=='Non'?'carafe '+w.decant:''),w.glass?'verre '+w.glass:''].filter(Boolean).join(' · ')],['Garde',w.drinkFrom&&w.drinkTo?`entre ${w.drinkFrom} et ${w.drinkTo}`:''],['Prix',w.priceMin?`environ ${w.priceMin} à ${w.priceMax||w.priceMin} €`:''],['Accords',arr(w.pairings).map(p=>p.dish).join(', ')]].filter(r=>r[1]);
  if(est.length) h += `<div class="lbl">Complété par l’IA · estimations</div><div class="card" style="margin-top:4px;padding:2px 14px">${est.map(([k,v])=>`<div class="field"><span>${k}</span><b style="font-weight:500">${esc(v)}</b></div>`).join('')}</div>`;
  h += `<div class="stack"><button class="btn" data-act="dtaste">Je le déguste</button><button class="btn alt" data-act="denvie">Je veux le goûter</button><button class="btn alt" data-act="dsave">Ajouter à mes bouteilles</button></div>`;
  h += `<div class="btns"><label class="btn alt sm" style="position:relative;overflow:hidden">+ Contre-étiquette<input type="file" accept="image/*" capture="environment" data-in="backlabel" style="position:absolute;inset:0;opacity:0"></label><button class="btn alt sm" data-act="dcancel">Abandonner</button></div>`;
  h += `<p class="note">Les champs « étiquette » sont lus sur la photo ; les champs « IA » sont déduits. Rien n’est enregistré tant que tu n’as pas choisi une action.</p>`;
  return h;
}
async function saveDraft(){
  const D = S.draft, w = D.w;
  if(D.matchId && W.get(D.matchId)){ const m = W.get(D.matchId); S.draft=null; return m; }
  for(const p of D.photos) await DB.put('photos', {id:p.id, blob:p.blob, w:p.w, h:p.h, date:Date.now()});
  w.updated = Date.now();
  await DB.put('wines', w); W.set(w.id, w);
  S.draft = null; idle();
  return w;
}
async function backLabel(file){
  const D = S.draft; if(!D) return;
  let shot; try{ shot = await AI.shrink(file, 1024, .82); }catch(e){ toast('Photo illisible'); return; }
  const pid = 'p'+uid(); PH.set(pid, URL.createObjectURL(shot.blob));
  D.photos.push({id:pid, blob:shot.blob, w:shot.w, h:shot.h}); D.w.photos.push(pid);
  if(!S.engine){ render(); toast('Photo ajoutée'); return; }
  const known = {}; IDF.forEach(f=>{ if(D.w.src[f]==='jean') known[f]=D.w[f]; });
  toast('Lecture de la contre-étiquette…');
  try{
    const imgs = D.photos.slice(0,1).map(p=>p.blob).concat([shot.blob]);
    const r = await AI.readLabel(aiCfg(), imgs, Object.keys(known).length?known:null); bumpScans();
    if(r.data && r.data.found!==false){ mergeInto(D.w, wineFromAI(r.data, r.engine)); toast('Fiche complétée avec la contre-étiquette'); }
  }catch(e){ toast(e.message || 'Lecture impossible'); }
  render();
}

/* ---------- édition d'un champ (résultat de scan) ---------- */
function fieldSheet(f){
  const w = S.draft.w, v = fval(w,f);
  let input;
  if(f==='color') input = `<div class="chips" style="margin-top:8px">${TYPES.map((t,i)=>`<button class="chip sm ${(w.kind===t[1] && (t[1]==='vin'?w.color===t[2]:(w.category||'autre')===t[3]))?'on':''}" data-act="ftype" data-v="${i}">${t[0]}</button>`).join('')}</div>`;
  else input = `<input class="inp" id="f-val" value="${esc(f==='abv'?(w.abv||''):f==='grapes'?grapesTxt(w):v)}" ${f==='vintage'||f==='abv'?'inputmode="decimal"':''} ${f==='appellation'?'list="dl-app"':f==='grapes'?'list="dl-cep"':''} autocomplete="off" placeholder="${f==='grapes'?'Ex. Syrah 80 %, Grenache 20 %':''}">${f==='appellation'?dlApps():f==='grapes'?dlGrapes():''}`;
  openSheet(`<h2>${flabel(w,f)}</h2><form class="pad" id="fform" data-k="${f}" autocomplete="off"><label class="fl" for="f-val">${w.src[f]==='etiquette'?'Lu sur l’étiquette':w.src[f]==='jean'?'Ta saisie':'Proposé par l’IA'}${w.conf[f]!=null&&w.src[f]!=='jean'?` · confiance ${Math.round(w.conf[f]*100)} %`:''}</label>${input}
    <div class="stack" style="padding:16px 0 0">${f==='color'?'':`<button class="btn" type="submit">${v?'Valider':'Enregistrer'}</button>`}<button class="btn alt" type="button" data-act="closesheet">Annuler</button></div></form>`);
  setTimeout(()=>{ const i=$('#f-val'); if(i){ i.focus(); } },80);
}
const dlApps = () => `<datalist id="dl-app">${APPS.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>`;
const dlGrapes = () => `<datalist id="dl-cep">${GRAPES.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>`;
function parseGrapes(s){ return String(s||'').split(/[,;/+]| et /).map(x=>x.trim()).filter(Boolean).map(x=>{ const m=x.match(/^(.*?)\s*(\d{1,3})\s*%?$/); return m ? {n:cap(m[1].trim()), p:+m[2]} : {n:cap(x), p:null}; }).filter(g=>g.n); }
const cap = s => s ? s[0].toUpperCase()+s.slice(1) : s;
function setField(w, f, raw){
  if(f==='grapes') w.grapes = parseGrapes(raw);
  else if(f==='vintage'){ const n = num(raw); w.vintage = n && n>1900 && n<=YEAR() ? Math.round(n) : null; }
  else if(f==='abv') w.abv = num(raw);
  else w[f] = str(raw);
  w.src[f]='jean'; w.conf[f]=1;
}

/* ---------- saisie manuelle et modification ---------- */
function vEdit(v){
  const w = v.id ? W.get(v.id) : (v.prefill || {});
  const isNew = !v.id;
  const tIdx = TYPES.findIndex(t=> w.kind===t[1] && (t[1]==='vin' ? w.color===t[2] : (w.category||'autre')===t[3]));
  S.edit = {type: tIdx>=0 ? tIdx : 0};
  const sp = TYPES[S.edit.type][1]==='spirit';
  let h = hdr(isNew?'Saisie manuelle':'Modifier la fiche',{small:isNew?'Remplis ce que tu sais, le reste est facultatif':esc(label(w))});
  h += `<form class="pad" id="editform" autocomplete="off" data-id="${esc(v.id||'')}">
   <label class="fl">Type</label><div class="chips" id="typechips">${TYPES.map((t,i)=>`<button type="button" class="chip sm ${i===S.edit.type?'on':''}" data-act="etype" data-v="${i}">${t[0]}</button>`).join('')}</div>
   <label class="fl" for="e-producer">Domaine, château ou distillerie</label><input class="inp" id="e-producer" value="${esc(w.producer||'')}" placeholder="Ex. Domaine des Tilleuls">
   <label class="fl" for="e-name">${sp?'Expression':'Cuvée'}</label><input class="inp" id="e-name" value="${esc(w.name||'')}" placeholder="Facultatif">
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="fl" for="e-vintage">${sp?'Distillé en':'Millésime'}</label><input class="inp" id="e-vintage" inputmode="numeric" value="${esc(w.vintage||'')}" placeholder="${YEAR()-4}"></div><div><label class="fl" for="e-abv">Degré (%)</label><input class="inp" id="e-abv" inputmode="decimal" value="${esc(w.abv||'')}" placeholder="13,5"></div></div>
   <div class="onlyvin" ${sp?'hidden':''}><label class="fl" for="e-appellation">Appellation</label><input class="inp" id="e-appellation" list="dl-app" value="${esc(w.appellation||'')}" placeholder="Commence à taper…">${dlApps()}
   <label class="fl" for="e-grapes">Cépages</label><input class="inp" id="e-grapes" list="dl-cep" value="${esc(grapesTxt(w))}" placeholder="Ex. Syrah 80 %, Grenache 20 %">${dlGrapes()}</div>
   <div class="onlysp" ${sp?'':'hidden'}><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="fl" for="e-age">Âge ou mention</label><input class="inp" id="e-age" value="${esc(w.age||'')}" placeholder="12 ans, XO…"></div><div><label class="fl" for="e-cask">Fût</label><input class="inp" id="e-cask" value="${esc(w.cask||'')}" placeholder="Sherry, bourbon…"></div></div></div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="fl" for="e-region">Région</label><input class="inp" id="e-region" value="${esc(w.region||'')}" placeholder="Ex. Vallée du Rhône"></div><div><label class="fl" for="e-country">Pays</label><input class="inp" id="e-country" value="${esc(w.country||'')}" placeholder="France"></div></div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="fl" for="e-paid">Prix payé (€)</label><input class="inp" id="e-paid" inputmode="decimal" value="${esc(w.paid||'')}" placeholder="Facultatif"></div><div><label class="fl" for="e-barcode">Code-barres</label><input class="inp" id="e-barcode" inputmode="numeric" value="${esc(w.barcode||'')}" placeholder="Facultatif"></div></div>
   ${isNew?'':`<label class="fl" for="e-dfrom">À boire entre</label><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><input class="inp" id="e-dfrom" inputmode="numeric" value="${esc(w.drinkFrom||'')}" placeholder="${YEAR()}"><input class="inp" id="e-dto" inputmode="numeric" value="${esc(w.drinkTo||'')}" placeholder="${YEAR()+5}"></div>`}
   <div class="btns" style="padding:20px 0 0"><button class="btn" type="submit">${isNew?'Enregistrer le vin':'Enregistrer les modifications'}</button></div></form>`;
  return h;
}
async function submitEdit(form){
  const id = form.dataset.id, val = k => { const e = form.querySelector('#e-'+k); return e ? e.value.trim() : ''; };
  const isNew = !id;
  const w = isNew ? {id:'w'+uid(), photos:[], src:{}, conf:{}, aromas:[], prof:{}, pairings:[], engine:'manuel', created:Date.now(), review:false} : W.get(id);
  const t = TYPES[S.edit.type];
  const before = JSON.stringify(w);
  const set = (f, v) => { const old = JSON.stringify(w[f]==null?'':w[f]); w[f] = v; if(JSON.stringify(v==null?'':v)!==old || isNew) { w.src[f]='jean'; w.conf[f]=1; } };
  set('producer', val('producer')); set('name', val('name'));
  const vy = num(val('vintage')); set('vintage', vy && vy>1900 && vy<=YEAR() ? Math.round(vy) : null);
  set('abv', num(val('abv')));
  if(w.kind!==t[1] || (t[1]==='vin' ? w.color!==t[2] : w.category!==t[3])){ w.kind=t[1]; w.color=t[2]; w.category=t[3]||''; w.src.color='jean'; w.conf.color=1; }
  if(t[1]==='vin'){ set('appellation', val('appellation')); const g = parseGrapes(val('grapes')); if(grapesTxt({grapes:g})!==grapesTxt(w)) set('grapes', g); }
  else { set('age', val('age')); set('cask', val('cask')); }
  set('region', val('region')); set('country', val('country'));
  w.paid = num(val('paid')); w.barcode = val('barcode') || null;
  if(!isNew){ const a=num(val('dfrom')), b=num(val('dto')); w.drinkFrom = a?Math.round(a):null; w.drinkTo = b?Math.round(b):null; }
  if(!w.producer && !w.name){ toast('Indique au moins le domaine ou la cuvée'); return; }
  w.review = false; w.updated = Date.now();
  await DB.put('wines', w); W.set(w.id, w);
  S.stack.pop(); if(isNew) S.stack.push({t:'wine', id:w.id});
  render(true); toast(isNew ? 'Vin enregistré' : (before===JSON.stringify(w) ? 'Fiche validée' : 'Fiche modifiée'));
}

/* ================= RÉGLAGES ================= */
function vSettings(){
  const sc = S.set.scans.d===today() ? S.set.scans.n : 0;
  let h = hdr('Réglages');
  h += `<div class="lbl">Lecture des étiquettes</div><div class="card">`;
  if(IN_CLAUDE) h += `<p class="prose" style="margin-top:0;font-size:14px">Dans cet aperçu, Claude lit les étiquettes (Gemini y est bloqué). Ta clé Gemini servira sur l’iPhone.</p>`;
  h += `<label class="fl" for="set-key" style="margin-top:0">Clé Gemini · reste sur cet appareil</label><input class="inp" id="set-key" type="password" value="${esc(S.set.key)}" placeholder="Colle ta clé ici" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div class="btns" style="padding:10px 0 0"><button class="btn sm" data-act="savekey">Enregistrer et tester</button><button class="btn alt sm" data-act="keyhelp">Obtenir une clé</button></div>
    <p class="note" style="padding:8px 0 0" id="keystatus">${S.set.models?`Modèles trouvés : ${esc(S.set.models.fast[0])} (rapide), ${esc(S.set.models.precise[0])} (précis)`:S.set.key?'Clé enregistrée, pas encore testée.':'Aucune clé enregistrée.'}</p>
    <label class="fl">Modèle de lecture</label><div class="opt"><button class="${S.set.pref==='fast'?'on':''}" data-act="pref" data-v="fast">Rapide (Flash-Lite)</button><button class="${S.set.pref==='precise'?'on':''}" data-act="pref" data-v="precise">Plus précis (Flash)</button></div>
    <div class="field" style="margin-top:8px"><span>Scans aujourd’hui</span><b>${sc}</b></div></div>`;
  h += `<div class="lbl">Dégustation</div><div class="card"><label class="fl" style="margin-top:0">Échelle de note</label><div class="opt"><button class="${S.set.scale==='100'?'on':''}" data-act="scale" data-v="100">Sur 100</button><button class="${S.set.scale==='5'?'on':''}" data-act="scale" data-v="5">Sur 5 (étoiles)</button></div>
    <label class="fl">Personnes</label><div class="chips">${S.set.people.map(p=>`<button class="chip sm" data-act="delperson" data-v="${esc(p)}">${esc(p)} ✕</button>`).join('')||'<span class="note" style="padding:0">Aucune pour l’instant</span>'}</div>
    <form id="personform" style="display:flex;gap:8px;margin-top:10px" autocomplete="off"><input class="inp" id="person-in" placeholder="Prénom"><button class="btn sm" type="submit">Ajouter</button></form></div>`;
  h += `<div class="lbl">Sauvegarde</div><div class="card"><div class="field" style="padding-top:0"><span>Dernière sauvegarde</span><b>${S.set.lastBackup?fdl(S.set.lastBackup):'jamais'}</b></div>
    <div class="field"><span>Contenu</span><b>${W.size} vin${W.size>1?'s':''} · ${T.length} dégustation${T.length>1?'s':''}</b></div>
    <div class="field"><span>Stockage</span><b>${DB.persistent?'sur cet appareil':'indisponible ici'}</b></div></div>
    <div class="stack"><button class="btn alt" data-act="backup">Sauvegarder dans iCloud Drive</button><button class="btn alt" data-act="csv">Exporter le journal en tableur (CSV)</button>
    <label class="btn alt" style="position:relative;overflow:hidden">Importer une sauvegarde<input type="file" accept=".json,application/json" data-in="import" style="position:absolute;inset:0;opacity:0"></label>
    <button class="btn alt" data-act="wipe" style="color:var(--rouge)">Effacer toutes les données</button></div>`;
  h += `<p class="note">Caudalie ${VERSION} · phase 4 (scanner, journal, carte, apprendre, accords). Seule la photo d’étiquette est envoyée à l’IA ; tout le reste reste sur cet appareil.</p>`;
  return h;
}
function vKeyHelp(){
  let h = hdr('Ta clé Gemini',{small:'Gratuite, 3 minutes, une seule fois'});
  const steps = [
    ['Ouvre Google AI Studio', `Sur ton iPhone, ouvre <a class="lnk" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> dans Safari et connecte-toi avec ton compte Google (Gmail).`],
    ['Accepte les conditions', 'À la première visite, Google demande d’accepter ses conditions d’utilisation. Coche et continue.'],
    ['Crée la clé', 'Touche « Create API key » (Créer une clé API). Si Google demande un projet, accepte celui qu’il propose. Aucune carte bancaire n’est demandée : n’active pas la facturation, l’offre gratuite suffit.'],
    ['Copie la clé', 'Une longue suite de lettres et de chiffres s’affiche. Touche l’icône de copie à côté.'],
    ['Colle-la dans Caudalie', 'Reviens ici, ouvre Réglages, colle la clé dans « Clé Gemini », puis touche « Enregistrer et tester ».']
  ];
  h += `<div class="pad">${steps.map((s,i)=>`<div class="row" style="align-items:flex-start"><span class="th" style="height:40px;font:700 18px var(--hd)">${i+1}</span><span class="m"><b style="white-space:normal">${s[0]}</b><em>${s[1]}</em></span></div>`).join('')}</div>`;
  h += `<div class="card"><h3>Bon à savoir</h3><p class="prose" style="font-size:14px">La clé reste sur ton iPhone, elle n’est jamais publiée. En offre gratuite, Google peut utiliser les photos envoyées pour améliorer ses services (tu l’as accepté pour les étiquettes). Le nombre de scans gratuits par jour est limité mais largement suffisant pour un usage perso.</p></div>`;
  h += `<div class="stack"><button class="btn" data-act="settings">Aller aux réglages</button></div>`;
  return h;
}
function openKeySheet(msg){
  openSheet(`<h2>Clé Gemini nécessaire</h2><div class="pad"><p class="prose">${esc(msg||'Pour lire une étiquette, Caudalie utilise Gemini de Google avec ta propre clé gratuite.')}</p></div>
    <div class="stack"><button class="btn" data-act="keyhelpsheet">Comment obtenir ma clé</button><button class="btn alt" data-act="manualsheet">Saisir le vin à la main</button></div>`);
}
async function saveKey(){
  const k = ($('#set-key').value||'').trim();
  S.set.key = k; S.set.models = null; await saveSet(); await refreshEngine();
  const st = $('#keystatus');
  if(!k){ if(st) st.textContent='Clé effacée.'; return; }
  if(st) st.textContent = 'Test en cours…';
  try{
    S.set.models = await AI.discoverModels(k); await saveSet();
    toast('Clé valide');
    if(top() && top().t==='settings') render();
    runQueue();
  }catch(e){
    if(st) st.textContent = e.code==='network' ? (IN_CLAUDE?'Clé enregistrée. Le test se fera sur l’iPhone : l’aperçu Claude bloque l’accès à Gemini.':'Clé enregistrée, mais pas de réseau pour la tester.') : e.message;
  }
}

/* ================= SAUVEGARDE ================= */
async function saveFile(name, blob, mime){
  if(IN_CLAUDE){
    try{ const dl = await window.claude.use('downloads'); if(dl){ await dl.save({filename:name, data:blob}); return true; } }catch(e){}
    toast('Téléchargement indisponible dans l’aperçu'); return false;
  }
  const file = new File([blob], name, {type:mime});
  if(navigator.canShare && navigator.canShare({files:[file]})){
    try{ await navigator.share({files:[file], title:name}); return true; }catch(e){ if(e && e.name==='AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 4000); return true;
}
const blobToB64 = b => new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(b); });
function b64ToBlob(d){ const [h,b]=d.split(','); const mime=(h.match(/data:(.*?);/)||[])[1]||'image/jpeg'; const bin=atob(b); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return new Blob([u],{type:mime}); }
async function backup(){
  toast('Préparation de la sauvegarde…');
  const photos = [];
  for(const p of await DB.all('photos')) photos.push({id:p.id, w:p.w, h:p.h, date:p.date, data: await blobToB64(p.blob)});
  const set = Object.assign({}, S.set, {key:''});
  const data = {app:'caudalie', format:1, version:VERSION, date:new Date().toISOString(), wines:[...W.values()], tastings:T, envies:E, queue:Q, settings:set, photos};
  const d = today();
  const ok = await saveFile(`caudalie-sauvegarde-${d}.json`, new Blob([JSON.stringify(data)],{type:'application/json'}), 'application/json');
  if(ok){ S.set.lastBackup = Date.now(); await saveSet(); render(); toast('Sauvegarde enregistrée'); }
}
async function exportCSV(){
  const q = v => `"${String(v==null?'':v).replace(/"/g,'""')}"`;
  const head = ['Date','Domaine','Cuvée','Millésime','Type','Appellation','Région','Pays','Cépages','Degré','Note /100','Mode','Commentaire','Arômes perçus','Bouche','Dégusté','Avec','Occasion','Plat','Accord','Lieu','Prix payé'];
  const rows = T.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(t=>{ const w=W.get(t.wine)||{}; return [t.date,w.producer,w.name,w.vintage,typeName(w),w.appellation,w.region,w.country,grapesTxt(w),w.abv,t.score,t.mode,t.note,arr(t.nez&&t.nez.ar).join(', '),t.bouche?((PROFILES[t.profile]||{mouth:MOUTH}).mouth.filter(m=>t.bouche[m[0]]).map(m=>m[1]+' : '+m[2][t.bouche[m[0]]-1]).join(' ; ')):'',t.served||'',arr(t.with).join(', '),t.occasion,t.dish,t.accord,t.place,w.paid].map(q).join(';'); });
  const csv = '\ufeff' + head.map(q).join(';') + '\n' + rows.join('\n');
  await saveFile(`caudalie-journal-${today()}.csv`, new Blob([csv],{type:'text/csv'}), 'text/csv');
}
async function importFile(file){
  let data; try{ data = JSON.parse(await file.text()); }catch(e){ toast('Fichier illisible'); return; }
  if(!data || data.app!=='caudalie'){ toast('Ce fichier n’est pas une sauvegarde Caudalie'); return; }
  for(const p of arr(data.photos)) if(p.id && p.data) await DB.put('photos', {id:p.id, blob:b64ToBlob(p.data), w:p.w, h:p.h, date:p.date});
  for(const w of arr(data.wines)) if(w.id) await DB.put('wines', w);
  for(const t of arr(data.tastings)) if(t.id) await DB.put('tastings', t);
  for(const e of arr(data.envies)) if(e.id) await DB.put('envies', e);
  for(const x of arr(data.queue)) if(x.id) await DB.put('queue', x);
  if(data.settings){ const k = S.set.key; S.set = Object.assign(S.set, data.settings, {key:k}); await saveSet(); }
  await loadAll(); render(true);
  toast(`Importé : ${arr(data.wines).length} vins, ${arr(data.tastings).length} dégustations`);
}

/* ================= CARTE ================= */
const LEVELS_MAP = ['monde','pays','région','sous-région','appellation','lieu'];
const MKINDS = [['tout','Tout'],['vin','Vins'],['whisky','Whisky'],['rhum','Rhum'],['brandy','Cognac et eaux-de-vie'],['gin','Gin'],['spirit','Autres spiritueux']];
const mcat = w => w.kind==='vin' ? 'vin' : profileKey(w);
let PL = {};
/* rattache chaque vin au référentiel des lieux et alimente la carte */
function places(){
  PL = PLACES.placeAll([...W.values()]);
  MAP.setData({
    wines: [...W.values()].map(w=>({id:w.id, kind:w.kind, cat:mcat(w), color:w.color, node:PL[w.id]||null})),
    tastings: T.map(t=>({wine:t.wine, score:t.score}))
  });
}
const PG = id => PLACES.G[id];
const lvlName = n => n.lvl==='monde' ? 'Monde' : cap(n.lvl);
function vCarte(){
  places();
  if(S.map.id && !PG(S.map.id)) { S.map.id='world'; S.map.sel=null; S.map.cam=null; }
  if(!S.map.cam){ S.map.cam = MAP.fit(S.map.id); S.map.id = MAP.where(S.map.cam); }
  if(S.map.sel && !PG(S.map.sel)) S.map.sel=null;
  let h = hdr('Carte',{right:`<div class="tg"><button class="${S.cseg==='carte'?'on':''}" data-act="cseg" data-v="carte">Carte</button><button class="${S.cseg==='profil'?'on':''}" data-act="cseg" data-v="profil">Mon profil</button></div>`});
  return h + (S.cseg==='carte' ? mapView() : profileView());
}
function mapView(){
  const M=S.map, node=PG(M.id);
  const cats = new Set([...W.values()].map(mcat));
  const kinds = MKINDS.filter(([k])=>k==='tout' || cats.has(k));
  if(!kinds.some(([k])=>k===M.kind)) M.kind='tout';
  let h = kinds.length>2 ? `<div class="chips scroll pad" style="margin-top:12px">${kinds.map(([k,l])=>`<button class="chip ${M.kind===k?'on':''}" data-act="mkind" data-v="${k}">${l}</button>`).join('')}</div>` : '';
  const path = MAP.anc(M.id);
  h += `<div class="pad" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px"><div class="crumbs">${path.map((id,i)=>`${i?'<span>›</span>':''}<button data-act="mapgo" data-id="${esc(id)}">${esc(PG(id).name)}</button>`).join('')}</div>
    <div class="tg"><button class="${M.mode==='goutes'?'on':''}" data-act="mmode" data-v="goutes">Goûtés</button><button class="${M.mode==='tous'?'on':''}" data-act="mmode" data-v="tous">Tous mes vins</button></div></div>`;
  const li = Math.max(0, LEVELS_MAP.indexOf(node.lvl==='distillerie'?'lieu':node.lvl));
  M.style = S.set.mapStyle || 'atlas';
  if(M.style==='detail' && !window.GEOD) loadDetail(); M.only = !!S.set.mapOnly;
  h += `<div class="mapbox" id="mapbox"${M.style==='grave'?' style="background:#17150F"':''}>${MAP.render(M.cam, M, M.sel)}
    <div class="zl"><button data-act="mapin" aria-label="Zoomer">+</button><button data-act="mapup" aria-label="Dézoomer">−</button></div>
    ${M.id==='world'?'<div class="hint">Glisse, pince, ou touche un point</div>':''}
    <div class="lvl">${LEVELS_MAP.map((l,i)=>`<i class="${i<=li?'on':''}"></i>`).join('')}<span style="margin-left:4px">${lvlName(node)}</span></div></div>
    <div class="chips scroll pad" style="margin-top:10px"><button class="chip sm ${M.only?'on':''}" data-act="monly">${M.only?'✓ ':''}Seulement mes points</button>${[['atlas','Atlas'],['detail','Détaillée'],['grave','Gravure'],['aquarelle','Aquarelle'],['points','Points']].map(([k,l])=>`<button class="chip sm ${M.style===k?'on':''}" data-act="mstyle" data-v="${k}">${l}</button>`).join('')}</div>`;
  const unplaced = [...W.values()].filter(w=>!PL[w.id] && (M.mode==='tous' || tastingsOf(w.id).length));
  if(M.id==='world' && unplaced.length) h += `<button class="banner amb" data-act="unplaced"><span style="color:var(--warn)">${I.pin}</span><span class="t"><b>${unplaced.length} vin${unplaced.length>1?'s':''} pas encore sur la carte</b><span>Origine inconnue ou trop vague. Touche pour les localiser.</span></span><span class="chev">${I.chev}</span></button>`;
  if(!T.length) h += `<div class="card"><h3>Ta carte se remplira avec tes dégustations</h3><p class="prose" style="font-size:14px">Chaque vin noté s’allume à sa place : pays, région, appellation, et même lieu-dit ou distillerie quand l’étiquette le dit.</p>${IN_CLAUDE?`<div class="stack" style="padding:6px 0 0"><button class="btn" data-act="demo">Essayer avec des vins d’exemple</button></div>`:''}</div>`;
  const focus = M.sel ? PG(M.sel) : node;
  const st = MAP.stats(focus.id, M);
  h += `<div class="sec"><div class="sh"><span>${esc(focus.name)} <span class="pill" style="vertical-align:3px">${focus.lvl==='monde'?'monde':esc(focus.lvl)}</span></span></div></div>`;
  h += `<div class="tiles"><div class="tile"><b>${st.n}</b><span>${M.mode==='tous'?'vins':'dégustations'}</span></div><div class="tile"><b>${st.avg!=null?fmtScore(st.avg):'—'}</b><span>note moyenne</span></div><div class="tile"><b>${st.wines.length}</b><span>vins différents</span></div></div>`;
  if(focus.info) h += `<div class="card"><div class="kv" style="margin-top:0"><span>Cépages</span><span>${esc(focus.info.cep)}</span><span>Sols</span><span>${esc(focus.info.sol)}</span><span>Style</span><span>${esc(focus.info.style)}</span></div></div>`;
  const kids = focus.children.map(c=>({n:PG(c), s:MAP.stats(c,M)})).filter(x=>x.s.n>0).sort((a,b)=>b.s.n-a.s.n);
  if(kids.length) h += `<div class="lbl">${focus.id===M.id?'Zoomer sur':'Dans '+esc(focus.name)}</div><div class="chips scroll pad">${kids.map(k=>`<button class="chip" data-act="${k.n.children.length?'zoomchip':'pick'}" data-id="${esc(k.n.id)}">${esc(k.n.name)} · ${k.s.n}</button>`).join('')}</div>`;
  h += `<div class="lbl">${M.mode==='tous'?'Tes vins ici':'Tes dégustations ici'}</div><div class="pad">`;
  h += st.wines.length ? st.wines.slice().sort((a,b)=>tastingsOf(b.id).length-tastingsOf(a.id).length).map(x=>{ const w=W.get(x.id), ts=tastingsOf(w.id), n=PG(x.node);
      const where = n && n.id!==focus.id ? n.name : (w.appellation||w.region||'');
      return wineRow(w, ts.length?`<span class="score">${fmtScore(avg(ts.map(t=>t.score)))}</span>`:'', [where, ts.length>1?ts.length+' fois':''].filter(Boolean).join(' · ')); }).join('')
    : `<div class="empty">Rien ${M.mode==='tous'?'':'de goûté '}ici${M.kind!=='tout'?' avec ce filtre':''}.${focus.lvl!=='lieu'&&focus.lvl!=='distillerie'?' Les points creux montrent ce qui reste à découvrir.':''}</div>`;
  return h + '</div>';
}
/* la géographie détaillée (600 Ko) n'est chargée que si on choisit ce style */
let detailLoading = false;
function loadDetail(){ if(detailLoading) return; detailLoading = true; const sc=document.createElement('script'); sc.src='js/geo-detail.js'; sc.onload=()=>{ if(S.tab==='carte') render(); }; sc.onerror=()=>{ detailLoading=false; toast('Carte détaillée indisponible hors ligne'); }; document.head.appendChild(sc); }
/* ---------- déplacements de la caméra ---------- */
let flying = 0;
function mapSvg(){ const box=$('#mapbox'), old=$('#mapsvg'); if(!box||!old) return; old.outerHTML = MAP.render(S.map.cam, S.map, S.map.sel); }
/* vol animé d'un cadrage à l'autre (zoom en échelle logarithmique) */
function flyTo(cam2, after){
  const c1 = Object.assign({}, S.map.cam), c2 = MAP.clamp(cam2), id = ++flying;
  if(!$('#mapsvg')){ S.map.cam=c2; S.map.id=MAP.where(c2); render(); return; }
  const l1=Math.log(c1.s), l2=Math.log(c2.s), T0=performance.now(), D=Math.min(900, 380+Math.abs(l2-l1)*70);
  const ease = t => t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;
  (function step(now){
    if(id!==flying) return;
    const t = Math.min(1,(now-T0)/D), e = ease(t), s = Math.exp(l1+(l2-l1)*e);
    /* le centre suit l'échelle pour un zoom naturel */
    const k = Math.abs(l2-l1)<1e-6 ? e : (1/c1.s - 1/s)/(1/c1.s - 1/c2.s);
    S.map.cam = {x:c1.x+(c2.x-c1.x)*k, y:c1.y+(c2.y-c1.y)*k, s};
    mapSvg();
    if(t<1) requestAnimationFrame(step); else { S.map.cam=c2; S.map.id=MAP.where(c2); render(); if(after) after(); }
  })(T0);
}
function zoomBy(f, vx, vy){
  const c=S.map.cam, x=vx==null?MAP.W/2:vx, y=vy==null?MAP.H/2:vy;
  const lon=c.x+(x-MAP.W/2)/c.s, my=c.y-(y-MAP.H/2)/c.s, s=c.s*f;
  flyTo({x:lon-(x-MAP.W/2)/s, y:my+(y-MAP.H/2)/s, s});
}
function mapGoNode(id){ S.map.sel=null; flyTo(MAP.fit(id)); }
function mapTo(nodeId){
  const n = PG(nodeId); if(!n) return;
  S.cseg='carte'; S.map.kind='tout';
  S.map.cam = MAP.fit(n.children.length ? n.id : (n.parent||'world'));
  if(!n.children.length) S.map.cam = MAP.clamp(Object.assign(MAP.fit(n.parent||'world'), {x:n.ll[0], y:MAP.my(n.ll[1])}));
  S.map.id = MAP.where(S.map.cam); S.map.sel = n.children.length ? null : n.id;
  S.tab='carte'; S.stack=[]; render(true);
}
/* touche sur la carte : un point ouvre son niveau, un lieu se sélectionne */
let lastTap = 0;
function mapTap(cx, cy){
  const svg=$('#mapsvg'); if(!svg) return;
  const r=svg.getBoundingClientRect(), k=MAP.W/r.width, x=(cx-r.left)*k, y=(cy-r.top)*k;
  let best=null, bd=1e9; svg.querySelectorAll('.mk').forEach(g=>{ const d=Math.hypot(+g.dataset.x-x,+g.dataset.y-y)-(g.dataset.hot==='1'?6:0); if(d<bd){ bd=d; best=g; } });
  const now=Date.now(), dbl = now-lastTap<320; lastTap = now;
  if(dbl){ zoomBy(2.2, x, y); return; }
  if(!best || bd>24) { if(S.map.sel){ S.map.sel=null; render(); } return; }
  if(best.dataset.kind==='zoom') mapGoNode(best.dataset.id);
  else { S.map.sel = S.map.sel===best.dataset.id?null:best.dataset.id; render(); }
}
function sheetUnplaced(){
  const list = [...W.values()].filter(w=>!PL[w.id]);
  openSheet(`<h2>Vins pas encore sur la carte</h2><div class="pad"><p class="prose" style="font-size:14px">Leur pays ou leur appellation manque, ou n’est pas dans le référentiel. L’IA peut retrouver l’origine et les coordonnées de chacun.</p>
    ${list.map(w=>wineRow(w,'',[w.appellation,w.region,w.country].filter(Boolean).join(' · ')||'Origine inconnue','sheetwine')).join('')}</div>
    <div class="stack">${S.engine?`<button class="btn" data-act="locateall">Localiser avec l’IA (${list.length})</button>`:`<button class="btn" data-act="keyhelpsheet">Ajouter ma clé Gemini pour localiser</button>`}<button class="btn alt" data-act="closesheet">Fermer</button></div>`);
}
/* demande à l'IA l'origine et les coordonnées des vins sans lieu (ne touche pas à ce que Jean a saisi) */
async function locateWines(list){
  let ok=0;
  for(const w of list){
    try{
      const r = await AI.complete(aiCfg(), {producteur:w.producer, nom:w.name, millesime:w.vintage, appellation:w.appellation, region:w.region, pays:w.country, type:typeName(w)});
      bumpScans();
      const d = r.data||{};
      if(d.found===false) continue;
      const n = wineFromAI(d, r.engine);
      ['appellation','region','country','subregion'].forEach(f=>{ if(!w[f] && n[f]){ w[f]=n[f]; w.src=w.src||{}; w.conf=w.conf||{}; w.src[f]='ia'; w.conf[f]=n.conf[f]!=null?n.conf[f]:.7; } });
      if(n.lat!=null && n.lon!=null){ w.lat=n.lat; w.lon=n.lon; }
      w.updated=Date.now(); await DB.put('wines', w); ok++;
    }catch(e){ toast(e.message||'Localisation impossible pour le moment'); break; }
  }
  return ok;
}

/* exemples pour essayer la carte dans l'aperçu Claude (rien n'y est conservé) */
async function loadDemo(){
  const L = [
    ['Domaine Courbis','Les Royes',2019,'Saint-Joseph','Vallée du Rhône','France','rouge',[['Syrah',100]],{corps:4,tanins:3,sucre:1,acidite:4,boise:2,fruite:4},[92,90]],
    ['Château de Beaucastel','',2017,'Châteauneuf-du-Pape','Vallée du Rhône','France','rouge',[['Mourvèdre',30],['Grenache',30]],{corps:5,tanins:4,sucre:1,acidite:3,boise:2,fruite:4},[91]],
    ['Domaine Gramenon','La Sagesse',2021,'Côtes du Rhône','Vallée du Rhône','France','rouge',[['Grenache',90]],{corps:3,tanins:2,sucre:1,acidite:3,boise:1,fruite:5},[87,85]],
    ['Domaine William Fèvre','Montée de Tonnerre',2020,'Chablis Premier Cru','Bourgogne','France','blanc',[['Chardonnay',100]],{corps:3,tanins:1,sucre:1,acidite:5,boise:2,fruite:3},[93]],
    ['Château Lynch-Bages','',2015,'Pauillac','Bordeaux','France','rouge',[['Cabernet sauvignon',70],['Merlot',30]],{corps:5,tanins:5,sucre:1,acidite:3,boise:4,fruite:3},[89]],
    ['Domaine Huet','Le Mont',2019,'Vouvray','Val de Loire','France','blanc',[['Chenin blanc',100]],{corps:3,tanins:1,sucre:3,acidite:5,boise:1,fruite:4},[94]],
    ['Vietti','Castiglione',2018,'Barolo','Piémont','Italie','rouge',[['Nebbiolo',100]],{corps:4,tanins:5,sucre:1,acidite:4,boise:2,fruite:3},[88]],
    ['Cloudy Bay','',2023,'Marlborough','','Nouvelle-Zélande','blanc',[['Sauvignon blanc',100]],{corps:2,tanins:1,sucre:1,acidite:5,boise:1,fruite:5},[86]],
    ['Lagavulin','16 ans',null,'Single malt Scotch whisky','Islay','Écosse','whisky',[],{},[90,92]],
    ['Clément','VSOP',null,'Rhum agricole AOC Martinique','Martinique','France','rhum',[],{},[85]],
  ];
  const now = Date.now(); let i = 0;
  for(const x of L){ i++;
    const sp = x[6]==='whisky' || x[6]==='rhum';
    const w = {id:'demo'+i, kind:sp?'spirit':'vin', color:sp?'spirit':x[6], category:sp?x[6]:'', producer:x[0], name:x[1], vintage:x[2], appellation:x[3], region:x[4], country:x[5],
      grapes:x[7].map(g=>({n:g[0],p:g[1]})), prof:x[8], aromas:[], pairings:[], photos:[], src:{}, conf:{}, engine:'manuel', created:now-i*864e5, updated:now, review:false};
    await DB.put('wines', w); W.set(w.id, w);
    x[9].forEach(async (sc,k)=>{ const d=new Date(now-(i*23+k*61)*864e5);
      const t = {id:'demo'+i+'_'+k, wine:w.id, date:`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`, created:+d, mode:k?'rapide':'guidé', score:sc, note:'', with:[], occasion:'', dish:'', accord:null, place:'', photos:[],
        nez:k?null:{intens:'Moyenne', ar:[['Poivre','Cassis','Violette'],['Agrumes','Silex'],['Tourbe','Iode']][i%3]}, profile:profileKey(w)};
      T.push(t); await DB.put('tastings', t); });
  }
}
/* ---------- profil et statistiques ---------- */
const AXES = [['sucre','Sucre'],['acidite','Acidité'],['tanins','Tanins'],['corps','Corps'],['boise','Boisé'],['fruite','Fruité']];
function tasteProfile(){
  const scored = T.filter(t=>t.score!=null).map(t=>({t, w:W.get(t.wine)})).filter(x=>x.w && x.w.kind==='vin' && x.w.prof && Object.keys(x.w.prof).length);
  let top = scored.filter(x=>x.t.score>=88);
  if(top.length<3) top = scored.filter(x=>x.t.score>=80);
  if(top.length<3) top = scored;
  if(!top.length) return null;
  const val = AXES.map(([k])=>{ const v=top.map(x=>x.w.prof[k]).filter(n=>n); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : 0; });
  const cc={}; top.forEach(x=>{ cc[x.w.color]=(cc[x.w.color]||0)+1; });
  const col = Object.entries(cc).sort((a,b)=>b[1]-a[1])[0][0];
  return {val, n: new Set(top.map(x=>x.w.id)).size, col, min: Math.min(...top.map(x=>x.t.score))};
}
function profileSentence(p){
  const [sucre,acid,tan,corps,bois,fruit] = p.val;
  const noun = {rouge:'rouges', blanc:'blancs', rose:'rosés', bulles:'effervescents'}[p.col] || 'vins';
  const adj = [];
  if(corps>=3.8) adj.push('puissants'); else if(corps && corps<=2.4) adj.push('légers'); else if(corps) adj.push('de corps moyen');
  if(acid>=3.6) adj.push('frais'); if(fruit>=3.8) adj.push('fruités'); if(sucre>=3) adj.push('avec un peu de douceur');
  const more = [];
  if(p.col==='rouge' && tan){ more.push(tan>=3.8 ? 'des tanins bien présents' : tan<=2.4 ? 'des tanins souples' : 'des tanins présents mais fins'); }
  if(bois){ more.push(bois<=2.2 ? 'peu de bois' : bois>=3.5 ? 'un boisé marqué' : 'un boisé discret'); }
  return `Tu préfères les <b>${noun}${adj.length?' '+adj.join(', ').replace(/, ([^,]*)$/,' et $1'):''}</b>${more.length?', avec '+more.join(' et '):''}.`;
}
function radarSVG(val){
  const cx=150, cy=120, R=82, n=AXES.length, pt=(i,r)=>[cx+r*Math.cos(-Math.PI/2+i*2*Math.PI/n), cy+r*Math.sin(-Math.PI/2+i*2*Math.PI/n)];
  let s=`<svg class="radar" viewBox="0 0 300 240" width="100%" role="img" aria-label="Profil de goût">`;
  [1,2,3,4,5].forEach(l=>{ s+=`<polygon points="${AXES.map((_,i)=>pt(i,R*l/5).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#2A2F36"/>`; });
  AXES.forEach((a,i)=>{ const [x,y]=pt(i,R+18); s+=`<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle">${a[1]}</text>`; });
  s+=`<polygon points="${val.map((v,i)=>pt(i,R*Math.max(v,.3)/5).map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="#E0566B" fill-opacity=".25" stroke="#E0566B" stroke-width="2"/>`;
  val.forEach((v,i)=>{ const [x,y]=pt(i,R*Math.max(v,.3)/5); s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#E0566B"/>`; });
  return s+'</svg>';
}
function profileView(){
  if(!T.length) return `<div class="card" style="padding:22px 18px"><h3>Ton profil se construit avec tes dégustations</h3><p class="prose" style="font-size:14px">Note quelques vins : Caudalie en tire ton profil de goût, tes cépages et régions préférés, et leur place sur la carte.</p><div class="stack" style="padding:6px 0 0"><button class="btn" data-act="goscan">Scanner une bouteille</button></div></div>`;
  places();
  const ids=[...new Set(T.map(t=>t.wine))].filter(i=>W.has(i)), ws=ids.map(i=>W.get(i));
  const ctry = new Set(), regs = new Set();
  ws.forEach(w=>{ const n=PL[w.id]; if(n){ const c=PLACES.country(n), r=PLACES.region(n); if(c) ctry.add(c.id); if(r) regs.add(r.id); } else { if(w.country) ctry.add('t:'+norm(w.country)); if(w.region) regs.add('t:'+norm(w.region)); } });
  const grapes = new Set(ws.flatMap(w=>arr(w.grapes).map(g=>norm(g.n))));
  let h = `<div class="tiles"><div class="tile"><b>${T.length}</b><span>dégustation${T.length>1?'s':''}</span></div><div class="tile"><b>${ids.length}</b><span>vins différents</span></div><div class="tile"><b>${fmtScore(avg(T.map(t=>t.score)))}</b><span>note moyenne</span></div></div>
    <div class="tiles" style="padding-top:8px"><div class="tile"><b>${ctry.size}</b><span>pays</span></div><div class="tile"><b>${regs.size}</b><span>régions</span></div><div class="tile"><b>${grapes.size}</b><span>cépages</span></div></div>`;
  const p = tasteProfile();
  if(p) h += `<div class="card"><h3>Profil de goût</h3>${radarSVG(p.val)}<p class="prose" style="margin:0">${profileSentence(p)} Calculé sur ${p.n} vin${p.n>1?'s':''} noté${p.n>1?'s':''} ${fmtScore(p.min)} ou plus, d’après le profil estimé de chaque fiche.</p></div>`;
  else h += `<div class="card"><h3>Profil de goût</h3><p class="prose" style="font-size:14px;margin:6px 0 0">Il apparaîtra quand tu auras noté des vins dont la fiche a un profil de goût (rempli par l’IA au scan).</p></div>`;
  const ar = {}; T.forEach(t=>arr(t.nez&&t.nez.ar).forEach(a=>{ ar[a]=(ar[a]||0)+1; }));
  const topAr = Object.entries(ar).sort((a,b)=>b[1]-a[1]).slice(0,10);
  if(topAr.length) h += `<div class="sec"><div class="sh">Arômes que tu perçois le plus</div><div class="chips" style="margin-top:10px">${topAr.map(([a,n])=>`<span class="tag">${esc(a)} <span style="color:var(--mute)">${n}</span></span>`).join('')}</div></div>`;
  const regName = w => { const n=PL[w.id]; const r=n&&(PLACES.region(n)||PLACES.country(n)); return r ? r.name : (w.region||w.country||''); };
  const agg = keyf => { const m={}; T.forEach(t=>{ const w=W.get(t.wine); if(!w) return; const k=keyf(w); if(!k) return; (m[k]=m[k]||[]).push(t.score); }); return Object.entries(m).map(([k,a])=>({k,n:a.length,avg:avg(a.filter(x=>x!=null))})).sort((a,b)=>S.profBy==='n'?b.n-a.n||b.avg-a.avg:b.avg-a.avg||b.n-a.n).slice(0,5); };
  const block = (title, rows) => { if(!rows.length) return ''; const vals=rows.map(x=>S.profBy==='n'?x.n:x.avg), mx=Math.max(...vals), mn=S.profBy==='n'?0:Math.min(...vals)-5;
    return `<div class="sec"><div class="sh">${title}</div>${rows.map((x,i)=>`<div class="hbar"><b>${esc(x.k)}</b><span class="track"><i style="width:${Math.max(4,(vals[i]-mn)/((mx-mn)||1)*100)}%;background:var(--rouge)"></i></span><em>${S.profBy==='n'?x.n:fmtScore(x.avg)}</em></div>`).join('')}</div>`; };
  h += `<div class="pad" style="margin-top:18px;display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:17px">Mes tops</h2><div class="tg"><button class="${S.profBy==='n'?'on':''}" data-act="profby" data-v="n">Par nombre</button><button class="${S.profBy==='avg'?'on':''}" data-act="profby" data-v="avg">Par note</button></div></div>`;
  h += block('Cépages', agg(w=>arr(w.grapes)[0] && w.grapes[0].n)) + block('Régions', agg(regName)) + block('Domaines et maisons', agg(w=>w.producer||w.name));
  const cc={}; T.forEach(t=>{ const w=W.get(t.wine); if(w){ const k=w.kind==='spirit'?'spirit':w.color; cc[k]=(cc[k]||0)+1; } });
  const ccr = Object.entries(cc).sort((a,b)=>b[1]-a[1]);
  if(ccr.length>1) h += `<div class="sec"><div class="sh">Par type</div>${ccr.map(([k,n])=>`<div class="hbar"><b>${COLNAME[k]||k}</b><span class="track"><i style="width:${n/ccr[0][1]*100}%;background:${COL[k]||'var(--rouge)'}"></i></span><em>${n}</em></div>`).join('')}</div>`;
  const now = new Date(), months = [];
  for(let i=11;i>=0;i--){ const d=new Date(now.getFullYear(), now.getMonth()-i, 1); months.push(`${d.getFullYear()}-${pad2(d.getMonth()+1)}`); }
  const cnt = months.map(m=>T.filter(t=>t.date.startsWith(m)).length), mx = Math.max(1,...cnt);
  h += `<div class="sec"><div class="sh">Dégustations par mois</div><div class="mbars">${months.map((m,i)=>`<div><i class="${i===months.length-1?'hi':''}" style="height:${cnt[i]/mx*70+4}px" title="${cnt[i]}"></i>${MOIS[+m.slice(5)-1].replace('.','')}</div>`).join('')}</div></div>`;
  return h;
}

/* ================= APPRENDRE ================= */
const LR = LEARN;
const shuffle = a => { const b=a.slice(); for(let i=b.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [b[i],b[j]]=[b[j],b[i]]; } return b; };
const pick = (a, n) => shuffle(a).slice(0, n);
const first = s => String(s||'').split(/[,;]/)[0].replace(/\(.*?\)/g,'').trim();
const saveL = () => DB.kvSet('learn', S.L);
const regionFiche = id => LR.REGIONS.find(r=>r[0]===id);
const grapeFiche = n => LR.GRAPES.find(g=>norm(g[0])===norm(n));
/* fiche régionale correspondant à un nœud de la carte (lui-même ou un ancêtre) */
function ficheForNode(nodeId){ const a = PLACES.anc(nodeId).slice().reverse(); for(const id of a){ const f = LR.REGIONS.find(r=>r[2]===id); if(f) return f; } return null; }
function levelState(){
  return LR.LEVELS.map((L,i)=>{ const done = L.lessons.filter(x=>S.L.done[x.id]).length; const ok = !!S.L.levels[L.n];
    const open = i===0 || !!S.L.levels[LR.LEVELS[i-1].n];
    return {L, done, ok, open, pct: ok ? 100 : Math.round(done/L.lessons.length*90)}; });
}
const curLevel = () => { const st=levelState(); return st.find(x=>x.open && !x.ok) || st[st.length-1]; };
function themePct(th){ const q=S.L.quiz[th]; return q && q.n ? Math.round(q.ok/q.n*100) : null; }

/* ---------- listes et fiches ---------- */
function vLList(v){
  let h = hdr(v.v,{small:'Fiches'});
  if(v.v==='Régions'){
    const mine = id => { places(); return [...W.values()].filter(w=>PL[w.id] && PLACES.anc(PL[w.id]).includes(id) && tastingsOf(w.id).length).length; };
    h += `<div class="pad" style="margin-top:8px">${LR.REGIONS.map(r=>{ const n=PG(r[2])?mine(r[2]):0; const c=PG(r[2])?PLACES.country(r[2]):null;
      return `<button class="row" data-act="fiche" data-k="r" data-id="${r[0]}"><span class="m"><b>${esc(r[1])}</b><span>${esc(c?c.name:'')}${n?` · ${n} vin${n>1?'s':''} goûté${n>1?'s':''}`:''}</span></span><span class="chev">${I.chev}</span></button>`; }).join('')}</div>`;
  }
  if(v.v==='Cépages'){
    const cnt = n => [...W.values()].filter(w=>arr(w.grapes).some(g=>norm(g.n)===norm(n)) && tastingsOf(w.id).length).length;
    ['rouge','blanc'].forEach(col=>{ h += `<div class="lbl">${col==='rouge'?'Rouges':'Blancs'}</div><div class="pad">${LR.GRAPES.filter(g=>g[1]===col).map(g=>{ const n=cnt(g[0]);
      return `<button class="row" data-act="fiche" data-k="c" data-id="${esc(g[0])}"><span class="m"><b><i class="dot" style="background:${COL[col]};width:8px;height:8px;margin-right:8px"></i>${esc(g[0])}</b><span>${esc(first(g[4]))}${n?` · ${n} vin${n>1?'s':''} goûté${n>1?'s':''}`:''}</span></span><span class="chev">${I.chev}</span></button>`; }).join('')}</div>`; });
  }
  if(v.v==='Spiritueux'){
    h += `<div class="pad" style="margin-top:8px">${LR.SPIRITS.map(s=>`<button class="row" data-act="fiche" data-k="s" data-id="${s[0]}"><span class="m"><b>${esc(s[1])}</b><span>${esc(s[3].split('.')[0])}</span></span><span class="chev">${I.chev}</span></button>`).join('')}</div>`;
  }
  if(v.v==='Appellations'){
    h += `<div class="pad" style="margin-top:8px"><div class="srch">${I.search}<input id="app-q" data-in="aq" value="${esc(S.aq||'')}" placeholder="Chercher une appellation" autocomplete="off"></div></div><div class="pad" id="applist">${appList()}</div>`;
  }
  return h;
}
function appList(){
  const q = norm(S.aq||'');
  const apps = Object.values(PLACES.G).filter(n=>n.lvl==='appellation' && !n.id.startsWith('v:') && (!q || norm(n.name).includes(q)));
  const by = {}; apps.forEach(n=>{ const r=PLACES.region(n.id)||PLACES.country(n.id); const k=r?r.name:'Autres'; (by[k]=by[k]||[]).push(n); });
  const keys = Object.keys(by);
  if(!keys.length) return '<div class="empty">Aucune appellation trouvée.</div>';
  return keys.map(k=>`<div class="lbl" style="margin-left:0">${esc(k)} · ${by[k].length}</div>${by[k].sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(n=>`<button class="row" data-act="fiche" data-k="a" data-id="${esc(n.id)}" style="padding:9px 0"><span class="m"><b style="font-weight:500">${esc(n.name)}</b></span><span class="chev">${I.chev}</span></button>`).join('')}`).join('');
}
function myWinesHtml(ws, empty){
  return ws.length ? ws.map(w=>{ const ts=tastingsOf(w.id); return wineRow(w, ts.length?`<span class="score">${fmtScore(avg(ts.map(t=>t.score)))}</span>`:''); }).join('') : `<div class="empty">${empty}</div>`;
}
function vFiche(v){
  places();
  if(v.k==='r'){ const r = regionFiche(v.id); return r ? vFicheR(r) : hdr('Fiche introuvable'); }
  if(v.k==='c'){ const g = grapeFiche(v.id); return g ? vFicheC(g) : hdr('Fiche introuvable'); }
  if(v.k==='s'){ const sp = LR.SPIRITS.find(x=>x[0]===v.id); return sp ? vFicheS(sp) : hdr('Fiche introuvable'); }
  /* appellation : données du référentiel, fiche détaillée générée à la demande */
  const n = PG(v.id); if(!n) return hdr('Fiche introuvable');
  const path = PLACES.anc(n.id).slice(1,-1).map(x=>PG(x).name).join(' › ');
  let h = hdr(esc(n.name),{small:`Appellation · ${esc(path)}`});
  const loc = locator(n.id, COL.rouge);
  if(loc) h += `<div class="fh"><p>${esc(path.split(' › ').reverse().join(', '))}</p>${loc}</div>`;
  if(n.info) h += facts([['grape','Cépages',n.info.cep],['sol','Sols',n.info.sol],['style','Style',n.info.style]]);
  const gen = S.F[n.id];
  if(gen) h += `<div class="sec"><div class="sh">Fiche détaillée <span class="pill warn">générée, non relue</span></div><p class="prose" style="font-size:15px">${esc(gen.intro||'')}</p><div class="kv">${[['Cépages',gen.cepages],['Sols',gen.sols],['Style',gen.style],['Règles clés',gen.regles],['Prix habituel',gen.prix],['Garde',gen.garde],['Accords',gen.accords]].filter(x=>x[1]).map(([k,x])=>`<span>${k}</span><span>${esc(x)}</span>`).join('')}</div></div>`;
  else h += `<div class="stack"><button class="btn alt" data-act="genfiche" data-id="${esc(n.id)}">${I.spark} Générer la fiche détaillée avec l’IA</button></div>`;
  const rf = ficheForNode(n.id);
  if(rf) h += `<div class="btns"><button class="btn alt" data-act="fiche" data-k="r" data-id="${rf[0]}">Fiche de la région : ${esc(rf[1])}</button></div>`;
  const ws = [...W.values()].filter(w=>PL[w.id] && PLACES.anc(PL[w.id]).includes(n.id));
  h += `<div class="sec"><div class="sh">Mes vins de cette appellation</div><div style="margin-top:4px">${myWinesHtml(ws,'Pas encore dans ton journal.')}</div></div>`;
  h += `<div class="btns"><button class="btn alt" data-act="mapnode" data-id="${esc(n.id)}">${I.pin} Voir sur la carte</button></div>`;
  return h;
}
async function genFiche(id){
  const n = PG(id); if(!n) return;
  if(!S.engine){ openKeySheet('Pour générer une fiche, Caudalie utilise Gemini avec ta clé gratuite.'); return; }
  toast('L’IA rédige la fiche…');
  const path = PLACES.anc(id).slice(1).map(x=>PG(x).name).join(' › ');
  const prompt = `Tu es sommelier et formateur (niveau WSET 2). Rédige en français une fiche courte et exacte sur l’appellation « ${n.name} » (${path}). N’invente rien : si tu n’es pas sûr d’une information, laisse le champ vide.
Réponds uniquement avec un objet JSON : {"intro": "2 phrases", "cepages": "cépages autorisés ou dominants", "sols": "sols", "style": "style des vins", "regles": "règles clés (rendements, élevage, mentions)", "prix": "fourchette de prix habituelle en euros", "garde": "potentiel de garde", "accords": "2 ou 3 accords"}`;
  try{ const r = await AI.ask(aiCfg(), prompt); bumpScans(); const d = r.data||{}; S.F[id] = Object.assign({}, d, {date:Date.now(), engine:r.engine}); await DB.kvSet('fiches', S.F); render(); toast('Fiche générée'); }
  catch(e){ toast(e.message||'Impossible pour le moment'); }
}

/* ---------- leçons ---------- */
const findLesson = id => { for(const L of LR.LEVELS){ const x=L.lessons.find(l=>l.id===id); if(x) return {L, x}; } return null; };
function vLesson(v){
  const f = findLesson(v.id); if(!f) return hdr('Leçon introuvable');
  const {L, x} = f, st = S.lq || {};
  let h = hdr(esc(x.title),{small:`Niveau ${L.n} · ${L.name} · ${x.min} min`});
  h += `<div class="pad prose">${x.paras.map(p=>`<p>${p}</p>`).join('')}</div>`;
  x.quiz.forEach((q,qi)=>{ const a = st[qi];
    h += `<div class="card"><h3>${qi?'':'Mini-quiz'}</h3><div style="margin-top:${qi?0:8}px">${esc(q.q)}</div><div class="qopt">${q.o.map((o,i)=>`<button class="${a==null?'':i===q.a?'good':a===i?'bad':''}" data-act="lq" data-k="${qi}" data-v="${i}">${esc(o)}</button>`).join('')}</div>${a!=null?`<p class="expl">${a===q.a?'Exact. ':'Non. '}${esc(q.e)}</p>`:''}</div>`; });
  h += `<div class="card" style="background:#2A1A1E"><div style="font-size:12px;color:var(--rouge)">DÉFI PRATIQUE</div><div style="margin-top:6px">${esc(x.defi)}</div></div>`;
  h += `<div class="btns"><button class="btn" data-act="lessondone" data-id="${x.id}">${S.L.done[x.id]?'Leçon déjà faite · fermer':'Terminer la leçon'}</button></div>`;
  return h;
}
function vLevels(){
  let h = hdr('Parcours',{small:'Inspiré du WSET, ce n’est pas une certification'});
  levelState().forEach(({L,done,ok,open,pct})=>{
    h += `<div class="card" style="${open?'':'opacity:.55'}"><div style="display:flex;justify-content:space-between;align-items:center"><b>${L.n}. ${L.name}</b><span class="pill ${ok?'ok':done?'warn':''}">${ok?'Validé':open?`${done}/${L.lessons.length} leçons`:'Verrouillé'}</span></div><div style="font-size:13px;color:var(--mute);margin-top:4px">${L.goal}</div><div class="track" style="margin-top:10px"><i style="width:${pct}%;background:var(--rouge)"></i></div>
      ${open?`<div style="margin-top:8px">${L.lessons.map(x=>`<button class="row" data-act="lesson" data-id="${x.id}" style="padding:9px 0"><span class="m"><b style="font-weight:500">${S.L.done[x.id]?'✓ ':''}${esc(x.title)}</b><span>${x.min} min</span></span><span class="chev">${I.chev}</span></button>`).join('')}</div>
      ${done===L.lessons.length?`<div class="btns" style="padding:8px 0 0"><button class="btn ${ok?'alt':''} sm" data-act="lvlquiz" data-v="${L.n}">${ok?'Repasser le quiz final':'Quiz final · 80 % pour valider'}</button></div>`:''}`:''}</div>`;
  });
  h += `<p class="note">Chaque leçon : 3 à 5 minutes, un mini-quiz et un défi pratique. Un niveau se valide par un quiz final de 10 questions, à 80 %. Le niveau suivant s’ouvre ensuite.</p>`;
  return h;
}

/* ---------- glossaire et millésimes ---------- */
function vGloss(){
  let h = hdr('Glossaire',{small:`${LR.GLOSS.length} termes`});
  h += `<div class="pad" style="margin-top:8px"><div class="srch">${I.search}<input id="gloss-q" data-in="gq" value="${esc(S.gq||'')}" placeholder="Chercher un terme" autocomplete="off"></div></div><div class="pad" id="glosslist">${glossList()}</div>`;
  return h;
}
function glossList(){
  const q = norm(S.gq||'');
  const l = LR.GLOSS.filter(g=>!q || norm(g[0]).includes(q) || norm(g[1]).includes(q)).sort((a,b)=>a[0].localeCompare(b[0],'fr'));
  return l.length ? l.map(g=>`<div class="row"><span class="m"><b>${esc(g[0])}</b><em>${esc(g[1])}</em><span style="white-space:normal;margin-top:3px">${esc(g[2])}</span></span></div>`).join('') : '<div class="empty">Aucun terme trouvé.</div>';
}
function vVint(){
  const V = LR.VINT;
  let h = hdr('Millésimes',{small:'Appréciation générale par région, 2000 à 2024'});
  h += `<div class="legend">${[4,3,2,1].map(q=>`<span><i class="q${q}"></i>${V.lbl[q]}</span>`).join('')}</div>`;
  h += `<div class="vt"><table><thead><tr><th></th>${V.years.slice().reverse().map(y=>`<th>${String(y).slice(2)}</th>`).join('')}</tr></thead><tbody>${Object.entries(V.rows).map(([r,a])=>`<tr><th>${r}</th>${a.slice().reverse().map((q,i)=>{ const y=V.years[V.years.length-1-i]; const sel=S.vsel&&S.vsel[0]===r&&S.vsel[1]===y; return `<td class="q${q}" data-act="vcell" data-r="${esc(r)}" data-v="${y}" style="${sel?'outline:2px solid var(--ink)':''}">${q===4?'★':''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  if(S.vsel){ const [r,y]=S.vsel, q=V.rows[r][V.years.indexOf(y)]; h += `<div class="card"><div style="display:flex;justify-content:space-between"><b>${esc(r)} ${y}</b><span class="pill ${q>=4?'ok':q<=1?'red':q===2?'warn':''}">${V.lbl[q]}</span></div><p class="prose" style="font-size:14px;margin:6px 0 0">${esc(V.note[r+'-'+y]||LR.VDEF[q])}</p></div>`; }
  else h += `<div class="card"><div style="font-size:13px;color:var(--mute)">Touche une case pour lire l’appréciation de l’année.</div></div>`;
  const mine = [...W.values()].map(w=>({w, v:LR.vintOf(w)})).filter(x=>x.v);
  if(mine.length) h += `<div class="sec"><div class="sh">Tes vins dans ce tableau</div>${mine.map(({w,v})=>wineRow(w,`<span class="pill ${v.q>=4?'ok':v.q<=1?'red':v.q===2?'warn':''}">${v.l}</span>`, `${v.row} ${w.vintage}`)).join('')}</div>`;
  h += `<p class="note">Synthèse générale rédigée avec l’IA, à nuancer selon les domaines ; 2024 reste provisoire. Mise à jour prévue une fois par an.</p>`;
  return h;
}

/* ---------- quiz générés ---------- */
function qOpts(answer, pool, n=4){ const o = [answer, ...pick([...new Set(pool.filter(x=>x && x!==answer))], n-1)]; const s = shuffle(o); return {o:s, a:s.indexOf(answer)}; }
const GEN = {
  'Régions': () => { const r = pick(LR.REGIONS,1)[0]; const ans = first(r[6]); const {o,a} = qOpts(ans, LR.REGIONS.map(x=>first(x[6])));
    return {th:'Régions', q:`Quel cépage est le plus emblématique de la région ${r[1]} ?`, o, a, e:`${r[1]} : ${r[6]}.`}; },
  'Cépages': () => { const g = pick(LR.GRAPES,1)[0]; const ans = first(g[4]); const {o,a} = qOpts(ans, LR.GRAPES.map(x=>first(x[4])));
    return {th:'Cépages', q:`Dans quelle région le ${g[0].toLowerCase()} est-il roi ?`, o, a, e:`${g[0]} : ${g[4]}.`}; },
  'Arômes': () => { const g = pick(LR.GRAPES,1)[0]; const ans = g[0]; const {o,a} = qOpts(ans, LR.GRAPES.filter(x=>x[1]===g[1]).map(x=>x[0]));
    return {th:'Cépages', q:`Quel cépage ${g[1]} évoque : ${g[3].toLowerCase()} ?`, o, a, e:`${g[0]} : ${g[7]}`}; },
  'Appellations': () => { const apps = Object.values(PLACES.G).filter(n=>n.lvl==='appellation' && !n.id.startsWith('v:') && PLACES.region(n.id) && PLACES.region(n.id).lvl==='région');
    const n = pick(apps,1)[0], r = PLACES.region(n.id), c = PLACES.country(n.id);
    const pool = Object.values(PLACES.G).filter(x=>x.lvl==='région' && x.parent===c.id).map(x=>x.name);
    const {o,a} = qOpts(r.name, pool.length>=4 ? pool : Object.values(PLACES.G).filter(x=>x.lvl==='région').map(x=>x.name));
    return {th:'Appellations', q:`Dans quelle région se trouve l’appellation ${n.name} ?`, o, a, e:`${n.name} : ${PLACES.anc(n.id).slice(1,-1).map(x=>PG(x).name).join(' › ')}.`}; },
  'Vocabulaire': () => { const g = pick(LR.GLOSS,1)[0]; const {o,a} = qOpts(g[0], LR.GLOSS.map(x=>x[0]));
    return {th:'Vocabulaire', q:`Quel terme correspond à : « ${g[1]} »`, o, a, e:`${g[0]} : ${g[2]}`}; },
  'Millésimes': () => { const rows = Object.keys(LR.VINT.rows); const r = pick(rows,1)[0], q = LR.VINT.rows[r], Y = LR.VINT.years;
    const good = Y.filter((y,i)=>q[i]===4), bad = Y.filter((y,i)=>q[i]<=2); if(!good.length || bad.length<3) return null;
    const ans = pick(good,1)[0], o = shuffle([ans, ...pick(bad,3)]);
    return {th:'Millésimes', q:`Quelle année a été une grande année en ${r} ?`, o:o.map(String), a:o.indexOf(ans), e:LR.VINT.note[r+'-'+ans] || `${ans} est notée « grande » dans le tableau des millésimes.`}; },
};
/* questions tirées du journal */
function persoQuestions(){
  places(); const out = [];
  const best = T.filter(t=>t.score!=null && W.get(t.wine)).sort((a,b)=>b.score-a.score);
  const regionOf = w => { const n=PL[w.id]; const r=n&&(PLACES.region(n)||PLACES.country(n)); return r ? r.name : (w.region||''); };
  if(best[0]){ const t=best[0], w=W.get(t.wine), ans=regionOf(w);
    if(ans){ const {o,a} = qOpts(ans, [...new Set([...W.values()].map(regionOf).concat(LR.REGIONS.map(r=>r[1])))]);
      out.push({th:'Mes vins', perso:true, q:`Ta meilleure note (${fmtScore(t.score)}) est allée à un vin de quelle région ?`, o, a, e:`${label(w)}, dégusté le ${fd(t.date)}.`}); } }
  const gc = {}; T.forEach(t=>{ const w=W.get(t.wine); const g=w&&arr(w.grapes)[0]; if(g) gc[g.n]=(gc[g.n]||0)+1; });
  const topG = Object.entries(gc).sort((a,b)=>b[1]-a[1])[0];
  if(topG){ const {o,a} = qOpts(topG[0], LR.GRAPES.map(g=>g[0])); out.push({th:'Mes vins', perso:true, q:'Quel cépage as-tu le plus dégusté ?', o, a, e:`${topG[0]}, ${topG[1]} fois dans ton journal.`}); }
  const withV = best.filter(t=>W.get(t.wine).vintage);
  if(withV.length){ const t = pick(withV,1)[0], w = W.get(t.wine), y = w.vintage; const o = shuffle([y, y-2, y+1, y-4].filter(v=>v<=YEAR()).slice(0,4)).map(String);
    out.push({th:'Mes vins', perso:true, q:`De quel millésime était ${title(w)}${w.name&&w.producer?' '+w.name:''}, que tu as noté ${fmtScore(t.score)} ?`, o, a:o.indexOf(String(y)), e:`${label(w)}.`}); }
  const ac = {}; T.forEach(t=>arr(t.nez&&t.nez.ar).forEach(x=>{ ac[x]=(ac[x]||0)+1; }));
  const topA = Object.entries(ac).sort((a,b)=>b[1]-a[1])[0];
  if(topA){ const pool = REF.WHEEL.flatMap(f=>f.subs.flatMap(s=>s[1])); const {o,a} = qOpts(topA[0], pool); out.push({th:'Mes vins', perso:true, q:'Quel arôme as-tu le plus souvent noté ?', o, a, e:`${topA[0]}, ${topA[1]} fois.`}); }
  const occ = {}; T.forEach(t=>{ if(t.dish) occ[t.dish]=t; });
  const dishT = Object.values(occ); if(dishT.length){ const t = pick(dishT,1)[0], w=W.get(t.wine); if(w){ const {o,a} = qOpts(title(w), [...W.values()].map(title)); out.push({th:'Mes vins', perso:true, q:`Quel vin as-tu bu avec « ${t.dish} » ?`, o, a, e:`${label(w)}, le ${fd(t.date)}.`}); } }
  return out;
}
function makeQuiz(n, opts={}){
  const list = [];
  if(opts.perso){ list.push(...shuffle(persoQuestions())); }
  const gens = Object.keys(GEN); let guard = 0;
  while(list.length < n && guard++ < 80){ const g = GEN[gens[guard % gens.length]](); if(g && g.o.length>=2 && g.a>=0 && !list.some(x=>x.q===g.q)) list.push(g); }
  if(!opts.perso && T.length>=3){ const p = persoQuestions(); if(p.length) list[n-1] = pick(p,1)[0]; }
  if(!opts.perso && n>1){ const due = shuffle(revDue()).slice(0,2).filter(r=>!list.some(x=>x.q===r.q)); due.forEach((r,i)=>{ list[i] = Object.assign({rev:true}, r); }); }
  return shuffle(list.slice(0,n));
}
function dailyQuestion(){
  if(S.dailyQ && S.dailyQ.d===today()) return S.dailyQ.q;
  const q = makeQuiz(1)[0]; S.dailyQ = {d:today(), q}; S.daily = null; return q;
}
function startQuiz(opts){
  let list;
  if(opts.lvl){ const L = LR.LEVELS.find(x=>x.n===opts.lvl); list = shuffle(L.lessons.flatMap(x=>x.quiz.map(q=>Object.assign({th:'Parcours'},q)))); while(list.length<10){ const g = GEN[pick(Object.keys(GEN),1)[0]](); if(g) list.push(g); } list = list.slice(0,10); }
  else if(opts.exam) list = examList(opts.exam);
  else if(opts.rev) list = shuffle(revDue()).slice(0,10).map(r=>Object.assign({rev:true}, r));
  else if(opts.nose){ list = []; let g = 0; while(list.length<8 && g++<80){ const q = noseQ(); if(!list.some(x=>x.q===q.q)) list.push(q); } }
  else list = makeQuiz(10, opts);
  if(!list.length){ toast('Rien à réviser pour le moment'); return; }
  S.quiz = {list, i:0, ok:0, ans:null, lvl:opts.lvl||null, perso:!!opts.perso, exam:opts.exam||null, rev:!!opts.rev, nose:!!opts.nose, t0:Date.now()};
  push({t:'quiz'});
}
function vQuiz(){
  const Q = S.quiz; if(!Q) return hdr('Quiz');
  const N = Q.list.length;
  if(Q.i>=N){
    const pass = Q.ok >= Math.ceil(N*.8);
    if(Q.exam){ const E = L2.EXAMS[Q.exam], pct = Math.round(Q.ok/N*100), ok = pct>=E.pass, mins = Math.max(1, Math.round((Q.t1||Date.now())-Q.t0)/60000|0);
      return hdr(`Examen blanc · ${E.name}`) + `<div class="big-score">${pct}<small> %</small></div><p class="prose pad" style="text-align:center">${ok?'Réussi':'Pas encore'} : ${Q.ok} bonnes réponses sur ${N}, seuil à ${E.pass} %. Terminé en ${mins} min (${E.min} conseillées).${ok?'':' Tes erreurs sont ajoutées aux révisions.'}</p><div class="btns"><button class="btn alt" data-act="exam" data-v="${Q.exam}">Recommencer</button><button class="btn" data-act="back">Terminer</button></div>`; }
    return hdr(Q.lvl?`Quiz final · niveau ${Q.lvl}`:'Quiz terminé') + `<div class="big-score">${Q.ok}<small> / ${N}</small></div><p class="prose pad" style="text-align:center">${Q.lvl?(pass?'Niveau validé, le suivant est ouvert.':'Il faut 80 % pour valider : relis les leçons et retente.'):Q.ok>=N*.8?'Très bien !':Q.ok>=N*.5?'Pas mal, continue.':'Les fiches t’aideront à progresser.'}</p><div class="btns"><button class="btn alt" data-act="${Q.lvl?'lvlquiz':Q.perso?'quizperso':Q.rev?'rev':Q.nose?'nosequiz':'quiz'}" data-v="${Q.lvl||''}">Recommencer</button><button class="btn" data-act="back">Terminer</button></div>`;
  }
  const it = Q.list[Q.i];
  const sm = Q.exam ? `Examen blanc · ${L2.EXAMS[Q.exam].name} · ${Math.floor((Date.now()-Q.t0)/60000)} min sur ${L2.EXAMS[Q.exam].min}` : it.perso ? 'Tirée de ton journal' : it.rev ? `Révision · ${it.th}` : it.th;
  let h = hdr(`Question ${Q.i+1} sur ${N}`,{small: esc(sm)});
  h += `<div class="prog">${Q.list.map((_,i)=>`<i class="${i<=Q.i?'on':''}"></i>`).join('')}</div>`;
  h += `<div class="pad"><div style="font:600 20px/1.3 var(--hd);margin-top:18px">${esc(it.q)}</div><div class="qopt">${it.o.map((o,i)=>`<button class="${Q.ans==null?'':i===it.a?'good':Q.ans===i?'bad':''}" data-act="qa" data-v="${i}">${esc(o)}</button>`).join('')}</div>${Q.ans!=null?`<p class="expl">${Q.ans===it.a?'Exact. ':'Non. '}${esc(it.e)}</p>`:''}</div>`;
  if(Q.ans!=null) h += `<div class="btns"><button class="btn" data-act="qnext">${Q.i===N-1?'Voir le score':'Question suivante'}</button></div>`;
  return h;
}
async function answerQuiz(i){
  const Q = S.quiz, it = Q.list[Q.i]; if(Q.ans!=null) return;
  Q.ans = i; const ok = i===it.a; if(ok) Q.ok++;
  const th = it.th || 'Quiz'; const r = S.L.quiz[th] = S.L.quiz[th] || {ok:0, n:0}; r.n++; if(ok) r.ok++;
  revRecord(it, ok); await saveL(); render();
}
async function nextQuiz(){
  const Q = S.quiz; Q.i++; Q.ans = null;
  if(Q.i>=Q.list.length && Q.lvl && Q.ok >= Math.ceil(Q.list.length*.8)){ S.L.levels[Q.lvl] = true; await saveL(); }
  if(Q.i>=Q.list.length && Q.exam && !Q.t1){ Q.t1 = Date.now(); const pct = Math.round(Q.ok/Q.list.length*100); Ldef().exams.push({lvl:Q.exam, pct, pass: pct>=L2.EXAMS[Q.exam].pass, date:today(), min:Math.round((Q.t1-Q.t0)/60000)}); await saveL(); }
  render(true);
}

/* ---------- dégustation à l'aveugle ---------- */
function vBlind(){
  let h = hdr('À l’aveugle',{small:'Entraînement'});
  h += `<div class="pad prose"><p><b>1.</b> Donne le téléphone à un ami : il choisit la bouteille qu’il te sert, dans la liste ci-dessous (scanne-la d’abord si elle n’y est pas).</p><p><b>2.</b> Tu remplis la fiche guidée sans rien savoir du vin.</p><p><b>3.</b> Tu proposes un cépage, une région et un millésime. Caudalie révèle le vin et note chaque réponse.</p></div>`;
  h += `<div class="lbl">Pour ton ami : quel vin sers-tu ?</div><div class="pad">${[...W.values()].sort((a,b)=>b.updated-a.updated).map(w=>`<button class="row" data-act="blindpick" data-id="${esc(w.id)}"><span class="th">${thumb(w)}</span><span class="m"><b>${esc(label(w))}</b><span>${esc(subtitle(w))}</span></span></button>`).join('') || '<div class="empty">Aucun vin pour l’instant : scanne d’abord la bouteille.</div>'}</div>`;
  const bl = arr(S.L.blind); if(bl.length) h += `<div class="sec"><div class="sh">Mes dégustations à l’aveugle</div>${bl.slice().reverse().slice(0,8).map(b=>{ const w=W.get(b.wine); return w?wineRow(w, `<span class="score">${b.score} %</span>`, fd(b.date), 'tasting', b.tasting):''; }).join('')}</div>`;
  return h;
}
function blindScore(w, g){
  const res = {grape:false, region:false, vintage:0};
  if(g.grape){ const n = norm(g.grape); res.grape = arr(w.grapes).some(x=>{ const k=norm(x.n); return k && (k.includes(n) || n.includes(k)); }) || (w.kind==='spirit' && norm(w.category).includes(n)); }
  if(g.region){ const n = norm(g.region); places(); const node = PL[w.id];
    const names = (node ? PLACES.anc(node).slice(1).map(x=>PG(x).name) : []).concat([w.region, w.appellation, w.subregion, w.country]).filter(Boolean).map(norm);
    res.region = names.some(k=>k.length>=3 && (k===n || k.includes(n) || n.includes(k))); }
  if(g.vintage && w.vintage){ const d = Math.abs(+g.vintage - w.vintage); res.vintage = d===0 ? 1 : d<=1 ? .7 : d<=3 ? .4 : 0; }
  const parts = [res.grape?1:0, res.region?1:0].concat(w.vintage ? [res.vintage] : []);
  res.score = Math.round(parts.reduce((a,b)=>a+b,0)/parts.length*100);
  return res;
}
function vBlindRes(v){
  const t = T.find(x=>x.id===v.id), w = t && W.get(t.wine); if(!w) return hdr('Vin introuvable');
  const b = t.blind || {}, r = b.res || {};
  let h = hdr('Le vin était…',{small:'Dégustation à l’aveugle'});
  h += `<div class="hero"><div class="bottle">${big(w)}</div><div><div class="meta"><span class="dot" style="background:${wc(w)}"></span>${esc(typeName(w))}${w.vintage?' · '+w.vintage:''}</div><h1>${esc(title(w))}</h1><div class="sub">${esc(subtitle(w)||'—')}</div></div></div>`;
  h += `<div class="big-score">${r.score||0}<small> %</small></div>`;
  const line = (k, guess, truth, ok) => `<div class="row"><span class="m"><b>${k}</b><span>Ton pronostic : ${esc(guess||'—')}</span><em>Réponse : ${esc(truth||'—')}</em></span><span class="pill ${ok>=1?'ok':ok>0?'warn':'red'}">${ok>=1?'juste':ok>0?'proche':'raté'}</span></div>`;
  h += `<div class="pad">${line(w.kind==='spirit'?'Type':'Cépage', b.grape, w.kind==='spirit'?cap(w.category):grapesTxt(w), r.grape?1:0)}${line('Région', b.region, [w.appellation,w.region].filter(Boolean).join(', '), r.region?1:0)}${w.vintage?line('Millésime', b.vintage, String(w.vintage), r.vintage):''}</div>`;
  h += `<div class="btns"><button class="btn alt" data-act="tasting" data-id="${esc(t.id)}">Voir la fiche de dégustation</button><button class="btn" data-act="tab" data-v="learn">Terminer</button></div>`;
  return h;
}


/* ================= APPRENDRE : coach, défi, nez, théorie, progrès ================= */
const L2 = LEARN2;
const dayN = (d=today()) => Math.floor(Date.parse(d+'T12:00:00')/864e5);
const addDays = (d, n) => { const x=new Date(d+'T12:00:00'); x.setDate(x.getDate()+n); return `${x.getFullYear()}-${pad2(x.getMonth()+1)}-${pad2(x.getDate())}`; };
function shufQ(q){ const idx = shuffle(q.o.map((_,i)=>i)); return Object.assign({}, q, {o: idx.map(i=>q.o[i]), a: idx.indexOf(q.a)}); }
function Ldef(){ const L=S.L; L.nose=L.nose||{days:{},ar:{}}; L.coach=L.coach||[]; L.guess=L.guess||[]; L.rev=L.rev||{}; L.revOk=L.revOk||0; L.dl=L.dl||{}; L.exams=L.exams||[]; L.blind=L.blind||[]; return L; }
const banner = (act, t, s, extra='') => `<button class="banner" style="margin:0;width:100%;background:var(--s1)" data-act="${act}" ${extra}><span class="t"><b>${t}</b><span>${s}</span></span><span class="chev">${I.chev}</span></button>`;

/* ---------- révision espacée : chaque question ratée revient à 1, 2, 4, 8 puis 16 jours ---------- */
function revRecord(it, ok){
  if(!it || !it.q || !arr(it.o).length) return;
  const R = Ldef().rev, r = R[it.q];
  if(!ok){ R[it.q] = {q:it.q, o:it.o, a:it.a, e:it.e||'', th:it.th||'Quiz', box:0, due:addDays(today(),1)}; return; }
  if(r){ r.box++; if(r.box>=5){ delete R[it.q]; S.L.revOk++; } else r.due = addDays(today(), [1,2,4,8,16][r.box]); }
}
const revDue = () => Object.values(Ldef().rev).filter(r=>r.due<=today());

/* ---------- entraînement du nez ---------- */
function noseToday(){ const N=L2.NOSE, s=(dayN()*3)%N.length; return [0,1,2].map(i=>N[(s+i*7)%N.length]); }
function noseStreak(){ const D=Ldef().nose.days; let n=0, d=today(); if(!arr(D[d]).length) d=addDays(d,-1); while(arr(D[d]).length){ n++; d=addDays(d,-1); } return n; }
function noseQ(){
  const N=L2.NOSE, n=pick(N,1)[0], t=Math.floor(Math.random()*3);
  if(t===0){ const {o,a}=qOpts(n[4][0], N.map(x=>x[4][0]).filter(g=>!n[4].includes(g))); return {th:'Nez', q:`Où trouve-t-on typiquement l’arôme « ${n[0].toLowerCase()} » ?`, o, a, e:`${n[0]} : ${n[3]}`}; }
  if(t===1){ const {o,a}=qOpts(n[1], N.map(x=>x[1])); return {th:'Nez', q:`Dans quelle famille range-t-on l’arôme « ${n[0].toLowerCase()} » ?`, o, a, e:`${n[0]} : ${n[1].toLowerCase()}. Pour le mémoriser : ${n[2].charAt(0).toLowerCase()+n[2].slice(1)}`}; }
  const g = n[4][0], {o,a} = qOpts(n[0], N.filter(x=>!x[4].includes(g)).map(x=>x[0]));
  return {th:'Nez', q:`Quel arôme est typique de : ${g} ?`, o, a, e:`${n[0]} : ${n[3]}`};
}
GEN['Nez'] = noseQ;
function noseCard(n){
  const L=Ldef(), done = arr(L.nose.days[today()]).includes(n[0]), cnt = L.nose.ar[n[0]]||0;
  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font:700 20px var(--hd)">${esc(n[0])}</b><span class="pill">${esc(n[1])}</span></div>
    <div class="kv"><span>À sentir</span><span>${esc(n[2])}</span><span>Dans le verre</span><span>${esc(n[3])}</span><span>Typique de</span><span>${esc(n[4].join(', '))}</span></div>
    <div class="btns" style="padding:12px 0 0"><button class="btn ${done?'alt':''} sm" data-act="noseok" data-v="${esc(n[0])}">${done?`${I.check} Senti aujourd’hui`:'Je l’ai senti'}</button></div>${cnt?`<p class="note" style="padding:8px 0 0">Travaillé ${cnt} fois</p>`:''}</div>`;
}
function vNose(v){
  const L=Ldef();
  if(v.a){ const n = L2.NOSE.find(x=>x[0]===v.a); return hdr(esc(v.a),{small:'Arôme'}) + (n?noseCard(n):''); }
  const st = noseStreak();
  let h = hdr('Entraînement du nez',{small: st ? `Série : ${st} jour${st>1?'s':''}` : 'Trois arômes par jour'});
  h += `<div class="pad prose"><p>Chaque jour, trois arômes. Sens-les chez toi pour mémoriser l’odeur, puis cherche-les dans ton verre lors de ta prochaine dégustation. La mémoire olfactive se construit par la répétition.</p></div>`;
  h += noseToday().map(noseCard).join('');
  h += `<div class="stack">${banner('nosequiz','Quiz du nez · 8 questions','Arômes, familles et cépages')}</div>`;
  const fams = {}; L2.NOSE.forEach(n=>{ (fams[n[1]]=fams[n[1]]||[]).push(n); });
  h += `<div class="sec"><div class="sh">Tous les arômes <span style="font:500 13px var(--tx);color:var(--mute)">${Object.keys(L.nose.ar).length} / ${L2.NOSE.length} travaillés</span></div>${Object.entries(fams).map(([f,l])=>`<div class="lbl" style="margin-left:0">${esc(f)}</div><div class="chips">${l.map(n=>`<button class="chip sm ${L.nose.ar[n[0]]?'on':''}" data-act="nosea" data-v="${esc(n[0])}">${esc(n[0])}</button>`).join('')}</div>`).join('')}</div>`;
  return h;
}

/* ---------- arômes : rapprocher les mots de l'IA de la roue (même arôme = 1, même famille = 0,5) ---------- */
const AROSYN = {'fruits rouges':'Fraise','petits fruits rouges':'Framboise','fruits noirs':'Mûre','baies noires':'Mûre','agrumes':'Citron','citron vert':'Citron','zeste':'Citron','fleurs':'Violette','floral':'Violette','epices douces':'Cannelle','epices':'Poivre','poivre noir':'Poivre','boise':'Vanille','bois':'Vanille','chene':'Vanille','toaste':'Toast','grille':'Toast','torrefaction':'Café','torrefie':'Café','moka':'Café','chocolat':'Cacao','minerali':'Pierre mouillée','mineral':'Pierre mouillée','pierre a fusil':'Silex','fume':'Fumée','sous bois':'Sous-bois','humus':'Sous-bois','terre':'Sous-bois','terreux':'Sous-bois','herbe':'Herbe coupée','vegetal':'Herbe coupée','herbace':'Herbe coupée','garrigue':'Thym','herbes de provence':'Thym','griotte':'Cerise','kirsch':'Cerise','confiture':'Mûre','fruits confits':'Figue sèche','fruits secs':'Noix','pruneau':'Prune','fruits blancs':'Poire','fruits jaunes':'Pêche','fruits a noyau':'Pêche','fruits exotiques':'Ananas','tropical':'Ananas','salin':'Iode','embruns':'Iode','levure':'Brioche','viennoiserie':'Brioche','beurre':'Beurre','reglisse':'Réglisse','tabac':'Tabac','epice':'Poivre'};
function aromaLoc(a, wheel){
  const n = PAIR.norm(a).trim(); if(!n) return null;
  const items = []; wheel.forEach((F,fi)=>F.subs.forEach((s,si)=>s[1].forEach(it=>items.push({it, fi, si, k:PAIR.norm(it)}))));
  let x = items.find(i=>i.k===n) || items.find(i=>i.k.length>=4 && (n.includes(i.k) || i.k.includes(n) && n.length>=4));
  if(x) return x;
  const key = Object.keys(AROSYN).sort((a,b)=>b.length-a.length).find(k=>n.includes(k));
  if(key){ x = items.find(i=>i.it===AROSYN[key]); if(x) return x; }
  for(let fi=0; fi<wheel.length; fi++){ const F=wheel[fi]; for(let si=0; si<F.subs.length; si++){ if(n.includes(PAIR.norm(F.subs[si][0]).trim())) return {it:null, fi, si}; } if(n.includes(PAIR.norm(F.f).trim())) return {it:null, fi, si:-1}; }
  return null;
}
/* 1 = trouvé, 0,5 = bonne famille, 0 = pas trouvé */
function aromaHit(exp, picks, wheel){
  const ne = norm(exp);
  if(picks.some(x=>{ const nx=norm(x); return nx===ne || nx.length>=4 && ne.includes(nx) || ne.length>=4 && nx.includes(ne); })) return 1;
  const e = aromaLoc(exp, wheel); if(!e) return 0;
  const ps = picks.map(x=>aromaLoc(x, wheel)).filter(Boolean);
  if(e.it && ps.some(p=>p.it===e.it)) return 1;
  if(e.si>=0 && ps.some(p=>p.fi===e.fi && p.si===e.si)) return e.it ? .5 : 1;
  if(ps.some(p=>p.fi===e.fi)) return .5;
  return 0;
}
function aromaTags(exps, picks, wheel){
  return `<div class="chips" style="margin-top:10px">${exps.map(a=>{ const h=aromaHit(a, picks, wheel); return `<span class="tag" style="${h>=1?'background:#13281E;color:var(--ok)':h>0?'background:#2E2214;color:var(--warn)':''}">${esc(a)}</span>`; }).join('')}</div><p class="tip">En vert, ceux que tu as trouvés ; en orange, ceux dont tu as trouvé la famille (c’est déjà très bien).</p>`;
}
/* aide « je ne sens rien » : méthode + petite liste à reconnaître plutôt qu'à deviner */
function noseShort(ts, w, wheel){
  if(ts.short) return ts.short;
  const exp = [], seen = new Set();
  arr(w.aromas).forEach(a=>{ const l = aromaLoc(a, wheel); if(l && l.it && !seen.has(l.it) && exp.length<3){ seen.add(l.it); exp.push(l); } });
  const used = new Set(exp.map(l=>l.fi)), out = exp.map(l=>l.it);
  const others = shuffle(wheel.map((F,fi)=>({F,fi})).filter(x=>!used.has(x.fi)));
  for(const {F} of others){ if(out.length>=6) break; const s = pick(F.subs,1)[0]; out.push(pick(s[1],1)[0]); }
  while(out.length<6){ const F = pick(wheel,1)[0], it = pick(pick(F.subs,1)[0][1],1)[0]; if(!out.includes(it)) out.push(it); }
  return ts.short = shuffle(out);
}
function noseHelp(ts, w, wheel){
  let h = `<div class="card coach"><div class="ch">${I.spark}<span>Aide au nez</span></div>
    <div class="q">Personne ne naît avec un nez : c’est de la mémoire, et ça s’entraîne. Sentir peu de choses est normal, surtout sur un vin jeune ou servi trop froid.</div>
    <div class="steps"><p><b>1.</b> Verre rempli au tiers : fais-le tourner dix secondes.</p><p><b>2.</b> Petites inspirations courtes, bouche entrouverte, plutôt qu’une grande bouffée.</p><p><b>3.</b> Une seule question à la fois : du fruit ? des fleurs ? des épices ? du bois ?</p><p><b>4.</b> Goûte, puis expire par le nez : en bouche, les arômes ressortent souvent mieux.</p></div>`;
  if(!ts.blind){ const sh = noseShort(ts, w, wheel);
    h += `<div class="q" style="margin-top:12px">Plus facile : reconnaître plutôt que deviner. Sens-tu l’un de ceux-ci ?</div><div class="chips" style="margin-top:10px">${sh.map(a=>`<button class="chip ${ts.nez.ar.includes(a)?'on':''}" data-act="arom" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div><p class="tip">Certains sont typiques de ce vin, d’autres non : coche seulement ce que tu reconnais.</p>`; }
  return h + `</div>`;
}

/* ---------- coach de dégustation ---------- */
const coachOn = () => S.set.coach!==false;
const FRUITQ = {rouge:[['rouges','Fruits rouges'],['noirs','Fruits noirs']], blanc:[['verts','Agrumes, fruits verts'],['jaunes','Fruits jaunes, exotiques']], rose:[['rouges','Fruits rouges'],['agrumes','Agrumes et fleurs']], bulles:[['fruit','Fruit frais'],['levures','Brioche, levures']],
  whisky:[['oui','Tourbé'],['non','Non tourbé']], rhum:[['canne','Canne fraîche'],['melasse','Mélasse, sucre roux']], brandy:[['fruit','Fruit frais'],['rancio','Rancio, noix']], gin:[['genievre','Genièvre'],['agrumes','Agrumes et fleurs']], spirit:[['fruit','Fruité'],['bois','Boisé']]};
const MTIPS = {acidite:'L’acidité se mesure à la salivation : compte combien de secondes ta bouche salive.', tanins:'Les tanins se sentent sur les gencives et l’intérieur des joues, après avoir avalé.', corps:'Le corps, c’est le poids en bouche : pense à l’eau, au lait demi-écrémé, puis au lait entier.',
  alcool:'L’alcool se sent comme une chaleur en fin de bouche et dans la gorge.', sucre:'Le sucre se perçoit sur le bout de la langue, dès l’attaque.', boise:'Le bois se reconnaît à la vanille, au toast et à une légère amertume en finale.',
  tourbe:'La tourbe se sent aussi par rétro-olfaction : expire par le nez après avoir avalé.', douceur:'La douceur d’un spiritueux vient du fût, ou parfois de sucre ajouté.', texture:'La texture, c’est le poids et le gras sur la langue.'};
function expectOf(w){
  const pk = profileKey(w), f = PAIR.feat(w), pr = w.prof||{}, age = w.vintage ? YEAR()-(+w.vintage) : null;
  const low = [w.appellation,w.region,w.subregion,w.category,w.name,w.producer,w.age,w.type,arr(w.aromas).join(' '),w.style].join(' ').toLowerCase(), txt = norm(low);
  const gs = arr(w.grapes).map(g=>PAIR.norm(g.n).trim());
  const has = k => gs.some(g=>L2.FRUIT[k].includes(g));
  let robe = null, fruit = null;
  if(age!=null && age>=0){ if(pk==='rouge') robe = age<=3?0:age<=8?1:age<=15?2:3; if(pk==='blanc') robe = age<=3?(pr.boise>=3?1:0):age<=8?1:age<=15?2:3; }
  if(pk==='rouge'){ const r=has('rouges'), n=has('noirs'); fruit = r&&!n?'rouges':n&&!r?'noirs':null; }
  if(pk==='blanc'){ if(/chablis|muscadet|sancerre|pouillyfume|entredeuxmers/.test(txt)) fruit='verts'; else { const v=has('verts'), j=has('jaunes'); fruit = v&&!j?'verts':j&&!v?'jaunes':null; } }
  if(pk==='bulles'){ if(/prosecco|asti|lambrusco/.test(txt)) fruit='fruit'; else if(/champagne|millesim/.test(txt)) fruit='levures'; }
  if(pk==='whisky'){ if(pr.tourbe>=3 || /islay|tourb|peat|smok|laphroaig|ardbeg|lagavulin|caolila|kilchoman|talisker|portcharlotte|octomore/.test(txt)) fruit='oui'; else if(pr.tourbe || /speyside|bourbon|glenfiddich|macallan|glenlivet|balvenie/.test(txt)) fruit='non'; }
  if(pk==='rhum'){ if(/agricole|martinique|guadeloupe|vesou|reunion|mariegalante/.test(txt)) fruit='canne'; else if(/jamai|barbad|guyan|demerara|cuba|melasse|panama|guatemala|venezuel|dominican/.test(txt)) fruit='melasse'; }
  if(pk==='brandy'){ if(/\bxo\b|hors d.age|extra|\b(20|25|30) ans/.test(low)) fruit='rancio'; else if(/\bvs\b|vsop|\bfine\b/.test(low)) fruit='fruit'; }
  const m = {}, lvl = x => Math.max(1, Math.min(5, Math.round(x)));
  if(w.kind!=='spirit'){
    if(f.known){ m.acidite = lvl(f.acid); m.corps = lvl(f.body); if(pk==='rouge') m.tanins = lvl(f.tan); else m.sucre = lvl(f.sweet); }
    if(pr.boise) m.boise = lvl(pr.boise);
    if(pk==='rouge' && w.abv){ const a=+String(w.abv).replace(',','.'); if(a) m.alcool = a<11.5?1:a<12.5?2:a<14?3:a<15?4:5; }
  } else { if(pr.tourbe) m.tourbe = lvl(pr.tourbe); if(pr.boise) m.boise = lvl(pr.boise); if(pr.sucre) m.douceur = lvl(pr.sucre); if(pr.corps) m.texture = lvl(pr.corps); }
  const src = Object.keys(pr).length ? 'la fiche de ce vin' : gs.length ? 'ses cépages' : 'son type';
  return {pk, robe, fruit, m, src, aromas: arr(w.aromas)};
}
function coachScore(ts, w){
  const X = expectOf(w), P = PROFILES[ts.profile]||PROFILES.rouge, c = ts.coach||{}, parts = [];
  const sc = d => d===0?1:d===1?.6:0;
  if(X.robe!=null && ts.robe.teinte){ const d=Math.abs(P.robe.findIndex(r=>r[0]===ts.robe.teinte)-X.robe); parts.push(['Couleur', sc(d), [['Teinte', ts.robe.teinte, P.robe[X.robe][0], d]]]); }
  if(X.fruit && c.fruit){ const opts = FRUITQ[X.pk]||FRUITQ.rouge, lab = k => ((opts.find(o=>o[0]===k)||[])[1]||k); parts.push([X.pk==='whisky'?'Tourbe':X.pk==='rhum'?'Style de rhum':'Famille de fruits', c.fruit===X.fruit?1:0, [['Réponse', lab(c.fruit), lab(X.fruit), c.fruit===X.fruit?0:2]]]); }
  if(X.aromas.length && ts.nez.ar.length){ const found = X.aromas.reduce((s,a)=>s+aromaHit(a, ts.nez.ar, P.wheel),0); parts.push(['Arômes', Math.min(1, found/Math.min(3,X.aromas.length)), null]); }
  const ks = P.mouth.filter(m=>X.m[m[0]]!=null && ts.bouche[m[0]]);
  if(ks.length) parts.push(['Bouche', ks.reduce((a,[k])=>a+sc(Math.abs(ts.bouche[k]-X.m[k])),0)/ks.length, ks.map(([k,l,words])=>[l, words[ts.bouche[k]-1], words[X.m[k]-1], Math.abs(ts.bouche[k]-X.m[k])])]);
  if(!parts.length) return null;
  return {pct: Math.round(parts.reduce((a,b)=>a+b[1],0)/parts.length*100), parts};
}
/* détail du bilan : pour chaque critère, ta réponse et celle attendue */
function coachParts(r){
  return r.parts.map(([k,s,rows])=>`<div class="hbar"><b>${k}</b><span class="track"><i style="width:${Math.max(3,Math.round(s*100))}%;background:${s>=.8?'var(--ok)':s>=.5?'var(--blanc)':'var(--rouge)'}"></i></span><em>${Math.round(s*100)} %</em></div>`
    + (arr(rows).length ? `<div class="cmpr" style="margin:2px 0 10px"><span class="h"></span><span class="h">Toi</span><span class="h">Attendu</span><i></i>${rows.map(([l,u,e,d])=>`<span>${esc(l)}</span><span>${esc(u)}</span><span>${esc(e)}</span><i class="${d===0?'ok':d===1?'mid':'ko'}"></i>`).join('')}</div>` : '')).join('');
}
function coachCard(ts, w, st, P){
  const X = expectOf(w), C = L2.COACH[X.pk] || L2.COACH.rouge, c = ts.coach;
  const box = body => `<div class="card coach"><div class="ch">${I.spark}<span>Coach</span></div>${body}</div>`;
  if(st==='Robe' || st==='Couleur'){
    let b = `<div class="q">${esc(C.robe)}</div>`;
    if(ts.robe.teinte && X.robe!=null){ const i = P.robe.findIndex(r=>r[0]===ts.robe.teinte), d = Math.abs(i-X.robe), age = YEAR()-w.vintage;
      b += `<p class="expl">${d===0?'Bien vu. ':d===1?'Pas loin. ':'Étonnant. '}Pour un vin de ${age<2?'moins de 2 ans':age+' ans'}, on attend plutôt « ${esc(P.robe[X.robe][0].toLowerCase())} ».${d>1?' Vérifie devant un fond blanc, verre incliné : la couleur se lit sur le bord.':''}</p>`; }
    else if(ts.robe.teinte) b += `<p class="expl">Noté. Sans millésime, je ne peux pas comparer : retiens simplement ce que tu vois.</p>`;
    return box(b);
  }
  if(st==='Nez'){
    const opts = FRUITQ[X.pk] || FRUITQ.rouge, lab = k => ((opts.find(o=>o[0]===k)||[])[1]||'').toLowerCase();
    let b = `<div class="q">${esc(C.nez[0])}</div><div class="sub">${esc(C.nez[1])}</div><div class="opt">${opts.map(([k,l])=>`<button class="${c.fruit===k?'on':''}" data-act="coachq" data-v="${k}">${l}</button>`).join('')}</div>`;
    if(c.fruit){
      const g = arr(w.grapes)[0], gf = g && grapeFiche(g.n);
      b += `<p class="expl">${X.fruit==null?'Je n’ai pas de référence sûre pour cette bouteille : fie-toi à ton nez.':c.fruit===X.fruit?`Oui : d’après ${X.src}, on attend plutôt ${lab(X.fruit)}.`:`D’après ${X.src}, on attendrait plutôt ${lab(X.fruit)}. Sens de nouveau en y pensant.`}${gf?` Repères pour ce cépage (${esc(gf[0].toLowerCase())}) : ${esc(gf[3].toLowerCase().replace(/\.$/,''))}.`:''}</p>`;
    }
    b += `<p class="tip">${esc(C.tips[(ts.wine.length+ts.step)%C.tips.length])}</p>`;
    return box(b);
  }
  if(st==='Bouche'){
    const ks = P.mouth.filter(m=>X.m[m[0]]!=null);
    if(!ks.length) return box(`<div class="q">Prends une petite gorgée, garde-la quelques secondes en aspirant un filet d’air, puis place chaque curseur.</div><p class="expl">Je n’ai pas de profil attendu pour cette bouteille. Complète sa fiche avec l’IA pour que je puisse comparer la prochaine fois.</p>`);
    if(!c.bouche) return box(`<div class="q">Place d’abord chaque curseur, sans trop réfléchir. Ensuite, compare avec le profil attendu.</div><div class="btns" style="padding:12px 0 0"><button class="btn alt sm" data-act="coachb">Comparer</button></div>`);
    let worst = null, wd = 0;
    const rows = ks.map(([k,l,words])=>{ const u=ts.bouche[k], e=X.m[k], d=Math.abs(u-e); if(d>wd){ wd=d; worst=k; } return `<span>${l}</span><span>${esc(words[u-1])}</span><span>${esc(words[e-1])}</span><i class="${d===0?'ok':d===1?'mid':'ko'}"></i>`; }).join('');
    return box(`<div class="cmpr"><span class="h">Critère</span><span class="h">Toi</span><span class="h">Attendu</span><i></i>${rows}</div><p class="expl">${worst&&wd>=2?esc(MTIPS[worst]||'')+' ':''}Profil attendu d’après ${X.src} : un repère, pas une vérité. Chaque bouteille a sa personnalité.</p><div class="btns" style="padding:8px 0 0"><button class="btn alt sm" data-act="coachb">Masquer</button></div>`);
  }
  if(st==='Conclusion'){
    const r = coachScore(ts, w); if(!r) return '';
    let b = `<div class="q">Bilan : ${r.pct} % de concordance</div>${coachParts(r)}`;
    if(X.aromas.length) b += `<div class="sub" style="margin-top:12px">Arômes attendus</div>${aromaTags(X.aromas, ts.nez.ar, P.wheel)}`;
    b += `<p class="expl">${r.pct>=80?'Très bon œil, bon nez : tu lis ce vin comme un pro.':r.pct>=50?'Bonne base. Les écarts sont normaux : chaque bouteille, chaque millésime a son caractère.':'C’est normal au début : refais l’exercice avec des vins très typés (un sauvignon de Loire, une syrah du Rhône), les repères viennent vite.'}</p>`;
    return box(b);
  }
  return '';
}

/* ---------- défi « devine le vin » ---------- */
function guessQs(w){
  const qs = [], f = PAIR.feat(w), pk = profileKey(w), X = expectOf(w), g0 = arr(w.grapes).slice().sort((a,b)=>(+b.p||0)-(+a.p||0))[0];
  if(w.kind!=='spirit' && g0 && g0.n){ const col = w.color==='blanc'||w.color==='bulles' ? 'blanc' : 'rouge';
    const pool = LR.GRAPES.filter(g=>g[1]===col && !arr(w.grapes).some(x=>norm(x.n)===norm(g[0]))).map(g=>g[0]); const {o,a} = qOpts(cap(g0.n), pool);
    qs.push({q:'Quel est son cépage principal ?', o, a, e:`${grapesTxt(w)}.`}); }
  if(w.kind!=='spirit' && f.known){ const o = ['Léger et frais','Moyen, équilibré','Puissant et structuré'];
    qs.push({q:'En bouche, à quoi t’attendre ?', o, a: f.body<2.5?0:f.body<3.6?1:2, e: w.style || `Estimation d’après ${X.src}.`}); }
  if(X.fruit && (pk==='whisky'||pk==='rhum')){ const opts = FRUITQ[pk];
    qs.push({q: pk==='whisky'?'Est-il tourbé ?':'De quel style de rhum s’agit-il ?', o: opts.map(x=>x[1]), a: opts.findIndex(x=>x[0]===X.fruit), e: pk==='whisky'?(X.fruit==='oui'?'Oui : attends-toi à la fumée et à la tourbe.':'Non : fruit, malt et fût avant tout.'):(X.fruit==='canne'?'Agricole : jus de canne frais, notes végétales.':'Traditionnel, issu de la mélasse : plus rond, caramel et fruits mûrs.')}); }
  if(arr(w.aromas).length){ const wh = (PROFILES[pk]||PROFILES.rouge).wheel, ans = pick(w.aromas,1)[0];
    const hit = a => w.aromas.some(x=>norm(x).includes(norm(a))||norm(a).includes(norm(x)));
    const pool = wh.filter(F=>!F.subs.some(s=>s[1].some(hit))).flatMap(F=>F.subs.flatMap(s=>s[1]));
    if(pool.length>=3){ const {o,a} = qOpts(cap(ans), pool); qs.push({q:'Lequel de ces arômes as-tu le plus de chances d’y trouver ?', o, a, e:`Arômes typiques : ${w.aromas.join(', ')}.`}); } }
  if(w.kind!=='spirit'){ const cats = PAIR.CATS.map(c=>({c, s:PAIR.score(w,c)})).sort((a,b)=>b.s-a.s);
    if(cats.length>4 && cats[0].s>=70){ const ans = cats[0].c, o = shuffle([ans].concat(cats.slice(-3).map(x=>x.c)));
      qs.push({q:'Avec quel plat ira-t-il le mieux ?', o:o.map(c=>c.name), a:o.indexOf(ans), e:`${ans.name} : ${ans.why.charAt(0).toLowerCase()+ans.why.slice(1)}`}); } }
  if(w.drinkTo && w.kind!=='spirit'){ const y = +w.drinkTo, o = [...new Set([y-6, y, y+6, y+14])].sort((a,b)=>a-b);
    qs.push({q:'Jusqu’à quand sera-t-il à son meilleur ?', o:o.map(String), a:o.indexOf(y), e:`Fenêtre estimée : ${w.drinkFrom||'dès maintenant'} à ${y}.`}); }
  if(w.priceMin){ const lo = +w.priceMin, hi = +(w.priceMax||w.priceMin), band = k => [Math.max(3,Math.round(lo*k)), Math.max(4,Math.round(hi*k))];
    const o = [band(.35), [lo,hi], band(2.2), band(4.5)].map(([a,b])=>a===b?`${a} €`:`${a} à ${b} €`);
    qs.push({q:'Combien coûte-t-il habituellement ?', o, a:1, e:`Prix habituel estimé : ${o[1]}.`}); }
  return qs;
}
function startGuess(src, id){
  const w = src==='draft' ? (S.draft && S.draft.w) : W.get(id); if(!w) return;
  const qs = guessQs(w);
  if(qs.length<2){ toast('Pas assez d’informations sur ce vin : complète sa fiche avec l’IA'); return; }
  S.guess = {src, id, qs, ans:{}, saved:false}; push({t:'guess'});
}
function vGuess(){
  const G = S.guess; if(!G) return hdr('Défi');
  const w = G.src==='draft' ? S.draft && S.draft.w : W.get(G.id); if(!w) return hdr('Vin introuvable');
  let h = hdr('Devine le vin',{small:esc(label(w))});
  h += `<div class="pad prose"><p>Avant de lire la fiche, réponds avec ton intuition et ce que tu sais. 10 points par bonne réponse.</p></div>`;
  G.qs.forEach((q,qi)=>{ const a = G.ans[qi];
    h += `<div class="card"><div style="font-size:12px;color:var(--mute)">QUESTION ${qi+1} SUR ${G.qs.length}</div><div style="font-size:16px;margin-top:6px">${esc(q.q)}</div><div class="qopt">${q.o.map((o,i)=>`<button class="${a==null?'':i===q.a?'good':a===i?'bad':''}" data-act="ga" data-k="${qi}" data-v="${i}">${esc(o)}</button>`).join('')}</div>${a!=null?`<p class="expl">${a===q.a?'Exact. ':'Non. '}${esc(q.e)}</p>`:''}</div>`; });
  if(Object.keys(G.ans).length===G.qs.length){ const ok = G.qs.filter((q,i)=>G.ans[i]===q.a).length;
    h += `<div class="big-score">${ok*10}<small> pts</small></div><p class="prose pad" style="text-align:center">${ok===G.qs.length?'Sans faute, bravo !':ok>=G.qs.length/2?`${ok} bonnes réponses sur ${G.qs.length}.`:`${ok} sur ${G.qs.length} : la fiche va t’apprendre plein de choses.`}</p><div class="btns"><button class="btn" data-act="back">Voir la fiche</button></div>`; }
  return h;
}
function showScanRes(){
  S.stack = [{t:'scanres'}];
  if(S.set.defiScan && S.draft && !S.draft.matchId){ const qs = guessQs(S.draft.w); if(qs.length>=2){ S.guess = {src:'draft', qs, ans:{}, saved:false}; S.stack.push({t:'guess'}); } }
  render(true);
}
/* choisir un vin du journal pour un exercice */
function vPickW(v){
  const ws = [...W.values()].sort((a,b)=>(tastingsOf(a.id).length?1:0)-(tastingsOf(b.id).length?1:0) || b.updated-a.updated);
  let h = hdr(v.m==='guess'?'Devine le vin':'Dégustation avec le coach',{small:'Choisis une bouteille'});
  if(v.m==='guess') h += `<div class="pad prose"><p>Sur une bouteille que tu viens de scanner ou d’acheter : des questions sur son cépage, son style, ses arômes, sa garde et son prix, avant de lire la fiche.</p></div>`;
  h += `<div class="pad">${ws.map(w=>wineRow(w, tastingsOf(w.id).length?'':'<span class="pill">pas goûté</span>', null, v.m==='guess'?'guessw':'taste')).join('') || '<div class="empty">Aucun vin pour l’instant : scanne d’abord une bouteille.</div>'}</div>`;
  return h;
}

/* ---------- leçon du jour ---------- */
function dailyLesson(){
  const d = dayN(), k = d%5, i = Math.floor(d/5);
  if(k===0){ const g = LR.GRAPES[i%LR.GRAPES.length]; return {key:'c:'+g[0], kind:'Cépage', title:g[0], txt:g[7], k:'c', id:g[0]}; }
  if(k===1){ const g = LR.GLOSS[(i*7)%LR.GLOSS.length]; return {key:'g:'+g[0], kind:'Mot du jour', title:g[0], txt:`${String(g[1]).replace(/\.$/,'')}. ${g[2]}`, k:'g'}; }
  if(k===2){ const r = LR.REGIONS[i%LR.REGIONS.length]; return {key:'r:'+r[0], kind:'Région', title:r[1], txt:r[3], k:'r', id:r[0]}; }
  if(k===3){ const c = L2.CMP[i%L2.CMP.length]; return {key:'x:'+c[0], kind:'Comparer', title:c[1], txt:c[4], k:'x', id:c[0]}; }
  const f = L2.FAB[i%L2.FAB.length]; return {key:'f:'+f[0], kind:'Fabrication', title:f[1], txt:f[3], k:'f', id:f[0]};
}
function dailyCard(){
  const D = dailyLesson(), read = Ldef().dl[today()];
  return `<div class="card"><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mute)"><span>LEÇON DU JOUR · ${esc(D.kind.toUpperCase())}</span><span>${read?`<span class="pill ok">lue</span>`:'2 min'}</span></div>
    <div style="font:700 20px var(--hd);margin-top:8px">${esc(D.title)}</div><p class="prose" style="margin:6px 0 0">${esc(D.txt)}</p>
    <div class="btns" style="padding:12px 0 0"><button class="btn ${read?'alt':''} sm" data-act="dlopen" data-k="${D.k}" data-id="${esc(D.id||'')}">${D.k==='g'?(read?'Retenu':'J’ai retenu'):'Lire la fiche'}</button></div></div>`;
}

/* ---------- comparatifs ---------- */
function vCmps(){
  let h = hdr('Comparer',{small:'Apprendre par contraste'});
  ['Vins','Spiritueux'].forEach(g=>{ h += `<div class="lbl">${g}</div><div class="pad">${L2.CMP.filter(c=>c[7]===g).map(c=>`<button class="row" data-act="cmp" data-id="${c[0]}"><span class="m"><b>${esc(c[1])}</b><span>${esc(c[2])} · ${esc(c[3])}</span></span><span class="chev">${I.chev}</span></button>`).join('')}</div>`; });
  return h;
}
function vCmp(v){
  const c = L2.CMP.find(x=>x[0]===v.id); if(!c) return hdr('Comparatif introuvable');
  let h = hdr(esc(c[1]),{small:'Comparer'});
  h += `<div class="pad"><p class="prose" style="font-size:16px;color:var(--ink)">${esc(c[4])}</p></div>`;
  h += `<div class="cmpt"><span></span><b>${esc(c[2])}</b><b>${esc(c[3])}</b>${c[5].map(([k,a,b])=>`<span>${esc(k)}</span><span>${esc(a)}</span><span>${esc(b)}</span>`).join('')}</div>`;
  h += `<div class="card" style="background:#2A1A1E"><div style="font-size:12px;color:var(--rouge)">À L’AVEUGLE</div><div style="margin-top:6px">${esc(c[6])}</div></div>`;
  h += `<div class="card"><div style="font-size:12px;color:var(--mute)">DÉFI PRATIQUE</div><div style="margin-top:6px">Goûte-les côte à côte, en mode guidé, et compare tes deux fiches.</div></div>`;
  return h;
}

/* ---------- fabrication ---------- */
function vFabs(){
  let h = hdr('Fabrication',{small:'Comment naissent vins et spiritueux'});
  ['Vin','Spiritueux'].forEach(g=>{ h += `<div class="lbl">${g==='Vin'?'Vins':'Spiritueux'}</div><div class="pad">${L2.FAB.filter(f=>f[2]===g).map(f=>`<button class="row" data-act="fab" data-id="${f[0]}"><span class="m"><b>${esc(f[1])}</b><span>${f[4].length} étapes</span></span><span class="chev">${I.chev}</span></button>`).join('')}</div>`; });
  return h;
}
function fabSVG(steps, color){
  const H = 54, w = 300, n = steps.length;
  let s = `<svg viewBox="0 0 ${w} ${n*H}" width="100%" role="img" aria-label="Schéma des étapes">`;
  s += `<line x1="22" y1="22" x2="22" y2="${(n-1)*H+22}" stroke="${color}" stroke-width="2" stroke-dasharray="3 4" opacity=".6"/>`;
  steps.forEach(([t],i)=>{ const y = i*H+22;
    s += `<circle cx="22" cy="${y}" r="15" fill="#0E1013" stroke="${color}" stroke-width="2"/><text x="22" y="${y+5}" text-anchor="middle" font-size="13" font-weight="700" fill="${color}" font-family="Space Grotesk">${i+1}</text>`;
    s += `<rect x="48" y="${y-17}" width="${w-50}" height="34" rx="10" fill="#181B20"/><text x="60" y="${y+5}" font-size="14" font-weight="600" fill="#F2F3F5" font-family="Inter">${esc(t)}</text>`;
    if(i<n-1) s += `<path d="M18 ${y+30} L22 ${y+36} L26 ${y+30}" fill="none" stroke="${color}" stroke-width="2"/>`; });
  return s + '</svg>';
}
function vFab(v){
  const f = L2.FAB.find(x=>x[0]===v.id); if(!f) return hdr('Fiche introuvable');
  const color = f[2]==='Vin' ? (f[0]==='blanc'||f[0]==='bulles'?'var(--blanc)':f[0]==='rose'?'var(--rose)':'var(--rouge)') : 'var(--amber)';
  let h = hdr(esc(f[1]),{small:'Fabrication'});
  h += `<div class="pad"><p class="prose" style="font-size:16px;color:var(--ink)">${esc(f[3])}</p></div>`;
  h += `<div class="card fab">${fabSVG(f[4], color)}</div>`;
  h += `<div class="sec"><div class="sh">Étape par étape</div>${f[4].map(([t,x],i)=>`<div class="row"><span class="m"><b style="white-space:normal">${i+1}. ${esc(t)}</b><em>${esc(x)}</em></span></div>`).join('')}</div>`;
  h += `<div class="card" style="background:#2A1A1E"><div style="font-size:12px;color:var(--rouge)">À RETENIR</div>${f[5].map(x=>`<div style="margin-top:6px">${esc(x)}</div>`).join('')}</div>`;
  return h;
}

/* ---------- parcours de dégustation (progression lue dans le journal) ---------- */
const textOf = w => norm([w.appellation,w.region,w.subregion,w.country,arr(w.grapes).map(g=>g.n).join(' '),w.category,w.name,w.producer,w.type].join(' '));
function pathProgress(p){
  const tasted = [...W.values()].filter(w=>tastingsOf(w.id).length), used = new Set();
  return p[4].map(st=>{ const kws = st[1].split('|');
    const w = tasted.find(w=>!used.has(w.id) && kws.some(k=>k[0]==='=' ? norm(w.appellation)===norm(k.slice(1)) : textOf(w).includes(norm(k))));
    if(w) used.add(w.id); return w||null; });
}
function vPaths(){
  let h = hdr('Parcours de dégustation',{small:'Des bouteilles à goûter dans l’ordre'});
  h += `<div class="pad prose"><p>Chaque parcours se coche tout seul quand tu notes une bouteille qui correspond dans ton journal.</p></div>`;
  ['Vins','Spiritueux'].forEach(g=>{ h += `<div class="lbl">${g}</div><div class="pad">${L2.PATHS.filter(p=>p[2]===g).map(p=>{ const pr = pathProgress(p), n = pr.filter(Boolean).length;
    return `<button class="row" data-act="path" data-id="${p[0]}"><span class="m"><b>${esc(p[1])}</b><span>${n} / ${pr.length}${n===pr.length?' · terminé':''}</span><span class="track" style="margin-top:6px;display:block"><i style="width:${Math.max(2,n/pr.length*100)}%;background:${g==='Vins'?'var(--rouge)':'var(--amber)'}"></i></span></span><span class="chev">${I.chev}</span></button>`; }).join('')}</div>`; });
  return h;
}
function vPath(v){
  const p = L2.PATHS.find(x=>x[0]===v.id); if(!p) return hdr('Parcours introuvable');
  const pr = pathProgress(p), n = pr.filter(Boolean).length;
  let h = hdr(esc(p[1]),{small:`${n} sur ${pr.length} · parcours de dégustation`});
  h += `<div class="pad"><p class="prose" style="font-size:16px;color:var(--ink)">${esc(p[3])}</p></div>`;
  h += `<div class="pad">${p[4].map((st,i)=>{ const w = pr[i];
    return w ? wineRow(w, `<span class="pill ok">${I.check}</span>`, `${i+1}. ${st[0]}`) : `<div class="row"><span class="th" style="color:var(--mute);font:700 16px var(--hd)">${i+1}</span><span class="m"><b style="white-space:normal">${esc(st[0])}</b><em>${esc(st[2])}</em></span><span class="pill">à goûter</span></div>`; }).join('')}</div>`;
  h += `<p class="note">Astuce : scanne la bouteille chez ton caviste et ajoute-la à tes envies pour ne pas l’oublier.</p>`;
  return h;
}

/* ---------- examens blancs type WSET ---------- */
function examList(n){
  const E = L2.EXAMS[n], pool = [], lv = n===1 ? [0] : n===2 ? [0,1] : [2,3];
  const bank = n===3 ? L2.EXAM[3].concat(pick(L2.EXAM[2],10)) : L2.EXAM[n];
  bank.forEach(q=>pool.push(Object.assign({th:'Examen'}, shufQ(q))));
  lv.forEach(i=>LR.LEVELS[i].lessons.forEach(x=>x.quiz.forEach(q=>pool.push(Object.assign({th:'Parcours'}, shufQ(q))))));
  const list = shuffle(pool).slice(0, E.n), gens = n===1 ? ['Cépages','Arômes','Vocabulaire','Nez'] : Object.keys(GEN); let guard = 0;
  while(list.length < E.n && guard++ < 300){ const g = GEN[pick(gens,1)[0]](); if(g && g.o.length>=2 && !list.some(x=>x.q===g.q)) list.push(g); }
  return list;
}
function vExams(){
  const L = Ldef();
  let h = hdr('Préparer le WSET',{small:'Examens blancs'});
  h += `<div class="pad prose"><p>Le WSET (Wine &amp; Spirit Education Trust) est la certification internationale de référence. Ces examens blancs reprennent le format de ses QCM : nombre de questions, durée conseillée et seuil de réussite.</p></div>`;
  [1,2,3].forEach(n=>{ const E = L2.EXAMS[n], tries = L.exams.filter(e=>e.lvl===n), best = tries.length ? Math.max(...tries.map(e=>e.pct)) : null;
    h += `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font:700 18px var(--hd)">${E.name}</b>${best!=null?`<span class="pill ${best>=E.pass?'ok':'warn'}">meilleur : ${best} %</span>`:''}</div><div style="font-size:13px;color:var(--mute);margin-top:4px">${esc(E.desc)}</div><div style="font-size:13px;margin-top:8px">${E.n} questions · ${E.min} min conseillées · réussite à ${E.pass} %</div><div class="btns" style="padding:12px 0 0"><button class="btn sm" data-act="exam" data-v="${n}">${tries.length?'Repasser':'Commencer'}</button></div></div>`; });
  h += `<p class="note">Questions inspirées du programme public du WSET, rédigées avec l’IA : ce n’est pas un examen officiel. Tes erreurs reviennent ensuite dans les révisions.</p>`;
  return h;
}

/* ---------- rang, points et badges ---------- */
function xp(){
  const L = Ldef(); let x = 0;
  x += Object.keys(L.done).length*20 + Object.values(L.quiz).reduce((a,r)=>a+(r.ok||0)*2,0);
  x += T.length*10 + T.filter(t=>t.mode==='guidé').length*5 + L.coach.length*10;
  x += L.blind.length*20 + L.guess.reduce((a,g)=>a+g.ok*5,0);
  x += Object.values(L.nose.ar).reduce((a,b)=>a+b,0)*3 + Object.keys(L.dl).length*5;
  x += Object.values(L.levels).filter(Boolean).length*50 + L.exams.filter(e=>e.pass).length*80 + L.revOk*3;
  return x;
}
function rankOf(){ const x = xp(), R = L2.RANKS; let i = 0; while(i+1<R.length && x>=R[i+1][0]) i++; const next = R[i+1]; return {x, i, name:R[i][1], next, pct: next ? Math.round((x-R[i][0])/(next[0]-R[i][0])*100) : 100}; }
function badgeState(){
  const L = Ldef(), grapes = new Set(), countries = new Set();
  T.forEach(t=>{ const w=W.get(t.wine); if(!w) return; arr(w.grapes).forEach(g=>grapes.add(norm(g.n))); if(w.country) countries.add(norm(w.country)); });
  const noseDays = Object.values(L.nose.days).filter(x=>arr(x).length).length;
  const has = {first:T.length>=1, ten:T.length>=10, fifty:T.length>=50, guided:T.filter(t=>t.mode==='guidé').length>=5, coach:L.coach.filter(c=>c.pct>=70).length>=3,
    nose7:noseDays>=7, nose30:Object.keys(L.nose.ar).length>=30, blind:L.blind.some(b=>b.score>=80), guess:L.guess.some(g=>g.ok===g.n), lvl1:!!L.levels[1], lvl4:[1,2,3,4].every(n=>L.levels[n]),
    exam:L.exams.some(e=>e.pass), path:L2.PATHS.some(p=>pathProgress(p).every(Boolean)), grapes10:grapes.size>=10, countries5:countries.size>=5, daily7:Object.keys(L.dl).length>=7, rev:L.revOk>=20};
  return L2.BADGES.map(b=>({b, on:!!has[b[0]]}));
}

/* ---------- accueil Apprendre : quatre segments ---------- */
const LSEGS = [['jour','Aujourd’hui'],['deg','Déguster'],['theo','Théorie'],['prog','Progrès']];
function levelCard(){
  const c = curLevel(), next = c.L.lessons.find(x=>!S.L.done[x.id]);
  return `<div class="lv"><div class="top"><span>NIVEAU ${c.L.n} SUR 4</span><span>${c.pct} %</span></div><h3>${c.L.name}</h3><div style="font-size:13px;color:var(--mute)">${c.L.goal}</div><div class="track"><i style="width:${c.pct}%;background:var(--rouge)"></i></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;gap:10px">${next?`<div><div style="font-size:12px;color:var(--mute)">Leçon suivante · ${next.min} min</div><div style="font-weight:600">${esc(next.title)}</div></div><button class="btn sm" data-act="lesson" data-id="${next.id}">Continuer</button>`:c.ok?`<div style="font-weight:600">Parcours terminé, bravo.</div>`:`<div><div style="font-size:12px;color:var(--mute)">Toutes les leçons sont faites</div><div style="font-weight:600">Quiz final du niveau ${c.L.n}</div></div><button class="btn sm" data-act="lvlquiz" data-v="${c.L.n}">Passer</button>`}</div></div>`;
}
function vLearn(){
  Ldef(); const sg = S.lseg || 'jour';
  let h = hdr('Apprendre');
  h += `<div class="chips scroll pad" style="margin-top:12px">${LSEGS.map(([k,l])=>`<button class="chip ${sg===k?'on':''}" data-act="lseg" data-v="${k}">${l}</button>`).join('')}</div>`;
  if(sg==='jour'){
    const due = revDue().length, st = noseStreak(), nz = noseToday(), doneN = arr(S.L.nose.days[today()]).length;
    h += levelCard();
    h += dailyCard();
    const qd = dailyQuestion();
    if(qd){ const a = S.daily;
      h += `<div class="card"><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mute)"><span>QUESTION DU JOUR · ${esc(qd.th.toUpperCase())}</span></div>
        <div style="font-size:16px;margin-top:8px">${esc(qd.q)}</div><div class="qopt">${qd.o.map((o,i)=>`<button class="${a==null?'':i===qd.a?'good':a===i?'bad':''}" data-act="daily" data-v="${i}">${esc(o)}</button>`).join('')}</div>${a!=null?`<p class="expl">${esc(qd.e)}</p>`:''}</div>`; }
    h += `<div class="card"><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mute)"><span>NEZ DU JOUR</span><span>${doneN} / 3${st?` · série ${st} j`:''}</span></div><div class="chips" style="margin-top:10px">${nz.map(n=>`<span class="tag" style="${arr(S.L.nose.days[today()]).includes(n[0])?'background:#13281E;color:var(--ok)':''}">${esc(n[0])}</span>`).join('')}</div><div class="btns" style="padding:12px 0 0"><button class="btn alt sm" data-act="nose">S’entraîner</button></div></div>`;
    if(due) h += `<div class="stack">${banner('rev',`Révisions · ${due} question${due>1?'s':''}`,'Les notions que tu as ratées reviennent au bon moment')}</div>`;
  }
  if(sg==='deg'){
    h += `<div class="card coach"><div class="ch">${I.spark}<span>Coach de dégustation</span></div><div class="q" style="font-weight:500">Pendant chaque dégustation guidée, une question par étape, puis un bilan qui compare ce que tu as trouvé au profil attendu du vin.</div>
      <div class="opt"><button class="${coachOn()?'on':''}" data-act="coachset" data-v="1">Activé</button><button class="${coachOn()?'':'on'}" data-act="coachset" data-v="0">Désactivé</button></div>
      <div class="btns" style="padding:12px 0 0"><button class="btn sm" data-act="pickw" data-v="taste">Déguster avec le coach</button></div></div>`;
    h += `<div class="stack">${banner('pickw','Devine le vin','Cépage, style, arômes, garde, prix : réponds avant de lire la fiche','data-v="guess"')}</div>`;
    h += `<div class="card" style="margin-top:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><b style="font-size:14px">Défi après chaque scan</b><div style="font-size:13px;color:var(--mute)">Le défi s’affiche avant la fiche du vin scanné</div></div><div class="tg"><button class="${S.set.defiScan?'on':''}" data-act="defiset" data-v="1">Oui</button><button class="${S.set.defiScan?'':'on'}" data-act="defiset" data-v="0">Non</button></div></div></div>`;
    h += `<div class="stack">${banner('nose','Entraînement du nez','Trois arômes par jour à sentir chez toi, et un quiz')}${banner('blind','Dégustation à l’aveugle','Un ami choisit le vin, tu devines cépage, région et millésime')}${banner('paths','Parcours de dégustation','La Bourgogne en 6 bouteilles, les whiskies d’Écosse…')}</div>`;
    const hist = [].concat(S.L.coach.map(c=>({d:c.date, w:c.wine, t:'Coach', s:c.pct+' %'})), S.L.guess.map(g=>({d:g.date, n:g.name, t:'Devine', s:`${g.ok}/${g.n}`})), S.L.blind.map(b=>({d:b.date, w:b.wine, t:'Aveugle', s:b.score+' %'}))).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,6);
    if(hist.length) h += `<div class="sec"><div class="sh">Derniers exercices</div>${hist.map(x=>{ const w = x.w && W.get(x.w); return `<div class="row"><span class="m"><b>${esc(w?label(w):x.n||'—')}</b><span>${x.t} · ${fd(x.d)}</span></span><span class="score">${esc(x.s)}</span></div>`; }).join('')}</div>`;
  }
  if(sg==='theo'){
    h += levelCard();
    h += `<div class="stack">${banner('levels','Parcours par niveaux','16 leçons, de la découverte au niveau type WSET 2 à 3')}</div>`;
    h += `<div class="sec"><div class="sh">Fiches</div><div class="grid3">
      <button data-act="llist" data-v="Régions">${I.carte}Régions</button><button data-act="llist" data-v="Cépages">${sv('<circle cx="9" cy="10" r="3"/><circle cx="15" cy="10" r="3"/><circle cx="12" cy="15" r="3"/><path d="M12 7V3"/>')}Cépages</button><button data-act="llist" data-v="Appellations">${sv('<path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8z"/>')}Appellations</button>
      <button data-act="llist" data-v="Spiritueux">${sv('<path d="M8 3h8l-1 7a3 3 0 0 1-6 0z"/><path d="M12 13v7M9 21h6"/>')}Spiritueux</button><button data-act="gloss">${sv('<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 8h6M8 12h6"/>')}Glossaire</button><button data-act="vint">${sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 4v16"/>')}Millésimes</button>
      <button data-act="fabs">${sv('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7 15h10"/>')}Fabrication</button><button data-act="cmps">${sv('<path d="M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>')}Comparer</button><button data-act="exams">${sv('<path d="M9 4h6v3H9z"/><path d="M7 5H5v16h14V5h-2"/><path d="M8 13l3 3 5-6"/>')}WSET</button></div></div>`;
    h += `<div class="sec"><div class="sh">S’entraîner</div></div><div class="stack" style="padding-top:10px">
      ${banner('quiz','Quiz · 10 questions',`Régions, cépages, appellations, vocabulaire, millésimes, arômes${T.length>=3?' et tes vins':''}`)}
      ${T.length>=3?banner('quizperso','Quiz personnel','Des questions tirées de ton journal'):''}
      ${banner('exams','Examens blancs type WSET','Niveaux 1 à 3 : format, durée et seuil de réussite')}
      ${revDue().length?banner('rev',`Révisions · ${revDue().length}`,'Les questions ratées, au bon moment'):''}</div>`;
  }
  if(sg==='prog'){
    const R = rankOf(), B = badgeState(), nb = B.filter(x=>x.on).length;
    h += `<div class="lv"><div class="top"><span>RANG ${R.i+1} SUR ${L2.RANKS.length}</span><span>${R.x} pts</span></div><h3>${R.name}</h3><div class="track"><i style="width:${R.pct}%;background:var(--blanc)"></i></div><div style="font-size:13px;color:var(--mute);margin-top:8px">${R.next?`Encore ${R.next[0]-R.x} points pour devenir ${R.next[1].toLowerCase()}`:'Rang maximal atteint'}</div></div>`;
    h += `<div class="tiles"><div class="tile"><b>${Object.keys(S.L.done).length}</b><span>leçons</span></div><div class="tile"><b>${noseStreak()}</b><span>jours de nez</span></div><div class="tile"><b>${T.length}</b><span>dégustations</span></div></div>`;
    h += `<div class="sec"><div class="sh">Badges <span style="font:500 13px var(--tx);color:var(--mute)">${nb} / ${B.length}</span></div><div class="bdg">${B.map(({b,on})=>`<div class="${on?'on':''}"><i>${on?I.check:''}</i><b>${esc(b[1])}</b><span>${esc(b[2])}</span></div>`).join('')}</div></div>`;
    const th = ['Régions','Cépages','Appellations','Vocabulaire','Millésimes','Nez','Parcours','Examen','Mes vins'].map(k=>[k,themePct(k)]).filter(x=>x[1]!=null);
    const bl = arr(S.L.blind); if(bl.length) th.push(['À l’aveugle', Math.round(bl.reduce((a,b)=>a+b.score,0)/bl.length)]);
    const co = S.L.coach; if(co.length) th.push(['Coach', Math.round(co.reduce((a,b)=>a+b.pct,0)/co.length)]);
    h += `<div class="sec"><div class="sh">Réussite par thème</div>${th.length?th.map(([k,v])=>`<div class="hbar"><b>${k}</b><span class="track"><i style="width:${Math.max(3,v)}%;background:var(--blanc)"></i></span><em>${v} %</em></div>`).join(''):'<div class="empty">Elle s’affichera après ton premier quiz.</div>'}</div>`;
    h += `<p class="note">Points : leçon 20, dégustation 10 (+5 en guidé), bilan du coach 10, aveugle 20, bonne réponse 2 à 5, arôme travaillé 3, niveau validé 50, examen réussi 80.</p>`;
  }
  h += `<p class="note">Contenus rédigés avec l’IA à partir de connaissances générales, à relire. Inspiré du WSET, ce n’est pas une certification.</p>`;
  return h;
}


/* ---------- fiches théoriques : présentation pédagogique ---------- */
const L3 = LEARN3;
const FI = {
  climat: sv('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',16,2),
  sol: sv('<path d="M3 17l5-6 4 4 3-3 6 5"/><path d="M3 21h18"/>',16,2),
  style: sv('<path d="M8 3h8l-1 7a3 3 0 0 1-6 0z"/><path d="M12 13v7M9 21h6"/>',16,2),
  grape: sv('<circle cx="9" cy="10" r="3"/><circle cx="15" cy="10" r="3"/><circle cx="12" cy="15" r="3"/><path d="M12 7V3"/>',16,2),
  origin: sv('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',16,2),
  plate: sv('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',16,2),
  cold: sv('<path d="M12 2v20M4 6l16 12M20 6L4 18"/>',15,2),
  hot: sv('<circle cx="12" cy="12" r="5"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',15,2),
  dot: sv('<circle cx="12" cy="12" r="3"/>',16,2),
};
const facts = rows => `<div class="facts">${rows.filter(r=>r[1]).map(([ic,k,v])=>`<div><i>${FI[ic]||FI.dot}</i><span><b>${esc(k)}</b>${esc(v)}</span></div>`).join('')}</div>`;
const keysList = (t, l) => l && l.length ? `<div class="sec"><div class="sh">${t}</div><ol class="keys">${l.map(k=>`<li>${esc(k)}</li>`).join('')}</ol></div>` : '';
const dyk = t => t ? `<div class="dyk"><b>Le saviez-vous ?</b><p>${esc(t)}</p></div>` : '';
/* petite carte de situation : le pays, et un point sur la région */
function locator(nodeId, color){
  const n = PG(nodeId), c = n && PLACES.country(nodeId), rings0 = c && c.poly && GEO.poly[c.poly];
  if(!n || !n.ll || !rings0) return '';
  const [lo, la] = n.ll, rings = rings0.filter(r=>r.some(p=>Math.abs(p[0]-lo)<14 && Math.abs(p[1]-la)<11));
  if(!rings.length) return '';
  let x0=1e9, x1=-1e9, y0=1e9, y1=-1e9; rings.forEach(r=>r.forEach(([x,y])=>{ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }));
  const k = Math.cos((y0+y1)/2*Math.PI/180), W = 104, pad = 5, sc = Math.min((W-2*pad)/((x1-x0)*k||1), (W-2*pad)/((y1-y0)||1));
  const ox = (W-(x1-x0)*k*sc)/2, oy = (W-(y1-y0)*sc)/2, P = (x,y) => [(ox+(x-x0)*k*sc).toFixed(1), (oy+(y1-y)*sc).toFixed(1)];
  const d = rings.map(r=>{ const st = Math.max(1, Math.floor(r.length/250)); let s=''; for(let i=0;i<r.length;i+=st){ const q=P(r[i][0],r[i][1]); s+=(s?'L':'M')+q[0]+' '+q[1]; } return s+'Z'; }).join('');
  const [px,py] = P(lo,la);
  return `<svg class="loc" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="Situation de ${esc(n.name)}"><path d="${d}" fill="#2A2F36" stroke="#3A4048" stroke-width=".8"/><circle cx="${px}" cy="${py}" r="10" fill="${color}" opacity=".25"/><circle cx="${px}" cy="${py}" r="4.5" fill="${color}" stroke="#0E1013" stroke-width="1.5"/></svg>`;
}
const fhero = (txt, side) => `<div class="fh"><p>${esc(txt)}</p>${side||''}</div>`;
/* mini quiz de deux questions, gardé le temps de la session */
function ficheQuiz(key, mk){
  const F = S.fq[key] = S.fq[key] || {qs: mk().filter(q=>q && q.o.length>=2 && q.a>=0).slice(0,2), ans:{}};
  if(!F.qs.length) return '';
  return `<div class="sec"><div class="sh">Teste-toi</div></div>` + F.qs.map((q,qi)=>{ const a = F.ans[qi];
    return `<div class="card"><div style="font-size:15px">${esc(q.q)}</div><div class="qopt">${q.o.map((o,i)=>`<button class="${a==null?'':i===q.a?'good':a===i?'bad':''}" data-act="fqa" data-k="${esc(key)}" data-i="${qi}" data-v="${i}">${esc(o)}</button>`).join('')}</div>${a!=null?`<p class="expl">${a===q.a?'Exact. ':'Non. '}${esc(q.e)}</p>`:''}</div>`; }).join('');
}
const linkBtns = l => { const b = l.filter(Boolean); return b.length ? `<div class="stack">${b.join('')}</div>` : ''; };
const R_PATH = {bourgogne:'bourgogne6', bordeaux:'bordeaux6', rhone:'rhone5', loire:'loire5', champagne:'bulles4'};
const R_CMP = {bourgogne:'chablis-meursault', bordeaux:'medoc-stemilion', loire:'sancerre-marlborough', nz:'sancerre-marlborough', champagne:'champagne-cremant', piemont:'barolo-bourgogne', ausud:'vieuxmonde-nouveau', rhone:'vieuxmonde-nouveau', andalousie:'sauternes-porto', douro:'sauternes-porto'};
const S_CMP = {scotch:'speyside-islay', islay:'speyside-islay', bourbon:'bourbon-scotch', agricole:'agricole-melasse', melasse:'agricole-melasse', cognac:'cognac-armagnac', armagnac:'cognac-armagnac'};
const cmpBtn = id => { const c = id && L2.CMP.find(x=>x[0]===id); return c ? banner('cmp', `Comparer : ${esc(c[1])}`, 'Apprendre par contraste', `data-id="${c[0]}"`) : ''; };
const grapeChip = g => { const nm = g.replace(/\(.*?\)/g,'').trim(), f = grapeFiche(nm); return f ? `<button class="chip sm" data-act="fiche" data-k="c" data-id="${esc(f[0])}"><i class="dot" style="background:${COL[f[1]]};width:8px;height:8px"></i>${esc(cap(nm))}</button>` : `<span class="tag">${esc(cap(nm))}</span>`; };

function vFicheR(r){
  const [id,name,node,intro,climat,sols,cep,styles,apps,rep] = r, X = L3.R[id] || [[],''];
  const c = PG(node) ? PLACES.country(node) : null, gs = cep.split(/[;,]/).map(x=>x.trim()).filter(Boolean);
  const g0 = gs[0] && grapeFiche(gs[0].replace(/\(.*?\)/g,'').trim()), col = g0 ? COL[g0[1]] : COL.rouge;
  let h = `<div style="--acc:${col}">` + hdr(esc(name),{small:`Région${c?' · '+esc(c.name):''}`});
  h += fhero(intro, PG(node) ? locator(node, col) : '');
  h += facts([['climat','Climat',climat],['sol','Sols',sols],['style','Styles',styles]]);
  h += keysList('À retenir', X[0]);
  h += `<div class="sec"><div class="sh">Cépages</div><div class="chips" style="margin-top:10px">${gs.map(grapeChip).join('')}</div></div>`;
  h += `<div class="sec"><div class="sh">Appellations principales</div><div class="chips" style="margin-top:10px">${apps.map(a=>{ const n=Object.values(PLACES.G).find(x=>x.lvl!=='pays' && norm(x.name)===norm(a)); return n?`<button class="chip sm" data-act="fiche" data-k="a" data-id="${esc(n.id)}">${esc(a)}</button>`:`<span class="tag">${esc(a)}</span>`; }).join('')}</div></div>`;
  h += dyk(X[1]);
  h += `<div class="sec"><div class="sh">Goûter pour comprendre</div><ol class="keys">${rep.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`;
  h += linkBtns([R_PATH[id] ? banner('path', 'Parcours de dégustation', esc(L2.PATHS.find(p=>p[0]===R_PATH[id])[1]), `data-id="${R_PATH[id]}"`) : '', cmpBtn(R_CMP[id])]);
  h += ficheQuiz('r:'+id, ()=>{ const out = [];
    const ans = cap(first(cep)), o1 = qOpts(ans, LR.REGIONS.filter(x=>x[0]!==id).map(x=>cap(first(x[6]))).filter(x=>!norm(cep).includes(norm(x))));
    out.push({q:`Quel cépage est le plus emblématique de la région ${name} ?`, o:o1.o, a:o1.a, e:`${name} : ${cep}.`, th:'Régions'});
    if(apps.length){ const ap = pick(apps,1)[0], o2 = qOpts(ap, LR.REGIONS.filter(x=>x[0]!==id).flatMap(x=>x[8]));
      out.push({q:`Laquelle de ces appellations se trouve en ${name} ?`, o:o2.o, a:o2.a, e:`${ap} fait partie des appellations de la région ${name}.`, th:'Appellations'}); }
    return out; });
  const ws = PG(node) ? [...W.values()].filter(w=>PL[w.id] && PLACES.anc(PL[w.id]).includes(node)) : [];
  h += `<div class="sec"><div class="sh">Mes vins de cette région</div><div style="margin-top:4px">${myWinesHtml(ws,'Pas encore dans ton journal.')}</div></div>`;
  const vr = Object.keys(LR.VINT.rows).filter(k=>norm(k).includes(norm(name).slice(0,6)));
  h += `<div class="btns">${vr.length?`<button class="btn alt" data-act="vint">Millésimes</button>`:''}${PG(node)?`<button class="btn alt" data-act="mapnode" data-id="${esc(node)}">${I.pin} Sur la carte</button>`:''}</div>`;
  return h + `</div>`;
}
function vFicheC(g){
  const [name,colr,orig,ar,regs,styles,acc,intro] = g, X = L3.C[name] || ['','',''], col = COL[colr] || COL.rouge;
  const f = PAIR.feat({grapes:[{n:name}], color:colr, kind:'vin'});
  const scale = (l, v, lo, hi) => `<div class="pf"><span>${l}</span><span class="scale">${[1,2,3,4,5].map(i=>`<i class="${i<=Math.round(v)?'on':''}"></i>`).join('')}</span><em>${Math.round(v)<=2?lo:Math.round(v)>=4?hi:'Moyen'}</em></div>`;
  let h = `<div style="--acc:${col}">` + hdr(esc(name),{small:`Cépage ${colr}`});
  h += fhero(intro, `<div class="gdisc" style="background:${col}">${FI.grape}</div>`);
  h += `<div class="card"><div style="font-size:12px;color:var(--mute);letter-spacing:.6px">PROFIL TYPE</div>${scale('Corps',f.body,'Léger','Puissant')}${colr==='rouge'?scale('Tanins',f.tan,'Souples','Fermes'):''}${scale('Acidité',f.acid,'Douce','Vive')}</div>`;
  const ars = ar.split(',').map(x=>x.trim()).filter(Boolean);
  h += `<div class="sec"><div class="sh">Arômes typiques</div><div class="chips" style="margin-top:10px">${ars.map(a=>{ const l = aromaLoc(a, REF.WHEEL), c = l ? REF.WHEEL[l.fi].c : 'var(--mute)'; return `<span class="tag"><i class="dot" style="background:${c};width:8px;height:8px;margin-right:6px"></i>${esc(cap(a))}</span>`; }).join('')}</div></div>`;
  if(X[0] || X[1]) h += `<div class="sec"><div class="sh">Selon le climat</div></div><div class="clim"><div><b style="color:#7FA7D9">${FI.cold} Climat frais</b><p>${esc(X[0])}</p></div><div><b style="color:var(--warn)">${FI.hot} Climat chaud</b><p>${esc(X[1])}</p></div></div>`;
  h += facts([['origin','Origine',orig],['style','Styles',styles],['plate','Accords',acc]]);
  const rl = regs.split(',').map(x=>x.trim()).filter(Boolean);
  h += `<div class="sec"><div class="sh">Où le goûter</div><div class="chips" style="margin-top:10px">${rl.map(x=>{ const r = LR.REGIONS.find(r=>norm(r[1])===norm(x) || norm(x).includes(norm(r[1]))); return r ? `<button class="chip sm" data-act="fiche" data-k="r" data-id="${r[0]}">${esc(x)}</button>` : `<span class="tag">${esc(x)}</span>`; }).join('')}</div></div>`;
  h += dyk(X[2]);
  h += ficheQuiz('c:'+name, ()=>{ const out = [];
    const o1 = qOpts(name, LR.GRAPES.filter(x=>x[1]===colr && x[0]!==name).map(x=>x[0])); out.push({q:`Quel cépage évoque : ${ar.toLowerCase()} ?`, o:o1.o, a:o1.a, e:`${name} : ${intro}`, th:'Cépages'});
    const r0 = first(regs), bad = new Set(LR.REGIONS.filter(r=>norm(r[6]).includes(norm(name))).map(r=>norm(r[1])));
    const pool = LR.GRAPES.filter(x=>x[0]!==name).map(x=>first(x[4])).filter(x=>!bad.has(norm(x)) && !norm(regs).includes(norm(x)) && ![...bad].some(b=>norm(x).includes(b)));
    const o2 = qOpts(r0, pool); out.push({q:`Où ce cépage est-il particulièrement réputé ?`, o:o2.o, a:o2.a, e:`${name} : ${regs}.`, th:'Cépages'});
    return out; });
  const ws = [...W.values()].filter(w=>arr(w.grapes).some(x=>norm(x.n)===norm(name) || (norm(name)==='syrah'&&norm(x.n)==='shiraz')));
  h += `<div class="sec"><div class="sh">Mes vins de ce cépage</div><div style="margin-top:4px">${myWinesHtml(ws,'Pas encore dans ton journal.')}</div></div>`;
  return h + `</div>`;
}
function vFicheS(s){
  const [id,name,node,intro,kv,notes] = s, X = L3.S[id] || [[],'',null], col = COL.spirit;
  let h = `<div style="--acc:${col}">` + hdr(esc(name),{small:'Spiritueux'});
  h += fhero(intro, PG(node) ? locator(node, col) : '');
  h += facts(kv.map(([k,x])=>['dot',k,x]));
  h += keysList('À retenir', X[0]);
  if(notes.length) h += `<div class="sec"><div class="sh">Repères de style</div><div class="styles">${notes.map(x=>{ const [a,...b] = x.split(' : '); return `<div><b>${esc(b.length?a:'')}</b><span>${esc(b.length?b.join(' : '):x)}</span></div>`; }).join('')}</div></div>`;
  const kids = PG(node) ? PG(node).children.map(PG).filter(n=>n.lvl==='distillerie'||n.lvl==='région').slice(0,12) : [];
  if(kids.length) h += `<div class="sec"><div class="sh">${kids[0].lvl==='région'?'Régions':'Distilleries'}</div><div class="chips" style="margin-top:10px">${kids.map(n=>`<span class="tag">${esc(n.name)}</span>`).join('')}</div></div>`;
  h += dyk(X[1]);
  const fb = X[2] && L2.FAB.find(f=>f[0]===X[2]);
  h += linkBtns([fb ? banner('fab', `Fabrication : ${esc(fb[1].toLowerCase())}`, `${fb[4].length} étapes, avec un schéma`, `data-id="${fb[0]}"`) : '', cmpBtn(S_CMP[id])]);
  h += ficheQuiz('s:'+id, ()=>{ if(!X[0].length) return []; const ans = X[0][0], o = qOpts(ans, Object.entries(L3.S).filter(([k])=>k!==id).map(([,v])=>v[0][0]));
    return [{q:`Lequel de ces repères concerne : ${name} ?`, o:o.o, a:o.a, e:`${name} : ${X[0].join(' ')}`, th:'Spiritueux'}]; });
  const ws = PG(node) ? [...W.values()].filter(w=>w.kind==='spirit' && PL[w.id] && PLACES.anc(PL[w.id]).includes(node)) : [...W.values()].filter(w=>profileKey(w)===id);
  h += `<div class="sec"><div class="sh">Mes bouteilles</div><div style="margin-top:4px">${myWinesHtml(ws,'Pas encore dans ton journal.')}</div></div>`;
  if(PG(node)) h += `<div class="btns"><button class="btn alt" data-act="mapnode" data-id="${esc(node)}">${I.pin} Voir sur la carte</button></div>`;
  return h + `</div>`;
}


/* ================= ACCORDS ================= */
const COURSES = ['Entrée','Plat','Fromage','Dessert'];
const accSegs = [['plat','Plat → vin'],['vin','Vin → plat'],['menu','Menu']];
const accScorePill = s => `<span class="pill ${s>=80?'ok':s>=65?'':'warn'}">${s} %</span>`;
function accCats(){ const A=S.acc, ids=new Set(A.cats); PAIR.detect(A.q).forEach(c=>ids.add(c.id)); return PAIR.CATS.filter(c=>ids.has(c.id)); }
/* vins du journal classés pour des familles de plats (la meilleure note l'emporte, puis ta note) */
function rankWines(cats, exclude){
  return [...W.values()].filter(w=>!exclude || !exclude.has(w.id)).map(w=>{ const ts=tastingsOf(w.id); return {w, s:Math.max(0,...cats.map(c=>PAIR.score(w,c))), r: ts.length ? avg(ts.map(t=>t.score)) : 0}; })
    .filter(x=>x.s>=50).sort((a,b)=>b.s-a.s || b.r-a.r);
}
/* dégustations passées dont le plat appartient à ces familles */
function pastPairings(cats){
  const ids = new Set(cats.map(c=>c.id));
  return T.filter(t=>t.dish && PAIR.detect(t.dish).some(c=>ids.has(c.id))).sort((a,b)=>b.date.localeCompare(a.date));
}
const accordPill = a => a ? `<span class="pill ${a==='réussi'?'ok':a==='raté'?'red':'warn'}">${a}</span>` : '';
function pastRows(list){ return list.slice(0,5).map(t=>{ const w=W.get(t.wine); return w ? wineRow(w, accordPill(t.accord), `${t.dish} · ${fd(t.date)}`, 'tasting', t.id) : ''; }).join(''); }
function vAccords(){
  const A=S.acc;
  let h = hdr('Accords');
  h += `<div class="chips pad" style="margin-top:12px">${accSegs.map(([k,l])=>`<button class="chip ${A.seg===k?'on':''}" data-act="aseg" data-v="${k}">${l}</button>`).join('')}</div>`;
  if(A.seg==='plat'){
    h += `<div class="pad" style="margin-top:12px"><input class="inp" id="accq" data-in="accq" value="${esc(A.q)}" placeholder="Que manges-tu ? Ex. magret de canard" autocomplete="off" enterkeyhint="search"></div>`;
    h += `<div class="chips scroll pad" style="margin-top:10px">${PAIR.CATS.map(c=>`<button class="chip sm ${A.cats.includes(c.id)?'on':''}" data-act="acat" data-v="${c.id}">${c.name}</button>`).join('')}</div>`;
    h += `<div id="accres">${accRes()}</div>`;
  }
  if(A.seg==='vin') h += accWine();
  if(A.seg==='menu'){
    h += `<div class="pad" style="margin-top:6px">${COURSES.map((c,i)=>`<label class="fl" for="m-${i}">${c}</label><input class="inp" id="m-${i}" data-in="accm" data-k="${i}" value="${esc(A.menu[i])}" placeholder="${['Ex. huîtres','Ex. gigot d’agneau','Ex. comté','Ex. tarte tatin'][i]}" autocomplete="off">`).join('')}</div>`;
    h += `<div id="menures">${menuRes()}</div>`;
  }
  h += `<p class="note">Suggestions tirées d’une table de règles classiques, sans réseau. L’IA peut affiner en tenant compte de chaque vin.</p>`;
  return h;
}
function aiBlock(key, act, label){
  const r = S.acc.ai[key];
  if(S.acc.busy===key) return `<div class="card"><div style="color:var(--mute)">L’IA réfléchit…</div></div>`;
  if(!r) return `<div class="stack"><button class="btn alt" data-act="${act}">${I.spark} ${label}</button></div>`;
  let h = `<div class="card"><div style="font-size:12px;color:var(--mute)">AVIS DE L’IA</div>${r.conseil?`<p class="prose" style="font-size:14px;margin:6px 0 0">${esc(r.conseil)}</p>`:''}</div>`;
  if(arr(r.choix).length) h += `<div class="pad">${r.choix.map(c=>{ const w=W.get(c.id); return w ? wineRow(w, c.course?`<span class="pill">${esc(c.course)}</span>`:'', c.why||'') : (c.style?`<div class="row"><span class="m"><b>${esc(c.course?c.course+' · ':'')}${esc(c.style)}</b><em>${esc(c.why||'')}</em></span></div>`:''); }).join('')}</div>`;
  if(arr(r.plats).length) h += `<div class="pad">${r.plats.map(p=>`<div class="row"><span class="m"><b>${esc(p.dish)}</b><em>${esc(p.why||'')}</em></span></div>`).join('')}</div>`;
  return h;
}
function accRes(){
  const A=S.acc, cats=accCats();
  if(!cats.length){
    const past = T.filter(t=>t.dish && t.accord==='réussi').sort((a,b)=>b.date.localeCompare(a.date));
    return (A.q.trim() ? `<div class="empty">Je ne reconnais pas ce plat : choisis la famille la plus proche ci-dessus, ou demande à l’IA.</div>${aiBlock('p:'+norm(A.q), 'accai', 'Demander à l’IA')}` : `<div class="empty">Écris un plat ou choisis une famille : Caudalie cherche le vin qui ira le mieux parmi ceux de ton journal.</div>`)
      + (past.length ? `<div class="lbl">Tes accords réussis</div><div class="pad">${pastRows(past)}</div>` : '');
  }
  let h = cats.map(c=>`<div class="card"><div style="font-size:12px;color:var(--mute)">${esc(c.name.toUpperCase())}</div><div style="font-weight:600;margin-top:6px">${esc(c.styles)}</div><p class="prose" style="font-size:14px;margin:6px 0 0">${esc(c.why)}</p></div>`).join('');
  const ranked = rankWines(cats);
  h += `<div class="lbl">Dans tes vins</div><div class="pad">${ranked.length ? ranked.slice(0,6).map(({w,s})=>wineRow(w, accScorePill(s))).join('') : '<div class="empty">Aucun de tes vins ne colle vraiment : les styles ci-dessus t’aideront chez le caviste.</div>'}</div>`;
  const past = pastPairings(cats);
  if(past.length) h += `<div class="lbl">Déjà essayé</div><div class="pad">${pastRows(past)}</div>`;
  if(W.size) h += aiBlock('p:'+norm(A.q)+'|'+cats.map(c=>c.id).join(','), 'accai', 'Affiner avec l’IA');
  return h;
}
function accWine(){
  const A=S.acc, w = A.wine && W.get(A.wine);
  if(!w){
    const ws=[...W.values()].sort((a,b)=>b.updated-a.updated);
    return `<div class="lbl">Quel vin veux-tu ouvrir ?</div><div class="pad">${ws.map(w=>wineRow(w,'',null,'accwine')).join('') || '<div class="empty">Ton journal est vide : scanne une bouteille pour commencer.</div>'}</div>`;
  }
  let h = `<div class="pad" style="margin-top:10px">${wineRow(w,'',null,'wine')}</div><div class="stack" style="padding-top:6px"><button class="btn alt sm" data-act="accwine" data-id="">Changer de vin</button></div>`;
  const fam = PAIR.forWine(w).slice(0,5);
  h += `<div class="lbl">Ce qui lui ira</div><div class="pad">${fam.length ? fam.map(({c,s})=>`<button class="row" data-act="accfam" data-v="${c.id}"><span class="m"><b>${esc(c.name)}</b><span>${esc(c.ex)}</span></span>${accScorePill(s)}<span class="chev">${I.chev}</span></button>`).join('') : '<div class="empty">Pas assez d’informations sur ce vin (couleur, cépages) pour proposer des plats.</div>'}</div>`;
  if(arr(w.pairings).length) h += `<div class="lbl">Suggestions de sa fiche</div><div class="pad">${w.pairings.map(p=>`<div class="row"><span class="m"><b>${esc(p.dish)}</b><em>${esc(p.why||'')}</em></span></div>`).join('')}</div>`;
  const past = tastingsOf(w.id).filter(t=>t.dish);
  if(past.length) h += `<div class="lbl">Tu l’as bu avec</div><div class="pad">${past.map(t=>`<button class="row" data-act="tasting" data-id="${esc(t.id)}"><span class="m"><b>${esc(t.dish)}</b><span>${fd(t.date)}</span></span>${accordPill(t.accord)}<span class="chev">${I.chev}</span></button>`).join('')}</div>`;
  h += aiBlock('w:'+w.id, 'accaiw', 'Idées de plats avec l’IA');
  return h;
}
/* menu : un vin par service, sans resservir le même, du plus léger au plus puissant */
function menuPlan(){
  const used = new Set();
  return S.acc.menu.map((q,i)=>{ if(!q.trim()) return null;
    let cats = PAIR.detect(q);
    if(!cats.length) cats = PAIR.CATS.filter(c=>c.id===['apero','volaille','dure','fruits'][i]);
    const best = rankWines(cats, used)[0];
    if(best) used.add(best.w.id);
    return {i, course:COURSES[i], q, cats, best};
  }).filter(Boolean);
}
function menuRes(){
  const plan = menuPlan(); if(!plan.length) return `<div class="empty">Remplis un ou plusieurs services : Caudalie choisit un vin de ton journal pour chacun, sans resservir le même.</div>`;
  let h = `<div class="lbl">Ton menu</div><div class="pad">`;
  plan.forEach(p=>{ h += `<div style="font-size:12px;color:var(--mute);margin-top:12px">${p.course.toUpperCase()} · ${esc(p.q)}</div>`;
    h += p.best ? wineRow(p.best.w, accScorePill(p.best.s)) : `<div class="row"><span class="m"><b>À trouver chez le caviste</b><em>${esc(p.cats[0]?p.cats[0].styles:'')}</em></span></div>`; });
  h += `</div><div class="card"><div style="font-size:12px;color:var(--mute)">ORDRE DE SERVICE</div><p class="prose" style="font-size:14px;margin:6px 0 0">Du plus léger au plus puissant : bulles et blancs secs, puis rouges légers, rouges corsés, et les vins doux pour finir. Le blanc avant le rouge, le jeune avant le vieux.</p></div>`;
  if(W.size) h += aiBlock('m:'+S.acc.menu.map(norm).join('|'), 'accaim', 'Composer le menu avec l’IA');
  return h;
}
const winesForAI = () => [...W.values()].slice(0,40).map(w=>`${w.id} | ${label(w)} | ${w.kind==='spirit'?(w.category||'spiritueux'):(w.color||'')} | ${[w.appellation,w.region,w.country].filter(Boolean).join(', ')} | ${grapesTxt(w)}`).join('\n');
async function accAI(kind){
  const A=S.acc;
  if(!S.engine){ openKeySheet('Pour affiner les accords, Caudalie utilise Gemini avec ta clé gratuite.'); return; }
  let key, prompt;
  const base = `Tu es sommelier. Réponds en français, de façon concise et exacte.`;
  if(kind==='plat'){ const cats=accCats(); key='p:'+norm(A.q)+(cats.length?'|'+cats.map(c=>c.id).join(','):'');
    prompt = `${base} Le plat : « ${A.q || cats.map(c=>c.name).join(', ')} ». Voici les vins de mon journal (id | vin | couleur | origine | cépages) :\n${winesForAI()}\nChoisis jusqu’à 3 de ces vins qui iraient le mieux, du meilleur au moins bon. Si aucun ne convient, propose plutôt des styles à acheter.\nRéponds uniquement en JSON : {"conseil": "2 phrases", "choix": [{"id": "id du vin ou vide", "style": "style à chercher si aucun vin ne va", "why": "une phrase"}]}`; }
  if(kind==='vin'){ const w=W.get(A.wine); if(!w) return; key='w:'+w.id;
    prompt = `${base} Le vin : ${label(w)}, ${typeName(w)}, ${[w.appellation,w.region,w.country].filter(Boolean).join(', ')}, cépages : ${grapesTxt(w)||'inconnus'}.\nPropose 5 plats précis qui lui iraient, du plus classique au plus original.\nRéponds uniquement en JSON : {"conseil": "une phrase sur le style du vin et ce qu’il demande", "plats": [{"dish": "plat", "why": "une phrase"}]}`; }
  if(kind==='menu'){ key='m:'+A.menu.map(norm).join('|');
    const courses = A.menu.map((q,i)=>q.trim()?`${COURSES[i]} : ${q}`:'').filter(Boolean).join('\n');
    prompt = `${base} Mon menu :\n${courses}\nVoici les vins de mon journal (id | vin | couleur | origine | cépages) :\n${winesForAI()}\nPour chaque service, choisis un de ces vins (sans resservir le même) ou, si aucun ne va, un style à acheter. Respecte une progression logique.\nRéponds uniquement en JSON : {"conseil": "2 phrases sur l’ensemble", "choix": [{"course": "Entrée", "id": "id du vin ou vide", "style": "style à acheter si aucun", "why": "une phrase"}]}`; }
  A.busy=key; render();
  try{ const r = await AI.ask(aiCfg(), prompt); bumpScans(); A.ai[key] = r.data||{}; }
  catch(e){ toast(e.message||'Impossible pour le moment'); }
  A.busy=null; render();
}

/* ================= ONGLETS À VENIR ================= */
function vSoon(tab){
  const info = {
    carte:['Carte','Phase 3','La carte du monde zoomable, de pays en appellations, se remplira avec les régions de tes dégustations. Elle est visible dans l’aperçu de la phase 0.'],
    accords:['Accords','Phase 3','Plat vers vin, vin vers plat et menu complet. En attendant, chaque fiche vin propose déjà 3 accords suggérés par l’IA.'],
    learn:['Apprendre','Phase 4','Fiches régions et cépages, quiz, parcours par niveaux, glossaire et tableau des millésimes.']
  }[tab];
  let h = hdr(info[0]);
  h += `<div class="card" style="padding:22px 18px"><span class="pill">${info[1]}</span><p class="prose">${info[2]}</p></div>`;
  if(tab==='carte' && T.length){
    const by = {}; T.forEach(t=>{ const w=W.get(t.wine); if(!w) return; const k=[w.country,w.region].filter(Boolean).join(' › ')||'Origine inconnue'; (by[k]=by[k]||[]).push(t.score); });
    const rows = Object.entries(by).sort((a,b)=>b[1].length-a[1].length);
    const mx = rows[0][1].length;
    h += `<div class="lbl">Déjà dans ton journal</div><div class="pad">${rows.map(([k,v])=>`<div class="hbar"><b>${esc(k)}</b><span class="track"><i style="width:${v.length/mx*100}%;background:var(--rouge)"></i></span><em>${v.length}</em></div>`).join('')}</div>`;
  }
  return h;
}

/* ================= FEUILLES ================= */
function openSheet(html){ const s=$('#sheet'); s.innerHTML=`<div class="scrim" data-act="closesheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`; s.classList.add('open'); hydrate(); }
function closeSheet(){ const s=$('#sheet'); s.classList.remove('open'); s.innerHTML=''; }
function confirmSheet(t, msg, act, id, btn){
  openSheet(`<h2>${esc(t)}</h2><div class="pad"><p class="prose">${esc(msg)}</p></div><div class="stack"><button class="btn red" data-act="${act}" data-id="${esc(id||'')}">${esc(btn)}</button><button class="btn alt" data-act="closesheet">Annuler</button></div>`);
}

/* ================= RENDU ================= */
const TABS=[['journal','Journal',I.journal],['carte','Carte',I.carte],['scan','Scanner',I.scan],['accords','Accords',I.accords],['learn','Apprendre',I.learn]];
const VIEWS={journal:vJournal, carte:vCarte, scan:vScan, accords:vAccords, learn:vLearn};
const SCREENS={wine:vWine, taste:vTaste, tasting:vTasting, scanres:vScanRes, edit:vEdit, search:vSearch, settings:vSettings, keyhelp:vKeyHelp,
  llist:vLList, fiche:vFiche, lesson:vLesson, levels:vLevels, gloss:vGloss, vint:vVint, quiz:vQuiz, blind:vBlind, blindres:vBlindRes,
  nose:vNose, guess:vGuess, pickw:vPickW, cmps:vCmps, cmp:vCmp, fabs:vFabs, fab:vFab, paths:vPaths, path:vPath, exams:vExams};
function render(reset){
  const sc=$('#screen'), y=sc.scrollTop, t=top();
  sc.innerHTML = `<div class="view"${reset?'':' style="animation:none"'}>${t ? SCREENS[t.t](t) : VIEWS[S.tab]()}</div>`;
  sc.scrollTop = reset ? 0 : y;
  const hideTabs = t && (t.t==='taste' || t.t==='edit');
  $('#tabs').style.display = hideTabs ? 'none' : '';
  $('#tabs').innerHTML = TABS.map(([k,l,ic])=>`<button class="tab ${k==='scan'?'scan':''} ${S.tab===k?'on':''}" data-act="tab" data-v="${k}" aria-label="${l}">${k==='scan'?`<span class="disc">${ic}</span>`:ic}${l}</button>`).join('');
  hydrate();
}

/* ================= ÉVÉNEMENTS ================= */
document.addEventListener('click', async e=>{
  const el=e.target.closest('[data-act]'); if(!el) return;
  if(el.tagName==='LABEL') return;
  const a=el.dataset.act, v=el.dataset.v, id=el.dataset.id, ts=S.ts;
  switch(a){
    case 'tab': goTab(v); break;
    // carte
    case 'cseg': S.cseg=v; render(true); break;
    case 'mkind': S.map.kind=v; render(); break;
    case 'monly': S.set.mapOnly=!S.set.mapOnly; saveSet(); render(); break;
    case 'mstyle': S.set.mapStyle=v; saveSet(); render(); break;
    case 'mmode': S.map.mode=v; render(); break;
    case 'mapgo': mapGoNode(id); break;
    case 'zoomchip': mapGoNode(id); break;
    case 'pick': S.map.sel = S.map.sel===id?null:id; render(); break;
    case 'mapin': zoomBy(2.2); break;
    case 'mapup': zoomBy(1/2.2); break;
    case 'mapto': { places(); const n = PL[id]; if(n) mapTo(n); else toast('Origine inconnue : complète la fiche ou localise-la depuis la carte'); break; }
    case 'unplaced': sheetUnplaced(); break;
    case 'locateall': { const list=[...W.values()].filter(w=>!PL[w.id]); closeSheet(); toast('Localisation en cours…'); const n=await locateWines(list); render(); toast(n?`${n} vin${n>1?'s':''} localisé${n>1?'s':''}`:'Aucun vin localisé'); break; }
    case 'profby': S.profBy=v; render(); break;
    case 'demo': await loadDemo(); render(true); toast('10 vins d’exemple ajoutés'); break;
    // accords
    case 'aseg': S.acc.seg=v; render(); break;
    case 'acat': S.acc.cats = S.acc.cats.includes(v) ? S.acc.cats.filter(x=>x!==v) : S.acc.cats.concat(v); render(); break;
    case 'accwine': S.acc.wine=id||null; render(true); break;
    case 'accfam': S.acc.seg='plat'; S.acc.q=''; S.acc.cats=[v]; render(true); break;
    case 'accfrom': S.acc.seg='vin'; S.acc.wine=id; S.tab='accords'; S.stack=[]; render(true); break;
    case 'accai': accAI('plat'); break;
    case 'accaiw': accAI('vin'); break;
    case 'accaim': accAI('menu'); break;
    // apprendre
    case 'llist': S.aq=''; push({t:'llist', v}); break;
    case 'fiche': push({t:'fiche', k:el.dataset.k, id}); break;
    case 'genfiche': genFiche(id); break;
    case 'mapnode': mapTo(id); break;
    case 'lesson': S.lq={}; push({t:'lesson', id}); break;
    case 'lq': if(S.lq[el.dataset.k]==null){ S.lq[el.dataset.k]=+v; const f=findLesson(top().id), q=f&&f.x.quiz[+el.dataset.k]; if(q){ revRecord(Object.assign({th:'Parcours'}, q), +v===q.a); await saveL(); } render(); } break;
    case 'lessondone': S.L.done[id]=true; await saveL(); pop(); break;
    case 'levels': push({t:'levels'}); break;
    case 'gloss': S.gq=''; push({t:'gloss'}); break;
    case 'vint': S.vsel=null; push({t:'vint'}); break;
    case 'vcell': S.vsel=[el.dataset.r, +v]; render(); break;
    case 'quiz': startQuiz({}); break;
    case 'quizperso': startQuiz({perso:true}); break;
    case 'lvlquiz': if(S.stack.length && top().t==='quiz') S.stack.pop(); startQuiz({lvl:+v}); break;
    case 'qa': answerQuiz(+v); break;
    case 'qnext': nextQuiz(); break;
    case 'daily': if(S.daily==null && S.dailyQ){ S.daily=+v; const q=S.dailyQ.q, th=q.th||'Quiz', r=S.L.quiz[th]=S.L.quiz[th]||{ok:0,n:0}; r.n++; if(S.daily===q.a) r.ok++; revRecord(q, S.daily===q.a); await saveL(); render(); } break;
    case 'blind': push({t:'blind'}); break;
    case 'lseg': S.lseg=v; render(true); break;
    case 'nose': push({t:'nose'}); break;
    case 'nosea': push({t:'nose', a:v}); break;
    case 'noseok': { const L=Ldef(), d=today(), l=L.nose.days[d]=arr(L.nose.days[d]); const i=l.indexOf(v); if(i>=0){ l.splice(i,1); L.nose.ar[v]=Math.max(0,(L.nose.ar[v]||1)-1); if(!L.nose.ar[v]) delete L.nose.ar[v]; } else { l.push(v); L.nose.ar[v]=(L.nose.ar[v]||0)+1; } await saveL(); render(); break; }
    case 'nosequiz': if(S.stack.length && top().t==='quiz') S.stack.pop(); startQuiz({nose:true}); break;
    case 'rev': if(S.stack.length && top().t==='quiz') S.stack.pop(); startQuiz({rev:true}); break;
    case 'exam': if(S.stack.length && top().t==='quiz') S.stack.pop(); startQuiz({exam:+v}); break;
    case 'exams': push({t:'exams'}); break;
    case 'cmps': push({t:'cmps'}); break;
    case 'cmp': push({t:'cmp', id}); break;
    case 'fabs': push({t:'fabs'}); break;
    case 'fab': push({t:'fab', id}); break;
    case 'paths': push({t:'paths'}); break;
    case 'path': push({t:'path', id}); break;
    case 'dlopen': { const D=dailyLesson(); Ldef().dl[today()]=D.key; await saveL(); if(el.dataset.k==='g') render(); else if(el.dataset.k==='x') push({t:'cmp', id}); else if(el.dataset.k==='f') push({t:'fab', id}); else push({t:'fiche', k:el.dataset.k, id}); break; }
    case 'coachset': S.set.coach = v==='1'; saveSet(); render(); break;
    case 'coachtog': S.set.coach = !coachOn(); saveSet(); render(); break;
    case 'defiset': S.set.defiScan = v==='1'; saveSet(); render(); break;
    case 'pickw': push({t:'pickw', m:v}); break;
    case 'guessw': startGuess('wine', id); break;
    case 'guessdraft': startGuess('draft'); break;
    case 'ga': { const G=S.guess, k=+el.dataset.k; if(!G || G.ans[k]!=null) break; G.ans[k]=+v;
      if(Object.keys(G.ans).length===G.qs.length && !G.saved){ G.saved=true; const w = G.src==='draft' ? S.draft&&S.draft.w : W.get(G.id); Ldef().guess.push({date:today(), name:w?label(w):'', wine:G.src==='draft'?null:G.id, ok:G.qs.filter((q,i)=>G.ans[i]===q.a).length, n:G.qs.length}); await saveL(); }
      render(); break; }
    case 'coachq': ts.coach.fruit=v; render(); break;
    case 'fqa': { const F=S.fq[el.dataset.k], qi=+el.dataset.i; if(!F || F.ans[qi]!=null) break; F.ans[qi]=+v; const q=F.qs[qi], ok=+v===q.a; const r=S.L.quiz[q.th]=S.L.quiz[q.th]||{ok:0,n:0}; r.n++; if(ok) r.ok++; revRecord(q, ok); await saveL(); render(); break; }
    case 'nosehelp': ts.help=true; render(); break;
    case 'coachb': ts.coach.bouche=!ts.coach.bouche; render(); break;
    case 'blindpick': startTasting(id); S.ts.blind={grape:'', region:'', vintage:''}; S.ts.mode='guidé'; render(true); break;
    case 'back': pop(); break;
    case 'jseg': S.tab='journal'; S.stack=[]; S.jseg=v; render(true); break;
    case 'wine': push({t:'wine', id}); break;
    case 'tasting': push({t:'tasting', id}); break;
    case 'search': push({t:'search'}); setTimeout(()=>{ const i=$('#search-q'); i&&i.focus(); },50); break;
    case 'flt': { const i=S.flt.indexOf(v); if(i>=0) S.flt.splice(i,1); else S.flt.push(v); render(); break; }
    case 'settings': closeSheet(); if(top()&&top().t==='settings') break; push({t:'settings'}); break;
    case 'keyhelp': push({t:'keyhelp'}); break;
    case 'keyhelpsheet': closeSheet(); push({t:'keyhelp'}); break;
    case 'closesheet': closeSheet(); break;
    case 'goscan': goTab('scan'); break;
    case 'manual': push({t:'edit'}); break;
    case 'manualsheet': closeSheet(); { const p = S.draft ? S.draft.w : null; push({t:'edit', prefill:p?Object.assign({},p):null}); } break;
    case 'manualcode': closeSheet(); push({t:'edit', prefill:{barcode:v}}); break;
    case 'codetolabel': closeSheet(); S.pendingCode=v; S.scan.mode='etiq'; goTab('scan'); toast('Photographie maintenant l’étiquette'); break;
    case 'dropcode': S.pendingCode=null; render(); break;
    case 'smode': S.scan.mode=v; S.scan.photo=null; render(); break;
    case 'resume': push({t:'scanres'}); break;
    case 'runqueue': runQueue(); toast('Identification en cours…'); break;
    case 'sheetwine': closeSheet(); push({t:'wine', id: id || el.dataset.id}); break;
    case 'notknown': closeSheet(); if(S.known){ const k=S.known; S.known=null; S.scan.photo=URL.createObjectURL(k.shot.blob); identify(k.shot, k.hash); } break;
    // résultat
    case 'fedit': fieldSheet(el.dataset.k); break;
    case 'ftype': { const t=TYPES[+v], w=S.draft.w; w.kind=t[1]; w.color=t[2]; w.category=t[3]||''; w.src.color='jean'; w.conf.color=1; closeSheet(); render(); break; }
    case 'dtaste': { const w = await saveDraft(); S.stack=[{t:'wine', id:w.id}]; startTasting(w.id); break; }
    case 'denvie': { const w = await saveDraft(); if(!isEnv(w.id)){ const en={id:'e'+uid(), wine:w.id, date:today(), created:Date.now(), where:'', note:'', from:'scan'}; await DB.put('envies', en); E.push(en); } S.stack=[{t:'wine', id:w.id}]; render(true); toast('Ajouté à ta liste d’envies'); break; }
    case 'dsave': { const w = await saveDraft(); S.stack=[{t:'wine', id:w.id}]; render(true); toast('Ajouté à tes bouteilles'); break; }
    case 'dcancel': S.draft=null; idle(); S.stack=[]; render(true); break;
    // fiche vin
    case 'envie': { const w=W.get(id); const ex=E.filter(x=>x.wine===id); if(ex.length){ for(const x of ex) await DB.del('envies', x.id); E=E.filter(x=>x.wine!==id); toast('Retiré des envies'); } else { const en={id:'e'+uid(), wine:id, date:today(), created:Date.now(), where:'', note:'', from:'fiche'}; await DB.put('envies', en); E.push(en); toast('Ajouté à ta liste d’envies'); } if(w){ w.updated=Date.now(); await DB.put('wines',w); } render(); break; }
    case 'editwine': push({t:'edit', id}); break;
    case 'complete': { const w=W.get(id); if(!S.engine){ openKeySheet(); break; } toast('L’IA complète la fiche…'); try{ const r=await AI.complete(aiCfg(), {producteur:w.producer, nom:w.name, millesime:w.vintage, appellation:w.appellation, cepages:grapesTxt(w), type:typeName(w)}); bumpScans(); if(r.data && r.data.found!==false){ mergeInto(w, wineFromAI(r.data, r.engine)); w.updated=Date.now(); await DB.put('wines', w); render(); toast('Fiche complétée'); } }catch(err){ toast(err.message||'Impossible pour le moment'); } break; }
    case 'delwine': { const n=tastingsOf(id).length; confirmSheet('Supprimer ce vin ?', n?`Ses ${n} dégustation${n>1?'s':''} seront aussi supprimées.`:'Cette action est définitive.', 'delwine2', id, 'Supprimer'); break; }
    case 'delwine2': { const w=W.get(id); for(const t of tastingsOf(id)){ for(const p of arr(t.photos)) await DB.del('photos', p); await DB.del('tastings', t.id); } T=T.filter(t=>t.wine!==id); for(const x of E.filter(x=>x.wine===id)) await DB.del('envies', x.id); E=E.filter(x=>x.wine!==id); for(const p of arr(w&&w.photos)) await DB.del('photos', p); await DB.del('wines', id); W.delete(id); closeSheet(); S.stack=S.stack.filter(s=>s.id!==id && s.t!=='tasting'); render(true); toast('Vin supprimé'); break; }
    // dégustation
    case 'taste': startTasting(id); break;
    case 'tedit': { const t=T.find(x=>x.id===id); if(t) startTasting(t.wine, t); break; }
    case 'deltasting': confirmSheet('Supprimer cette dégustation ?', 'Cette action est définitive.', 'deltasting2', id, 'Supprimer'); break;
    case 'deltasting2': { const t=T.find(x=>x.id===id); if(t){ for(const p of arr(t.photos)) await DB.del('photos', p); await DB.del('tastings', id); T=T.filter(x=>x.id!==id); } closeSheet(); S.stack.pop(); render(true); toast('Dégustation supprimée'); break; }
    case 'tclose': S.ts=null; pop(); break;
    case 'tmode': ts.mode=v; ts.step=0; render(); break;
    case 'robe': ts.robe[el.dataset.k]=v; render(); break;
    case 'served': ts.served = ts.served===v?'':v; render(); break;
    case 'nez': ts.nez[el.dataset.k]=v; render(); break;
    case 'fam': ts.fam=+v; ts.sub=0; render(); break;
    case 'sub': if(el.dataset.f!=null) ts.fam=+el.dataset.f; ts.sub=+v; render(); break;
    case 'arom': { const i=ts.nez.ar.indexOf(v); if(i>=0) ts.nez.ar.splice(i,1); else ts.nez.ar.push(v); render(); break; }
    case 'twith': { const i=ts.with.indexOf(v); if(i>=0) ts.with.splice(i,1); else ts.with.push(v); render(); break; }
    case 'addperson': openSheet(`<h2>Ajouter une personne</h2><form class="pad" id="personform" data-t="1" autocomplete="off"><label class="fl" for="person-in">Prénom</label><input class="inp" id="person-in"><div class="stack" style="padding:14px 0 0"><button class="btn" type="submit">Ajouter</button></div></form>`); setTimeout(()=>{ const i=$('#person-in'); i&&i.focus(); },80); break;
    case 'tocc': ts.occasion = ts.occasion===v?'':v; render(); break;
    case 'tacc': ts.accord = ts.accord===v?null:v; render(); break;
    case 'expect': ts.expect=!ts.expect; render(); break;
    case 'geo': if(!navigator.geolocation){ toast('Position indisponible'); break; } toast('Recherche de ta position…'); navigator.geolocation.getCurrentPosition(p=>{ if(S.ts){ S.ts.geo={lat:p.coords.latitude, lon:p.coords.longitude}; render(); toast('Position enregistrée'); } }, ()=>toast('Position refusée ou indisponible'), {enableHighAccuracy:false, timeout:10000}); break;
    case 'tdelphoto': ts.photos = ts.photos.filter(p=>p!==v); render(); break;
    case 'tnext': ts.step++; render(true); break;
    case 'tprev': ts.step--; render(true); break;
    case 'tsave': saveTasting(); break;
    // édition
    case 'etype': S.edit.type=+v; document.querySelectorAll('#typechips .chip').forEach((c,i)=>c.classList.toggle('on', i===+v)); { const sp=TYPES[+v][1]==='spirit'; document.querySelector('.onlyvin').hidden=sp; document.querySelector('.onlysp').hidden=!sp; } break;
    // réglages
    case 'savekey': saveKey(); break;
    case 'pref': S.set.pref=v; saveSet(); render(); break;
    case 'scale': S.set.scale=v; saveSet(); render(); break;
    case 'delperson': S.set.people=S.set.people.filter(p=>p!==v); saveSet(); render(); break;
    case 'backup': closeSheet(); backup(); break;
    case 'csv': exportCSV(); break;
    case 'wipe': confirmSheet('Effacer toutes les données ?', 'Vins, dégustations, envies et photos seront supprimés de cet appareil. Fais une sauvegarde avant si tu veux pouvoir revenir en arrière.', 'wipe2', '', 'Tout effacer'); break;
    case 'wipe2': for(const s of ['wines','tastings','envies','photos','queue']) await DB.clear(s); W=new Map(); T=[]; E=[]; Q=[]; S.draft=null; closeSheet(); S.stack=[]; S.tab='journal'; render(true); toast('Données effacées'); break;
  }
});
document.addEventListener('input', e=>{
  const el=e.target, k=el.dataset.in; if(!k) return;
  const ts=S.ts;
  if(k==='mouth'){ ts.bouche[el.dataset.k]=+el.value; const w=(PROFILES[ts.profile]||PROFILES.rouge).mouth.find(m=>m[0]===el.dataset.k); el.parentNode.querySelector('em').textContent=w[2][+el.value-1]; }
  if(k==='score'){ ts.score=+el.value; $('#bigscore').innerHTML=scoreBig(ts.score); $('#stars').innerHTML=stars(ts.score); }
  if(k==='tnote') ts.note=el.value;
  if(k==='tdish') ts.dish=el.value;
  if(k==='tplace') ts.place=el.value;
  if(k==='tdate') ts.date=el.value||today();
  if(k==='q'){ S.q=el.value; $('#searchres').innerHTML=searchRes(); hydrate(); }
  if(k==='accq'){ S.acc.q=el.value; $('#accres').innerHTML=accRes(); hydrate(); }
  if(k==='accm'){ S.acc.menu[+el.dataset.k]=el.value; $('#menures').innerHTML=menuRes(); hydrate(); }
  if(k==='aq'){ S.aq=el.value; $('#applist').innerHTML=appList(); }
  if(k==='gq'){ S.gq=el.value; $('#glosslist').innerHTML=glossList(); }
  if(k==='bgrape' && ts && ts.blind) ts.blind.grape=el.value;
  if(k==='bregion' && ts && ts.blind) ts.blind.region=el.value;
  if(k==='bvint' && ts && ts.blind) ts.blind.vintage=el.value;
});
document.addEventListener('change', async e=>{
  const el=e.target, k=el.dataset.in; if(!k || !el.files || !el.files[0]) return;
  const files=[...el.files]; el.value='';
  if(k==='scanfile'){ if(S.scan.mode==='code') scanCode(files[0]); else scanLabel(files[0]); }
  if(k==='backlabel') backLabel(files[0]);
  if(k==='import') importFile(files[0]);
  if(k==='tphoto' && S.ts){ for(const f of files){ try{ const s=await AI.shrink(f, 1024, .8); S.ts.photos.push(await addPhoto(s.blob, s.w, s.h)); }catch(err){ toast('Photo illisible'); } } render(); }
});
document.addEventListener('submit', async e=>{
  e.preventDefault();
  const f=e.target;
  if(f.id==='editform') submitEdit(f);
  if(f.id==='arform' && S.ts){ const v=($('#ar-free').value||'').trim(); if(v){ const a=cap(v); if(!S.ts.nez.ar.includes(a)) S.ts.nez.ar.push(a); render(); } }
  if(f.id==='fform'){ const k=f.dataset.k, i=$('#f-val'); setField(S.draft.w, k, i?i.value:''); closeSheet(); render(); }
  if(f.id==='codeform'){ const c=($('#code-in').value||'').replace(/\D/g,''); if(!AI.validEAN(c)){ toast('Un code-barres compte 8 ou 13 chiffres'); return; } closeSheet(); lookupCode(c); }
  if(f.id==='personform'){ const n=($('#person-in').value||'').trim(); if(n && !S.set.people.includes(n)){ S.set.people.push(n); await saveSet(); if(S.ts && f.dataset.t) S.ts.with.push(n); } closeSheet(); render(); }
});
document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ if($('#sheet').classList.contains('open')) closeSheet(); else if(S.stack.length){ if(top().t==='taste') S.ts=null; pop(); } } });
addEventListener('online', ()=>{ runQueue(); if(S.tab==='scan') render(); });

/* ---------- carte : glisser et pincer en continu ---------- */
const PTR = new Map();
let GS = null;   // geste en cours
function gsBase(){ const pts=[...PTR.values()]; const m=pts.length>1?{x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2}:pts[0]; const d=pts.length>1?Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y):0; GS.b={t:GS.t.slice(), sc:GS.sc, m, d}; }
function gsApply(){ const svg=$('#mapsvg'); if(svg){ svg.style.transformOrigin='0 0'; svg.style.transform=`translate(${GS.t[0]}px,${GS.t[1]}px) scale(${GS.sc})`; } }
/* applique le geste à la caméra et redessine la carte (pendant ou à la fin du geste) */
function gsCommit(final){
  const c=S.map.cam, k=MAP.W/GS.w;
  const tx=GS.t[0]*k, ty=GS.t[1]*k, sc=GS.sc;
  const vx=(MAP.W/2-tx)/sc, vy=(MAP.H/2-ty)/sc;
  S.map.cam = MAP.clamp({x:c.x+(vx-MAP.W/2)/c.s, y:c.y-(vy-MAP.H/2)/c.s, s:c.s*sc});
  GS.t=[0,0]; GS.sc=1; GS.last=performance.now();
  if(final){ S.map.id=MAP.where(S.map.cam); render(); }
  else { mapSvg(); if(PTR.size) gsBase(); }
}
document.addEventListener('pointerdown', e=>{
  const box = e.target.closest && e.target.closest('#mapbox'); if(!box || e.target.closest('.zl')) return;
  flying++;  // interrompt un vol en cours
  PTR.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(!GS){ const r=box.getBoundingClientRect(); GS={w:r.width, t:[0,0], sc:1, moved:0, x0:e.clientX, y0:e.clientY, last:performance.now(), raf:0}; }
  gsBase();
});
document.addEventListener('pointermove', e=>{
  if(!GS || !PTR.has(e.pointerId)) return;
  PTR.set(e.pointerId, {x:e.clientX, y:e.clientY});
  const pts=[...PTR.values()], b=GS.b;
  const m = pts.length>1 ? {x:(pts[0].x+pts[1].x)/2, y:(pts[0].y+pts[1].y)/2} : pts[0];
  let sc = b.sc;
  if(pts.length>1 && b.d>0) sc = b.sc*Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)/b.d;
  const c=S.map.cam, smax=6000/c.s, smin=(MAP.W/360)/c.s; sc=Math.max(smin*.8, Math.min(smax*1.2, sc));
  const r=$('#mapbox').getBoundingClientRect(), ox=r.left, oy=r.top;
  const u = [(b.m.x-ox-b.t[0])/b.sc, (b.m.y-oy-b.t[1])/b.sc];
  GS.t=[m.x-ox-sc*u[0], m.y-oy-sc*u[1]]; GS.sc=sc;
  GS.moved = Math.max(GS.moved, Math.hypot(e.clientX-GS.x0, e.clientY-GS.y0), pts.length>1?99:0);
  gsApply();
  /* redessine en cours de geste pour garder une carte nette */
  if(!GS.raf && performance.now()-GS.last>70 && (Math.abs(Math.log(GS.sc))>.02 || Math.hypot(GS.t[0],GS.t[1])>3)) GS.raf=requestAnimationFrame(()=>{ if(GS){ GS.raf=0; gsCommit(false); } });
});
function ptrEnd(e){
  if(!GS || !PTR.has(e.pointerId)) return;
  PTR.delete(e.pointerId);
  if(PTR.size){ gsBase(); return; }
  const g=GS; GS=null; if(g.raf) cancelAnimationFrame(g.raf);
  if(g.moved<8 && e.type==='pointerup'){ const svg=$('#mapsvg'); if(svg) svg.style.transform=''; mapTap(e.clientX, e.clientY); return; }
  GS=g; gsCommit(true); GS=null;
}
document.addEventListener('pointerup', ptrEnd);
document.addEventListener('pointercancel', ptrEnd);
['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>{ if(e.target.closest && e.target.closest('#mapbox')) e.preventDefault(); },{passive:false}));
/* pavé tactile ou molette (ordinateur) : défiler déplace, pincer (ou Ctrl) zoome */
let wt=null;
document.addEventListener('wheel',e=>{
  if(!e.target.closest || !e.target.closest('#mapbox')) return;
  e.preventDefault(); flying++;
  const svg=$('#mapsvg'); if(!svg) return;
  const r=svg.getBoundingClientRect(), k=MAP.W/r.width, c=S.map.cam;
  if(e.ctrlKey){ const x=(e.clientX-r.left)*k, y=(e.clientY-r.top)*k, f=Math.exp(-e.deltaY/120);
    const lon=c.x+(x-MAP.W/2)/c.s, my=c.y-(y-MAP.H/2)/c.s, s=c.s*f;
    S.map.cam=MAP.clamp({x:lon-(x-MAP.W/2)/s, y:my+(y-MAP.H/2)/s, s}); }
  else S.map.cam=MAP.clamp({x:c.x+e.deltaX*k/c.s, y:c.y-e.deltaY*k/c.s, s:c.s});
  mapSvg();
  clearTimeout(wt); wt=setTimeout(()=>{ S.map.id=MAP.where(S.map.cam); render(); }, 220);
},{passive:false});

/* ================= DÉMARRAGE ================= */
async function refreshEngine(){ S.engine = await AI.engine(aiCfg()); }
async function loadAll(){
  const [ws, ts, es, qs] = await Promise.all([DB.all('wines'), DB.all('tastings'), DB.all('envies'), DB.all('queue')]);
  W = new Map(ws.map(w=>[w.id,w])); T = ts; E = es; Q = qs;
}
(async function boot(){
  if(IN_CLAUDE) document.body.classList.add('inclaude');
  await DB.open();
  try{ S.set = Object.assign(S.set, await DB.kvGet('settings', {})); }catch(e){}
  await loadAll();
  try{ S.L = Object.assign(S.L, await DB.kvGet('learn', {})); S.F = await DB.kvGet('fiches', {}) || {}; }catch(e){}
  Ldef();
  /* le moteur Claude n'est connu qu'après quelques instants dans l'aperçu */
  S.engine = S.set.key ? 'gemini' : null;
  render(true);
  refreshEngine().then(()=>{ render(); runQueue(); });
  if('serviceWorker' in navigator && !IN_CLAUDE && location.protocol==='https:'){ navigator.serviceWorker.register('sw.js').catch(()=>{}); }
  if(navigator.storage && navigator.storage.persist && DB.persistent) navigator.storage.persist().catch(()=>{});
})();
}
