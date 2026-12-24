/* Caudalie — lecture d'étiquette (Gemini, ou Claude dans l'aperçu), code-barres et Open Food Facts */
window.AI = (function(){
  const GEM = 'https://generativelanguage.googleapis.com/v1beta';
  const DEFAULT_MODELS = {
    fast: ['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-2.5-flash-lite'],
    precise: ['gemini-3.6-flash','gemini-3.8-flash','gemini-2.5-flash']
  };

  /* ---------- images ---------- */
  async function loadBitmap(blob){
    try{ return await createImageBitmap(blob, {imageOrientation:'from-image'}); }
    catch(e){
      return await new Promise((res,rej)=>{ const u=URL.createObjectURL(blob), im=new Image(); im.onload=()=>{ res(im); }; im.onerror=rej; im.src=u; });
    }
  }
  /* réduit une photo : côté le plus long = max px, JPEG */
  async function shrink(blob, max=1024, q=.8){
    const bm = await loadBitmap(blob);
    const w = bm.width, h = bm.height, k = Math.min(1, max/Math.max(w,h));
    const c = document.createElement('canvas'); c.width = Math.round(w*k); c.height = Math.round(h*k);
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const out = await new Promise(r=>c.toBlob(r, 'image/jpeg', q));
    return {blob: out, w: c.width, h: c.height, canvas: c};
  }
  /* empreinte de l'étiquette (dHash 64 bits) pour reconnaître un vin déjà scanné, sans IA */
  function dhash(canvas){
    const c = document.createElement('canvas'); c.width=9; c.height=8;
    const x = c.getContext('2d'); x.drawImage(canvas, 0, 0, 9, 8);
    const d = x.getImageData(0,0,9,8).data, g = [];
    for(let i=0;i<72;i++) g.push(d[i*4]*.299 + d[i*4+1]*.587 + d[i*4+2]*.114);
    let bits='';
    for(let y=0;y<8;y++) for(let xx=0;xx<8;xx++) bits += g[y*9+xx] > g[y*9+xx+1] ? '1' : '0';
    return bits;
  }
  const hamming = (a,b) => { if(!a||!b||a.length!==b.length) return 99; let n=0; for(let i=0;i<a.length;i++) if(a[i]!==b[i]) n++; return n; };
  const b64 = blob => new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(String(r.result).split(',')[1]); r.onerror=rej; r.readAsDataURL(blob); });

  /* ---------- consigne envoyée à l'IA ---------- */
  const SHAPE = `{
 "found": true,
 "kind": "vin" | "spirit",
 "color": "rouge" | "blanc" | "rose" | "bulles" | "spirit",
 "type": "tranquille" | "effervescent" | "liquoreux" | "fortifié" | "spiritueux",
 "producer": "domaine, château, maison ou distillerie",
 "name": "nom de la cuvée, ou de l’expression pour un spiritueux (vide si aucun)",
 "vintage": 2019 ou null (pour un spiritueux : année de distillation seulement si elle est écrite),
 "appellation": "appellation exacte, ex. Saint-Joseph, ou catégorie pour un spiritueux, ex. Single malt Scotch whisky",
 "region": "grande région, ex. Vallée du Rhône, Speyside",
 "subregion": "sous-région si pertinente, sinon vide",
 "country": "pays en français",
 "lat": latitude du centre de l’appellation, du village ou de la distillerie, ex. 45.07 ; null si inconnue,
 "lon": longitude correspondante, ex. 4.82 ; null si inconnue,
 "category": "pour un spiritueux : whisky, rhum, cognac, armagnac, calvados, gin, vodka, tequila, mezcal ou autre ; sinon vide",
 "age": "âge ou mention (12 ans, XO, VSOP...) ; vide si aucune mention d’âge",
 "cask": "type de fût si indiqué ; sinon vide",
 "grapes": [{"name": "Syrah", "pct": pourcentage de ce cépage (lu sur l’étiquette, ou répartition habituelle de cette cuvée si tu la connais avec certitude ; 100 pour un vin d’un seul cépage) ou null}],
 "abv": 13.5 ou null,
 "volume_cl": 75 ou null,
 "on_label": ["liste des champs réellement lus sur l'étiquette, parmi producer, name, vintage, appellation, region, country, grapes, abv, volume_cl, age, cask"],
 "confidence": {"producer": 0.0-1.0, "name": 0-1, "vintage": 0-1, "appellation": 0-1, "region": 0-1, "country": 0-1, "grapes": 0-1, "abv": 0-1, "color": 0-1},
 "aromas": ["5 à 8 arômes typiques, un mot ou deux chacun, choisis autant que possible dans cette liste : ${[...new Set([REF.WHEEL, REF.PROFILES.whisky.wheel, REF.PROFILES.rhum.wheel, REF.PROFILES.brandy.wheel, REF.PROFILES.gin.wheel].flat().flatMap(f=>f.subs.flatMap(x=>x[1])))].join(', ')}"],
 "style": "une phrase courte sur le style",
 "profile": {"corps": 1-5, "tanins": 1-5, "sucre": 1-5, "acidite": 1-5, "boise": 1-5, "fruite": 1-5, "tourbe": 1-5 (spiritueux seulement, 1 = aucune fumée)},
 "serve_temp": "ex. 16–17 °C",
 "decant": "Non, 30 min, 1 h ou 2 h",
 "glass": "vin : Bourgogne, Bordeaux, Tulipe, Flûte ; spiritueux : Glencairn, Tulipe à cognac, Verre à dégustation...",
 "water": "spiritueux seulement : Pur, Quelques gouttes d’eau ou Sur glace ; sinon vide",
 "drink_from": 2024 ou null,
 "drink_to": 2032 ou null,
 "price_min": 15 ou null,
 "price_max": 20 ou null,
 "pairings": [{"dish": "plat", "why": "explication en une phrase"}],
 "rating": note moyenne sur 5 que donnent habituellement les amateurs à ce vin (ce millésime si connu), à la manière de Vivino, ex. 3.9 ; sois réaliste (la plupart des vins sont entre 3.4 et 4.2) ; null si le vin est trop confidentiel pour l’estimer,
 "rating_why": "une phrase : réputation du domaine, de la cuvée et du millésime",
 "value": "excellent" | "bon" | "correct" | "cher" (rapport qualité-prix au prix habituel)
}`;
  function labelPrompt(nImages, known){
    return `Tu es sommelier. ${nImages>1?`Voici ${nImages} photos de la même bouteille (étiquette puis contre-étiquette).`:'Voici la photo d’une étiquette de vin ou de spiritueux.'}
Identifie la bouteille. Lis d’abord ce qui est écrit ; complète ensuite avec tes connaissances (arômes, style, garde, prix, accords), qui seront affichés comme des estimations.
Si un champ n’est pas lisible et que tu ne peux pas le déduire avec confiance, laisse-le vide (ou null) et mets une confiance basse.
La confiance de chaque champ va de 0 (deviné) à 1 (lu clairement). Prix en euros, prix public habituel en France. 3 accords mets.
Si la photo ne montre pas de bouteille ni d’étiquette lisible, réponds {"found": false}.
${known?`Informations déjà confirmées par l’utilisateur, à garder telles quelles : ${JSON.stringify(known)}\n`:''}Réponds uniquement avec un objet JSON de cette forme :
${SHAPE}`;
  }
  function textPrompt(known){
    return `Tu es sommelier. Voici ce que l’on sait d’une bouteille : ${JSON.stringify(known)}.
Complète la fiche avec tes connaissances. Ne change pas les informations données. Ce que tu ajoutes sera affiché comme une estimation ; mets une confiance basse sur ce que tu devines.
Réponds uniquement avec un objet JSON de cette forme :
${SHAPE}`;
  }
  function parseJSON(t){
    if(t && typeof t==='object') return t;
    t = String(t||'').trim();
    const f = t.match(/```(?:json)?\s*([\s\S]*?)```/); if(f) t = f[1];
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if(a>=0 && b>a) t = t.slice(a, b+1);
    return JSON.parse(t);
  }

  /* ---------- erreurs lisibles ---------- */
  class AIError extends Error { constructor(code, msg){ super(msg); this.code = code; } }

  /* ---------- Gemini ---------- */
  async function gemFetch(path, key, body){
    let r;
    try{
      r = await fetch(GEM + path, { method: body?'POST':'GET', headers: Object.assign({'x-goog-api-key': key}, body?{'Content-Type':'application/json'}:{}), body: body?JSON.stringify(body):undefined });
    }catch(e){ throw new AIError('network', 'Pas de réseau, ou Gemini injoignable.'); }
    let j = null; try{ j = await r.json(); }catch(e){}
    if(!r.ok){
      const m = (j && j.error && (j.error.message||'')) || '';
      if(r.status===400 && /api key/i.test(m)) throw new AIError('badkey', 'La clé Gemini est refusée. Vérifie-la dans les réglages.');
      if(r.status===403) throw new AIError('badkey', 'La clé Gemini n’a pas accès à ce service.');
      if(r.status===404) throw new AIError('nomodel', 'Modèle indisponible');
      if(r.status===503 || r.status===500 || r.status===504) throw new AIError('busy', 'Gemini est surchargé en ce moment. Réessaie dans une minute, ou saisis la bouteille à la main.');
      if(r.status===429) throw new AIError('quota', 'Limite gratuite de Gemini atteinte pour le moment. Réessaie plus tard ou saisis le vin à la main.');
      throw new AIError('server', 'Gemini a répondu une erreur (' + r.status + ').');
    }
    return j;
  }
  /* cherche les modèles Flash et Flash-Lite les plus récents accessibles avec la clé */
  async function discoverModels(key){
    const j = await gemFetch('/models?pageSize=200', key);
    const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)-flash/); return m ? parseFloat(m[1]) : 0; };
    const names = (j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace(/^models\//,''));
    const stable = names.filter(n=>/^gemini-\d+(\.\d+)?-flash(-lite)?$/.test(n));
    const lite = stable.filter(n=>n.endsWith('-lite')).sort((a,b)=>ver(b)-ver(a));
    const flash = stable.filter(n=>!n.endsWith('-lite')).sort((a,b)=>ver(b)-ver(a));
    if(!lite.length && !flash.length) throw new AIError('nomodel', 'Aucun modèle Gemini Flash trouvé pour cette clé.');
    return { fast: lite.length?lite:flash, precise: flash.length?flash:lite };
  }
  async function gemini(cfg, prompt, images){
    const parts = [{text: prompt}];
    for(const im of images||[]) parts.push({inline_data:{mime_type:'image/jpeg', data: await b64(im)}});
    /* modèle choisi d'abord, puis les autres : si l'un est surchargé, on passe au suivant */
    const pick = k => (cfg.models && cfg.models[k]) || DEFAULT_MODELS[k] || [];
    const other = cfg.pref==='precise' ? 'fast' : 'precise';
    const list = [...new Set([...pick(cfg.pref||'fast').slice(0,2), ...pick(other).slice(0,2)])];
    let last, tries = 0;
    for(const model of list){
      if(tries) await new Promise(r=>setTimeout(r, 1200));
      tries++;
      try{
        const j = await gemFetch(`/models/${model}:generateContent`, cfg.key, {contents:[{role:'user', parts}], generationConfig:{responseMimeType:'application/json', temperature:0.2}});
        const cand = j.candidates && j.candidates[0];
        const text = cand && cand.content && (cand.content.parts||[]).map(p=>p.text||'').join('');
        if(!text) throw new AIError('empty', 'Gemini n’a rien renvoyé pour cette photo.');
        return {data: parseJSON(text), model};
      }catch(e){ last = e; if(e.code!=='nomodel' && e.code!=='busy') throw e; }
    }
    throw last || new AIError('nomodel', 'Aucun modèle Gemini disponible.');
  }

  /* ---------- Claude (uniquement dans l'aperçu Claude) ---------- */
  let claudeSample = null, claudeChecked = null;
  function claudeAvailable(){
    if(claudeChecked) return claudeChecked;
    claudeChecked = (async()=>{
      if(!(window.claude && window.claude.use)) return false;
      try{ claudeSample = await window.claude.use('sample'); if(!claudeSample) return false; const l = await claudeSample.limits().catch(()=>null); return !!(l && l.images); }
      catch(e){ return false; }
    })();
    return claudeChecked;
  }
  async function claude(prompt, images){
    try{
      const data = await claudeSample.json(prompt, {images: images && images.length ? images : undefined, modelTier:'default'});
      return {data, model:'claude'};
    }catch(e){
      const c = e && e.code;
      if(c==='not_granted'||c==='sampling_disabled') throw new AIError('denied', 'Claude n’a pas été autorisé à lire la photo.');
      if(c==='rate_limited') throw new AIError('quota', 'Trop de demandes à Claude pour le moment. Réessaie dans un instant.');
      throw new AIError('server', 'La lecture par Claude a échoué. Réessaie, ou saisis le vin à la main.');
    }
  }

  /* moteur utilisé : Gemini si une clé est enregistrée hors aperçu, Claude dans l'aperçu */
  async function engine(cfg){
    if(await claudeAvailable()) return 'claude';
    if(cfg.key) return 'gemini';
    return null;
  }
  async function readLabel(cfg, images, known){
    const e = await engine(cfg);
    if(!e) throw new AIError('nokey', 'Ajoute ta clé Gemini dans les réglages pour lire les étiquettes.');
    const prompt = labelPrompt(images.length, known);
    const r = e==='claude' ? await claude(prompt, images) : await gemini(cfg, prompt, images);
    r.engine = e; return r;
  }
  async function complete(cfg, known){
    const e = await engine(cfg);
    if(!e) throw new AIError('nokey', 'Ajoute ta clé Gemini dans les réglages.');
    const r = e==='claude' ? await claude(textPrompt(known), null) : await gemini(cfg, textPrompt(known), null);
    r.engine = e; return r;
  }

  /* question libre à l'IA, réponse JSON (fiches générées à la demande) */
  async function ask(cfg, prompt){
    const e = await engine(cfg);
    if(!e) throw new AIError('nokey', 'Ajoute ta clé Gemini dans les réglages.');
    const r = e==='claude' ? await claude(prompt, null) : await gemini(cfg, prompt, null);
    r.engine = e; return r;
  }

  /* ---------- code-barres ---------- */
  function decodeFromCanvas(c){
    if(!window.ZXing) throw new AIError('nolib','Lecteur de code-barres indisponible.');
    const Z = window.ZXing;
    const hints = new Map();
    hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
    hints.set(Z.DecodeHintType.TRY_HARDER, true);
    const reader = new Z.MultiFormatReader(); reader.setHints(hints);
    const tryCanvas = cv => {
      const x = cv.getContext('2d'), d = x.getImageData(0,0,cv.width,cv.height).data, n = cv.width*cv.height;
      const lum = new Uint8ClampedArray(n);
      for(let i=0;i<n;i++) lum[i] = (d[i*4]*77 + d[i*4+1]*150 + d[i*4+2]*29) >> 8;
      const src = new Z.RGBLuminanceSource(lum, cv.width, cv.height);
      try{ return reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(src))).getText(); }catch(e){ return null; }
    };
    const rot = cv => { const r=document.createElement('canvas'); r.width=cv.height; r.height=cv.width; const x=r.getContext('2d'); x.translate(r.width/2,r.height/2); x.rotate(Math.PI/2); x.drawImage(cv,-cv.width/2,-cv.height/2); return r; };
    return tryCanvas(c) || tryCanvas(rot(c));
  }
  async function readBarcode(blob){
    for(const max of [1600, 1000, 2400]){
      const {canvas} = await shrink(blob, max, .9);
      const code = decodeFromCanvas(canvas);
      if(code) return code;
    }
    return null;
  }
  const validEAN = c => /^\d{8}$|^\d{12,14}$/.test(c);

  async function openFoodFacts(code){
    let r;
    try{ r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_fr,generic_name_fr,brands,quantity,categories_tags,origins,countries_tags,nutriments,labels_tags`); }
    catch(e){ throw new AIError('network', 'Open Food Facts est injoignable (pas de réseau ?).'); }
    if(r.status===404) return null;
    if(!r.ok) throw new AIError('server', 'Open Food Facts a répondu une erreur (' + r.status + ').');
    const j = await r.json();
    if(!j || j.status!==1 || !j.product) return null;
    const p = j.product, cat = (p.categories_tags||[]).join(' ');
    const has = re => re.test(cat);
    let kind='vin', color='', category='';
    if(has(/whisk/)) { kind='spirit'; category='whisky'; }
    else if(has(/rums?\b|rhums?/)) { kind='spirit'; category='rhum'; }
    else if(has(/cognac/)) { kind='spirit'; category='cognac'; }
    else if(has(/armagnac/)) { kind='spirit'; category='armagnac'; }
    else if(has(/calvados/)) { kind='spirit'; category='calvados'; }
    else if(has(/\bgins?\b/)) { kind='spirit'; category='gin'; }
    else if(has(/spirit|eaux-de-vie|liqueur/)) { kind='spirit'; category='autre'; }
    if(kind==='spirit') color='spirit';
    else if(has(/sparkling|champagne|cremant|mousseux|petillant/)) color='bulles';
    else if(has(/rose-wine|vins-roses|rose-wines/)) color='rose';
    else if(has(/white-wine|vins-blancs|white-wines/)) color='blanc';
    else if(has(/red-wine|vins-rouges|red-wines/)) color='rouge';
    let name = p.product_name_fr || p.product_name || p.generic_name_fr || '';
    const vm = name.match(/\b(19[5-9]\d|20[0-4]\d)\b/);
    if(vm) name = name.replace(vm[0], '').replace(/\s{2,}/g,' ').replace(/[\s,·-]+$/,'').trim();
    const abv = p.nutriments && (p.nutriments.alcohol_100g || p.nutriments.alcohol || p.nutriments.alcohol_value);
    const vol = String(p.quantity||'').match(/([\d.,]+)\s*(cl|ml|l)\b/i);
    let volume_cl = null; if(vol){ const n=parseFloat(vol[1].replace(',','.')); volume_cl = /ml/i.test(vol[2])?n/10:/cl/i.test(vol[2])?n:n*100; }
    return { kind, color, category, producer: (p.brands||'').split(',')[0].trim(), name, vintage: vm?+vm[1]:null, abv: abv?+abv:null, volume_cl, origins: p.origins||'' };
  }

  return { shrink, dhash, hamming, readLabel, complete, ask, discoverModels, engine, claudeAvailable, readBarcode, validEAN, openFoodFacts, AIError, DEFAULT_MODELS };
})();
