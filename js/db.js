/* Caudalie — stockage local. IndexedDB sur l'iPhone ; mémoire seule si le navigateur le refuse. */
window.DB = (function(){
  const STORES = ['wines','tastings','envies','photos','queue','kv'];
  const KEY = s => s==='kv' ? 'k' : 'id';
  let idb = null;
  const mem = {}; STORES.forEach(s=>mem[s]=new Map());

  function open(){
    return new Promise(res=>{
      let done=false; const fin=v=>{ if(!done){ done=true; res(v); } };
      try{
        const r = indexedDB.open('caudalie', 1);
        r.onupgradeneeded = () => { const d=r.result; STORES.forEach(s=>{ if(!d.objectStoreNames.contains(s)) d.createObjectStore(s,{keyPath:KEY(s)}); }); };
        r.onsuccess = () => { idb=r.result; fin(true); };
        r.onerror = () => fin(false);
        r.onblocked = () => fin(false);
        setTimeout(()=>fin(false), 4000);
      }catch(e){ fin(false); }
    });
  }
  function req(store, mode, fn){
    if(!idb){ return Promise.resolve(fn(null)); }
    return new Promise((res,rej)=>{
      let out;
      try{
        const t = idb.transaction(store, mode), s = t.objectStore(store), r = fn(s);
        if(r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
        t.oncomplete = () => res(out);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('abort'));
      }catch(e){ rej(e); }
    });
  }
  const api = {
    get persistent(){ return !!idb; },
    open,
    all: store => idb ? req(store,'readonly',s=>s.getAll()).then(r=>r||[]) : Promise.resolve([...mem[store].values()]),
    get: (store,id) => idb ? req(store,'readonly',s=>s.get(id)) : Promise.resolve(mem[store].get(id)),
    put: (store,obj) => idb ? req(store,'readwrite',s=>s.put(obj)) : Promise.resolve(mem[store].set(obj[KEY(store)], obj)),
    del: (store,id) => idb ? req(store,'readwrite',s=>s.delete(id)) : Promise.resolve(mem[store].delete(id)),
    clear: store => idb ? req(store,'readwrite',s=>s.clear()) : Promise.resolve(mem[store].clear()),
    async kvGet(k, dflt){ const r = await api.get('kv', k); return r ? r.v : dflt; },
    kvSet: (k, v) => api.put('kv', {k, v}),
    STORES
  };
  return api;
})();
