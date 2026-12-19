/* Caudalie — carte zoomable en points (monde › pays › région › sous-région › appellation › lieu-dit ou distillerie)
   Reprise de la carte validée dans l'aperçu de la phase 0, branchée sur les vrais vins du journal. */
window.MAP = (function(){
const {G, RIVERS} = PLACES;
const COL = REF.COL;
const BOXW = 358;
const SPAN = {'pays':2,'région':0.55,'sous-région':0.28,'appellation':0.03};
let DATA = {wines:[], tastings:[], byWine:{}};

/* wines : [{id, kind, cat, color, node, name}] ; tastings : [{wine, score}] */
function setData(d){
  DATA = d;
  DATA.byWine = {};
  d.tastings.forEach(t=>{ (DATA.byWine[t.wine] = DATA.byWine[t.wine] || []).push(t); });
}
function anc(id){ return PLACES.anc(id); }
function inNode(w,id){ let x=G[w.node]; while(x){ if(x.id===id) return true; x=x.parent?G[x.parent]:null; } return false; }
function kindOk(w,f){ return f==='tout' || (f==='vin' ? w.kind==='vin' : w.cat===f); }
const nodeSpirit = n => n.spirit;

/* statistiques d'un nœud selon le filtre {kind, mode:'goutes'|'tous'} */
function stats(id, flt){
  const ws = DATA.wines.filter(w=>w.node && kindOk(w,flt.kind) && inNode(w,id) && (flt.mode==='tous' || DATA.byWine[w.id]));
  let n=0, sum=0, k=0; const cc={};
  ws.forEach(w=>{ const ts = DATA.byWine[w.id] || [];
    const c = flt.mode==='tous' ? 1 : ts.length; n += c; cc[w.color]=(cc[w.color]||0)+c;
    ts.forEach(t=>{ if(t.score!=null){ sum+=t.score; k++; } }); });
  const dom = Object.entries(cc).sort((a,b)=>b[1]-a[1])[0];
  return {n, avg: k ? Math.round(sum/k) : null, wines: ws, color: dom ? (COL[dom[0]]||COL.rouge) : null};
}

function bboxOf(node){
  if(node.bb) return node.bb.slice();
  const pts = node.children.map(c=>G[c].ll);
  if(!pts.length) pts.push(node.ll);
  const x0=Math.min(...pts.map(p=>p[0])), x1=Math.max(...pts.map(p=>p[0]));
  const y0=Math.min(...pts.map(p=>p[1])), y1=Math.max(...pts.map(p=>p[1]));
  const min = SPAN[node.lvl] || 0.02;
  const cx=(x0+x1)/2, cy=(y0+y1)/2;
  let sx=Math.max(x1-x0, min), sy=Math.max(y1-y0, min*0.8);
  const pad = node.lvl==='appellation' ? 2.3 : 1.45;
  sx*=pad; sy*=pad;
  return [cx-sx/2, cy-sy/2, cx+sx/2, cy+sy/2];
}

function makeProj(bb, H){
  const mid=(bb[1]+bb[3])/2, k = Math.cos(mid*Math.PI/180);
  let sw=(bb[2]-bb[0])*k, sh=bb[3]-bb[1];
  const r = BOXW/H;
  if(sw/sh > r){ const nh=sw/r; const d=(nh-sh)/2; bb=[bb[0],bb[1]-d,bb[2],bb[3]+d]; sh=nh; }
  else { const nw=sh*r; const d=(nw-sw)/2/k; bb=[bb[0]-d,bb[1],bb[2]+d,bb[3]]; sw=nw; }
  const s = BOXW/sw;
  const f = ([lon,lat]) => [(lon-bb[0])*k*s, (bb[3]-lat)*s];
  f.inv = (x,y) => [bb[0]+x/(k*s), bb[3]-y/s];
  f.bb = bb; f.s = s;
  return f;
}

function pip(x,y,ring){
  let c=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const xi=ring[i][0], yi=ring[i][1], xj=ring[j][0], yj=ring[j][1];
    if((yi>y)!==(yj>y) && x < (xj-xi)*(y-yi)/(yj-yi)+xi) c=!c;
  }
  return c;
}
function countryPoly(node){ let x=node; while(x && !x.poly) x=x.parent?G[x.parent]:null; return x ? GEO.poly[x.poly] : null; }
/* pays du référentiel pour chaque code de la grille mondiale */
const BYPOLY = {}; G.world.children.forEach(c=>{ const n=G[c]; if(n.poly && !BYPOLY[n.poly]) BYPOLY[n.poly]=n.id; });

const cache = {};
function dotsFor(node, P, H, flt){
  if(node.id==='world'){
    const g=GEO.world, out=[], hot={};
    Object.entries(g.codes).forEach(([ch,iso])=>{ const id=BYPOLY[iso]; if(!id) return; const s=stats(id,flt); if(s.n) hot[ch] = G[id].spirit && !s.wines.some(w=>w.kind==='vin') ? COL.spirit : (s.color||COL.rouge); });
    g.rows.forEach((row,ri)=>{ for(let ci=0;ci<row.length;ci++){ const ch=row[ci]; if(ch==='.') continue;
      const lon=g.lon0+ci*g.step, lat=g.lat0-ri*g.step; const [x,y]=P([lon,lat]);
      if(x<-3||x>BOXW+3||y<-3||y>H+3) continue;
      const c = hot[ch];
      out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c?1.7:1.45}" fill="${c||'#363C45'}"${c?' fill-opacity=".85"':''}/>`);
    }});
    return out.join('');
  }
  const key = node.id+':'+H;
  if(cache[key]) return cache[key];
  const poly = countryPoly(node); if(!poly) return '';
  const cols = node.lvl==='pays' ? 44 : 50, step = BOXW/cols, out=[];
  const rings = poly.map(r=>{ const xs=r.map(p=>p[0]), ys=r.map(p=>p[1]); return {r, x0:Math.min(...xs), x1:Math.max(...xs), y0:Math.min(...ys), y1:Math.max(...ys)}; });
  const rad = node.lvl==='pays' ? 1.9 : 1.8;
  for(let y=step/2; y<H; y+=step){ for(let x=step/2; x<BOXW; x+=step){
    const [lon,lat]=P.inv(x,y);
    let inside=false;
    for(const R of rings){ if(lon<R.x0||lon>R.x1||lat<R.y0||lat>R.y1) continue; if(pip(lon,lat,R.r)){ inside=true; break; } }
    if(inside) out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad}" fill="${node.lvl==='pays'?'#2E343C':'#2B3138'}"/>`);
  }}
  return cache[key] = out.join('');
}

/* ---------- fonds en aplat (styles atlas, gravure, aquarelle) ---------- */
function ringPath(r, P, bb){
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(const p of r){ if(p[0]<x0)x0=p[0]; if(p[0]>x1)x1=p[0]; if(p[1]<y0)y0=p[1]; if(p[1]>y1)y1=p[1]; }
  const mx=(bb[2]-bb[0])*.1, my=(bb[3]-bb[1])*.1;
  if(x1<bb[0]-mx||x0>bb[2]+mx||y1<bb[1]-my||y0>bb[3]+my) return '';
  let d='', lx=null, ly=null;
  for(const p of r){ const q=P(p); const x=q[0].toFixed(1), y=q[1].toFixed(1); if(x===lx&&y===ly) continue; d+=(d?'L':'M')+x+' '+y; lx=x; ly=y; }
  return d ? d+'Z' : '';
}
const pathOf = (rings, P) => rings.map(r=>ringPath(r,P,P.bb)).join('');
function landPaths(node, P){
  if(node.id==='world') return {cur:'', other: pathOf(GEO.land, P)};
  const curPoly = countryPoly(node);
  let other = pathOf(GEO.other, P);
  Object.values(GEO.poly).forEach(rings=>{ if(rings!==curPoly) other += pathOf(rings, P); });
  return {cur: curPoly ? pathOf(curPoly, P) : '', other};
}
const SERIF = `'Iowan Old Style','Palatino','Georgia',serif`;
const STY = {
  atlas:{ font:'', river:'#4F7896', riverFont:SERIF, label:'#F2F3F5', mute:'#8E979F', sib:'#626A73' },
  grave:{ font:SERIF, river:'#7E8C86', riverFont:SERIF, label:'#E6D7B5', mute:'#A89A7C', sib:'#7A6F59' },
  aquarelle:{ font:'', river:'#5A86A6', riverFont:SERIF, label:'#F2F3F5', mute:'#9AA3AD', sib:'#6B737D' },
  points:{ font:'', river:'#5F8DAE', riverFont:'', label:'#F2F3F5', mute:'#9AA3AD', sib:'#6B737D' }
};
function backdrop(style, node, P, H){
  const {cur, other} = landPaths(node, P);
  if(style==='atlas') return `<path d="${other}" fill="#1B1F25" stroke="#2C3239" stroke-width=".6" stroke-linejoin="round"/>${cur?`<path d="${cur}" fill="#232830" stroke="#4A525C" stroke-width=".9" stroke-linejoin="round"/>`:''}`;
  if(style==='grave') return `<defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="5" stroke="#8C7C5E" stroke-width=".7" opacity=".55"/></pattern><pattern id="hatch2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#6E6450" stroke-width=".6" opacity=".4"/></pattern></defs>
    <path d="${other}" fill="url(#hatch2)" stroke="#6E6450" stroke-width=".6" stroke-linejoin="round"/>${cur?`<path d="${cur}" fill="#B9A57F" fill-opacity=".09" stroke="#B9A57F" stroke-width="3.2" stroke-opacity=".14" stroke-linejoin="round"/><path d="${cur}" fill="url(#hatch)" stroke="#C9B68E" stroke-width="1" stroke-linejoin="round"/>`:''}`;
  if(style==='aquarelle') return `<defs><filter id="wc" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="14"/><feGaussianBlur stdDeviation="2.2"/></filter><filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter></defs>
    <path d="${other}" fill="#1C2026" filter="url(#soft)"/>${cur?`<path d="${cur}" fill="#242930" filter="url(#soft)"/>`:''}`;
  return '';
}
/* taches de couleur des zones goûtées (aquarelle) et halo léger (atlas) */
function washes(style, items, id){
  if(style!=='aquarelle' && style!=='atlas') return '';
  return items.filter(it=>it.s.n>0 && !it.sib).map(it=>{
    const c = it.ch.spirit ? COL.spirit : (it.s.color||COL.rouge);
    const r = (id==='world' ? 10 : 26) + Math.min(it.s.n,8)*(id==='world'?1.4:3.5);
    const [x,y] = it.p;
    return style==='aquarelle'
      ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" fill-opacity=".34" filter="url(#wc)"/>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r*.8).toFixed(1)}" fill="${c}" fill-opacity=".1"/>`;
  }).join('');
}

function esc(s){ return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

/* placement simple des étiquettes sans chevauchement */
function placer(H){
  const boxes=[];
  const hit=(b)=>b.x<0||b.x+b.w>BOXW||b.y<0||b.y+b.h>H||boxes.some(o=>b.x<o.x+o.w&&b.x+b.w>o.x&&b.y<o.y+o.h&&b.y+b.h>o.y);
  const reserve=(x,y,r)=>boxes.push({x:x-r,y:y-r,w:2*r,h:2*r});
  const f=function(x,y,text,size,force){
    const w=text.length*size*0.56+4, h=size+4;
    const cand=[[x+10,y-h/2,'start'],[x-10-w,y-h/2,'end'],[x-w/2,y+8,'middle'],[x-w/2,y-8-h,'middle']];
    if(force) for(const d of [18,30,44,60]) cand.push([x+d,y-h/2-d*0.6,'start',1],[x-d-w,y-h/2-d*0.6,'end',1],[x+d,y-h/2+d*0.6,'start',1],[x-d-w,y-h/2+d*0.6,'end',1]);
    for(const [bx,by,a,lead] of cand){ const b={x:bx,y:by,w,h}; if(!hit(b)){ boxes.push(b); const tx=a==='start'?bx:a==='end'?bx+w:bx+w/2; return {x:tx,y:by+h-4,a,lead:lead?[x,y,a==='start'?bx-2:bx+w+2,by+h/2]:null}; } }
    if(force){ return {x:x+10,y:y+4,a:'start'}; }
    return null;
  };
  f.reserve=reserve; return f;
}

function render(id, flt, sel){
  const node=G[id];
  const H = id==='world' ? 210 : 330;
  const P = makeProj(bboxOf(node), H);
  const parts=[`<svg id="mapsvg" data-act="maptap" style="cursor:pointer" viewBox="0 0 ${BOXW} ${H}" role="img" aria-label="Carte : ${esc(node.name)}">`];
  const style = STY[flt.style] ? flt.style : 'points', ST = STY[style];
  parts.push(style==='points' ? dotsFor(node,P,H,flt) : backdrop(style,node,P,H));
  if(id!=='world' && node.lvl!=='pays'){
    RIVERS.forEach(rv=>{
      const pts=rv.pts.map(P); if(!pts.some(([x,y])=>x>0&&x<BOXW&&y>0&&y<H)) return;
      parts.push(`<path d="M${pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L')}" fill="none" stroke="${style==='grave'?'#6F8A90':'#3E6A8A'}" stroke-width="${style==='grave'?(node.lvl==='appellation'?2:1.2):(node.lvl==='appellation'?4:2.5)}" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`);
      const m=pts.find(([x,y])=>x>30&&x<BOXW-60&&y>40&&y<H-30);
      if(m) parts.push(`<text x="${(m[0]+6).toFixed(1)}" y="${(m[1]).toFixed(1)}" font-size="10.5" font-style="italic" ${ST.riverFont?`font-family="${ST.riverFont}"`:''} fill="${ST.river}">${esc(rv.name)}</text>`);
    });
  }
  const place = placer(H);
  if(node.lvl==='appellation'){
    const pts = node.children.length ? node.children.map(c=>P(G[c].ll)) : [P(node.ll)];
    const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length, cy=pts.reduce((a,p)=>a+p[1],0)/pts.length;
    const rx=Math.min(150,Math.max(70, ...pts.map(p=>Math.abs(p[0]-cx)+38))), ry=Math.min(125,Math.max(60, ...pts.map(p=>Math.abs(p[1]-cy)+34)));
    let d=''; for(let i=0;i<=24;i++){ const a=i/24*Math.PI*2, w=1+0.09*Math.sin(a*3+1)+0.06*Math.cos(a*5); d+=(i?'L':'M')+(cx+Math.cos(a)*rx*w).toFixed(1)+' '+(cy+Math.sin(a)*ry*w).toFixed(1); }
    const st=stats(id,flt); const c=nodeSpirit(node)?COL.spirit:(st.color||COL.rouge);
    const oc = style==='grave' ? '#C9B68E' : c;
    parts.push(`<path d="${d}Z" fill="${oc}" fill-opacity="${style==='aquarelle'?.22:.09}" stroke="${oc}" stroke-width="1.5" stroke-dasharray="${node.children.length&&style!=='grave'?'0':'4 4'}"${style==='aquarelle'?' filter="url(#wc)"':''}/>`);
    parts.push(`<text x="${cx.toFixed(1)}" y="${(cy-ry-8).toFixed(1)}" text-anchor="middle" font-family="${ST.font||'Space Grotesk'}" ${ST.font?'font-style="italic"':''} font-weight="700" font-size="15" fill="${ST.label}">${esc(node.name)}</text>`);
    place(cx-40,cy-ry-22,'x'.repeat(14),15);
  }
  const sibs = (node.lvl==='appellation'||node.lvl==='sous-région') && node.parent && G[node.parent] ? G[node.parent].children.filter(c=>c!==id) : [];
  const items = node.children.map(c=>({c,sib:false})).concat(sibs.map(c=>({c,sib:true})));
  const enriched = items.map(it=>{ const ch=G[it.c]; const s=stats(it.c,flt); const p=P(ch.ll); return Object.assign(it,{ch,s,p}); })
    .filter(it=>it.p[0]>-5&&it.p[0]<BOXW+5&&it.p[1]>-5&&it.p[1]<H+5)
    .filter(it=>!(flt.kind!=='tout' && it.s.n===0 && (flt.kind==='vin' ? it.ch.spirit : !it.ch.spirit) && node.id!=='world'))
    .sort((a,b)=>(a.s.n>0)-(b.s.n>0));
  parts.push(washes(style, enriched, id));
  const labels=[];
  enriched.forEach(it=>{ if(it.s.n>0&&!it.sib) place.reserve(it.p[0],it.p[1],6); });
  enriched.slice().sort((a,b)=>b.s.n-a.s.n).forEach(it=>{
    const {ch,s,p}=it; const hot=s.n>0 && !it.sib; const size = hot?11.5:10.5;
    if(id==='world' && !hot) return;
    const lab = place(p[0],p[1],ch.name,size, hot);
    if(lab) labels.push({it,lab,hot,size});
  });
  enriched.forEach(it=>{
    const {ch,s,p}=it; const x=p[0].toFixed(1), y=p[1].toFixed(1);
    const c = ch.spirit ? COL.spirit : (s.color||COL.rouge);
    const isSel = sel===ch.id;
    const act = ch.children.length ? 'zoom' : 'pick';
    let g=`<g class="mk" data-kind="${act}" data-id="${esc(ch.id)}" data-x="${x}" data-y="${y}" data-hot="${s.n>0&&!it.sib?1:0}">`;
    if(s.n>0 && !it.sib){
      const r = id==='world' ? 5+Math.min(s.n,10)*0.7 : 9+Math.min(s.n,6)*1.6;
      if(style==='points') g+=`<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${c}" fill-opacity=".2"/>`;
      g+=`<circle cx="${x}" cy="${y}" r="${id==='world'?4:5.5}" fill="${c}" stroke="${style==='grave'?'#E6D7B5':'#0E1013'}" stroke-width="${style==='grave'?1.2:1.5}"/>`;
      if(id!=='world' && node.lvl!=='appellation') g+=`<text x="${x}" y="${(+y+3.5).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#0E1013">${s.n>9?'':s.n}</text>`;
    } else {
      g+=`<circle cx="${x}" cy="${y}" r="${it.sib?3:3.5}" fill="${style==='grave'?'#15140F':'#14171B'}" stroke="${style==='grave'?'#8C7C5E':ch.spirit?'#8A6A45':'#7D8590'}" stroke-width="${style==='grave'?1:1.5}"/>`;
    }
    if(isSel) g+=`<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#F2F3F5" stroke-width="2"/>`;
    g+='</g>';
    parts.push(g);
  });
  labels.forEach(({it,lab,hot,size})=>{
    if(lab.lead) parts.push(`<line x1="${lab.lead[0].toFixed(1)}" y1="${lab.lead[1].toFixed(1)}" x2="${lab.lead[2].toFixed(1)}" y2="${lab.lead[3].toFixed(1)}" stroke="${style==='grave'?'#8C7C5E':'#5E6670'}" stroke-width="1"/>`);
    const lvlItal = ST.font || (style!=='points' && ['région','sous-région','pays'].includes(it.ch.lvl));
    parts.push(`<text x="${lab.x.toFixed(1)}" y="${lab.y.toFixed(1)}" text-anchor="${lab.a}" font-size="${size+(ST.font?1:0)}" ${ST.font?`font-family="${ST.font}"`:''} ${lvlItal&&style!=='points'&&!ST.font?`font-family="${SERIF}" font-style="italic"`:''} ${hot?`font-weight="600" fill="${ST.label}"`:'fill="'+(it.sib?ST.sib:ST.mute)+'"'} pointer-events="none">${esc(it.ch.name)}</text>`);
  });
  parts.push('</svg>');
  return parts.join('');
}

return {render, stats, anc, inNode, setData};
})();
