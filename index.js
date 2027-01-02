import {defaults as toolDefaults,normalize as normalizeTools,exclusions,gradient as gradientCss,readingTools} from './reading.js';
import {keywordEngine,fineDecor,speakerNames,wrapTypes} from './details.js';
import {openPreferences} from './preferences.js';
import {gallery} from './gallery.js';
import {panel,maxRules} from './panel.js';
import {looks,makeLook,validBatch,nextBatch,autoIndex} from './word-packs.js';

(function entryPoint(){
  'use strict';
  let host,doc,typography,fonts,shadow,dialog,menuEntry,menuStyle,settingsEntry,disposed=false;
  const singleton='__gagaFontLibraryV1';
  // TT publishes its host identity before loading extensions. Generic Tauri
  // bridges, user agents and localhost URLs can belong to other clients.
  const isTT=window.__TAURI_RUNNING__===true||
    [window.__TAURITAVERN_HOST__,window.__TAURITAVERN__].some(value=>value!==null&&typeof value==='object');
  const messageBox=':is(.mes_text,.mes_reasoning,.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"])';
  const cardBox=':is(details,table,aside,[role="status"],[data-status],[data-status-bar],.status,'+
    '[class*="status" i],[id*="status" i],'+
    '[class*="状态栏"],[id*="状态栏"],:is(div,section,article)[style*="background" i])';
  const cards=messageBox+' '+cardBox;
  let prefs,storageWarning='';
  function storageStatus(message){
    storageWarning=message;
    const alert=shadow?.getElementById('pt-storage');
    if(alert){alert.hidden=!message;alert.textContent=message;}
  }
    function spacingMode(style){
      if(['frame','corners','diagonal','tape','folio'].includes(style))return 'frame';
      if(style==='none')return 'none';
      if(style==='margin')return 'side';
      if(style==='rails')return 'rails';
      if(['marker','wash','aqua','bleed'].includes(style))return 'wash';
      return 'line';
    }
    function createFontLibrary(win,engine) {
    const typography=engine;
    const page = win.document;
    const storeKey = 'gaga-font-library-v1';
    const cache = new Map();

    const builtins = [
      [256,"汇文明朝体","Huiwen-mincho"],
      [309,"京华老宋体","KingHwaOldSong"],
      [292,"霞鹜文楷","LXGW WenKai"],
      [285,"思源宋体","Noto Serif CJK"],
      [7,"朱雀仿宋","Zhuque Fangsong (technical preview)"],
      [5,"寒蝉正楷体","ChillKai"],
      [522,"致一宋体","致一宋體"],
      [871,"寒蝉活仿宋","ChillHuoFangSong"],
      [583,"仲春仿宋","Sotyr Fangsong"],
      [201,"萌神明朝","Mengshen-Regular"],
      [582,"文鼎PL简中楷","gkai00mp"],
      [36,"全字库正楷体","TW-Kai"],
      [600,"澳声通拼音文楷","ToneOZ-Pinyin-WenKai-Regular"],
      [774,"千菅书体","ChisugaShotai"],
      [438,"汇文正楷","Huiwen-ZhengKai"],
      [577,"文鼎PL UKai","AR PL UKai CN"],
      [136,"句读黑体","Judou Sans Hans"],
      [161,"更纱黑体","Sarasa Gothic SC"],
      [277,"秋空黑体","ChiuKong Gothic MN"],
      [304,"源石黑体","GenSekiGothic2 TC R"],
      [776,"檎风黑体","Qyn Flavor Grotesk CHS"],
      [2243,"梦圆黑体","Dream Han Sans CN W4"]
    ].map(([num,name,family]) => ({id:'zeoseven-'+num,kind:'builtin',name,family,
      url:'https://fontsapi.zeoseven.com/'+num+'/main/result.css'}));
    const weights = [['','跟随主题'],['300','细 · 300'],['400','常规 · 400'],['500','中等 · 500'],['600','半粗 · 600'],['700','粗 · 700'],['800','特粗 · 800']];
    let state = {entries:[],active:'',weight:''};
    const byId = id => builtins.find(e=>e.id===id) || state.entries.find(e=>e.id===id);
    let ui, request = 0, pendingFamilies, usedFaces = [], alias = '', status = '';
    let activeId = '', choice = '', loading = false, pickedFiles = [];
    try {
      const saved = JSON.parse(prefs.getItem(storeKey) || 'null');
      if (saved && Array.isArray(saved.entries)) {
        state.entries = saved.entries.filter(e => e && ['id','url','family','name'].every(k => typeof e[k] === 'string'));
        state.active = byId(saved.active) ? saved.active : '';
        state.weight = weights.some(([value])=>value===saved.weight) ? saved.weight : '';
      }
    } catch (_) {}

    function commit(entries, active, weight=state.weight) {
      const next = { entries, active, weight };
      prefs.setItem(storeKey, JSON.stringify(next));
      state = next;
    }
    function urlOf(value, base) {
      const url = new URL(value, base);
      if (!['https:', 'http:'].includes(url.protocol)) throw Error('请输入 HTTP 或 HTTPS 字体链接。');
      return url.href;
    }
    function inputUrl(text) {
      const clean = text.trim().replace(/\\\r?\n/g, '\n').replace(/\\([:/])/g,'$1')
        .replace(/&(?:#x0*20|#0*32|nbsp);/gi,' ').replace(/&quot;/gi,'"').replace(/&apos;/gi,"'").replace(/&amp;/gi,'&');
      const pasted = clean.match(/@import\s+(?:url\(\s*(?:"([^"]+)"|'([^']+)'|([^)\s]+))\s*\)|"([^"]+)"|'([^']+)')/i);
      try { return urlOf(pasted ? pasted.slice(1).find(Boolean) : clean); }
      catch (_) { throw Error('请输入完整的字体文件或 CSS 链接。'); }
    }
    // 元数据与已有链接共用字体列表，文件数据保存在当前酒馆来源的 IndexedDB。
    async function fileStore(method, id, data) {
      if (!win.indexedDB) throw Error('当前浏览器没有启用本地字体存储。');
      if (!Array.isArray(id) && typeof id==='string') id=['gaga-local',id];
      const db = await new Promise((resolve,reject)=>{
        const open = win.indexedDB.open('moon-paper-font-files',1);
        open.onupgradeneeded = ()=>open.result.createObjectStore('fonts');
        open.onsuccess = ()=>resolve(open.result);
        open.onerror = ()=>reject(open.error);
      });
      try {
        return await new Promise((resolve,reject)=>{
          const tx = db.transaction('fonts',method.startsWith('get') ? 'readonly' : 'readwrite');
          const store = tx.objectStore('fonts');
          if(method==='deleteMany'){
            tx.oncomplete=()=>resolve();
            tx.onabort=()=>reject(tx.error||Error('字体文件清理失败。'));
            try{for(const key of id)store.delete(['gaga-local',key]);}
            catch(error){tx.abort();reject(error);}
            return;
          }
          if (method==='getMany' || method==='getKeys') {
            const blobs=new Map();
            for (const url of id) {
              const req=method==='getKeys' ? store.getKey(['remote-file',url]) : store.get(['remote-file',url]);
              req.onsuccess=()=>{ if(req.result) blobs.set(url,req.result); };
            }
            tx.oncomplete=()=>resolve(blobs);
            tx.onabort=()=>reject(tx.error || Error('无法读取字体缓存'));
            return;
          }
          const op = method==='put' ? store.put(data,id) : store[method](id);
          tx.oncomplete = ()=>resolve(op.result);
          tx.onabort = ()=>reject(tx.error || Error('字体文件存储失败。'));
        });
      } finally { db.close(); }
    }
    const sourceFor = url => 'url(' + JSON.stringify(url) + ')';
    function directFont(url) {
      let name = new URL(url).pathname.split('/').pop() || '网络字体';
      try { name = decodeURIComponent(name); } catch (_) {}
      name = name.replace(/\.(woff2?|ttf|otf)$/i, '') || '网络字体';
      return new Map([[name, [{ src:sourceFor(url), desc:{} }]]]);
    }
    async function fontResponse(address,signal,mode,sheet=false){
      const part=sheet?'字体样式表':'字体文件';
      const job=new win.AbortController();
      const stop=()=>job.abort();
      if(signal.aborted)stop();
      signal.addEventListener('abort',stop,{once:true});
      const timer=win.setTimeout(stop,12000);
      try{
        const response=await win.fetch(address,{
          credentials:'omit',referrerPolicy:'no-referrer',cache:mode,signal:job.signal,
          headers:sheet?{Accept:'text/css,*/*;q=0.1'}:undefined
        });
        if(!response.ok||response.status===204){
          const status=response.status;
          const msg=status===204?'返回空内容（HTTP 204）':'请求失败（HTTP '+status+'）';
          throw Object.assign(Error(part+msg+'。'),{status});
        }
        const data=sheet?await response.arrayBuffer():await response.blob();
        if(!(sheet?data.byteLength:data.size))throw Object.assign(Error(part+'返回空内容。'),{status:204});
        return {data,base:response.url||address};
      }catch(e){
        if(signal.aborted)throw e;
        if(job.signal.aborted)throw Error(part+'请求超时，请稍后重试。');
        if(e.name==='TypeError'||e.name==='NetworkError'){
          if(win.navigator.onLine===false)throw Error('当前离线，本机缓存不完整。请联网后重试。');
          throw Error(part+'请求失败，请检查网络或字体站的访问限制。');
        }
        throw e;
      }finally{
        win.clearTimeout(timer);
        signal.removeEventListener('abort',stop);
      }
    }
    async function readFontSource(url, signal, refresh=false, save=true) {
      if (!refresh&&cache.has(url)) return cache.get(url);
      if(!refresh)try {
        const saved=await fileStore('get',['remote-css',url]);
        if (saved?.length) { const groups=new Map(saved); cache.set(url,groups); return groups; }
      } catch (_) { /* private browsing may disable persistent storage */ }
      signal.throwIfAborted?.();
      if (/\.(woff2?|ttf|otf)$/i.test(new URL(url).pathname)) return directFont(url);
      const groups = new Map(), visited = new Set();
      async function parseSheet(address, first) {
        if (visited.has(address)) return;
        visited.add(address);
        let result;
        try{result=await fontResponse(address,signal,refresh?'reload':'default',true);}
        catch(e){
          if(refresh||signal.aborted||win.navigator.onLine===false||
             (e.status>=400&&e.status<500)||!builtins.some(b=>b.url===url))throw e;
          result=await fontResponse(address,signal,'reload',true);
        }
        const {base,data:buffer}=result;
        const head = Array.from(new Uint8Array(buffer,0,Math.min(4,buffer.byteLength)));
        const tag = String.fromCharCode(...head);
        if (['wOF2','wOFF','OTTO','true'].includes(tag) || head.join(',') === '0,1,0,0') {
          if (!first) throw Error('CSS 引用的样式表实际是字体文件。');
          for (const [k,v] of directFont(address)) groups.set(k,v);
          return;
        }
        let css = new TextDecoder().decode(buffer).replace(/\/\*[\s\S]*?\*\//g,'');
        const imports = [];
        css = css.replace(/@import\s+(?:url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\s*\)|"([^"]+)"|'([^']+)')[^;]*;/gi,
          (_,a,b,c,d,e) => { imports.push(urlOf(a||b||c||d||e,base)); return ''; });
        for (const child of imports) await parseSheet(child,false);
        function collect(rules) {
          for (const rule of rules) {
            if (rule.type === win.CSSRule.FONT_FACE_RULE) {
              const get = key => rule.style.getPropertyValue(key).trim();
              const family = get('font-family').replace(/^(['"])(.*)\1$/,'$2');
              const raw = get('src');
              if (!family || !raw) continue;
              const src = raw.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi,
                (_,a,b,c) => {
                  const value = (a ?? b ?? c).trim();
                  if (/^data:(?:font\/|application\/(?:font-|x-font-|octet-stream))[^,]*;base64,/i.test(value)) return sourceFor(value);
                  return sourceFor(urlOf(value,base));
                });
              const desc = {};
              for (const [prop,key] of [['font-style','style'],['font-weight','weight'],['font-stretch','stretch'],['unicode-range','unicodeRange']]) {
                if (get(prop)) desc[key] = get(prop);
              }
              if (!groups.has(family)) groups.set(family,[]);
              groups.get(family).push({src,desc});
            } else if (rule.cssRules) collect(rule.cssRules);
          }
        }
        if(typeof win.CSSStyleSheet?.prototype?.replaceSync==='function'){
          const sheet=new win.CSSStyleSheet();
          sheet.replaceSync(css);
          collect(sheet.cssRules);
        }else{
          const style=page.createElement('style');
          style.media='not all';
          style.textContent=css;
          page.head.append(style);
          try{
            if(!style.sheet)throw Error('浏览器无法解析字体样式表。');
            collect(style.sheet.cssRules);
          }finally{style.remove();}
        }
      }
      await parseSheet(url,true);
      if (!groups.size) throw Error('链接中没有可用的字体声明，请使用字体文件或 @font-face 样式表。');
      if(!save)return groups;
      try { await fileStore('put',['remote-css',url],Array.from(groups)); } catch (_) {}
      cache.set(url,groups);
      return groups;
    }

    // Only the selected family is materialized. Keep descriptors and each downloaded
    // file separately so an interrupted download can resume without fetching saved slices.
    let liveUrls=[];
    const resourceURL=/url\(("(?:\\.|[^"\\])*")\)/g;
    function remoteUrls(specs) {
      const urls=new Set();
      for (const spec of specs) {
        for (const match of spec.src.matchAll(resourceURL)) {
          const url=JSON.parse(match[1]);
          if (/^https?:/i.test(url)) urls.add(url);
        }
      }
      return urls;
    }
    async function cachedSources(specs) {
      const urls=remoteUrls(specs);
      const blobs=await fileStore('getMany',urls);
      const local=new Map();
      try {
        for (const [url,blob] of blobs) local.set(url,win.URL.createObjectURL(blob));
        return {
          specs:specs.map(spec=>({...spec,src:spec.src.replace(resourceURL,(raw,value)=>{
            const mapped=local.get(JSON.parse(value));
            return mapped ? sourceFor(mapped) : raw;
          })})),
          objectUrls:Array.from(local.values()), missing:Array.from(urls).filter(url=>!local.has(url))
        };
      } catch(e) { for(const url of local.values()) win.URL.revokeObjectURL(url); throw e; }
    }
    async function fetchShard(url,signal,mode) {
      const {data:blob}=await fontResponse(url,signal,mode);
      const header=new Uint8Array(await blob.slice(0,4).arrayBuffer());
      const signature=String.fromCharCode(...header);
      if (!['wOF2','wOFF','OTTO','true','ttcf'].includes(signature) && header.join(',')!=='0,1,0,0') {
        throw Error('字体分片格式无效');
      }
      return blob;
    }
    async function cacheShards(urls,signal) {
      let missing=0;
      for (const url of urls) {
        if (signal.aborted||plus.tools.low) return urls.length;
        try {
          let blob;
          try { blob=await fetchShard(url,signal,'force-cache'); }
          catch(error) {
            if(signal.aborted || win.navigator.onLine===false) throw error;
            blob=await fetchShard(url,signal,'reload');
          }
          if (!signal.aborted) await fileStore('put',['remote-file',url],blob);
        } catch (_) { missing++; }
      }
      return missing;
    }
    let warmId='', warmTimer, warmController, caching=Promise.resolve();
    try { warmId=prefs.getItem(storeKey+'-warm') ?? warmId; } catch (_) {}
    function stopWarm() {
      win.clearTimeout(warmTimer);
      warmController?.abort();
    }
    function scheduleWarm() {
      stopWarm();
      if(plus.tools.low)return;
      const entry=byId(warmId);
      if (!entry || entry.kind==='file' || warmId===activeId || win.navigator.connection?.saveData) return;
      const job=warmController=new win.AbortController();
      warmTimer=win.setTimeout(async()=>{
        try {
          await caching;
          if(job.signal.aborted) return;
          const groups=await readFontSource(entry.url,job.signal);
          const specs=groups.get(entry.family) || (groups.size===1 && groups.values().next().value);
          if(!specs || job.signal.aborted) return;
          const urls=remoteUrls(specs);
          const keys=await fileStore('getKeys',urls);
          await cacheShards(Array.from(urls).filter(url=>!keys.has(url)),job.signal);
        } catch (_) { /* A foreground selection can resume the download. */ }
      },2500);
    }
    let activeRepair;
    function makeRepair(entry, specs, faces, family, applied) {
      const job=new win.AbortController(), attempts=new WeakMap(),errors=new WeakMap();
      let tail=Promise.resolve();
      function retry(face) {
        if(attempts.has(face)) return attempts.get(face);
        const task=tail.then(async()=>{
          const index=faces.indexOf(face);
          if(index<0 || job.signal.aborted) return false;
          for(const url of remoteUrls([specs[index]])) {
            try {
              const blob=await fetchShard(url,job.signal,'reload');
              const fixed=new win.FontFace(family,await blob.arrayBuffer(),{...specs[index].desc,display:'swap'});
              await fixed.load();
              if(job.signal.aborted) return false;
              page.fonts.add(fixed);
              page.fonts.delete(face);
              faces[index]=fixed;
              if(applied)applied();else if(alias===family) { usedFaces=faces.slice(); paint(); }
              try { await fileStore('put',['remote-file',url],blob); } catch (_) {}
              return true;
            } catch (e) { if(job.signal.aborted) return false;errors.set(face,e); }
          }
          if(alias===family && !loading) {status='「'+entry.name+'」有字形未载入，已使用后备字体';render();}
          return false;
        });
        tail=task.catch(()=>false);
        attempts.set(face,tail);
        return tail;
      }
      for(const face of faces) face.loaded.catch(()=>retry(face));
      return {retry,error:face=>errors.get(face),stop:()=>job.abort()};
    }

    const decorKey=storeKey+'-quote-v1';
    const styles=['none','solid','dashed','dotted','wavy','double','dashlong','morse','stitch','fade','marker','wash','rails','margin','frame','diagonal','corners','aqua','sketch','pencil','tape','spark','lace','weave','bleed','folio'];
    const initialDecor={enabled:false,style:'dashed',line:'#748c80',thickness:1,alpha:32,fill:'#849e90',tint:0,gap:0,padY:0,padX:0};
    const decor={...initialDecor};
    try{
      const own=prefs.getItem(decorKey);
      const d=own ? JSON.parse(own) : (JSON.parse(prefs.getItem(storeKey+'-regions-v1')||'{}').decor||{});
      decor.enabled=d.enabled===true;
      if(styles.includes(d.style))decor.style=d.style;
      for(const key of ['line','fill'])if(/^#[0-9a-f]{6}$/i.test(d[key]))decor[key]=d[key];
      for(const [key,min,max] of [['thickness',0.5,4],['alpha',0,100],['tint',0,100],['gap',0,8],['padY',0,10],['padX',0,12]])if(Number.isFinite(d[key]))decor[key]=Math.min(max,Math.max(min,d[key]));
    } catch(_){}
    function saveDecor(){
      try{prefs.setItem(decorKey,JSON.stringify(decor));}
      catch(_){status='本次装饰已生效，浏览器未能保存';render();}
    }
    let frame=0;
    function displayDecor(){typography.setDecor({...decor,enabled:decor.enabled&&!simple()});}
    function attachDecor(){
      for(const key of Object.keys(decor)){
        const el=field('decor-'+key);
        if(key==='enabled')el.checked=decor.enabled;else el.value=String(decor[key]);
        const read=()=>{
          decor[key]=key==='enabled'?el.checked:el.type==='range'?Number(el.value):el.value;
          const output=field('out-'+key);
          if(output)output.textContent=String(decor[key])+(['thickness','gap','padY','padX'].includes(key)?' px':'%');
          field('decor-controls').hidden=!decor.enabled;
          if(key==='style'){
            const mode=spacingMode(decor.style);
            field('gap-row').hidden=mode==='none'||mode==='frame';
            field('gap-label').textContent=({rails:'上下线距文字',side:'侧线距文字',wash:'底纹下移'})[mode]||'线条距文字';
            field('padY-row').hidden=field('padX-row').hidden=mode!=='frame';
          }
          if(!frame)frame=win.requestAnimationFrame(()=>{frame=0;displayDecor();});
        };
        read();el.addEventListener('input',read);
        el.addEventListener('change',()=>{read();saveDecor();});
      }
    }


    const quoteKey=storeKey+'-type-quote-v1';
    let quoteSize=100,quoteId='',nextQuote='',quoteEpoch=0,quoteRequest,quoteAsset,quoteStatus='',quoteFrame=0;
    try{
      const saved=JSON.parse(prefs.getItem(quoteKey)||'{}');
      if(byId(saved.id))quoteId=saved.id;
      if(Number.isFinite(saved.size))quoteSize=Math.min(160,Math.max(70,Math.round(saved.size)));
    }catch(_){}
    function saveQuote(){
      try{prefs.setItem(quoteKey,JSON.stringify({id:quoteId,size:quoteSize}));}
      catch(_){quoteStatus='浏览器未能保存本次引用设置';render();}
    }
    function releaseQuote(a){
      if(!a)return;
      a.job.abort();a.repair?.stop();
      for(const f of a.faces)page.fonts.delete(f);
      for(const u of a.urls)win.URL.revokeObjectURL(u);
    }
    function showQuoteFace(){typography.setQuoteFont(quoteAsset?.name||'',quoteAsset?.faces.slice()||[]);}
    async function chooseQuote(id){
      const epoch=++quoteEpoch;
      quoteRequest?.abort();
      const job=quoteRequest=new win.AbortController();
      const entry=byId(id);
      nextQuote=id;
      quoteStatus=id?'正在准备引用字体…':'';
      render();
      let a={name:'GagaQuoteFont'+epoch,job,faces:[],urls:[]};
      try{
        let specs,stored;
        if(entry){
          if(entry.kind==='file'){
            const data=await fileStore('get',id);
            if(!data)throw Error('本地字体已被清理，请重新导入。');
            specs=[{src:data,desc:{}}];
          }else{
            const groups=await readFontSource(entry.url,job.signal);
            specs=groups.get(entry.family)||(groups.size===1&&groups.values().next().value);
            if(!specs)throw Error('字体来源已变化，请重新导入。');
            if(epoch!==quoteEpoch)return;
            try{stored=await cachedSources(specs);}catch(_){}
            a.urls=stored?.objectUrls||[];
          }
          if(epoch!==quoteEpoch)return;
          a.faces=(stored?.specs||specs).map(spec=>new win.FontFace(a.name,spec.src,{...spec.desc,display:'swap'}));
          if(entry.kind==='file')await a.faces[0].load();
          if(epoch!==quoteEpoch)return;
          for(const f of a.faces)page.fonts.add(f);
          if(entry.kind!=='file')a.repair=makeRepair(entry,specs,a.faces,a.name,showQuoteFace);
        }
        const previous=quoteAsset;
        quoteAsset=id?a:null;
        if(id)a=null;
        showQuoteFace();
        releaseQuote(previous);
        quoteId=id;quoteStatus='';saveQuote();
        if(stored?.missing.length&&!plus.tools.low)void cacheShards(stored.missing,job.signal);
      }catch(e){if(epoch===quoteEpoch)quoteStatus=failure(e);}
      finally{
        releaseQuote(a);
        if(epoch===quoteEpoch){quoteRequest=null;nextQuote=quoteId;render();remember();}
      }
    }
    function attachQuote(){
      field('quote-face').addEventListener('change',()=>chooseQuote(field('quote-face').value));
      const slider=field('quote-size');
      function resize(){
        quoteSize=Number(slider.value);
        field('quote-size-out').textContent=quoteSize===100?'跟随正文':quoteSize+'%';
        if(!quoteFrame)quoteFrame=win.requestAnimationFrame(()=>{quoteFrame=0;typography.setQuoteSize(quoteSize);});
      }
      slider.value=String(quoteSize);resize();
      slider.addEventListener('input',resize);
      slider.addEventListener('change',()=>{resize();saveQuote();});
      field('quote-reset-size').addEventListener('click',()=>{slider.value='100';resize();saveQuote();});
    }


    const inkKey=storeKey+'-colors-v1';
    const inkDefaults={ui:'#465C55',body:'#343E39',quote:'#647E74',italic:'#7C706C',bold:'#504637'};
    const inks={};
    let inkFrame=0;
    let savedInks={};
    try{savedInks=JSON.parse(prefs.getItem(inkKey)||'{}')||{};}catch(_){}
    for(const [key,value] of Object.entries(inkDefaults)){
      const saved=savedInks[key];
      inks[key]=saved && /^#[0-9a-f]{6}$/i.test(saved.value)
        ? {value:saved.value,enabled:saved.enabled===true} : {value,enabled:false};
    }

    const autoKey=storeKey+'-page-palette-v1';
    let autoOn=false,palette=null,watcher=null,autoTimer=0,redrawInk=null,redrawGradient=null;
    try{autoOn=prefs.getItem(autoKey)==='true';}catch(_){}
    const media=win.matchMedia('(prefers-color-scheme: dark)');
    let paintContext=null;
    function parseColor(value){
      if(!value||!win.CSS.supports('color',value)||/^(?:currentcolor|inherit|initial|unset)$/i.test(value.trim()))return null;
      if(!paintContext){const c=page.createElement('canvas');c.width=c.height=1;paintContext=c.getContext('2d',{willReadFrequently:true});}
      if(!paintContext)return null;
      paintContext.clearRect(0,0,1,1);paintContext.fillStyle=value;paintContext.fillRect(0,0,1,1);
      const rgba=Array.from(paintContext.getImageData(0,0,1,1).data);
      return rgba[3]?rgba:null;
    }
    const mixRgb=(a,b,t)=>[0,1,2].map(i=>Math.round(a[i]*(1-t)+b[i]*t));
    const lum=c=>c.slice(0,3).reduce((v,x,i)=>{
      const y=x/255;return v+[.2126,.7152,.0722][i]*(y<=.04045?y/12.92:((y+.055)/1.055)**2.4);
    },0);
    const hex=c=>'#'+c.slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
    function readable(seed,bg,min){
      const l=lum(bg),contrast=c=>{const x=lum(c);return (Math.max(l,x)+.05)/(Math.min(l,x)+.05);};
      if(contrast(seed)>=min)return seed;
      const end=(l+.05)/.05>=1.05/(l+.05)?[0,0,0]:[255,255,255];
      for(let n=1;n<=32;n++){const c=mixRgb(seed,end,n/32);if(contrast(c)>=min)return c;}
      return end;
    }
    function readPage(photo=null){
      return typography.readHost(()=>{
        const chat=page.getElementById('chat');
        const last=chat?.querySelector('.mes:last-of-type .mes_text')||chat?.querySelector('.mes_text')||chat||page.body;
        const composer=page.getElementById('send_form')||page.getElementById('top-settings-holder')||page.body;
        const styles=new Map();
        const st=n=>{if(!styles.has(n))styles.set(n,win.getComputedStyle(n));return styles.get(n);};
        const paper=page.documentElement.classList.contains('moon-wallpaper-sync-on');
        function token(n,...names){for(const name of names){if(name.startsWith('--moon')&&!paper)continue;
          const c=parseColor(st(n).getPropertyValue(name).trim());if(c)return c;}return null;}
        const color=n=>n&&parseColor(st(n).color);
        const fg=color(last.querySelector('p')||last)||token(last,'--SmartThemeBodyColor')||[48,48,48];
        function surface(n,ink){
          let base=photo?.base||(lum(ink)>.32?[29,30,31]:[248,247,244]);
          const layers=[];
          for(let a=n;a;a=a.parentElement)layers.push(a);
          for(const a of layers.reverse()){
            if(photo&&(a===page.body||a===page.documentElement))continue;
            const s=st(a),c=parseColor(s.backgroundColor);
            if(c)base=mixRgb(base,c,c[3]/255);
            if(s.backgroundImage.startsWith('linear-gradient(')){
              const stops=s.backgroundImage.match(/rgba?\([^)]*\)/g)?.map(parseColor).filter(Boolean);
              if(stops?.length){const mid=stops[Math.floor(stops.length/2)];base=mixRgb(base,mid,mid[3]/255);}
            }
          }
          return base;
        }
        const bg=surface(last,fg);
        const uiSeed=color(composer.querySelector('textarea,button')||composer)||fg;
        const uiBg=surface(composer,uiSeed);
        if(photo){
          const tone=(base,accent,strength,target)=>{
            const neutral=lum(base)>.18?[27,27,27]:[247,247,247];
            return readable(mixRgb(neutral,accent,strength),base,target);
          };
          const main=tone(bg,photo.accent,.22,5.5);
          const quote=tone(bg,photo.accent,.84,4.5);
          const italic=tone(bg,photo.other,.65,4.5);
          const bold=tone(bg,photo.accent,.46,6.2);
          return {original:hex(fg),inks:{ui:hex(tone(uiBg,photo.accent,.32,4.5)),body:hex(main),quote:hex(quote),italic:hex(italic),bold:hex(bold)},from:hex(quote),to:hex(italic),bg:hex(bg),uiBg:hex(uiBg)};
        }
        const body=readable(fg,bg,4.5);
        const pick=(selector,names,base,contrast)=>{
          const node=last.querySelector(selector),actual=color(node);
          const theme=token(last,...names);
          const seed=actual&&hex(actual)!==hex(fg)?actual:theme||base;
          return readable(seed,bg,contrast);
        };
        const quote=pick('q,blockquote,.quote',['--moon-quote-text-color','--SmartThemeQuoteColor'],mixRgb(body,[103,143,150],.55),4.5);
        const italic=pick('em,i:not([class])',['--moon-italic-text-color','--SmartThemeEmColor'],mixRgb(body,[153,112,136],.48),4.5);
        const bold=pick('strong,b',['--moon-bold-text-color'],body,6.2);
        let end=italic;
        if(quote.slice(0,3).reduce((n,x,i)=>n+Math.abs(x-end[i]),0)<55)
          end=readable(mixRgb(quote,quote[0]>quote[2]?[70,144,167]:[176,100,131],.65),bg,4.5);
        return {original:hex(fg),inks:{ui:hex(readable(uiSeed,uiBg,4.5)),body:hex(body),quote:hex(quote),italic:hex(italic),bold:hex(bold)},from:hex(quote),to:hex(end),bg:hex(bg),uiBg:hex(uiBg)};
      });
    }

    const sourceKey=autoKey+'-source';
    let source='page',wallVersion=0,wallURL='',wallSample=null,wallNote='',wallNodes=[];
    try{if(prefs.getItem(sourceKey)==='wall')source='wall';}catch(_){}
    function currentWall(){
      const nodes=['bg_custom','bg2','bg1'].map(id=>page.getElementById(id)).filter(Boolean);
      for(const node of nodes)if(!wallNodes.includes(node))watcher?.observe(node,{attributes:true,attributeFilter:['class','style','src','hidden']});
      wallNodes=watcher?nodes:[];
      for(const node of [...nodes,page.body,page.documentElement]){
        const style=win.getComputedStyle(node);
        if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)continue;
        const match=style.backgroundImage.match(/url\(\s*("(?:\\.|[^"\\])*"|[^)]*)\s*\)/i);
        if(match){try{return match[1].startsWith('"')?JSON.parse(match[1]):match[1].trim();}catch(_){}}
        if(node.localName==='img'&&node.currentSrc)return node.currentSrc;
      }
      return '';
    }
    async function sampleWall(url){
      const img=new win.Image();
      img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';
      img.src=url;await img.decode();
      const canvas=page.createElement('canvas');canvas.width=canvas.height=32;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      const ratio=(page.getElementById('chat')?.clientWidth||win.innerWidth)/Math.max(1,win.innerHeight);
      const width=Math.min(img.naturalWidth,img.naturalHeight*ratio);
      const height=Math.min(img.naturalHeight,img.naturalWidth/ratio);
      g.drawImage(img,(img.naturalWidth-width)/2,(img.naturalHeight-height)/2,width,height,0,0,32,32);
      const data=g.getImageData(0,0,32,32).data,points=[],groups=new Map();
      for(let i=0;i<data.length;i+=4){
        if(data[i+3]<80)continue;
        const rgb=[data[i],data[i+1],data[i+2]];
        const key=rgb.map(c=>c>>5).join('-');
        const group=groups.get(key)||{count:0,rgb};
        group.rgb=mixRgb(group.rgb,rgb,1/++group.count);groups.set(key,group);
        points.push({rgb,light:lum(rgb)});
      }
      if(!points.length)throw Error('empty image');
      points.sort((a,b)=>a.light-b.light);
      const score=b=>Math.sqrt(b.count)*(22+Math.max(...b.rgb)-Math.min(...b.rgb));
      const colors=[...groups.values()].sort((a,b)=>score(b)-score(a));
      const accent=colors[0].rgb;
      const other=colors.find(c=>c.rgb.reduce((n,x,i)=>n+Math.abs(x-accent[i]),0)>100)?.rgb;
      return {base:points[Math.floor(points.length/2)].rgb,accent,other:other||mixRgb(accent,accent[0]>accent[2]?[68,147,155]:[184,124,122],.65)};
    }
    function publish(next,note){
      wallNote=note;
      if(JSON.stringify(next)!==JSON.stringify(palette)){
        palette=next;applyInks();applyReading();paintStudio();redrawGradient?.();panelUI?.preview();
      }
      redrawInk?.();
    }
    function refreshPalette(force=false){
      if(!needsPalette()||closed)return;
      if(source==='page'){
        ++wallVersion;wallURL='';wallSample=null;
        publish(readPage(),'按当前页面配色。自定义字色优先。');return;
      }
      const url=currentWall();
      if(!url){
        ++wallVersion;wallURL='';wallSample=null;
        publish(readPage(),'未找到图片壁纸，暂用页面配色。');return;
      }
      if(!force&&wallURL===url){
        if(wallSample)publish(readPage(wallSample),'已从壁纸取色，并按阅读底色调整明暗。自定义字色优先。');
        return;
      }
      const version=++wallVersion;
      wallURL=url;wallSample=null;
      publish(readPage(),'正在读取壁纸…');
      sampleWall(url).then(sample=>{
        if(version!==wallVersion||source!=='wall')return;
        wallSample=sample;
        publish(readPage(sample),'已从壁纸取色，并按阅读底色调整明暗。自定义字色优先。');
      }).catch(()=>{
        if(version!==wallVersion)return;
        wallURL='';
        publish(readPage(),'无法读取这张壁纸的像素，暂用页面配色。');
      });
    }
    function watchWallEvent(e){
      if(source==='wall' && (e.type==='pageshow'||e.type==='visibilitychange'||wallNodes.includes(e.target)))schedulePalette();
    }

    function schedulePalette(){win.clearTimeout(autoTimer);autoTimer=win.setTimeout(refreshPalette,180);}
    function styleLoaded(e){if(e.target?.matches?.('link[rel~="stylesheet"]'))schedulePalette();}
    let paletteTargets;
    function stopPalette(){
      paletteTargets=null;
      ++wallVersion;wallURL='';wallSample=null;wallNodes=[];
      page.removeEventListener('transitionend',watchWallEvent,true);
      page.removeEventListener('visibilitychange',watchWallEvent);
      win.removeEventListener('pageshow',watchWallEvent);
      watcher?.disconnect();watcher=null;win.clearTimeout(autoTimer);
      page.removeEventListener('load',styleLoaded,true);media.removeEventListener('change',schedulePalette);
    }
    function syncWatch(){
      if(!needsPalette()){stopPalette();return;}
      const chat=page.getElementById('chat');
      if(isTT&&watcher&&(paletteTargets.chat!==chat||paletteTargets.body!==page.body||paletteTargets.head!==page.head))stopPalette();
      if(watcher)return;
      if(isTT)paletteTargets={chat,body:page.body,head:page.head};
      const own=record=>{const n=record.target.nodeType===1?record.target:record.target.parentElement;
        if(n?.closest?.('style[data-gaga-type]'))return true;
        return record.target===page.head && record.type==='childList' && [...record.addedNodes,...record.removedNodes].every(x=>x.matches?.('style[data-gaga-type]'));
      };
      watcher=new win.MutationObserver(records=>{if(records.some(r=>{
        if(r.target===page.body&&r.type==='childList')return [...r.addedNodes,...r.removedNodes].some(n=>['bg_custom','bg1','bg2'].includes(n.id));
        return !own(r);
      }))schedulePalette();});
      const opt={attributes:true,attributeFilter:['class','style','data-theme','data-color-scheme']};
      for(const n of [page.documentElement,page.body,chat])if(n)watcher.observe(n,opt);
      watcher.observe(page.body,{...opt,childList:true});
      page.addEventListener('transitionend',watchWallEvent,true);
      page.addEventListener('visibilitychange',watchWallEvent);
      win.addEventListener('pageshow',watchWallEvent);
      watcher.observe(page.head,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href','disabled','media']});
      page.addEventListener('load',styleLoaded,true);media.addEventListener('change',schedulePalette);
      refreshPalette();
    }

    // Only visible cards with a solid background need a local contrast check.
    let cardChat,cardObserver,cardVisibility,cardTimer,cardInk='',cardSignature='';
    const visibleCards=new Set(),correctedCards=new Set();
    function resetCard(el){
      if(correctedCards.delete(el))el.removeAttribute('data-pt-contrast');
    }
    function stopCards(){
      win.clearTimeout(cardTimer);
      cardObserver?.disconnect();cardVisibility?.disconnect();
      cardChat=cardObserver=cardVisibility=null;cardSignature='';
      for(const el of correctedCards)resetCard(el);
      visibleCards.clear();
    }
    function checkCards(){
      win.clearTimeout(cardTimer);
      if(!cardChat||!visibleCards.size)return;
      cardTimer=win.setTimeout(()=>{
        if(closed||page.hidden)return;
        for(const el of visibleCards)resetCard(el);
        const changes=[];
        const blocked=exclusions(plus.tools).color;
        for(const el of visibleCards){
          if(!el.isConnected||!el.matches(cards)||(blocked&&el.closest(blocked)))continue;
          const style=win.getComputedStyle(el);
          if(style.backgroundImage!=='none')continue;
          const bg=parseColor(style.backgroundColor);
          if(!bg||bg[3]<230)continue;
          const fg=parseColor(style.color);
          if(!fg)continue;
          const a=lum(bg),b=lum(fg);
          if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<3)changes.push([el,a>.18?'dark':'light']);
        }
        for(const [el,tone] of changes){el.dataset.ptContrast=tone;correctedCards.add(el);}
      },90);
    }
    function syncCards(force=false){
      const chat=!closed&&plus.keepCardColors&&(cardInk||extras.userOn||extras.charOn||extras.bodyGrad)
        &&win.IntersectionObserver&&page.getElementById('chat');
      if(!chat){if(cardChat)stopCards();return;}
      const signature=[cardInk,extras.userOn,extras.userInk,extras.charOn,extras.charInk,extras.bodyGrad,exclusions(plus.tools).color].join('|');
      if(chat===cardChat){
        if(force||signature!==cardSignature)checkCards();
        cardSignature=signature;
        return;
      }
      stopCards();cardChat=chat;cardSignature=signature;
      const observer=cardVisibility=new win.IntersectionObserver(items=>{
        if(observer!==cardVisibility)return;
        for(const {target,isIntersecting} of items){
          if(isIntersecting)visibleCards.add(target);else visibleCards.delete(target);
        }
        checkCards();
      });
      function track(node,add){
        if(node.nodeType!==1)return;
        const update=el=>{
          if(add)observer.observe(el);
          else{observer.unobserve(el);visibleCards.delete(el);resetCard(el);}
        };
        if(node.matches(cardBox))update(node);
        if(node.childElementCount)node.querySelectorAll(cardBox).forEach(update);
      }
      chat.querySelectorAll(cards).forEach(el=>observer.observe(el));
      cardObserver=new win.MutationObserver(records=>{
        for(const change of records){
          for(const el of change.removedNodes)track(el,false);
          for(const el of change.addedNodes)track(el,true);
        }
      });
      cardObserver.observe(chat,{childList:true,subtree:true});
    }
    function applyInks(){
      const enabled=autoOn && palette?{...palette.inks}:{};
      for(const [key,obj] of Object.entries(inks))if(obj.enabled)enabled[key]=obj.value;
      if(palette && (plus.guard||plus.reading&&plus.soft)){
        if(!enabled.body)enabled.body=palette.original||palette.inks.body;
        for(const k of Object.keys(enabled))enabled[k]=protectColor(enabled[k],inks[k]?.enabled,k==='ui');
      }
      typography.setInks(enabled,needsPalette()?palette:null);
      cardInk=enabled.body||'';
      syncCards();
      previewSurface();
    }
    function saveInks(){
      try{prefs.setItem(inkKey,JSON.stringify(inks));}
      catch(_){status='字色已生效，浏览器未能保存';render();}
    }
    function attachInks(){
      function draw(key){
        const {value,enabled}=inks[key];
        const automatic=!enabled && autoOn && palette?.inks[key];
        field('ink-'+key).value=automatic||value;
        field('ink-on-'+key).checked=enabled;
        field('ink-value-'+key).textContent=enabled?value.toUpperCase():automatic?'自动 '+automatic:'跟随主题';
      }
      redrawInk=()=>{
        for(const k of Object.keys(inks))draw(k);
        field('auto-on').checked=autoOn;field('auto-now').disabled=!needsPalette();
        field('auto-source').value=source;
        field('auto-note').textContent=needsPalette()?wallNote:'开启自动配色后生效。自定义字色优先。';
      };
      field('auto-on').addEventListener('change',()=>{
        autoOn=field('auto-on').checked;
        syncWatch();applyInks();redrawInk();
        try{prefs.setItem(autoKey,String(autoOn));}catch(_){}
      });
      field('auto-source').addEventListener('change',()=>{
        source=field('auto-source').value==='wall'?'wall':'page';
        try{prefs.setItem(sourceKey,source);}catch(_){}
        refreshPalette();redrawInk();
      });
      field('auto-now').addEventListener('click',()=>refreshPalette(true));
      redrawInk();
      function change(key,save){
        draw(key);
        if(save){
          win.cancelAnimationFrame(inkFrame);inkFrame=0;
          applyInks();saveInks();typography.commit();
        }else if(!inkFrame)inkFrame=win.requestAnimationFrame(()=>{inkFrame=0;applyInks();});
      }
      for(const key of Object.keys(inks)){
        draw(key);
        const chip=field('ink-'+key),toggle=field('ink-on-'+key);
        const pick=save=>{
          inks[key]={value:chip.value,enabled:true};change(key,save);
        };
        chip.addEventListener('input',()=>pick(false));chip.addEventListener('change',()=>pick(true));
        toggle.addEventListener('change',()=>{if(toggle.checked)inks[key].value=chip.value.toUpperCase();inks[key].enabled=toggle.checked;change(key,true);});
      }
      field('ink-reset').addEventListener('click',()=>{
        for(const key of Object.keys(inks)){inks[key].enabled=false;draw(key);}
        autoOn=false;try{prefs.setItem(autoKey,'false');}catch(_){}syncWatch();redrawInk();applyInks();saveInks();
      });
    }


    const readingKey=storeKey+'-reading-v1';
    const initialReading={bodySizeOn:false,bodySize:18,uiSizeOn:false,uiSize:15,page:false,gradient:false,from:'#186A65',to:'#4265AD',angle:90,lineOn:false,line:1.8,paraOn:false,para:0.65};
    const reading={...initialReading};
    try{
      const saved=JSON.parse(prefs.getItem(readingKey)||'{}');
      for(const k of ['page','gradient','lineOn','paraOn','bodySizeOn','uiSizeOn'])reading[k]=saved?.[k]===true;
      for(const k of ['from','to'])if(/^#[0-9a-f]{6}$/i.test(saved?.[k]))reading[k]=saved[k].toUpperCase();
      for(const [k,min,max] of [['angle',0,360],['line',1.2,3],['para',0,2.5],['bodySize',12,36],['uiSize',12,24]])if(Number.isFinite(saved?.[k]))reading[k]=Math.max(min,Math.min(max,saved[k]));
    }catch(_){}
    let readingFrame=0,redrawSize,sizeTimer;
    const pendingSizes=new Set();
    function flushSizes(){
      win.clearTimeout(sizeTimer);
      if(!pendingSizes.size||closed)return;
      win.cancelAnimationFrame(readingFrame);readingFrame=0;
      applyReading();
      typography.commit();
      if(pendingSizes.has('reader'))persist();
      if(pendingSizes.has('normal')){
        try{prefs.setItem(readingKey,JSON.stringify(reading));}
        catch(_){status='字号已生效，浏览器未能保存';render();}
      }
      pendingSizes.clear();
      remember();
    }
    function sizeEdited(mode,save){
      redrawSize?.();
      pendingSizes.add(mode);
      if(save){flushSizes();return;}
      // Let typography batch the preview in one frame. A WebView can lose the
      // final change event when the gesture or the activity is interrupted.
      applyReading(false);
      if(isTT){
        win.clearTimeout(sizeTimer);
        sizeTimer=win.setTimeout(flushSizes,160);
      }
    }
    function applyReading(preview=true){
      if(preview)previewSurface();
      const r=reading.page&&palette?{...reading,from:palette.from,to:palette.to}:{...reading};
      for(const k of ['from','to'])r[k]=protectColor(r[k],!reading.page);
      if(plus.reading)Object.assign(r,{bodySizeOn:true,bodySize:plus.size,lineOn:true,line:plus.line,paraOn:true,para:plus.para,gradient:r.gradient&&!simple()});
      const p=plus.tools.paints.quote;
      if(p.on&&!simple()){r.gradient=true;r.image=paintImage(p);}
      if(plus.tools.low)r.gradient=false;
      typography.setReading(r);
    }
    function attachReading(){
      const presets=[
        ['青瓷海蓝','#186A65','#4265AD'],['玫瑰暮紫','#AE4264','#7553AB'],
        ['秋枫琥珀','#A44437','#97701E'],['松林苔绿','#166B58','#718542'],
        ['靛蓝鸢尾','#365BA9','#8C4C9C'],['茶褐烟青','#825A42','#437C80'],
        ['桃霞月白','#FFBCAD','#DBD1FF'],['薄荷冰湖','#9BE3C3','#A8D7FC']
      ];
      const ctrl=k=>field('read-'+k);
      for(const key of ['bodySize','uiSize'])ctrl(key).step='0.1';
      const sizeLabel=ui.querySelector('label[for="gaga-font-read-bodySize"]');
      redrawSize=()=>{
        const mode=plus.reading,value=mode?plus.size:reading.bodySize;
        ctrl('bodySizeOn').closest('label').hidden=mode;
        sizeLabel.textContent=mode?'正文字号（阅读模式）':'正文字号';
        ctrl('bodySize-reset').textContent=mode?'恢复阅读模式字号':'恢复正文字号';
        ctrl('bodySize').value=String(value);
        ctrl('bodySize-out').textContent=mode||reading.bodySizeOn?value+' px':'跟随主题';
        if(pt('size')&&pt('size-val')){
          pt('size').value=String(plus.size);
          pt('size-val').textContent=plus.size+' px';
        }
      };
      const selector=ctrl('preset');
      selector.replaceChildren(option('page','跟随自动配色来源'),...presets.map(([label],i)=>option(String(i),label)),option('custom','自定义'));
      function draw(){
        for(const k of Object.keys(reading).filter(k=>k!=='page')){
          const el=ctrl(k);
          if(el.type==='checkbox')el.checked=reading[k];else el.value=String(reading[k]);
        }
        const i=presets.findIndex(([,a,b])=>a===reading.from&&b===reading.to);
        selector.value=reading.page?'page':i<0?'custom':String(i);
        if(reading.page&&palette){ctrl('from').value=palette.from;ctrl('to').value=palette.to;}
        ctrl('gradient-controls').hidden=!reading.gradient;
        ctrl('strip').style.background='linear-gradient('+reading.angle+'deg,'+ctrl('from').value+','+ctrl('to').value+')';
        redrawSize();
        ctrl('uiSize-out').textContent=reading.uiSizeOn?reading.uiSize+' px':'跟随主题';
        ui.querySelector('.sheet').toggleAttribute('data-large-ui',reading.uiSizeOn&&reading.uiSize>17);
        ctrl('angle-out').textContent=reading.angle+'°';
        ctrl('line-out').textContent=reading.lineOn?Number(reading.line.toFixed(2))+' 倍':'跟随主题';
        ctrl('para-out').textContent=reading.paraOn?Number(reading.para.toFixed(2))+' em':'跟随主题';
      }
      function update(save){
        draw();
        syncWatch();redrawInk?.();
        if(save){
          win.cancelAnimationFrame(readingFrame);readingFrame=0;
          applyReading();typography.commit();
        }else if(!readingFrame)readingFrame=win.requestAnimationFrame(()=>{readingFrame=0;applyReading();});
        if(save)try{prefs.setItem(readingKey,JSON.stringify(reading));}
        catch(_){status='本次显示已更新，浏览器未能保存';render();}
      }
      selector.addEventListener('change',()=>{
        if(selector.value==='page'){reading.page=true;syncWatch();refreshPalette();update(true);return;}
        if(reading.page&&palette){reading.from=palette.from;reading.to=palette.to;}reading.page=false;
        const preset=presets[Number(selector.value)];
        if(!preset){update(true);ctrl('from').focus();return;}
        [,reading.from,reading.to]=preset;update(true);
      });
      for(const k of Object.keys(reading).filter(k=>k!=='page')){
        const el=ctrl(k);
        function read(save){
          if(k==='bodySizeOn'){
            reading.bodySizeOn=el.checked;
            sizeEdited('normal',save);return;
          }
          if(k==='bodySize'){
            if(plus.reading){setPlus('size',Number(el.value),save);return;}
            reading.bodySize=Number(el.value);reading.bodySizeOn=true;
            ctrl('bodySizeOn').checked=true;
            sizeEdited('normal',save);return;
          }
          if((k==='from'||k==='to')&&reading.page){if(palette){reading.from=palette.from;reading.to=palette.to;}reading.page=false;}
          reading[k]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value.toUpperCase();
          if(['line','para','uiSize'].includes(k))reading[k+'On']=true;
          update(save);
        }
        el.addEventListener('input',()=>read(false));
        el.addEventListener('change',()=>read(true));
      }
      for(const k of ['bodySize','uiSize'])ctrl(k+'-reset').addEventListener('click',()=>{
        if(k==='bodySize'&&plus.reading){setPlus('size',initialPlus.size,true);return;}
        reading[k+'On']=false;update(true);
      });
      redrawGradient=draw;draw();
    }


    const studioKey=storeKey+'-studio-v1';
    const schema={
  "tracking": [
    "字间距",
    0,
    -1,
    5,
    0.1,
    " px"
  ],
  "inset": [
    "正文左右边距",
    0,
    0,
    48,
    1,
    " px"
  ],
  "splitInset": ["左右分别调整",false],
  "insetLeft": ["正文左边距",0,0,48,1," px"],
  "insetRight": ["正文右边距",0,0,48,1," px"],
  "indent": [
    "首行缩进两字",
    false
  ],
  "strict": [
    "严格中文标点换行",
    false
  ],
  "marks": [
    "引用符号",
    "default",
    {
      "default": "跟随主题",
      "corner": "「 」",
      "double": "『 』",
      "curl": "“ ”",
      "vertical": "﹁ ﹂",
      "book": "〈 〉"
    }
  ],
  "emphasis": [
    "粗体标记",
    "none",
    {
      "none": "跟随主题",
      "dot": "下方圆点",
      "circle": "空心圆",
      "star": "小星号",
      "line": "细下划线",
      "wash": "淡色底纹"
    }
  ],
  "markColor": [
    "标记颜色",
    "#BB895B"
  ],
  "markAlpha": [
    "标记不透明度",
    55,
    0,
    100,
    1,
    "%"
  ],
  "shade": [
    "文字阴影",
    false
  ],
  "shadeColor": [
    "阴影颜色",
    "#233630"
  ],
  "shadeAlpha": [
    "阴影不透明度",
    30,
    0,
    100,
    1,
    "%"
  ],
  "blur": [
    "模糊半径",
    2,
    0,
    10,
    0.5,
    " px"
  ],
  "offset": [
    "垂直偏移",
    1,
    -3,
    4,
    0.5,
    " px"
  ],
  "stroke": [
    "文字描边",
    false
  ],
  "strokeColor": [
    "描边颜色",
    "#3C4843"
  ],
  "strokeAlpha": [
    "描边不透明度",
    40,
    0,
    100,
    1,
    "%"
  ],
  "strokeWidth": [
    "描边粗细",
    0.3,
    0.1,
    1.5,
    0.1,
    " px"
  ],
  "panel": [
    "面板外观",
    "cream",
    {
      "cream": "奶油白",
      "dark": "夜松绿",
      "theme": "跟随酒馆美化"
    }
  ],
  "bodyGrad": [
    "正文渐变",
    false
  ],
  "bodyFrom": [
    "起始色",
    "#2D6557"
  ],
  "bodyTo": [
    "结束色",
    "#49548D"
  ],
  "bodyAngle": [
    "渐变方向",
    90,
    0,
    360,
    5,
    "°"
  ],
  "italicGrad": [
    "斜体渐变",
    false
  ],
  "italicFrom": [
    "起始色",
    "#92577A"
  ],
  "italicTo": [
    "结束色",
    "#755DA9"
  ],
  "italicAngle": [
    "渐变方向",
    90,
    0,
    360,
    5,
    "°"
  ],
  "boldGrad": [
    "粗体渐变",
    false
  ],
  "boldFrom": [
    "起始色",
    "#A6523E"
  ],
  "boldTo": [
    "结束色",
    "#976318"
  ],
  "boldAngle": [
    "渐变方向",
    90,
    0,
    360,
    5,
    "°"
  ],
  "userOn": [
    "我的正文",
    false
  ],
  "userInk": [
    "我的正文颜色",
    "#3C675E"
  ],
  "userQOn": [
    "我的引用",
    false
  ],
  "userQInk": [
    "我的引用颜色",
    "#688D81"
  ],
  "charOn": [
    "角色正文",
    false
  ],
  "charInk": [
    "角色正文颜色",
    "#534836"
  ],
  "charQOn": [
    "角色引用",
    false
  ],
  "charQInk": [
    "角色引用颜色",
    "#99655A"
  ],
  "zh": [
    "中文字体",
    "",
    "font"
  ],
  "en": [
    "英文字体",
    "",
    "font"
  ],
  "ko": [
    "韩语字体",
    "",
    "font"
  ],
  "num": [
    "数字字体",
    "",
    "font"
  ]
};
    const partLabels={
      partBody:'正文',partUser:'用户消息',partChar:'角色消息',
      quote:'引用',partItalic:'斜体',partBold:'粗体',
      partReason:'思维链',partStatus:'状态栏',partName:'消息署名',
      partMeta:'消息信息',partInput:'输入框',partUI:'界面 UI'
    };
    const partKeys=Object.keys(partLabels).filter(key=>key!=='quote');
    for(const k of partKeys)schema[k]=[partLabels[k],'','font'];
    const defaults=Object.fromEntries(Object.entries(schema).map(([k,v])=>[k,v[1]]));
    const clone=value=>JSON.parse(JSON.stringify(value));
    const isHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
    const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
    const insetKeys=['inset','splitInset','insetLeft','insetRight'];
    function initSides(options,input){
      for(const key of ['insetLeft','insetRight']){
        if(!Number.isFinite(input?.[key]))options[key]=options.inset;
      }
    }
    function cleanOptions(input){
      const result={...defaults};
      for(const [k,[,def,a,b]] of Object.entries(schema)){
        const v=input?.[k];
        if(typeof def==='number'&&Number.isFinite(v))result[k]=clamp(v,a,b);
        if(typeof def==='boolean'&&typeof v==='boolean')result[k]=v;
        if(typeof def!=='string'||typeof v!=='string')continue;
        if(def.startsWith('#')&&isHex(v))result[k]=v;
        if(a==='font'&&byId(v))result[k]=v;
        if(a&&typeof a==='object'&&Object.hasOwn(a,v))result[k]=v;
      }
      initSides(result,input);
      return result;
    }
    const presetsKey=storeKey+'-presets';
    let memory={};
    try{memory=JSON.parse(prefs.getItem(studioKey)||'{}')||{};}catch(_){}
    // Keep the rarely changed preset library out of routine edits.
    const savedPresets=prefs.getItem(presetsKey);
    if(savedPresets!==null)memory.presets=JSON.parse(savedPresets);
    else if(Array.isArray(memory.presets)){
      const {presets,...settings}=memory;
      prefs.setItem(presetsKey,JSON.stringify(presets));
      prefs.setItem(studioKey,JSON.stringify(settings));
    }
    let extras=cleanOptions(memory.extras);
    const stars=new Set((Array.isArray(memory.stars)?memory.stars:[]).filter(byId));
    const presets=(Array.isArray(memory.presets)?memory.presets:[]).filter(p=>p?.data&&typeof p.name==='string'&&typeof p.id==='string');
    const bindings=new Map(Array.isArray(memory.bindings)?memory.bindings.filter(Array.isArray):[]);
    const clock={cycle:false,dayStart:'07:00',nightStart:'19:00',day:'',night:'',...memory.clock};
    let baseline=memory.baseline||null;
    let chosen=presets[0]?.id||'',lastAuto='',autoTimerId,roleTimer,themeWatch,themeTimer,studioFrame=0,closed=false;
    let detachChat=null,chatBus,lastNote='',controlled=!!baseline;
    const gx=k=>ui?.getElementById('gx-'+k);
    function note(message){
      lastNote=message;
      if(ui)gx('notice').textContent=message;
    }
    function studioData(){
      return {extras,plus,recent,groups:[...groups],stars:[...stars],bindings:[...bindings],clock,baseline};
    }
    function persist(savePresets=false){
      try{
        if(savePresets)prefs.setItem(presetsKey,JSON.stringify(presets));
        prefs.setItem(studioKey,JSON.stringify(studioData()));
        return true;
      }catch(_){note('本机存储空间不足，本次设置未保存。');return false;}
    }
    const ranges={
      zh:[[0x2e80,0x312f],[0x3400,0x4dbf],[0x4e00,0x9fff],[0xf900,0xfaff],[0x20000,0x323af]],
      en:[[65,90],[97,122],[0xc0,0x24f],[0x1e00,0x1eff]],
      ko:[[0x1100,0x11ff],[0x3131,0x318e],[0xa960,0xa97c],[0xac00,0xd7a3],
          [0xd7b0,0xd7c6],[0xd7cb,0xd7fb],[0xffa0,0xffdc]],
      num:[[48,57],[0xff10,0xff19]]
    };
    const fontKeys=[...Object.keys(ranges),...partKeys];
    function restrictRange(value,slot){
      const hits=[];
      for(const raw of (value||'U+0-10FFFF').split(',')){
        const m=/^U\+([0-9a-f?]+)(?:-([0-9a-f]+))?$/i.exec(raw.trim());
        if(!m)continue;
        const start=parseInt(m[1].replaceAll('?','0'),16),end=parseInt(m[2]||m[1].replaceAll('?','F'),16);
        for(const [lo,hi] of ranges[slot]){
          if(start<=hi&&end>=lo)hits.push('U+'+Math.max(start,lo).toString(16)+'-'+Math.min(end,hi).toString(16));
        }
      }
      return hits.join(',');
    }

    const pt=id=>ui?.getElementById('pt-'+id);
    const makeRule=()=>({words:'',enabled:true,scope:'all',font:'',size:100,weight:'',mode:'solid',from:'#985264',to:'#6a658f',fill:'#edb7c7',line:'#b57582',tint:false,style:'none'});
    const nameDefaults=speaker=>({...makeRule(),speaker,words:'{{'+speaker+'}}',nickname:'',enabled:false,
      ...(speaker==='char'?{mode:'gradient',from:'#396658',to:'#526395',line:'#699888'}:{})});
    const initialPlus={tools:toolDefaults(),regexFirst:false,keepCardColors:true,reading:false,size:19,line:2,para:.8,inset:12,splitInset:false,insetLeft:12,insetRight:12,soft:true,dim:true,simple:true,
      wrapSigns:false,wrapColors:wrapTypes.map(([, ,color])=>({enabled:false,color})),
      guard:false,level:4.5,manual:false,keywords:false,randomWords:false,wordBatch:'',rules:[],names:{char:nameDefaults('char'),user:nameDefaults('user')}};
    const allRules=options=>[...Object.values(options.names),...options.rules];
    function sanitizePlus(raw={}){
      const v=clone(initialPlus);
      v.tools=normalizeTools(raw?.tools);
      v.wrapColors.forEach((item,i)=>{
        const saved=raw?.wrapColors?.[i];
        if(isHex(saved?.color)){item.color=saved.color;item.enabled=saved.enabled===true;}
      });
      for(const key of Object.keys(v))if(typeof v[key]==='boolean' && typeof raw?.[key]==='boolean')v[key]=raw[key];
      v.wordBatch=validBatch(raw?.wordBatch)?raw.wordBatch:v.randomWords?nextBatch():'';
      for(const [k,a,b] of [['size',12,36],['line',1.2,3],['para',0,2.5],['inset',0,64],['insetLeft',0,64],['insetRight',0,64]])if(Number.isFinite(raw?.[k]))v[k]=clamp(raw[k],a,b);
      initSides(v,raw);
      if([3,4.5,7].includes(raw?.level))v.level=raw.level;
      const cleanRule=(x,r)=>{
        r.tint=x.tint===true;
        r.font=byId(x.font)?x.font:'';
        if(Number.isFinite(x.size))r.size=clamp(x.size,60,200);
        for(const k of ['from','to','fill','line'])if(isHex(x[k]))r[k]=x[k];
        for(const [k,values] of Object.entries({weight:weights.map(pair=>pair[0]),scope:['all','user','char'],mode:['keep','solid','gradient'],style:styles})){
          if(values.includes(x[k]))r[k]=x[k];
        }
        return r;
      };
      for(const x of (Array.isArray(raw?.rules)?raw.rules:[]).slice(0,maxRules)){
        if(typeof x?.words!=='string')continue;
        v.rules.push(cleanRule(x,{...makeRule(),words:x.words.slice(0,600),enabled:x.enabled!==false}));
      }
      for(const speaker of ['char','user']){
        const x=raw?.names?.[speaker];
        if(!x||typeof x!=='object')continue;
        const r=cleanRule(x,v.names[speaker]);
        r.enabled=x.enabled===true;
        r.nickname=typeof x.nickname==='string'?x.nickname.trim().slice(0,64):'';
        r.scope='all';
      }
      return v;
    }
    let plus=sanitizePlus(memory.plus),panelUI,library,infoTimer,optionsFrame,restoring=false;
    const groups=new Map(Array.isArray(memory.groups)?memory.groups:[]);
    let recent=(memory.recent||[]).filter(byId);
    const reader=readingTools(page,prefs,isTT);
    let inspection,lightMode=plus.tools.low;
    const wordFonts=new Set();
    const words=keywordEngine(page,()=>win.SillyTavern?.getContext?.(),id=>{
      if(!byId(id)||wordFonts.has(id))return;
      wordFonts.add(id);void loadExtra('word-'+id,id);
    });
    const simple=()=>plus.reading&&plus.simple;
    function activeWords(){
      return simple()?[]:[...Object.values(plus.names).filter(r=>r.enabled),...(plus.keywords?plus.rules:[])];
    }
    const automaticWords=()=>plus.keywords&&plus.randomWords&&!simple();
    function syncWords(){
      const list=activeWords();
      for(const id of wordFonts)if(!list.some(r=>r.enabled&&r.font===id)){
        discard('word-'+id);wordFonts.delete(id);
      }
      const t=plus.tools;
      if(lightMode!==t.low){
        lightMode=t.low;
        if(t.low)stopWarm();else scheduleWarm();
        library?.close();
        if(dialog?.open&&pt('gallery').open)library?.refresh();
      }
      reader.update(t);
      const wraps=plus.wrapColors.flatMap((item,i)=>item.enabled?[i]:[]);
      const blocked=exclusions(t);
      if(wraps.length||automaticWords()||list.some(r=>r.enabled&&r.words.trim()))words.update(list,automaticWords()?plus.wordBatch:'',
        {low:t.low,skip:blocked.words||'',reasoning:t.compat&&t.allow[1][4]&&(automaticWords()||list.length>0),
          wraps,signs:wraps.length>0&&plus.wrapSigns,
          skipWrap:wraps.length?[blocked.color,plus.keepCardColors&&cards].filter(Boolean).join(','):''});
      else words.stop();
    }
    const needsPalette=()=>autoOn||(reading.gradient&&reading.page)||plus.guard||(plus.reading&&plus.soft)||automaticWords();
    function protectColor(value,manual=false,uiColor=false){
      if(!palette||!value)return value;
      const soft=plus.reading&&plus.soft&&!uiColor;
      const guard=plus.guard&&(!manual||plus.manual);
      if(!soft&&!guard)return value;
      const bg=parseColor(uiColor?palette.uiBg:palette.bg),rgb=parseColor(value);
      if(!bg||!rgb)return value;
      const seed=soft?mixRgb(rgb,bg,.11):rgb;
      return hex(readable(seed,bg,guard?plus.level:4.5));
    }
    function paintImage(p){
      return gradientCss({...p,stops:p.stops.map(s=>({...s,color:protectColor(s.color,true)}))});
    }
    function protectedExtras(){
      const x={...extras};
      if(plus.reading)for(const key of insetKeys)x[key]=plus[key];
      for(const key of ['body','italic','bold']){
        const p=plus.tools.paints[key];
        if(p.on){x[key+'Grad']=true;x[key+'Image']=paintImage(p);}
      }
      if(simple()||plus.tools.low)Object.assign(x,{bodyGrad:false,italicGrad:false,boldGrad:false,stroke:false,shade:false,emphasis:'none'});
      if(plus.guard||plus.reading)for(const k of ['userInk','charInk','userQInk','charQInk','bodyFrom','bodyTo','italicFrom','italicTo','boldFrom','boldTo'])x[k]=protectColor(x[k],true);
      return x;
    }
    const paintedRule=(r,asset)=>({...r,alias:asset?.ready?asset.name:'',from:protectColor(r.from,true),to:protectColor(r.to,true)});
    let autoColors,autoColorKey;
    function automaticStyles(){
      const bg=palette?.bg||'#faf8f3';
      const key=bg+':'+plus.guard+':'+plus.level+':'+(plus.reading&&plus.soft);
      if(key!==autoColorKey){
        const pair=(color,base)=>protectColor(hex(readable(parseColor(color),parseColor(base),4.5)));
        autoColors=looks.map((_,i)=>({...makeRule(),...makeLook(i,bg,pair)}));
        autoColorKey=key;
      }
      return autoColors;
    }
    function runtime(){
      const rules=activeWords().map(r=>paintedRule(r,extraFonts.get('word-'+r.font)));
      const wraps=plus.wrapColors.flatMap((item,i)=>item.enabled?[[i,protectColor(item.color,true)]]:[]);
      return {tools:plus.tools,blocked:exclusions(plus.tools),regexFirst:plus.regexFirst,keepCardColors:plus.keepCardColors,dim:plus.reading&&plus.dim,rules,wraps,auto:automaticWords()?automaticStyles():null};
    }
    function tell(text){
      if(!ui)return;
      pt('feedback').textContent=text;
      win.clearTimeout(infoTimer);infoTimer=win.setTimeout(()=>{if(ui)pt('feedback').textContent='';},3800);
    }
    function effectUpdate(){
      if(closed)return;
      syncWatch();applyInks();applyReading();displayDecor();syncWords();paintStudio();
      redrawInk?.();panelUI?.draw();
    }
    function setPlus(key,value,save){
      if(key==='reading')flushSizes();
      if(key==='randomWords'&&value&&!plus.wordBatch)plus.wordBatch=nextBatch();
      plus[key]=value;
      if(key==='size'){sizeEdited('reader',save);return;}
      if(key==='reading')redrawSize?.();
      if(key==='tools'&&!save){
        if(!optionsFrame)optionsFrame=win.requestAnimationFrame(()=>{
          optionsFrame=0;reader.update(plus.tools);applyReading();paintStudio();
        });
        return;
      }
      if(key==='inset')plus.insetLeft=plus.insetRight=value;
      if(save){persist();effectUpdate();if(key==='reading')typography.commit();remember();}
      else if(!optionsFrame)optionsFrame=win.requestAnimationFrame(()=>{optionsFrame=0;effectUpdate();});
    }
    const past=[],future=[],prevKey=storeKey+'-previous';
    let current,previous,travel=false;
    try{previous=JSON.parse(prefs.getItem(prevKey));}catch{}
    function historyState(){
      if(!panelUI||!ui)return;
      pt('undo').disabled=travel||!past.length;pt('redo').disabled=travel||!future.length;
      pt('previous').disabled=travel||!previous;
    }
    function savePrevious(p){
      previous=p;
      try{prefs.setItem(prevKey,JSON.stringify(previous));}catch{}
    }
    function remember(){
      if(!panelUI||closed||travel||restoring||loading||quoteRequest)return;
      const next=snapshot();
      if(!current){current=next;return;}
      if(JSON.stringify(current)===JSON.stringify(next))return;
      past.push(current);if(past.length>30)past.shift();
      savePrevious(current);current=next;future.length=0;historyState();
    }
    async function history(action){
      if(loading||quoteRequest||travel||restoring)return tell('请等待当前操作完成');
      const target=action==='undo'?past.pop():action==='redo'?future.pop():previous;
      if(!target)return;
      travel=true;historyState();
      const before=snapshot();
      if(action==='undo')future.push(before);
      else{past.push(before);if(action==='previous')future.length=0;}
      savePrevious(before);
      try{await applySnapshot(target,'历史搭配');current=snapshot();tell('已恢复搭配');}
      finally{travel=false;historyState();}
    }
    async function reset(key){
      const p=snapshot(),x=p.extras;
      const keys={type:['tracking','indent',...insetKeys,'strict'],appearance:['panel'],mix:Object.keys(ranges),parts:partKeys,
        roles:Object.keys(x).filter(k=>/^(user|char)/.test(k)),
        effects:Object.keys(x).filter(k=>/^(shade|blur|offset|stroke|emphasis|markColor|markAlpha|body|italic|bold)/.test(k))};
      for(const k of keys[key]||[])x[k]=defaults[k];
      if(key==='font'){p.active='';p.weight='';p.plus.regexFirst=false;}
      if(key==='parts')p.quoteId='';
      if(key==='type')for(const k of ['line','para','uiSize','bodySize']){p.reading[k+'On']=false;p.reading[k]=initialReading[k];}
      if(key==='quotes'){
        p.quoteId='';p.quoteSize=100;p.decor={...initialDecor};x.marks='default';
        for(const k of ['from','to','gradient','page','angle'])p.reading[k]=initialReading[k];
      }
      if(key==='color'){
        p.autoOn=false;p.source='page';p.plus.keepCardColors=true;
        for(const k of Object.keys(inkDefaults))p.inks[k]={enabled:false,value:inkDefaults[k]};
      }
      const fields={color:['guard','level','manual'],wrap:['wrapColors','wrapSigns'],names:['names'],words:['keywords','randomWords','rules'],focus:['reading','size','line','para',...insetKeys,'soft','dim','simple']};
      for(const k of fields[key]||[])p.plus[k]=clone(initialPlus[k]);
      await applySnapshot(p,'本项默认值');remember();tell('本项已重置，可撤销');
    }
    function trackRecent(id){
      if(!id||!ui)return;
      recent=[id,...recent.filter(n=>n!==id)].slice(0,20);persist();
    }
    function fontInUse(id){
      return id===activeId||id===quoteId||fontKeys.some(k=>extras[k]===id)||
        allRules(plus).some(r=>r.font===id);
    }
    async function removeFonts(ids){
      if(loading||batchJob||restoring||quoteRequest||travel)throw Error('请等待导入或切换完成');
      const requested=new Set(ids);
      const del=state.entries.filter(e=>requested.has(e.id)&&!builtins.some(b=>b.id===e.id));
      if(!del.length)throw Error('请选择已导入的字体。');
      const removed=new Set(del.map(e=>e.id)),keep=id=>!removed.has(id);
      const next={...state,entries:state.entries.filter(e=>keep(e.id)),active:keep(state.active)?state.active:''};
      const studio=clone(studioData());
      studio.recent=recent.filter(keep);
      studio.stars=studio.stars.filter(keep);
      studio.groups=studio.groups.map(([name,list])=>[name,list.filter(keep)]);
      for(const k of fontKeys)if(removed.has(studio.extras[k]))studio.extras[k]='';
      for(const r of allRules(studio.plus))if(removed.has(r.font))r.font='';
      const values=new Map([[storeKey,JSON.stringify(next)],[studioKey,JSON.stringify(studio)]]);
      if(removed.has(quoteId))values.set(quoteKey,JSON.stringify({id:'',size:quoteSize}));
      const sheet=ui.querySelector('.sheet');
      sheet.inert=true;restoring=true;
      try{
        // Publish the new library only after all dependent settings have committed.
        await prefs.replace(values);
        state=next;recent=studio.recent;extras=studio.extras;plus=studio.plus;
        for(const id of removed)stars.delete(id);
        for(const [name,list] of studio.groups)groups.set(name,list);
        for(const [key,a] of extraFonts)if(removed.has(a.id))discard(key);
        if(removed.has(activeId)){++request;controller?.abort();release();paint();choice='';}
        if(removed.has(quoteId))await chooseQuote('');
        status='已移除 '+del.length+' 款字体';
        syncWords();paintStudio();render();panelUI?.draw();panelUI?.rules();
        const files=del.filter(e=>e.kind==='file').map(e=>e.id);
        if(files.length)try{await fileStore('deleteMany',files);}
        catch{return '字体库已更新，但本机文件未能清理。';}
      }finally{sheet.inert=false;restoring=false;}
    }
    let previewPage=null;
    function extraPanel(){
      const entries=()=>[...builtins,...state.entries];
      panelUI=panel(ui,{enabled:true,toggle:togglePlugin,reset,history,tell,makeRule,set:setPlus,options:()=>plus,entries,hideGallery:()=>library?.close(),
        reader,inspect,darkPaper,cancelInspection:()=>inspection?.abort(),
        quoteColors:()=>({mine:extras.userQOn,character:extras.charQOn,gradient:reading.gradient}),
        partLabels,partInfo,choosePart,
        partCount:()=>partKeys.filter(key=>extras[key]).length+Number(!!quoteId),
        scroll(){reader.update(plus.tools);if(reader.running())reader.resume();else reader.start();dialog.close();},
        speakerNames:()=>speakerNames(win.SillyTavern?.getContext?.()),
        shuffle:()=>setPlus('wordBatch',nextBatch(plus.wordBatch),true),
        automaticSample:(word,id)=>typography.wordPreview(id,automaticStyles()[autoIndex(word,plus.wordBatch)]),
        samplePaper:()=>needsPalette()&&palette?palette.bg:(previewPage??=readPage()).bg,
        pairColor:(color,bg)=>hex(readable(parseColor(color),parseColor(bg),4.5)),
        visible:()=>!!dialog?.open,
        previewCss:(id,r)=>typography.wordPreview(id,paintedRule(r,extraFonts.get('proof-'+id))),
        freeProof:id=>discard('proof-'+id),
        proofFont:(id,font)=>loadExtra('proof-'+id,font)
      });
      library=gallery(ui,{
        entries,stars,groups:()=>groups,recent:()=>recent,persist,active:()=>activeId,status:()=>status,visible:()=>dialog.open,
        star(ids,on){for(const id of ids)on?stars.add(id):stars.delete(id);persist();shownPicker=null;render();},
        remove:removeFonts,inUse:fontInUse,use:async id=>{if(restoring||batchJob)return;await select(id);remember();},
        free:key=>discard(key),
        async preview(key,id,el){
          if(plus.tools.low)return;
          await loadExtra(key,id);
          const a=extraFonts.get(key);
          if(el.isConnected&&a?.id===id&&a.ready)el.style.setProperty('font-family','"'+a.name+'",system-ui','important');
        }
      });
      current=snapshot();historyState();attachBackup();
      const changed=()=>queueMicrotask(remember);
      ui.addEventListener('change',e=>{
        if(e.target.closest('#pt-gallery,#pt-backup,#gaga-font-import'))return;
        changed();
      });
      ui.addEventListener('click',e=>{
        if(e.target.closest('#gaga-font-quote-reset-size,#gaga-font-ink-reset,#gaga-font-read-bodySize-reset,#gaga-font-read-uiSize-reset'))changed();
      });
      dialog.addEventListener('close',()=>library.close());
    }


    const backupJob=new AbortController();
    function backupData(){
      return clone({format:'PuppyType/1',entries:state.entries,current:snapshot(),stars:[...stars],recent,groups:[...groups],presets,bindings:[...bindings],clock,warm:warmId,baseline});
    }
    async function install(data){
      const {entries}=data;
      // Validate all references against the incoming library before writing anything.
      const oldState=state;
      let next,clean,nextPresets;
      state={...state,entries};
      try{
        next=sanitize(data.current);
        nextPresets=data.presets.map(p=>({...p,data:sanitize(p.data)}));
        clean={extras:next.extras,plus:next.plus,stars:data.stars,groups:data.groups,recent:data.recent,
          bindings:data.bindings,clock:data.clock,
          baseline:data.baseline?sanitize(data.baseline):null};
      }finally{state=oldState;}
      const values=new Map([
        [storeKey,JSON.stringify({entries,active:next.active,weight:next.weight})],
        [presetsKey,JSON.stringify(nextPresets)],
        [studioKey,JSON.stringify(clean)],[quoteKey,JSON.stringify({id:next.quoteId,size:next.quoteSize})],
        [autoKey,String(next.autoOn)],[sourceKey,next.source],[inkKey,JSON.stringify(next.inks)],
        [readingKey,JSON.stringify(next.reading)],[decorKey,JSON.stringify(next.decor)],[storeKey+'-warm',data.warm||''],[prevKey,'null']
      ]);
      await prefs.replace(values);
    }
    function attachBackup(){
      const signal=backupJob.signal,point=['puppy-restore','last'];
      const progress=v=>{if(ui)pt('backup-msg').textContent=v;};
      async function task(kind,source){
        if(loading||batchJob||restoring||quoteRequest)return tell('请等待字体加载完成');
        const replace=kind==='rollback'||pt('mode').value==='replace';
        if(kind==='restore'&&!win.confirm(replace?'将备份当前数据并覆盖个人设置，继续吗？':'合并此备份的字体、收藏和预设？'))return;
        if(kind==='rollback'&&!win.confirm('恢复覆盖前的数据并替换当前设置？'))return;
        const old=backupData();
        restoring=true;
        const area=ui.querySelector('.sheet');area.inert=true;
        progress('正在准备…');
        let next,installed=false;
        try{
          const svc=await import('./backup.js');
          if(kind==='zip'||kind==='json'){
            const blob=await svc.archive(old,fileStore,kind==='zip',progress);
            if(signal.aborted)return;
            const a=page.createElement('a');a.href=win.URL.createObjectURL(blob);
            a.download='PuppyType-'+new Date().toISOString().slice(0,10)+'.'+kind;
            a.click();win.setTimeout(()=>win.URL.revokeObjectURL(a.href),30000);
            progress('已生成备份，请保存下载的文件。');return;
          }
          const input=kind==='rollback'?await fileStore('get',point):source;
          if(!input)throw Error('还没有可恢复的还原点。');
          next=await svc.prepare(input,old,replace,fileStore,progress,signal,fontKeys);
          signal.throwIfAborted();
          if(next.missing.length&&!win.confirm('缺少 '+next.missing.length+' 款本机字体，将跳过相应字体并回退。仍要继续吗？'))throw Error('已取消恢复');
          if(replace){
            const copy=await svc.archive(old,fileStore,true,progress);
            signal.throwIfAborted();
            await fileStore('put',point,copy);
          }
          signal.throwIfAborted();
          await install(next);installed=true;
          const keep=new Set(next.entries.map(e=>e.id));
          for(const e of old.entries)if(e.kind==='file'&&!keep.has(e.id))await fileStore('delete',e.id).catch(()=>{});
          if(!signal.aborted)restart(true,'已恢复备份'+(next.missing.length?'，跳过 '+next.missing.length+' 款本机字体':''));
        }catch(e){
          if(!installed)for(const id of next?.staged||[])await fileStore('delete',id).catch(()=>{});
          progress('未完成 · '+e.message);
        }finally{restoring=false;area.inert=false;}
      }
      for(const k of ['json','zip','rollback'])pt(k).onclick=()=>task(k);
      pt('restore').onclick=()=>pt('file').click();
      pt('file').onchange=e=>{
        const f=e.target.files[0];e.target.value='';
        if(f)void task('restore',f);
      };
    }

    const extraFonts=new Map();
    let serial=0;
    function darkPaper(colors){
      const light=colors.filter(c=>{
        const rgb=/^#[0-9a-f]{6}$/i.test(c)?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):parseColor(c);
        return rgb&&lum(rgb)>.21;
      });
      return light.length>colors.length/2;
    }
    function previewSurface(){
      if(!ui||!dialog?.open)return;
      const sheet=ui.querySelector('.sheet');
      const colors=[];
      const gradients=!simple()&&!plus.tools.low;
      for(const key of ['body','bold','italic','quote']){
        const paint=plus.tools.paints[key];
        if(gradients&&paint.on)colors.push(...paint.stops.map(s=>s.color));
        else if(gradients&&key==='quote'&&reading.gradient)colors.push(reading.from,reading.to);
        else if(gradients&&extras[key+'Grad'])colors.push(extras[key+'From'],extras[key+'To']);
        else if(key==='body'&&inks.body.enabled)colors.push(inks.body.value);
      }
      if(!colors.length||autoOn){
        delete sheet.dataset.preview;
        return;
      }
      sheet.dataset.preview=darkPaper(colors)?'dark':'light';
    }
    function paintStudio(){
      previewSurface();
      const faces=[],mix={},demo={};
      for(const [key,a] of extraFonts){
        if(!a.ready||key.startsWith('tile')||key.startsWith('proof-'))continue;
        faces.push(...a.faces);
        if(ranges[key])mix[key]=a.name;else if(trials.includes(key))demo[key]=a.name;
      }
      const custom=Object.values(plus.tools.paints).some(p=>p.on)||Object.keys(mix).length||demo.a||demo.b||demo.c||extras.tracking||extras.inset||extras.splitInset||extras.indent||extras.strict||
        extras.shade||extras.stroke||extras.marks!=='default'||extras.emphasis!=='none'||
        extras.bodyGrad||extras.italicGrad||extras.boldGrad||extras.userOn||extras.userQOn||extras.charOn||extras.charQOn;
      const parts={};
      for(const k of partKeys){
        const asset=extraFonts.get('part-'+extras[k]);
        if(asset?.ready)parts[k]=asset.name;
      }
      typography.setStudio(custom||plus.reading||Object.keys(parts).length?protectedExtras():null,mix,demo,faces,{...runtime(),parts});
      if(panelUI&&dialog?.open&&pt('parts').open)panelUI.drawParts();
      syncCards();
    }
    function discard(key){
      const asset=extraFonts.get(key);
      if(!asset)return;
      extraFonts.delete(key);
      releaseQuote(asset);
    }
    function includesPoint(spec,points){
      return !spec.desc.unicodeRange||spec.desc.unicodeRange.split(',').some(range=>{
        const m=/U\+([\da-f?]+)(?:-([\da-f]+))?/i.exec(range);
        if(!m)return true;
        const lo=parseInt(m[1].replaceAll('?','0'),16),hi=parseInt(m[2]||m[1].replaceAll('?','F'),16);
        return points.some(p=>p>=lo&&p<=hi);
      });
    }
    async function loadExtra(key,id){
      if(extraFonts.get(key)?.id===id)return;
      const tile=key.startsWith('tile')||key.startsWith('proof-');
      const extraFacesChanged=extraFonts.has(key);
      discard(key);
      const entry=byId(id);
      if(!entry){if(!tile&&(id||extraFacesChanged))paintStudio();return;}
      const asset={id,job:new win.AbortController(),name:'GagaAux'+(++serial),faces:[],urls:[]};
      extraFonts.set(key,asset);
      if(!tile)paintStudio();
      const signal=asset.job.signal;
      try{
        let specs,stored;
        if(entry.kind==='file'){
          const bytes=await fileStore('get',entry.id);
          if(!bytes)throw Error('本地字体文件已被清理');
          specs=[{src:bytes,desc:{}}];
        }else{
          const groups=await readFontSource(entry.url,signal);
          specs=groups.get(entry.family)||(groups.size===1?groups.values().next().value:null);
          if(!specs)throw Error('找不到该字体');
        }
        if(signal.aborted)return;
        if(key.startsWith('tile')){
          const sample=pt('sample')?.value||'山月照归人 Aa 123';
          const points=Array.from(sample,c=>c.codePointAt(0));
          specs=specs.filter(s=>includesPoint(s,points));
        }
        if(ranges[key]){
          specs=specs.map(s=>({...s,desc:{...s.desc,unicodeRange:restrictRange(s.desc.unicodeRange,key)}})).filter(s=>s.desc.unicodeRange);
          if(!specs.length)throw Error(key==='ko'?'此字体不含韩文字形，请换一款支持韩语的字体。':'该字体未声明对应的文字范围');
        }
        if(entry.kind!=='file'){
          try{stored=await cachedSources(specs);}catch(_){}
          asset.urls=stored?.objectUrls||[];
        }
        if(signal.aborted){releaseQuote(asset);return;}
        asset.faces=(stored?.specs||specs).map(s=>new win.FontFace(asset.name,s.src,{...s.desc,display:'swap'}));
        if(entry.kind==='file')await asset.faces[0].load();
        if(signal.aborted)return;
        for(const face of asset.faces)page.fonts.add(face);
        if(!tile&&entry.kind!=='file')asset.repair=makeRepair(entry,specs,asset.faces,asset.name,paintStudio);
        asset.ready=true;
        if(!tile)paintStudio();
      }catch(error){
        if(signal.aborted)return;
        discard(key);if(tile)return;paintStudio();
        const msg=entry.name+' · '+failure(error);
        if(key.startsWith('part-')){
          partErrors.set(id,msg);
          panelUI?.drawParts();
        }else if(ui)gx(ranges[key]?'mixNote':'compareNote').textContent=msg;
        note(msg);
      }
    }
    const partErrors=new Map();
    function partInfo(key){
      const quote=key==='quote';
      const id=quote?(quoteRequest?nextQuote:quoteId):extras[key];
      const asset=quote?quoteAsset:extraFonts.get('part-'+id);
      const name=byId(id)?.name||'';
      const loaded=quote?asset?.name:asset?.ready?asset.name:'';
      const parent=['partInput','partName','partMeta'].includes(key)?'partUI':
        ['partUI','partBody','partReason'].includes(key)?'':'partBody';
      const inherited=parent&&extraFonts.get('part-'+extras[parent]);
      const family=typography.fontStack(loaded||(inherited?.ready?inherited.name:''),key);
      let message=quote?quoteStatus:partErrors.get(id)||(id&&!loaded?'正在加载…':'');
      if(key==='partStatus'&&plus.regexFirst)message='已开启「正则字体优先」，状态栏会保留自身字体。';
      const region=key==='partStatus'?0:key==='partReason'?1:-1;
      if(region>=0&&plus.tools.compat&&!plus.tools.allow[region][0]){
        message='「设置 → 正则美化兼容中心」已禁止覆盖此区域的字体。';
      }
      return {id,name,family,message};
    }
    function choosePart(key,id){
      if(key==='quote')return chooseQuote(id);
      if(!partKeys.includes(key)||(id&&!byId(id)))return;
      extras[key]=id;
      syncParts();paintStudio();persist();remember();panelUI?.drawParts();
    }
    function syncParts(){
      // Multiple regions can share the same registered faces and object URLs.
      const ids=new Set(partKeys.map(k=>extras[k]).filter(Boolean));
      for(const [key,asset] of extraFonts)if(key.startsWith('part-')&&!ids.has(asset.id))discard(key);
      partErrors.clear();
      for(const id of ids)void loadExtra('part-'+id,id);
    }
    function syncMix(){
      for(const key of Object.keys(ranges))void loadExtra(key,extras[key]);
      syncParts();
    }
    function theme(){
      if(!ui)return;
      const sheet=ui.querySelector('.sheet');
      sheet.dataset.panel=extras.panel;
      previewSurface();
      if(extras.panel!=='theme'){
        for(const k of ['paper','fg','muted','tile','rule','accent','on'])sheet.style.removeProperty('--gx-'+k);
        return;
      }
      const sample=readPage();
      const surface=parseColor(sample.uiBg)||[249,248,242];
      const accent=parseColor(sample.inks.quote)||[48,88,76];
      const fg=readable(parseColor(sample.inks.ui),surface,5.5);
      const button=readable(accent,surface,4.5);
      const vars={paper:hex(surface),fg:hex(fg),muted:hex(readable(mixRgb(surface,fg,.72),surface,4.5)),tile:hex(mixRgb(surface,fg,.055)),rule:hex(mixRgb(surface,fg,.25)),accent:hex(button),on:lum(button)>.18?'#101514':'#ffffff'};
      for(const [k,v] of Object.entries(vars))sheet.style.setProperty('--gx-'+k,v);
    }
    function watchTheme(){
      themeWatch?.disconnect();win.clearTimeout(themeTimer);theme();
      if(!ui||extras.panel!=='theme'||!dialog?.open)return;
      themeWatch=new win.MutationObserver(records=>{
        if(records.every(r=>r.target?.closest?.('[data-gaga-type]')||r.target.parentElement?.closest?.('[data-gaga-type]')))return;
        win.clearTimeout(themeTimer);themeTimer=win.setTimeout(theme,180);
      });
      for(const node of [page.body,page.documentElement])themeWatch.observe(node,{attributes:true,attributeFilter:['class','style','data-theme']});
      themeWatch.observe(page.head,{childList:true,subtree:true,characterData:true});
    }
    function snapshot(){
      return clone({active:state.active,weight:state.weight,quoteId,quoteSize,decor,inks,autoOn,source,reading,extras,plus});
    }
    const readingLimits={bodySize:[12,36],uiSize:[12,24],angle:[0,360],line:[1.2,3],para:[0,2.5]};
    const decorLimits={thickness:[.5,4],alpha:[0,100],tint:[0,100],gap:[0,8],padY:[0,10],padX:[0,12]};

    function sanitize(raw){
      if(!raw?.reading||!raw.decor||!raw.inks||!raw.extras)throw Error('预设数据不完整');
      const p=snapshot();
      for(const [obj,limits] of [['reading',readingLimits],['decor',decorLimits]]){
        for(const key of Object.keys(p[obj])){
          const v=raw[obj][key];
          if(limits[key]&&Number.isFinite(v))p[obj][key]=clamp(v,...limits[key]);
          else if(typeof p[obj][key]==='boolean')p[obj][key]=v===true;
          else if(key==='style'&&styles.includes(v))p[obj][key]=v;
          else if(['from','to','line','fill'].includes(key)&&!limits[key]&&isHex(v))p[obj][key]=v;
        }
      }
      for(const key of Object.keys(inks)){
        const v=raw.inks[key];
        p.inks[key]={enabled:v?.enabled===true&&isHex(v.value),value:isHex(v?.value)?v.value:inkDefaults[key]};
      }
      p.extras=cleanOptions(raw.extras);p.plus=sanitizePlus(raw.plus);
      p.active=byId(raw.active)?raw.active:'';
      p.quoteId=byId(raw.quoteId)?raw.quoteId:'';
      p.weight=weights.some(([id])=>id===raw.weight)?raw.weight:'';
      p.autoOn=raw.autoOn===true;p.source=raw.source==='wall'?'wall':'page';
      p.quoteSize=Number.isFinite(raw.quoteSize)?clamp(raw.quoteSize,70,160):100;
      return p;
    }
    function restoreFields(){
      if(!ui)return;
      redrawGradient?.();redrawInk?.();
      field('quote-size').value=String(quoteSize);
      field('quote-size-out').textContent=quoteSize===100?'跟随正文':quoteSize+'%';
      for(const [k,v] of Object.entries(decor)){
        const el=field('decor-'+k);
        if(k==='enabled')el.checked=v;else el.value=String(v);
        el.dispatchEvent(new win.Event('input'));
      }
      drawExtras();watchTheme();render();
    }
    let applying=0;
    async function applySnapshot(raw,name){
      const rev=++applying;
      try{
        const p=sanitize(raw);
        win.clearTimeout(sizeTimer);pendingSizes.clear();
        Object.assign(reading,p.reading);Object.assign(decor,p.decor);Object.assign(inks,p.inks);
        extras=p.extras;plus=p.plus;autoOn=p.autoOn;source=p.source;quoteSize=p.quoteSize;
        commit(state.entries,state.active,p.weight);
        prefs.setItem(readingKey,JSON.stringify(reading));
        prefs.setItem(autoKey,String(autoOn));prefs.setItem(sourceKey,source);
        saveDecor();saveInks();persist();
        typography.setWeight(state.weight);typography.setQuoteSize(quoteSize);
        displayDecor();applyReading();applyInks();syncWatch();refreshPalette();syncMix();syncWords();paintStudio();restoreFields();panelUI?.draw();panelUI?.rules();
        const jobs=[];
        if(choice!==p.active||activeId!==p.active||loading)jobs.push(select(p.active));
        if(quoteId!==p.quoteId||quoteRequest)jobs.push(chooseQuote(p.quoteId));else saveQuote();
        await Promise.all(jobs);
        if(rev!==applying||closed)return;
        remember();
        const message=activeId!==p.active||quoteId!==p.quoteId?'部分字体加载失败，请检查字体来源。':'已应用「'+name+'」';
        note(message);if(ui)gx('presetNote').textContent=message;
      }catch(e){note(failure(e));}
    }


    function currentCharacter(){
      try{
        const ctx=win.SillyTavern?.getContext?.();
        if(ctx?.groupId!=null && ctx.groupId!=='')return null;
        const c=ctx?.characters?.[ctx.characterId];
        if(c?.avatar||c?.name)return {id:'card:'+(c.avatar||c.name),name:c.name||ctx.name2||c.avatar};
        if(ctx?.name2&&ctx.characterId!=null)return {id:'name:'+ctx.name2,name:ctx.name2};
        if(ctx)return null;
      }catch(_){}
      const last=page.querySelector('#chat .mes[is_user="false" i] .name_text');
      const name=last?.textContent.trim();
      return name?{id:'name:'+name,name}:null;
    }
    function activePeriod(){
      const now=new Date(),toMinutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
      const a=toMinutes(clock.dayStart),b=toMinutes(clock.nightStart);
      const n=now.getHours()*60+now.getMinutes();
      const day=a<b?n>=a&&n<b:n>=a||n<b;
      return {key:day?'day':'night',valid:a!==b,delay:Math.min(...[a,b].map(v=>(v-n+1440)%1440||1440))*60000-now.getSeconds()*1000-now.getMilliseconds()+150};
    }
    function drawSchedule(){
      if(!ui)return;
      const c=currentCharacter();
      gx('character').textContent=c?'当前角色 · '+c.name:'打开单人聊天后可绑定角色';
      gx('bind').disabled=!c;gx('bind').value=bindings.get(c?.id)||'';
      gx('bindNote').textContent='角色预设优先，未绑定时按日夜设置切换。';
      gx('cycle').checked=clock.cycle;gx('schedule').hidden=!clock.cycle;
      for(const k of ['dayStart','nightStart','day','night'])gx(k).value=clock[k];
      const period=activePeriod();
      gx('autoNote').textContent=!clock.cycle?'':!period.valid?'请设置两个不同的时间。':period.key==='day'?'当前为白天时段':'当前为夜晚时段';
    }
    function evaluate(force=false){
      if(closed)return;
      win.clearTimeout(autoTimerId);
      const period=activePeriod();
      if(clock.cycle&&period.valid)autoTimerId=win.setTimeout(()=>evaluate(),period.delay);
      const c=currentCharacter();
      const bound=bindings.get(c?.id);
      const id=bound||(clock.cycle&&period.valid?clock[period.key]:'');
      const preset=presets.find(p=>p.id===id);
      drawSchedule();
      if(preset){
        if(!force&&lastAuto===id)return;
        if(!controlled){baseline=snapshot();controlled=true;persist();}
        lastAuto=id;void applySnapshot(preset.data,preset.name);
      }else if(controlled&&baseline){
        const restore=baseline;baseline=null;controlled=false;lastAuto='';persist();
        void applySnapshot(restore,'原有设置');
      }
    }
    function checkRole(){
      if(closed)return;
      win.clearTimeout(roleTimer);
      roleTimer=win.setTimeout(()=>{
        if(closed||(isTT&&page.hidden))return;
        connectChat();evaluate();syncWords();panelUI?.preview();
        if(isTT){mountEntries();if(watcher)syncWatch();recoverView();}
        else syncCards(true);
      },180);
    }
    function connectChat(){
      if(detachChat&&!isTT)return;
      try{
        const ctx=win.SillyTavern?.getContext?.();
        const bus=ctx?.eventSource;
        const types=ctx?.eventTypes||ctx?.event_types;
        if(!bus?.on||!types?.CHAT_CHANGED||bus===chatBus)return;
        if(detachChat){
          detachChat();
          reader.stop();words.generating(false);
        }
        const events=new Set([types.CHAT_CHANGED]);
        if(isTT)for(const type of [types.APP_READY,types.EXTENSION_SETTINGS_LOADED])if(type)events.add(type);
        const hooks=[...events].map(type=>[type,checkRole]);
        hooks.push([types.CHAT_CHANGED,()=>{reader.stop();words.generating(false);}],
          [types.GENERATION_STARTED,()=>words.generating(true)],[types.GENERATION_ENDED,()=>words.generating(false)],
          [types.GENERATION_STOPPED,()=>words.generating(false)]);
        chatBus=bus;
        detachChat=()=>{
          chatBus=null;detachChat=null;
          for(const [type,fn] of hooks)if(type)(bus.removeListener||bus.off)?.call(bus,type,fn);
        };
        for(const [type,fn] of hooks)if(type)bus.on(type,fn);
      }catch(_){}
    }
    function onVisibility(){if(page.hidden)flushSizes();else checkRole();}
    function fallbackChange(e){
      if(!detachChat&&e.target?.closest?.('.character_select,.group_select,#option_select_chat,#options_select_chat,.select_chat_block')){
        reader.stop();words.generating(false);checkRole();
      }
    }
    function drawPresets(){
      if(!ui)return;
      if(!presets.some(p=>p.id===chosen))chosen=presets[0]?.id||'';
      for(const key of ['saved','bind','day','night']){
        const el=gx(key);
        el.replaceChildren(option('',key==='saved'?'选择预设':key==='bind'?'解除绑定':'使用原有设置'),...presets.map(p=>option(p.id,p.name)));
      }
      gx('saved').value=chosen;
      for(const key of ['delete','overwrite','use'])gx(key).disabled=!chosen;
      drawSchedule();
    }
    function addPreset(name,data){
      const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
      presets.push({id,name,data});chosen=id;
      if(!persist(true)){presets.pop();throw Error('保存空间不足');}
      drawPresets();gx('presetName').value='';
    }
    function shareCode(){
      const data=snapshot(),refs={};
      for(const r of Object.values(data.plus.names))r.nickname='';
      for(const id of [data.active,data.quoteId,...fontKeys.map(key=>data.extras[key]),...allRules(data.plus).map(r=>r.font)]){
        const e=byId(id);
        if(e&&e.kind!=='builtin')refs[id]={family:e.family,name:e.name};
      }
      const bytes=new TextEncoder().encode(JSON.stringify({v:1,data,refs}));
      let binary='';
      for(const b of bytes)binary+=String.fromCharCode(b);
      return 'GAGA1-'+win.btoa(binary);
    }
    function decodeCode(input){
      const code=input.replace(/\s/g,'');
      if(!code.startsWith('GAGA1-')||code.length>750000)throw Error('请粘贴完整的嘎嘎字体分享码。');
      let obj;
      try{obj=JSON.parse(new TextDecoder().decode(Uint8Array.from(win.atob(code.slice(6)),c=>c.charCodeAt(0))));}catch(_){throw Error('分享码不完整或格式错误');}
      if(obj?.v!==1||!obj.data?.extras)throw Error('分享码版本不匹配');
      const missing=new Set();
      function resolve(id){
        if(!id||byId(id))return id;
        const ref=obj.refs?.[id];
        const match=state.entries.find(e=>e.family===ref?.family);
        if(match)return match.id;
        missing.add(String(ref?.name||'自定义字体').slice(0,80));return '';
      }
      const data=obj.data;
      data.active=resolve(data.active);data.quoteId=resolve(data.quoteId);
      for(const key of fontKeys)data.extras[key]=resolve(data.extras[key]);
      if(Array.isArray(data.plus?.rules))for(const r of data.plus.rules)r.font=resolve(r.font);
      for(const k of ['user','char']){
        const r=data.plus?.names?.[k];
        if(r && typeof r==='object'){r.font=resolve(r.font);r.nickname='';}
      }
      return {data:sanitize(data),missing:[...missing]};
    }
    function drawExtras(){
      if(!ui)return;
      gx('inset').closest('.setting-range').hidden=extras.splitInset;
      for(const el of ui.querySelectorAll('[data-opt]')){
        const k=el.dataset.opt,v=extras[k];
        if(el.type==='checkbox')el.checked=v;
        else el.value=String(v);
        if(el.type==='range')gx('show-'+k).textContent=v+schema[k][5];
      }
      for(const el of ui.querySelectorAll('[data-when]')){
        const v=extras[el.dataset.when];el.hidden=!v||v==='none';
      }
    }
    function drawStar(){
      if(!ui)return;
      gx('favorite').disabled=!choice||loading;
      gx('favorite').textContent=stars.has(choice)?'★ 取消收藏':'☆ 收藏字体';
    }
    function listGroups(group){
      const entries=[...builtins,...state.entries];
      const result=[];
      if(stars.size)result.push(group('收藏字体',entries.filter(e=>stars.has(e.id))));
      result.push(group('内置字体',builtins.filter(e=>!stars.has(e.id))));
      if(state.entries.length)result.push(group('我的字体',state.entries.filter(e=>!stars.has(e.id))));
      return result.filter(g=>g.childElementCount);
    }
    function refreshChoices(group){
      for(const key of [...Object.keys(ranges),'pick-a','pick-b','pick-c']){
        const el=gx(key),previous=el.value;
        el.replaceChildren(option('',ranges[key]?'不单独设置':'选择字体'),...listGroups(group));
        el.value=ranges[key]?extras[key]:byId(previous)?previous:'';
      }
    }
    const trials=['a','b','c'];
    function closeTrials(){
      if(!trials.some(key=>extraFonts.has(key)))return;
      for(const key of trials)discard(key);
      paintStudio();
    }
    function runTrials(){
      for(const key of trials){
        const id=gx('pick-'+key).value;
        gx('demo-'+key).textContent=gx('trial').value||'山月照归人 · Aa 123';
        gx('apply-'+key).disabled=!id;
        if(gx('compare').open&&dialog.open)void loadExtra(key,id);
      }
    }
    function attachStudio(){
      const on=(id,fn,event='click')=>gx(id).addEventListener(event,fn);
      const inset=gx('inset').closest('.setting-range');
      inset.insertAdjacentHTML('beforebegin','<label class="enable-decor"><input type="checkbox" id="gx-splitInset" data-opt="splitInset">左右分别调整</label>');
      inset.insertAdjacentHTML('afterend',['insetLeft','insetRight'].map(key=>{
        const [label,,min,max,step]=schema[key];
        return `<div class="setting-range" data-when="splitInset">
          <label for="gx-${key}">${label}</label><output id="gx-show-${key}" for="gx-${key}"></output>
          <input type="range" id="gx-${key}" data-opt="${key}" min="${min}" max="${max}" step="${step}"></div>`;
      }).join(''));
      gx('notice').textContent=lastNote;
      drawExtras();drawPresets();drawStar();watchTheme();
      for(const el of ui.querySelectorAll('[data-opt]')){
        const key=el.dataset.opt;
        const read=save=>{
          extras[key]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;
          if(key==='inset')extras.insetLeft=extras.insetRight=extras.inset;
          if(key.endsWith('Ink'))extras[key.slice(0,-3)+'On']=true;
          if(ranges[key]){gx('mixNote').textContent='';void loadExtra(key,extras[key]);panelUI?.drawMix();}
          if(key==='panel')watchTheme();
          drawExtras();
          if(!studioFrame)studioFrame=win.requestAnimationFrame(()=>{studioFrame=0;paintStudio();});
          if(save)persist();
        };
        if(el.type==='range'||el.type==='color')el.addEventListener('input',()=>read(false));
        el.addEventListener('change',()=>read(true));
      }
      on('favorite',()=>{
        if(!choice)return;
        if(stars.has(choice))stars.delete(choice);else stars.add(choice);
        shownPicker=null;persist();render();
      });
      for(const [i,key] of trials.entries()){
        gx('pick-'+key).value=['zeoseven-309','zeoseven-292','zeoseven-136'][i];
        on('pick-'+key,runTrials,'change');
        on('apply-'+key,()=>{const id=gx('pick-'+key).value;if(id)void select(id);});
      }
      on('trial',runTrials,'input');
      on('compare',()=>gx('compare').open?runTrials():closeTrials(),'toggle');
      on('compareNow',()=>{gx('compare').open=true;gx('compare').scrollIntoView({block:'start'});});
      on('saved',()=>{chosen=gx('saved').value;drawPresets();},'change');
      const picked=()=>presets.find(p=>p.id===chosen);
      const name=()=>gx('presetName').value.trim().slice(0,48);
      const notifyPreset=msg=>{gx('presetNote').textContent=msg;};
      const notifySaved=async msg=>{
        const el=gx('presetNote');
        if(el)el.textContent=await prefs.flush()?msg:'更改仅在当前页面生效，请导出备份。';
      };
      on('save',()=>{
        try{addPreset(name()||'搭配 '+(presets.length+1),snapshot());notifySaved('已保存「'+picked().name+'」');}catch(e){notifyPreset(e.message);}
      });
      on('overwrite',()=>{
        const p=picked();if(!p||!win.confirm('用当前搭配更新「'+p.name+'」？'))return;
        p.data=snapshot();p.name=name()||p.name;
        if(persist(true)){gx('presetName').value='';drawPresets();notifySaved('已更新「'+p.name+'」');}
      });
      on('delete',()=>{
        const p=picked();if(!p||!win.confirm('删除「'+p.name+'」并解除相关绑定？'))return;
        presets.splice(presets.indexOf(p),1);
        for(const [k,id] of bindings)if(id===p.id)bindings.delete(k);
        for(const k of ['day','night'])if(clock[k]===p.id)clock[k]='';
        persist(true);drawPresets();evaluate();notifySaved('已删除预设');
      });
      on('use',()=>{const p=picked();if(p)void applySnapshot(p.data,p.name);});
      on('export',async()=>{
        const code=shareCode();gx('code').value=code;
        try{await win.navigator.clipboard.writeText(code);notifyPreset('已复制当前搭配的分享码');}
        catch(_){gx('code').select();notifyPreset('已生成分享码，请长按复制。');}
      });
      on('import',()=>{
        try{
          const {data,missing}=decodeCode(gx('code').value);
          addPreset(name()||'分享搭配 '+(presets.length+1),data);
          notifySaved(missing.length?'已导入。以下字体暂用默认字体：'+missing.join('、'):'已导入，点击「应用」试用。');
        }catch(e){notifyPreset(e.message);}
      });
      on('bind',()=>{
        const c=currentCharacter();if(!c)return;
        const id=gx('bind').value;
        if(id)bindings.set(c.id,id);else bindings.delete(c.id);
        persist();evaluate(true);
      },'change');
      for(const k of Object.keys(clock)){
        if(!gx(k))continue;
        on(k,()=>{
          if(k.endsWith('Start')&&!gx(k).value){drawSchedule();return;}
          clock[k]=k==='cycle'?gx(k).checked:gx(k).value;
          persist();evaluate(true);
        },'change');
      }
      dialog.addEventListener('close',()=>{flushSizes();panelUI?.monitor();previewPage=null;themeWatch?.disconnect();closeTrials();panelUI?.preview();});
    }
    function studioOpen(){
      reader.pause();panelUI?.draw();panelUI?.monitor();
      typography.attach(shadow);watchTheme();connectChat();evaluate();previewSurface();
      if(pt("gallery").open)library?.refresh();
      panelUI?.preview();
      if(current && !travel)remember();
      if(gx('compare').open)runTrials();
    }
    function studioStart(){
      syncMix();syncWords();paintStudio();connectChat();
      page.addEventListener('visibilitychange',onVisibility);
      page.addEventListener('click',fallbackChange,true);
      win.addEventListener('focus',checkRole);
      if(isTT){
        page.addEventListener('resume',checkRole);
        page.addEventListener('freeze',flushSizes);
        win.addEventListener('pageshow',checkRole);
        win.addEventListener('online',onOnline);
        startupTimer=win.setTimeout(checkRole,1800);
      }
      checkRole();
    }
    function studioStop(){
      closed=true;++applying;
      win.clearTimeout(sizeTimer);pendingSizes.clear();redrawSize=null;
      panelUI?.dispose();reader.dispose();inspection?.abort();
      stopCards();
      themeWatch?.disconnect();detachChat?.();
      page.removeEventListener('visibilitychange',onVisibility);
      page.removeEventListener('click',fallbackChange,true);
      win.removeEventListener('focus',checkRole);
      if(isTT){
        page.removeEventListener('resume',checkRole);
        page.removeEventListener('freeze',flushSizes);
        win.removeEventListener('pageshow',checkRole);
        win.removeEventListener('online',onOnline);
        win.clearTimeout(startupTimer);win.clearTimeout(retryTimer);
      }
      for(const id of [themeTimer,roleTimer,autoTimerId])win.clearTimeout(id);
      win.cancelAnimationFrame(studioFrame);
      for(const key of [...extraFonts.keys()])discard(key);
      typography.setStudio(null,{},{},[]);
    }

    function paint() {
      typography.setFont(alias, usedFaces);
    }
    function release() {
      activeRepair?.stop(); activeRepair=null;
      usedFaces.forEach(f=>page.fonts.delete(f));
      for (const url of liveUrls) win.URL.revokeObjectURL(url);
      liveUrls=[]; usedFaces=[]; alias=''; activeId='';
    }
    let controller;
    let stagedFaces=[];
    function clearStage() {
      for (const face of stagedFaces) page.fonts.delete(face);
      stagedFaces=[];
    }
    function begin(message) {
      if(isTT){win.clearTimeout(retryTimer);pendingRestore='';}
      stopWarm(); controller?.abort(); clearStage();
      controller = new win.AbortController();
      loading = true; status=message; render();
      return ++request;
    }
    function finish(token,message) {
      if (token !== request) return;
      loading=false; status=message; render();remember();
    }
    function failure(e) {
      if (e.name==='NetworkError')return '浏览器未能加载字体，请检查字体文件和网络连接。';
      if (e.name==='TypeError') {
        console.warn('[PuppyType] 字体处理失败',e);
        return '浏览器未能处理字体，请检查字体格式或更新浏览器。';
      }
      return e.message || '字体加载失败。';
    }
    async function use(entry, specs, token, importing, fileData) {
      const familyAlias = 'GagaWebFont'+token;
      let stored=null;
      if (entry.kind!=='file') {
        try { stored=await cachedSources(specs); } catch (_) {}
      }
      let adopted=false, repair;
      try {
        if (token!==request) return;
        const faces=(stored?.specs || specs).map(s=>new win.FontFace(familyAlias,s.src,{...s.desc,display:'swap'}));
        stagedFaces=faces;
        const signal=controller.signal;
        if(entry.kind!=='file') {
          repair=makeRepair(entry,specs,faces,familyAlias);
          signal.addEventListener('abort',()=>{if(!adopted) repair.stop();},{once:true});
        }
        try {
          for (const face of faces) page.fonts.add(face);
          if (importing || entry.kind==='file'||entry.kind==='builtin') {
            // Validate one common Chinese shard before replacing a working font.
            const index=entry.kind==='builtin'?specs.findIndex(s=>includesPoint(s,[0x4e00])):-1;
            const probe=faces[index]||faces.find(face=>face.style==='normal')||faces[0];
            let timer;
            try {
              await Promise.race([probe.load(),new Promise((_,reject)=>{
                timer=win.setTimeout(()=>reject(Error('字体加载超时。')),12000);
              })]);
            }
            catch(error) {
              if (!repair || token!==request)throw error;
              if(!await repair.retry(probe))throw repair.error(probe)||error;
            }finally{win.clearTimeout(timer);}
            if (token!==request) return;
          }

          const entries=importing ? [...state.entries.filter(e=>e.id!==entry.id),entry] : state.entries;
          if (fileData) await fileStore('put',entry.id,fileData);
          try {
            if (token!==request) {
              if (fileData) await fileStore('delete',entry.id);
              return;
            }
            commit(entries,entry.id);
          } catch (e) {
            if (fileData) await fileStore('delete',entry.id);
            throw e;
          }
          release();
          usedFaces=faces.slice(); liveUrls=stored?.objectUrls || []; adopted=true;
          activeRepair=repair;
          alias=familyAlias; activeId=entry.id; choice=entry.id;
          stagedFaces=[];
          trackRecent(entry.id);paint(); pendingFamilies=null;
          const suffix=entry.kind==='file' ? '' : !stored ? ' · 本机缓存不可用' :
            stored.missing.length ? plus.tools.low?' · 按需加载':' · 正在缓存到本机…' : ' · 已从本机读取';
          typography.commit();
          finish(token,'已应用「'+entry.name+'」'+suffix);
          if(stored?.missing.length&&!plus.tools.low) {
            caching=(async()=>{
              let urls=stored.missing;
              // A foreground repair may already have persisted some of these slices.
              try {
                const saved=await fileStore('getKeys',urls);
                urls=urls.filter(url=>!saved.has(url));
              } catch (_) {}
              return cacheShards(urls,signal);
            })().then(missing=>{
              if(token===request && !status.includes('后备字体')) finish(token,'已应用「'+entry.name+'」 · '+(missing?'部分字形尚未缓存':'已缓存到本机'));
            });
          }
          scheduleWarm();
        } finally {
          if (stagedFaces===faces) clearStage();
        }
      } finally {
        if (!adopted) repair?.stop();
        if (!adopted && stored) for(const url of stored.objectUrls) win.URL.revokeObjectURL(url);
      }
    }
    // Retry only a failed restore, never a later manual choice or a disabled plugin.
    let pendingRestore='',startupTimer,retryTimer,retryAfter=0;
    let reconnectPending=false;
    function onOnline(){retryAfter=0;reconnectPending=true;checkRole();}
    async function restoreFont(id,initial){
      const job=select(id),token=request;
      await job;
      if(closed||token!==request||activeId||state.active!==id)return;
      pendingRestore=id;
      retryAfter=Date.now()+(initial?750:5000);
      if(initial)retryTimer=win.setTimeout(recoverView,1000);
    }
    function recoverView(){
      if(closed||page.hidden||restoring)return;
      typography.recover();
      syncCards(true);
      if(reconnectPending&&win.navigator.onLine!==false&&!batchJob){
        reconnectPending=false;
        if(quoteId&&!quoteAsset&&!quoteRequest&&byId(quoteId))void chooseQuote(quoteId);
        // Only retry selected fonts. loadExtra skips registered and pending assets.
        syncMix();
        for(const id of wordFonts)if(byId(id))void loadExtra('word-'+id,id);
      }
      if(!pendingRestore||loading||batchJob||Date.now()<retryAfter)return;
      if(byId(pendingRestore)?.kind!=='file'&&win.navigator.onLine===false)return;
      void restoreFont(pendingRestore,false);
    }
    let healthCache,sourceResult;
    async function inspect(action,progress){
      const id=state.active||activeId,entry=byId(id),remote=entry&&entry.kind!=='file';
      const manual=action!=='local',repair=action==='repair';
      const job=manual?(inspection=new win.AbortController()):null;
      let token=request;
      const check=()=>{
        if(closed||job?.signal.aborted||token!==request||id!==(state.active||activeId))throw Error('检查已停止。');
      };
      const specsFor=groups=>groups?.get(entry.family)||(entry.kind==='builtin'&&groups?.size===1?groups.values().next().value:null);
      const validate=async blob=>{
        if(!blob?.size)throw Error('文件不存在');
        await new win.FontFace('PuppyTypeCheck',await blob.arrayBuffer()).load();
      };
      let fetched=0,failed=0,offline=false;
      try{
        if(manual){
          if(loading||batchJob||restoring)throw Error('字体正在切换，请稍后再试。');
          healthCache=null;
          if(remote){
            progress('正在检查字体来源…');
            let groups;
            try{
              groups=await readFontSource(entry.url,job.signal,true,false);
              if(!specsFor(groups))throw Error('来源中没有当前字体');
            }catch{
              check();offline=true;groups=cache.get(entry.url);
            }
            check();
            const urls=[...remoteUrls(specsFor(groups)||[])];
            if(!repair){
              let ok=false;
              if(!offline&&urls.length)try{
                await validate(await fetchShard(urls[0],job.signal,'reload'));ok=true;
              }catch{}
              check();
              sourceResult={id,text:ok?'可访问，抽检文件通过':offline?'样式表不可用或已变化':'文件抽检未通过'};
            }else if(urls.length){
              for(let i=0;i<urls.length;i+=12){
                check();
                const batch=urls.slice(i,i+12);
                const stored=await fileStore('getMany',batch).catch(()=>null);
                if(!stored)throw Error('本机存储不可用，无法修复缓存。');
                for(const [offset,url] of batch.entries()){
                  check();
                  progress('校验分片 '+(i+offset+1)+' / '+urls.length+'，已补回 '+fetched);
                  if(stored.has(url))try{await validate(stored.get(url));continue;}catch{}
                  check();
                  if(failed>=3||win.navigator.onLine===false){failed++;continue;}
                  try{
                    const blob=await fetchShard(url,job.signal,'reload');
                    await validate(blob);check();
                    await fileStore('put',['remote-file',url],blob);fetched++;
                  }catch{check();failed++;}
                }
              }
              check();
              if(!offline&&!failed){
                await fileStore('put',['remote-css',entry.url],Array.from(groups)).catch(()=>{});
                check();cache.set(entry.url,groups);
              }
              sourceResult={id,text:(offline?'沿用旧索引 · ':'')+'补回 '+fetched+' 片，未修复 '+failed+' 片'};
            }else{
              failed=1;sourceResult={id,text:'无法获取字体文件列表'};
            }
          }else if(entry){
            try{await validate(new win.Blob([await fileStore('get',id)]));}
            catch{throw Error('本地文件缺失或损坏，请从原文件重新导入。');}
            sourceResult={id,text:'本地文件校验通过'};
          }
          check();
          if(repair){
            progress('正在恢复字体与样式…');
            let restored=true;
            if(entry&&!failed){
              const before=alias;
              const loadingFont=select(id);token=request;
              await loadingFont;check();
              restored=alias!==before&&activeId===id;
            }
            typography.recover();effectUpdate();typography.commit();
            progress(!restored?'字体未能重新载入，已保留原设置。':failed?'已恢复样式，部分文件未能补回。':'已重新应用字体和样式。');
          }else progress(!entry?'当前使用酒馆原字体，无需联网。':'检查完成。');
        }
        if(!healthCache||healthCache.id!==id||healthCache.token!==request||Date.now()-healthCache.at>15000){
          let info='跟随酒馆';
          try{
            if(remote){
              const groups=cache.get(entry.url)||new Map(await fileStore('get',['remote-css',entry.url])||[]);
              const urls=remoteUrls(specsFor(groups)||[]);
              info=urls.size?(await fileStore('getKeys',urls)).size+' / '+urls.size+' 片':'未找到缓存索引';
            }else if(entry)info=await fileStore('get',id)?'本地文件可读':'本地文件缺失';
          }catch{info='存储不可用';}
          check();healthCache={id,token:request,info,at:Date.now()};
        }
        const el=page.querySelector('#chat .mes_text > p')||page.querySelector('#chat .mes_text');
        const s=win.getComputedStyle(el||page.body);
        const sheet=page.querySelector('style[data-gaga-type]')?.sheet;
        const name=v=>v.replace(/GagaWebFont\d+/g,()=>byId(activeId)?.name||'全局字体').replace(/GagaAux\d+/g,a=>byId([...extraFonts.values()].find(f=>f.name===a)?.id)?.name||'混排字体');
        const has=alias&&s.fontFamily.split(',').some(v=>v.trim().replace(/["']/g,'')===alias);
        const report=[
          ['运行环境',isTT?'TT 酒馆':'常规酒馆'],
          ['全局选择',entry?.name||'酒馆原字体'],
          ['正文首选',el?name(s.fontFamily.split(',')[0].slice(0,60)):'等待正文'],
          ['应用状态',!el?'尚无正文':loading?'切换中':!id?'跟随酒馆':!activeId?'尚未载入':has?'已在字体列表中':'可能被页面样式覆盖'],
          ['字号 / 字重',s.fontSize+' / '+s.fontWeight],['行高',s.lineHeight],['文字颜色',s.color],
          ['样式表',sheet&&!sheet.disabled?'已挂载':'未挂载或未启用'],
          ['字体分片',usedFaces.filter(f=>f.status==='loaded').length+' 已载入 · '+usedFaces.filter(f=>f.status==='error').length+' 失败'],
          ['本机缓存',healthCache.info],['来源检查',id&&sourceResult?.id===id?sourceResult.text:'未检查']
        ];
        if(storageWarning)report.push(['设置存储','存储受限']);
        return report;
      }finally{if(manual&&inspection===job)inspection=null;}
    }
    async function select(id) {
      choice=id;
      pendingFamilies=null;
      const token=begin('正在加载字体…');
      try {
        if (!id) {
          commit(state.entries,''); release(); paint(); typography.commit();finish(token,'已恢复酒馆原字体'); return;
        }
        const entry=byId(id);
        if (entry.kind==='file') {
          const data=await fileStore('get',id);
          if (token!==request) return;
          if (!data) throw Error('本地字体文件已被清理，请重新选择文件。');
          await use(entry,[{src:data,desc:{}}],token,false);
          return;
        }
        for(const refresh of [false,true]){
          const groups=await readFontSource(entry.url,controller.signal,refresh);
          if(token!==request)return;
          const specs=groups.get(entry.family) || (entry.kind==='builtin' && groups.size===1 ? groups.values().next().value : null);
          if(!specs)throw Error('来源中的字体名称已变化，请重新导入。');
          try{return await use(entry,specs,token,false);}
          catch(e){
            if(token!==request)return;
            // A stale cached stylesheet may still point at retired font files.
            if(refresh||entry.kind!=='builtin'||![404,410].includes(e.status))throw e;
          }
        }
      } catch(e) {
        if(token!==request)return;
        choice=activeId;
        const name=byId(id)?.name;
        finish(token,(name?'「'+name+'」':'')+failure(e)+(activeId?' 已保留当前字体。':''));
      }
    }
    let batchJob=null;
    const batchFile=()=>pickedFiles.length>1 || /\.zip$/i.test(pickedFiles[0]?.name||'');
    function linkInputs(){
      const text=field('url').value.trim().replace(/\\\r?\n/g,'\n').replace(/\\([:/])/g,'$1');
      const imports=text.match(/@import\s+(?:url\(\s*(?:"[^"]+"|'[^']+'|[^)\s]+)\s*\)|"[^"]+"|'[^']+')/gi)||[];
      const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      if(lines.length>1 && lines.every(s=>/^(?:https?:\/\/|@import\s)/i.test(s)))return lines;
      if(imports.length>1)return imports;
      if(!imports.length && lines.length>1 && lines.some(s=>/^https?:\/\//i.test(s)))return lines;
      return [text];
    }
    function updateImport(){
      const files=pickedFiles.length, batch=batchFile()||(!files && linkInputs().length>1);
      field('apply').textContent=batch?'批量导入字体库':'导入并应用';
      field('name-row').hidden=batch;
      field('clear').hidden=!files;
      field('cancel').hidden=!batchJob;
      field('apply').disabled=field('pick').disabled=field('clear').disabled=field('url').disabled=loading||!!batchJob;
      field('name').disabled=loading||!!batchJob;
      field('picked').textContent=files ? (files===1?pickedFiles[0].name:'已选 '+files+' 个文件，含 '+pickedFiles.filter(f=>/\.zip$/i.test(f.name)).length+' 个 ZIP') : '';
      field('tip').textContent=batch?'存入「我的字体」，不切换当前字体。同名自动编号。':'支持多选 TTF、OTF、WOFF、WOFF2 和 ZIP。';
    }
    function resetReport(){
      field('report').hidden=true;
      field('results').replaceChildren();
      field('progress').textContent='';
    }
    function clearPicked(){
      pickedFiles=[];field('file').value='';
      updateImport();
    }
    function fileEntry(family,name,key){
      const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
      return {id,url:'',family,name,kind:'file',fileKey:key};
    }
    async function existingFile(data,key,checksum,signal){
      for(const e of state.entries){
        if(signal.aborted)break;
        if(e.kind!=='file'||(e.fileKey && e.fileKey!==key))continue;
        const prev=await fileStore('get',e.id);
        if(!prev)continue;
        if(!e.fileKey)e.fileKey=prev.byteLength+':'+checksum(prev);
        if(e.fileKey!==key)continue;
        const a=new Uint8Array(prev),b=new Uint8Array(data);
        let i=0;
        while(i<a.length && a[i]===b[i])i++;
        if(i===a.length && a.length===b.length)return e;
      }
    }
    function uniqueName(base){
      const names=new Set([...builtins,...state.entries].map(e=>e.name.toLowerCase()));
      let name=base;
      for(let n=2;names.has(name.toLowerCase());n++)name=base+' ('+n+')';
      return name;
    }
    async function batchImport(files,links){
      const job=batchJob=new win.AbortController(),signal=job.signal;
      const progress=field('progress'),results=field('results');
      resetReport();render();
      const counts=[0,0,0],labels=['已导入','已跳过','失败'];
      const report=(kind,text)=>{
        counts[kind]++;
        const line=page.createElement('div');
        line.textContent=labels[kind]+' · '+text;
        results.append(line);
        field('report').hidden=false;
      };
      const errorText=e=>e.name==='QuotaExceededError'?'本机存储空间不足':e.message||'读取失败';
      const sources=files.length?files:links;
      const queue=[];
      const limit=512*1024*1024;
      let bytes=0;
      function enqueue(item){
        if(queue.length>=300)throw Error('每批最多 300 项，请将剩余字体分批导入');
        queue.push(item);
      }
      try {
        progress.textContent='正在整理导入列表…';
        const zip=files.length?await import('./font-zip.js'):null;
        for(const source of sources){
          if(signal.aborted)break;
          try {
            if(!files.length)enqueue({name:source,url:inputUrl(source)});
            else if(/\.zip$/i.test(source.name)){
              for(const item of await zip.readZip(source))enqueue(item);
            }else if(/\.(woff2?|ttf|otf)$/i.test(source.name)){
              enqueue({name:source.name,size:source.size,read:()=>source.arrayBuffer()});
            }else throw Error('不支持的文件类型');
          }catch(e){
            report(2,(source.name||source)+' · '+errorText(e));
            if(queue.length>=300)break;
          }
        }
        for(const [index,item] of queue.entries()){
          if(signal.aborted)break;
          progress.textContent='导入中 '+(index+1)+' / '+queue.length+' · '+item.name;
          await new Promise(resolve=>win.setTimeout(resolve,0));
          if(signal.aborted)break;
          try {
            if(item.url){
              const url=item.url;
              const network=new win.AbortController();
              let timer,stop;
              try{
                const deadline=new Promise((_,reject)=>{
                  stop=()=>{reject(Error('已停止'));network.abort();};
                  signal.addEventListener('abort',stop,{once:true});
                  timer=win.setTimeout(()=>{reject(Error('链接读取超时'));network.abort();},30000);
                });
                const groups=await Promise.race([readFontSource(url,network.signal),deadline]);
                for(const [family,specs] of groups){
                  if(signal.aborted)break;
                  const match=[...state.entries,...builtins].find(e=>e.url===url && (e.family===family || (e.kind==='builtin' && groups.size===1)));
                  if(match){report(1,match.name+' · 链接已存在');continue;}
                  const spec=specs.find(s=>s.desc.style==='normal')||specs[0];
                  try{
                    await Promise.race([new win.FontFace('PuppyTypeProbe',spec.src,spec.desc).load(),deadline]);
                    if(signal.aborted)break;
                    const entry={id:'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,10),url,family,name:uniqueName(family)};
                    commit([...state.entries,entry],state.active);
                    report(0,entry.name);
                  }catch(e){
                    if(network.signal.aborted)throw e;
                    report(2,family+' · '+failure(e));
                  }
                }
              }finally{
                win.clearTimeout(timer);
                signal.removeEventListener('abort',stop);
              }
              continue;
            }
            if(!item.size||item.size>zip.maxFontBytes)throw Error('空文件或单款超过 64 MB');
            if(bytes+item.size>limit)throw Error('本批解压总量超过 512 MB，请分批导入');
            bytes+=item.size;
            const data=await item.read(signal);
            if(signal.aborted)break;
            const key=data.byteLength+':'+(item.crc??zip.checksum(data));
            const existing=await existingFile(data,key,zip.checksum,signal);
            if(signal.aborted)break;
            if(existing){report(1,item.name+' · 与「'+existing.name+'」相同');continue;}
            try{await new win.FontFace('PuppyTypeProbe',data).load();}
            catch{throw Error('字体损坏或浏览器不支持');}
            if(signal.aborted)break;
            const family=item.name.replace(/\.[^.]+$/,'').trim()||'本地字体';
            const entry=fileEntry(family,uniqueName(family),key);
            await fileStore('put',entry.id,data);
            try{
              if(signal.aborted){await fileStore('delete',entry.id);break;}
              commit([...state.entries,entry],state.active);
            }catch(e){await fileStore('delete',entry.id);throw e;}
            report(0,entry.name);
          }catch(e){
            if(!signal.aborted)report(2,item.name+' · '+errorText(e));
          }
        }
      }catch(e){report(2,errorText(e));}
      finally{
        batchJob=null;
        if(ui){
          if(!signal.aborted && !counts[2]){
            clearPicked();field('url').value='';field('name').value='';
          }
          const summary=(signal.aborted?'已停止 · ':'')+'新增 '+counts[0]+' 款，跳过 '+counts[1]+' 款，失败 '+counts[2]+' 项';
          status=progress.textContent=summary;
          render();
        }
      }
    }


    async function importUrl() {
      if(loading||batchJob)return;
      resetReport();
      const links=pickedFiles.length?[]:linkInputs();
      if(batchFile() || links.length>1)return batchImport(pickedFiles,links);
      const token=begin('正在解析字体链接…');
      try {
        if (pickedFiles.length) {
          const file=pickedFiles[0];
          if (!/\.(woff2?|ttf|otf)$/i.test(file.name)) throw Error('请选择支持的字体文件或 ZIP 压缩包。');
          status=field('progress').textContent='正在读取「'+file.name+'」…'; render();
          const data=await file.arrayBuffer();
          if(token!==request)return;
          const {checksum}=await import('./font-zip.js');
          const key=data.byteLength+':'+checksum(data);
          const existing=await existingFile(data,key,checksum,controller.signal);
          if(token!==request)return;
          if(existing){
            clearPicked();field('name').value='';
            await select(existing.id);
            if(ui && activeId===existing.id)field('progress').textContent='字体已存在，已应用「'+existing.name+'」';
            return;
          }
          const family=file.name.replace(/\.[^.]+$/,'').trim()||'本地字体';
          const name=uniqueName(field('name').value.trim() || family);
          await use(fileEntry(family,name,key),[{src:data,desc:{}}],token,true,data);
          if(token===request) {clearPicked();field('name').value='';}
          return;
        }
        const url=inputUrl(field('url').value);
        const groups=await readFontSource(url,controller.signal);
        if(token!==request) return;
        if(groups.size>1 && pendingFamilies?.url!==url) {
          pendingFamilies={url,groups};
          field('family').replaceChildren(...Array.from(groups.keys(),n=>option(n,n)));
          finish(token,'这个链接包含多个字体，请选择后导入。'); return;
        }
        const family=groups.size===1 ? groups.keys().next().value : field('family').value;
        const existing=state.entries.find(e=>e.url===url && e.family===family);
        const name=field('name').value.trim() || existing?.name || family;
        const entry={id:existing?.id || ('f'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)), url,family,name};
        await use(entry,groups.get(family),token,true);
        if(token===request) {field('url').value='';field('name').value='';}
      } catch(e) {finish(token,failure(e));}
      finally{if(ui && token===request)field('progress').textContent=status;}
    }
    const field = name=>ui.getElementById('gaga-font-'+name);
    function option(value,label) {
      const node=page.createElement('option');
      node.value=value; node.textContent=label; return node;
    }
    let shownEntries, shownPicker;
    function render() {
      if (!ui) return;
      const picker=field('list');
      function group(title,entries) {
        const el=page.createElement('optgroup'); el.label=title;
        el.append(...entries.map(e=>option(e.id,e.name)));
        return el;
      }
      if (picker!==shownPicker || state.entries!==shownEntries) {
        picker.replaceChildren(option('','酒馆原字体'),...listGroups(group));
        field('quote-face').replaceChildren(option('','跟随正文'),...listGroups(group));
        refreshChoices(group);
        shownPicker=picker; shownEntries=state.entries;
        library?.changed();
        if(panelUI)panelUI.rules();
      }
      field('weight').value=state.weight;
      picker.value=choice;
      drawStar();
      field('quote-face').value=quoteRequest?nextQuote:quoteId;
      panelUI?.drawMix();
      field('quote-feedback').textContent=quoteStatus;
      field('preview-name').textContent=byId(activeId)?.name || '酒馆原字体';
      field('manage').hidden=!state.entries.some(e=>e.id===choice);
      field('status').textContent=status || '当前使用酒馆原字体';
      const editable=state.entries.some(e=>e.id===choice);
      field('rename').disabled=loading || !!batchJob || !editable;
      field('remove').disabled=loading || !!batchJob || !editable;
      field('family-row').hidden=!pendingFamilies;
      updateImport();
    }
    function attach(root) {
      ui=root;
      attachDecor();attachQuote();attachInks();attachReading();
      field('weight').replaceChildren(...weights.map(([value,label])=>option(value,label)));
      field('weight').addEventListener('change',()=>{
        try {
          commit(state.entries,state.active,field('weight').value);
          typography.setWeight(state.weight);
        } catch(e) { status=failure(e); }
        render();
      });
      const warm=field('warm');
      warm.replaceChildren(option('','关闭'),...builtins.map(e=>option(e.id,e.name)));
      warm.value=warmId;
      warm.addEventListener('change',()=>{
        warmId=warm.value;
        try { prefs.setItem(storeKey+'-warm',warmId); } catch (_) {}
        scheduleWarm();
      });
      typography.attach(root); paint(); render();attachStudio();
      extraPanel();
      field('list').addEventListener('change',()=>select(field('list').value));
      field('apply').addEventListener('click',importUrl);
      field('pick').addEventListener('click',()=>field('file').click());
      field('file').addEventListener('change',()=>{
        const files=Array.from(field('file').files);
        if (!files.length || batchJob) return;
        pickedFiles=files;field('file').value='';pendingFamilies=null;field('url').value='';
        resetReport();render();
      });
      field('clear').addEventListener('click',()=>{clearPicked();resetReport();});
      field('cancel').addEventListener('click',()=>{batchJob?.abort();field('progress').textContent='正在停止…';});
      field('url').addEventListener('input',()=>{
        if(batchJob)return;
        if(pickedFiles.length)clearPicked();
        resetReport();
        if(pendingFamilies){pendingFamilies=null;render();}else updateImport();
      });
      field('rename').addEventListener('click',()=>{
        const entry=byId(field('list').value);
        if(!entry) return;
        const name=win.prompt('给这款字体起个名字',entry.name)?.trim();
        if(!name) return;
        try {commit(state.entries.map(e=>e.id===entry.id ? {...e,name} : e),state.active);status='已改名为「'+name+'」';}
        catch(e){status=failure(e);}
        render();
      });
      field('remove').addEventListener('click',async ()=>{
        const entry=byId(field('list').value);
        if(!entry || !win.confirm('从字体库移除「'+entry.name+'」？')) return;
        try {
          const warning=await removeFonts([entry.id]);
          status=warning||'已移除「'+entry.name+'」';
        }
        catch(e){status=failure(e);}
        render();
      });
    }
    typography.setWeight(state.weight);
    displayDecor();
    typography.setQuoteSize(quoteSize);
    applyInks();
    applyReading();syncWatch();
    if(quoteId)void chooseQuote(quoteId);
    if(!state.active)scheduleWarm();
    else if(isTT)void restoreFont(state.active,true);
    else void select(state.active);
    studioStart();
    return {attach,studioOpen,flushSizes,checkRole,locked:()=>restoring,dispose(){
      flushSizes();
      words.stop();library?.close();backupJob.abort();win.clearTimeout(infoTimer);win.cancelAnimationFrame(optionsFrame);
      batchJob?.abort();
      studioStop();
      stopPalette();redrawInk=null;redrawGradient=null;win.cancelAnimationFrame(readingFrame);typography.setReading(null);
      win.cancelAnimationFrame(inkFrame);typography.setInks({});
      ++quoteEpoch;quoteRequest?.abort();win.cancelAnimationFrame(quoteFrame);
      releaseQuote(quoteAsset);quoteAsset=null;showQuoteFace();typography.setQuoteSize(100);
      win.cancelAnimationFrame(frame);
      typography.setDecor(null);
      request++; stopWarm(); controller?.abort(); clearStage(); release(); paint(); typography.setWeight(''); ui=null; cache.clear();
    }};
  }

  // Apply the same typography to document trees, open components and accessible frames.
  function createTypography(page) {
    const roots = new Map();
    let family = '', faces = [], weight = '';
    const icons = ':is(.fa,.fas,.far,.fal,.fab,.fad,.fat,.fass,[class^="fa-"],[class*=" fa-"],[class*="material-icons"],[class*="material-symbols"],[class*="material-symbol"],.bi,.glyphicon,.iconfont,svg,svg *,math,math *)';
    const text = ':not(' + icons + ')';
    const originalText=page.querySelector('#chat .mes_text p,#chat .mes_text') || page.body;
    const hostFamily=originalText && page.defaultView.getComputedStyle(originalText).fontFamily;
    const fallback=[hostFamily, '"PingFang SC"', '"Microsoft YaHei"', '"Noto Sans CJK SC"', 'system-ui', 'sans-serif'].filter(Boolean).join(', ');
    let decoration=null,quoteName='',quoteScale=100,globalFaces=[],quoteFaces=[];
    const hasQuoteType=()=>!!quoteName || quoteScale!==100;
    let previewPalette=null,inkColors={};
    const hasInks=()=>Object.keys(inkColors).length>0;
    const outsideCards=':not(:where('+cards+','+cards+' *))';
    function without(root,key){
      const s=runtimePrefs.blocked?.[key];
      if(!s||root===shadow)return '';
      if(root!==page&&embeddedInMessage(root)){
        const host=root.host||root.defaultView?.frameElement;
        if(host?.closest(s))return ':not(*)';
      }
      return ':not(:where(#chat '+s+',#chat '+s+' *))';
    }
    const colorFilter=root=>(runtimePrefs.keepCardColors&&root!==shadow?outsideCards:'')+without(root,'color');
    function inkRules(root){
      if(!hasInks())return '';
      const sample=root===shadow;
      const message=':is(.mes_text,.mes_reasoning,.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"])';
      const reasoning=':is(.mes_reasoning,.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"])';
      const quote=':is(q,blockquote,.quote)';
      const em=':is(em,i,.italic,.italics,[style*="font-style: italic" i],[style*="font-style:italic" i],[style*="font-style:oblique" i],[style*="font-style: oblique" i])';
      const bold=':is(strong,b)';
      const rank=':not(#gaga-ink1#gaga-ink2#gaga-ink3#gaga-ink4)';
      const controls='#send_form,#extensionsMenu,#options,#optionsPopout,#top-settings-holder,#right-nav-panel,#left-nav-panel,.drawer-content,.popup,.mes_buttons,.extraMesButtons,.ch_name,.name_text,.timestamp,.mesIDDisplay,body>dialog';
      const targets=sample?{ui:'.proof-top',body:'.sample-body',quote:'.sample-quote',italic:'.sample-italic',bold:'.sample-bold'}:
        {ui:controls,body:'.mes_text',quote:message+' '+quote,italic:message+' '+em+','+reasoning,bold:message+' '+bold};
      const nested=sample?':is(.sample-quote,.sample-italic,.sample-bold)':':is(q,blockquote,.quote,em,i,.italic,.italics,b,strong,[style*="font-style" i])';
      let result='';
      for(const key of ['ui','body','quote','italic','bold']){
        if(!inkColors[key])continue;
        const anchor=':where('+targets[key]+')';
        const shell=key==='ui'&&!sample?':not(:where('+message+','+message+' *))':'';
        const skip=key==='body'?':not(:where('+nested+','+nested+' *))':'';
        const filter=key==='ui'?'':colorFilter(root);
        const selectors=anchor+rank+shell+text+filter+','+anchor+' '+rank+text+shell+skip+filter;
        result+=selectors+'{color:'+inkColors[key]+' !important;-webkit-text-fill-color:currentColor !important}';
      }
      return result;
}
    let readingPrefs=null;
    const hasReading=()=>readingPrefs && (readingPrefs.gradient||readingPrefs.lineOn||readingPrefs.paraOn||readingPrefs.bodySizeOn||readingPrefs.uiSizeOn);
function sizeRules(root){
      const r=readingPrefs;
      if(!r)return '';
      const rank=':not(#gaga-size1#gaga-size2#gaga-size3#gaga-size4)'+without(root,'size');
      const messages=messageBox;
      let result='';
      if(r.uiSizeOn){
        const controls='#send_form,#extensionsMenu,#options,#optionsPopout,#top-settings-holder,#right-nav-panel,#left-nav-panel,.drawer-content,.popup,.mes_buttons,.extraMesButtons,.ch_name,.name_text,.timestamp,.mesIDDisplay,body>dialog';
        const scope=root.host?'*':':where('+controls+','+controls.split(',').map(s=>s+' *').join(',')+')';
        const excluded=root===shadow?'.proof,.proof *,.example,.example *':messages+','+messages+' *';
        result+=scope+rank+text+':not(:where('+excluded+')){font-size:'+r.uiSize+'px !important}';
        if(root===shadow)result+='h1'+rank+'{font-size:'+Math.round(r.uiSize*1.4)+'px !important}';
      }
      if(r.bodySizeOn){
        const scope=root===shadow?':is(.reading-sample,.example)':messages;
        const special=':is(q,blockquote,.quote,pre,code,h1,h2,h3,h4,h5,h6,small,sup,sub)';
        const skip=':not(:where('+special+','+special+' *))';
        result+=':where('+scope+')'+rank+'{font-size:'+r.bodySize+'px !important}';
        result+=':where('+scope+' :is(p,span,div,em,i,b,strong,li,td))'+rank+text+skip+'{font-size:'+r.bodySize+'px !important}';
      }
      return result;
}
    function readingRules(root){
    const r=readingPrefs;
    if(!r)return '';
    const scope=root===shadow?'.reading-sample':':is(.mes_text,.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"])';
    const tag=':not(#gaga-l1#gaga-l2#gaga-l3#gaga-l4)'+without(root,'line');
    let rules='';
    if(r.lineOn)rules+=':where('+scope+','+scope+' p)'+tag+'{line-height:'+r.line+' !important}';
    if(r.paraOn){
      rules+=':where('+scope+' p:has(+p))'+tag+'{margin-block-end:0 !important}';
      rules+=':where('+scope+' p+p)'+tag+'{margin-block-start:'+r.para+'em !important}';
    }
    return rules;
}
    const studioColors=()=>extra;
    // Shadows and strokes paint over the background clipped to the glyphs.
    const gradientFill='-webkit-text-fill-color:transparent !important;text-shadow:none !important;-webkit-text-stroke-width:0 !important;';
    // Older WebViews may match neither value of forced-colors. Only suppress
    // the gradient when forced colors are explicitly active.
    const gradientMedia='@supports ((background-clip:text) or (-webkit-background-clip:text)){@media screen{@media not all and (forced-colors:active){';
    function gradientRules(selector,layers,tint,root){
    const r=readingPrefs;
    if(!r?.gradient)return '';
    const image=r.image||'linear-gradient('+r.angle+'deg,'+r.from+','+r.to+')';
    const paint=image+' left top / 100% 100% no-repeat';
    const extra=':not(#gaga-gradient1#gaga-gradient2)';
    const skipRole=(extraSettings)=>{
      if(!extraSettings)return '';
      const selectors=[];
      if(extraSettings.userQOn)selectors.push('.mes[is_user="true" i] *');
      if(extraSettings.charQOn)selectors.push('.mes[is_user="false" i] *');
      return selectors.length?':not(:where('+selectors.join(',')+'))':'';
    };
    const target=selector+extra+skipRole(studioColors());
    const exclude=':not(:is(a,a *,pre,pre *,code,code *,button,button *,svg,svg *))';
    const clips=['text',...layers.map(()=>'padding-box'),'padding-box'].join(',');
    // The last layer carries the optional quote tint behind the lettering.
    const background=tint===null
      ? 'background-image:'+image+',none !important;background-size:100% 100%,auto !important;background-position:left top !important;'
      : 'background:'+ [paint,...layers,tint].join(',')+' !important;';
    return gradientMedia
      +target+'{'+background+'-webkit-background-clip:'+clips+' !important;background-clip:'+clips+' !important}'
      +target+','+target+' '+text+exclude+colorFilter(root)+'{'+gradientFill+'}'
      +target+' :is(a,a *,pre,pre *,code,code *,button,button *,'+icons+'){-webkit-text-fill-color:currentColor !important}'
      +'}}}';
}
    // Language faces are constrained by unicode-range. A dedicated section
    // keeps its own Chinese glyphs while Latin, Hangul and digits opt in first.
    function fontStack(region='',key=''){
      const {en,ko,num,zh}=mixNames;
      const mixed=!['partUI','partInput','partName','partMeta','partStatus'].includes(key);
      const names=mixed?[en,ko,num,region,zh,family]:[region,family];
      return names.filter(Boolean).map(name=>'"'+name+'"').concat(fallback).join(',');
    }
    function quoteRules(root){
  const d=decoration;
  if(!d?.enabled && !hasQuoteType() && !readingPrefs?.gradient)return '';
  const chat=':is(.mes_text,.mes_reasoning,.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"]) :is(q,blockquote,.quote)';
  const base=':where('+(root===shadow?'.sample-quote':chat)+'):not(#gaga-d1#gaga-d2#gaga-d3#gaga-d4)';
  const selector=base+colorFilter(root);
  let typeRules='';
  if(quoteName){
    const stack=fontStack(quoteName);
    const face=base+(runtimePrefs.keepCardColors&&root!==shadow?outsideCards:'')+without(root,'font');
    typeRules+=face+text+','+face+' '+text+without(root,'font')+'{font-family:'+stack+' !important}';
  }
  if(quoteScale!==100){
    const outer=base+(runtimePrefs.keepCardColors&&root!==shadow?outsideCards:'')+without(root,'size')+':not(:where(q,blockquote,.quote) :where(q,blockquote,.quote))';
    typeRules+=outer+'{font-size:'+quoteScale+'% !important}';
  }
  if(!d?.enabled)return typeRules+gradientRules(selector,[],null,root);
  return typeRules+decorate(d,selector,null,root);
}
function decorate(d,selector,rule=null,root){
  let typeRules='';
  const rgba=(hex,percent)=>'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+(percent/100)+')';
  const ink=rgba(d.line,d.alpha), tint=rgba(d.fill,d.tint), t=d.thickness+'px';
  const flat='linear-gradient('+ink+','+ink+')';
  const layers=[];
  const props={'background-color':tint,'background-image':'none','text-decoration-line':'none','border':'0','box-shadow':'none','box-decoration-break':'clone','-webkit-box-decoration-break':'clone'};
  const strip=(image,height,position='left bottom')=>layers.push(image+' '+position+' / 100% '+height+' no-repeat');
  // Border-image outset paints beyond the box without changing its layout dimensions.
  function edgeLine(image,height,both=false){
    const top=both?height:0;
    props['border-image-source']=image;
    props['border-image-slice']=top+' 0 '+height+' 0';
    props['border-image-width']=top+'px 0 '+height+'px 0';
    props['border-image-outset']=(both?d.gap:0)+'px 0 '+d.gap+'px 0';
  }
  function corners(positions){
    for(const pos of positions){
      layers.push(flat+' '+pos+' / .48em '+t+' no-repeat');
      layers.push(flat+' '+pos+' / '+t+' .38em no-repeat');
    }
    props['padding-inline']='.18em';
  }
  switch(d.style){
    default:fineDecor(d,props,ink,rgba,edgeLine,strip);break;
    case 'none':break;
    case 'solid':case 'dashed':case 'dotted':case 'wavy':case 'double':
      Object.assign(props,{'text-decoration-line':'underline','text-decoration-style':d.style,'text-decoration-color':ink,'text-decoration-thickness':t,'text-underline-offset':d.gap?'calc(.18em + '+d.gap+'px)':'.18em','text-decoration-skip-ink':'auto'});
      break;
    case 'dashlong':
      edgeLine('repeating-linear-gradient(90deg,'+ink+' 0 .62em,transparent .62em 1em)',d.thickness);break;
    case 'morse':
      edgeLine('repeating-linear-gradient(90deg,'+ink+' 0 .42em,transparent .42em .64em,'+ink+' .64em .75em,transparent .75em 1em)',d.thickness);break;
    case 'fade':
      edgeLine('linear-gradient(90deg,transparent,'+ink+' 24% 76%,transparent)',d.thickness);break;
    case 'stitch':
      edgeLine('repeating-linear-gradient(125deg,transparent 0 3px,'+ink+' 3px 4.5px,transparent 4.5px 7px)',d.thickness+2);break;
    case 'marker':
      strip('linear-gradient('+rgba(d.line,d.alpha*.55)+','+rgba(d.line,d.alpha*.55)+')','calc(.22em + '+t+')');break;
    case 'wash':
      strip('linear-gradient(0deg,'+ink+',transparent 95%)','calc(.45em + '+t+')');break;
    case 'rails':
      edgeLine(flat,d.thickness,true);break;
    case 'margin':
      props['border-inline-start']=t+' solid '+ink;
      props['padding-inline-start']='.36em';break;
    case 'frame':
      props['box-shadow']='inset 0 0 0 '+t+' '+ink;
      props['border-radius']='.28em';props['padding-inline']='.22em';break;
    case 'diagonal':corners(['left top','right bottom']);break;
    case 'corners':corners(['left top','left bottom','right top','right bottom']);break;
  }
  const mode=spacingMode(d.style);
  let vertical=0;
  if(mode==='frame'){
    if(d.padX)props['padding-inline']='calc('+props['padding-inline']+' + '+d.padX+'px)';
    if(d.padY){props['padding-block']=d.padY+'px';vertical=d.padY;}
  }else if(d.gap){
    if(mode==='side')props['padding-inline-start']='calc(.36em + '+d.gap+'px)';
    if(mode==='wash')props['padding-bottom']=d.gap+'px';
    if(mode==='wash')vertical=d.gap;
  }
  if(vertical&&!rule&&mode==='frame'){
    typeRules+=selector+':not(blockquote){line-height:calc(1lh + '+(vertical*2)+'px) !important}';
  }
  if(layers.length){
    delete props['background-color'];delete props['background-image'];
    props.background=layers.join(',')+', '+tint;
  }
  if(rule?.mode==='gradient'){
    delete props['background-color'];delete props['background-image'];
    props.background=['linear-gradient(90deg,'+rule.from+','+rule.to+')',...layers,tint].join(',');
    props['background-clip']=props['-webkit-background-clip']=['text',...layers.map(()=>'padding-box'),'padding-box'].join(',');
  }
  return typeRules+selector+'{'+Object.entries(props).map(([key,val])=>key+':'+val+' !important').join(';')+'}'+(rule?'':gradientRules(selector,layers,tint,root));
}
    let extra=null,mixNames={},demoNames={},extraFaces=[];
    function extraCss(root,embedded){
      if(!extra)return '';
      const x=extra,preview=root===shadow;
      const filter=colorFilter(root);
      const rank=':not(#gx1#gx2#gx3#gx4#gx5#gx6#gx7)';
      const messages=preview?'.reading-sample':':is(.mes_text,.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"])';
      const rootText=':where('+messages+')'+rank;
      const para=':where('+messages+' p)'+rank;
      const bold=':where('+messages+' :is(b,strong),'+messages+' .sample-bold)'+rank;
      const ital=':where('+messages+' :is(em,i,.italics,.italic))'+rank+text;
      const protect=':not(:where(code,code *,pre,pre *,a,a *,button,button *,svg,svg *))';
      let result='';
      const color=(hex,pct)=>hex+Math.round(2.55*pct).toString(16).padStart(2,'0');
      const add=(selector,body)=>{if(body)result+=selector+'{'+body+'}'};
      const fill='-webkit-text-fill-color:currentColor !important;';
      const gradient=(key,sel)=>{
        if(!x[key+'Grad'])return;
        sel+=filter;
        const image=x[key+'Image']||'linear-gradient('+x[key+'Angle']+'deg,'+x[key+'From']+','+x[key+'To']+')';
        result+=gradientMedia;
        add(sel,'background-image:'+image+' !important;-webkit-background-clip:text !important;background-clip:text !important;'+gradientFill);
        add(sel+' :where(span):not(:where(q *,blockquote *,.quote *,em *,strong *,b *,i *))'+text+protect+filter,gradientFill);
        result+='}}}';
      };
      if(x.tracking)add(rootText+','+para,'letter-spacing:'+x.tracking+'px !important');
      if(x.splitInset)add(rootText,'padding-left:'+x.insetLeft+'px !important;padding-right:'+x.insetRight+'px !important;box-sizing:border-box');
      else if(x.inset)add(rootText,'padding-inline:'+x.inset+'px !important;box-sizing:border-box');
      if(x.indent)add(para+':not(:where(blockquote *,li *,pre *))','text-indent:2em !important');
      if(x.strict)add(rootText+','+para,'line-break:strict !important;word-break:normal !important;overflow-wrap:break-word !important');
      if(x.shade)add(rootText+filter+','+para+filter,'text-shadow:0 '+x.offset+'px '+x.blur+'px '+color(x.shadeColor,x.shadeAlpha)+' !important');
      if(x.stroke)add(rootText+filter+','+para+filter,'-webkit-text-stroke:'+x.strokeWidth+'px '+color(x.strokeColor,x.strokeAlpha)+' !important');
      if(x.marks!=='default'){
        const pair={corner:'「」',double:'『』',curl:'“”',vertical:'﹁﹂',book:'〈〉'}[x.marks];
        const q=preview?'.sample-quote'+rank:messages+' q'+rank+without(root,'line');
        add(q,'quotes:"'+pair[0]+'" "'+pair[1]+'" !important');
        add(q+'::before','content:open-quote !important');
        add(q+'::after','content:close-quote !important');
      }
      if(x.emphasis!=='none'){
        const c=color(x.markColor,x.markAlpha);
        if(x.emphasis==='line')add(bold,'text-decoration:underline solid '+c+' 1px !important;text-underline-offset:.17em');
        else if(x.emphasis==='wash')add(bold,'box-shadow:inset 0 -.37em '+c+' !important');
        else{
          const style={dot:'filled dot',circle:'open circle',star:'"✦"'}[x.emphasis];
          add(bold,'text-emphasis:'+style+' '+c+' !important;text-emphasis-position:under right !important;-webkit-text-emphasis:'+style+' '+c+' !important;-webkit-text-emphasis-position:under !important');
        }
      }
      if(x.bodyGrad){
        gradient('body',rootText+':not(:has(p))');
        gradient('body',para+':not(:where(blockquote *,.quote *,q *))');
        for(const sub of ['q','blockquote','.quote','em','b','strong','i','a','code','pre','button']){
          if(['q','blockquote','.quote'].includes(sub)&&readingPrefs?.gradient)continue;
          add(rootText+' :where('+sub+')'+filter,fill);
        }
      }
      gradient('italic',ital);
      gradient('bold',bold);
      if(!preview){
        for(const who of ['user','char']){
          const message='.mes[is_user="'+(who==='user'?'true':'false')+'" i] .mes_text';
          if(x[who+'On']){
            const skip=':not(:where(q,q *,blockquote,blockquote *,.quote,.quote *,b,b *,strong,strong *,em,em *,i,i *))';
            const target=message+rank+filter;
            add(target+','+target+' :where(p,span,li,div)'+skip+text+filter,'color:'+x[who+'Ink']+' !important;'+fill);
            if(x.bodyGrad)add(target+','+target+' p'+skip+filter,'background-image:none !important');
          }
          if(x[who+'QOn']){
            const q=message+' :is(q,blockquote,.quote)'+rank+filter;
            add(q+','+q+' '+text+filter,'color:'+x[who+'QInk']+' !important;'+fill);
          }
        }
      }
      if(Object.keys(mixNames).length&&!embedded){
        const stack=fontStack();
        const selector=preview?'.reading-sample':messages;
        const skip=quoteName?':not(:where(q,q *,blockquote,blockquote *,.quote,.quote *))':'';
        const descendants=runtimePrefs.regexFirst&&!preview?'':','+selector+' '+rank+text+skip+protect+without(root,'font');
        add(selector+rank+without(root,'font')+descendants,'font-family:'+stack+' !important');
      }
      if(preview){
        for(const [key,name] of Object.entries(demoNames))
          add('#gx-demo-'+key+rank,'font-family:"'+name+'",'+fallback+' !important');
      }
      return result;
    }
    let runtimePrefs={rules:[]};
    function wordStyle(root){
  if(root.host)return '';
  const rank=':not(#pt1#pt2#pt3#pt4#pt5#pt6#pt7#pt8#pt9#pt10)'+(runtimePrefs.keepCardColors?outsideCards:'');
  let css=runtimePrefs.dim?'#chat .mes :is(.timestamp,.mesIDDisplay,.tokenCounterDisplay,.mes_timer,.mes_tokens,.mes_time)'+rank+'{opacity:.38!important}':'';
  for(const [i,color] of runtimePrefs.wraps||[]){
    css+='#chat span[data-pt-wrap="'+i+'"]'+rank+without(root,'color')+'{color:'+color+'!important;-webkit-text-fill-color:currentColor!important}';
  }
  runtimePrefs.auto?.forEach((r,i)=>{
    css+=ruleCss('#chat span[data-pt-word="auto-'+i+'"]'+rank,r,root);
  });
  runtimePrefs.rules.forEach((r,i)=>{
    if(!r.enabled||!r.words.trim())return;
    css+=ruleCss('#chat span[data-pt-word="'+i+'"]'+rank,r,root);
  });
  return css;
}
function ruleCss(sel,r,root){
    if(root&&runtimePrefs.tools?.low&&r.mode==='gradient')r={...r,mode:'solid'};
    let css='';
    const d={enabled:true,line:r.line,style:r.style,thickness:1,gap:1,alpha:70,fill:r.fill,tint:r.tint?22:0,padX:0,padY:0};
    const filter=key=>root?without(root,key):'';
    if(r.style!=='none'||r.tint||r.mode==='gradient')css+=decorate(d,sel+filter('color'),r);
    const styles=[];
    if(r.alias)styles.push('font-family:"'+r.alias+'",'+(family?'"'+family+'",':'')+fallback);
    if(r.weight)styles.push('font-weight:'+r.weight);
    if(styles.length)css+=sel+filter('font')+'{'+styles.join('!important;')+'!important}';
    styles.length=0;
    if(r.size!==100)css+=sel+filter('size')+'{font-size:'+r.size+'%!important}';
    if(r.mode!=='keep')styles.push('color:'+r.from,'-webkit-text-fill-color:'+(r.mode==='gradient'?'transparent':'currentColor'));
    if(styles.length)css+=sel+filter('color')+'{'+styles.join('!important;')+'!important}';
    return css;
}
    function embeddedInMessage(root){
      while(root&&root!==page){
        const outer=root.host||root.defaultView?.frameElement;
        if(!outer)return false;
        if(outer.closest(messageBox))return true;
        root=outer.getRootNode();
      }
      return false;
    }
    function readingToolsCss(root){
      const t=runtimePrefs.tools;
      if(root!==page||!t)return '';
      let css='';
      if(t.focus!=='off')css+='#chat .mes_text > p[data-pt-dim]{opacity:'+(1-t.fade/100)+'!important}';
      const blocked=runtimePrefs.blocked?.color;
      if(blocked&&(extra?.bodyGrad||readingPrefs?.gradient))css+='#chat '+blocked+'{-webkit-text-fill-color:currentColor}';
      return css;
    }
    function partRules(root){
      const parts=runtimePrefs.parts;
      if(!parts||!Object.keys(parts).length)return '';
      const preview=root===shadow;
      if(!preview&&root!==page&&embeddedInMessage(root))return '';
      const rank=':not(#pt-f1#pt-f2#pt-f3#pt-f4#pt-f5#pt-f6#pt-f7#pt-f8)';
      const filter=without(root,'font');
      const plain=':not(:where(code,code *,pre,pre *,kbd,kbd *,samp,samp *))';
      const quote=quoteName?':not(:where(q,q *,blockquote,blockquote *,.quote,.quote *,.sample-quote,.sample-quote *))':'';
      const regular=runtimePrefs.regexFirst&&!preview;
      let result='';
      function apply(key,selector,skip='',children=true){
        if(!parts[key])return;
        const target=':where('+selector+')',end=rank+text+filter+plain+skip;
        result+=target+end+(children?','+target+' '+end:'')+'{font-family:'+fontStack(parts[key],key)+' !important}';
      }
      const meta=':is(.timestamp,.mesIDDisplay,.tokenCounterDisplay,.mes_timer,.mes_tokens,.mes_time)';
      const ui=preview?'.sheet':'#top-settings-holder,#top-bar,#send_form,#extensionsMenu,#options,#optionsPopout,#left-nav-panel,#right-nav-panel,#extensions_settings,#extensions_settings2,.drawer-content,.popup,body>dialog,.mes_buttons,.extraMesButtons,.mes .ch_name,.mes .name_text,.mes .mes_name,.mes [data-role="name"],'+meta;
      const uiSkip=preview?':not(:where(.proof,.proof *,.example,.example *,#pt-part-sample,[id^="gx-demo-"]))':
        ':not(:where('+messageBox+','+messageBox+' *))';
      apply('partUI',ui,uiSkip);
      if(preview)apply('partUI','.proof-top');
      else{
        apply('partInput','#send_textarea,#send_form textarea,#send_form [contenteditable="true"]');
        apply('partName','#chat .mes .name_text,#chat .mes .ch_name .name,#chat .mes .mes_name,#chat .mes [data-role="name"]');
        apply('partMeta','#chat .mes '+meta);
      }
      const reason=':is(.mes_reasoning,.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"])';
      const body=preview?'.sample-body':'.mes_text';
      const bodySkip=quote+(preview?'':':not(:where('+reason+','+reason+' *))');
      apply('partBody',body,bodySkip,!regular);
      if(!preview){
        apply('partUser','.mes[is_user="true" i] .mes_text',bodySkip,!regular);
        apply('partChar','.mes[is_user="false" i] .mes_text',bodySkip,!regular);
        apply('partReason',reason,quote,!regular);
      }
      const emphasisSkip=quote+(regular?outsideCards:'');
      apply('partItalic',preview?'.sample-italic':messageBox+' :is(em,i,.italic,.italics,[style*="font-style: italic" i],[style*="font-style:italic" i])',emphasisSkip);
      apply('partBold',preview?'.sample-bold':messageBox+' :is(b,strong)',emphasisSkip);
      if(!preview&&!regular)apply('partStatus',messageBox+' :is([role="status"],[data-status],[data-status-bar],[class*="status" i],[id*="status" i],[class*="状态栏"],[id*="状态栏"])',quote);
      return result;
    }
    function css(root) {
      // Two IDs give these user-selected overrides precedence over themed control styles.
      const scope = root.host ? '' : ':root ';
      const priority = ':not(#gaga-unused-a#gaga-unused-b)';
      // A low-specificity declaration on a child still beats an inherited font.
      // Apply the font at the message boundary and let child components cascade.
      const inherit=runtimePrefs.regexFirst&&root!==shadow;
      const inMessage=(inherit||runtimePrefs.keepCardColors)&&root!==shadow&&embeddedInMessage(root);
      const embedded=inherit&&inMessage;
      const outside=(inherit?':not(:where('+messageBox+' *))':'')+without(root,'font');
      let rules = '';
      if (family&&!embedded) {
        const stack = '"' + family + '", ' + fallback;
        if(!inherit&&!without(root,'font')){
          const vars = ['--mainFontFamily','--font-main','--font-code','--font-number','--font-label']
            .map(key => key + ':' + stack + ' !important').join(';');
          rules += (root.host ? ':host' : ':root') + '{' + vars + '}';
        }
        rules+=scope+priority+text+outside+'{font-family:'+stack+' !important}';
        // Message skins often set font/font-family on the row, paragraph or span.
        const body='#chat .mes :is(.mes_text,.mes_reasoning,.mes_reasoning_content)';
        rules+=body+priority+outside+(inherit?'':','+body+' '+priority+text+outside)
          +'{font-family:'+stack+' !important}';
      }
      if (weight&&!embedded) {
        const bold=Math.min(900,Math.max(600,Number(weight)+200));
        const base=root.host ? ':host' : ':root';
        rules+=base+'{--gaga-type-weight:'+weight+'}';
        rules+=scope+':is(b,strong,h1,h2,h3,h4,h5,h6,th)'+priority+text+'{--gaga-type-weight:'+bold+'}';
        rules+=scope+priority+text+outside+'{font-weight:var(--gaga-type-weight,'+weight+') !important}';
        // Themes may target the initial separately. Keep drop-cap size and color.
        if(root!==shadow)rules+='#chat .mes '+messageBox+' > p'+priority+without(root,'font')+'::first-letter,#chat .mes '+messageBox+priority+without(root,'font')+'::first-letter{font-weight:inherit !important}';
      }
      if(root===shadow && previewPalette)rules+='.proof,.example{background-color:'+previewPalette.bg+' !important}.proof-top{background-color:'+previewPalette.uiBg+';border-radius:4px;padding:2px 5px}';
      rules+=sizeRules(root)+readingRules(root)+readingToolsCss(root);
      if(inMessage&&runtimePrefs.keepCardColors)return rules;
      if(root===page&&runtimePrefs.keepCardColors){
        rules+='#chat [data-pt-contrast="dark"]{color:#15191c!important;-webkit-text-fill-color:currentColor!important}'+
          '#chat [data-pt-contrast="light"]{color:#fffaf2!important;-webkit-text-fill-color:currentColor!important}';
      }
      if(colorFilter(root)&&(extra?.bodyGrad||readingPrefs?.gradient))rules+=cards+'{-webkit-text-fill-color:currentColor}';
      return rules+quoteRules(root)+inkRules(root)+extraCss(root,embedded)+partRules(root)+wordStyle(root);
    }
    function draw(root, item) {
      const owner = root.ownerDocument || root;
      if (!root.host && root !== page && item.faces !== faces) {
        for (const face of item.faces) root.fonts.delete(face);
        for (const face of faces) root.fonts.add(face);
        item.faces = faces;
      }
      const rules = css(root);
      const guarded=isTT&&root===page;
      if (item.style.textContent !== rules || (guarded&&lostRules(item))) item.style.textContent = rules;
      if (item.style.getRootNode()!==root) (root.host ? root : owner.head || owner.documentElement).append(item.style);
      if(item.style.sheet?.disabled)item.style.sheet.disabled=false;
      if(!guarded)return;
      item.expected=rules;
      item.ruleCount=item.style.sheet?.cssRules?.length;
      if(item.style.media)item.style.removeAttribute('media');
      if(item.head!==owner.head){
        item.guard?.disconnect();
        item.head=owner.head;
        if(item.head){
          // Watch just our stylesheet and its container. Bound retries if another
          // extension repeatedly removes the sheet.
          item.guard=new page.defaultView.MutationObserver(records=>{
            if(records&&item.style.isConnected&&records.every(r=>r.target===item.head))return;
            if(dead||page.hidden||item.repairTimer||intact(item))return;
            const now=Date.now();
            if(!item.repairStart||now-item.repairStart>2000){item.repairStart=now;item.attempts=0;}
            if(item.attempts>=3)return;
            item.repairTimer=page.defaultView.setTimeout(()=>{
              item.repairTimer=0;
              if(!dead&&!page.hidden&&!intact(item)){item.attempts++;commit();}
            },60);
          });
          item.guard.observe(item.head,{childList:true});
          item.guard.observe(item.style,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['media','disabled']});
        }
      }
    }
    function lostRules(item){
      return item.ruleCount!==undefined&&item.style.sheet?.cssRules?.length!==item.ruleCount;
    }
    function intact(item){
      return item.head===page.head&&item.style.isConnected&&item.style.sheet&&!item.style.sheet.disabled&&
        !item.style.media&&item.style.textContent===item.expected&&!lostRules(item);
    }
    function visit(node) {
      if (node.shadowRoot) add(node.shadowRoot);
      if (node.localName === 'iframe') {
        try {
          const child = node.contentDocument;
          if (child?.documentElement) add(child);
        } catch (_) {}
      }
    }
    function interacted(event) {
      if (!event.target?.shadowRoot) return;
      for (const node of event.composedPath()) {
        if (node.host && node.mode==='open') add(node);
        else if (node.shadowRoot) add(node.shadowRoot);
      }
    }
    function remove(root, item) {
      item.guard?.disconnect();
      if(item.repairTimer)page.defaultView.clearTimeout(item.repairTimer);
      root.removeEventListener('pointerdown',interacted,true);
      root.removeEventListener('focusin',interacted,true);
      if (item.unload) root.defaultView?.removeEventListener('pagehide',item.unload);
      root.removeEventListener('load', loaded, true);
      item.style.remove();
      for (const face of item.faces) root.fonts.delete(face);
      roots.delete(root);
    }
    function prune() {
      for (const [root,item] of roots) {
        if (root === page) continue;
        const parent = root.host || root.defaultView?.frameElement;
        if (!parent?.isConnected || !roots.has(parent.getRootNode()) ||
            (!root.host && parent.contentDocument !== root)) remove(root,item);
      }
    }
    function loaded(event) {
      if (event.target?.localName === 'iframe') { prune(); visit(event.target); }
    }
    function add(root) {
      if (roots.has(root)) return;
      const owner = root.ownerDocument || root;
      const item = {style:owner.createElement('style'), faces:[]};
      item.style.setAttribute('data-gaga-type','');roots.set(root,item);
      draw(root,item);
      root.addEventListener('load',loaded,true);
      root.addEventListener('pointerdown',interacted,true);
      root.addEventListener('focusin',interacted,true);
      if (!root.host && root!==page && root.defaultView) {
        item.unload=()=>{ remove(root,item); prune(); };
        root.defaultView.addEventListener('pagehide',item.unload);
      }
      for (const frame of root.querySelectorAll('iframe')) visit(frame);
    }
    let refreshFrame=0,dead=false;
    function commit(){
      if(dead)return;
      cancelAnimationFrame(refreshFrame);refreshFrame=0;
      flush();
    }
    function recover(){
      if(dead)return;
      const item=roots.get(page);
      if(item){
        for(const face of faces)if(!page.fonts.has(face))page.fonts.add(face);
        if(!refreshFrame&&(isTT?intact(item):item.style.isConnected&&item.style.textContent&&item.style.sheet&&!item.style.sheet.disabled))return;
      }
      commit();
    }
    function refresh(){
      if(!dead&&!refreshFrame)refreshFrame=requestAnimationFrame(()=>{refreshFrame=0;flush();});
    }
    function flush() {
      if(dead)return;
      if ((!runtimePrefs.tools||runtimePrefs.tools.focus==='off') && !runtimePrefs.auto && !runtimePrefs.dim && !runtimePrefs.rules.length && !runtimePrefs.wraps?.length && !family && !weight && !decoration?.enabled && !hasQuoteType() && !hasInks() && !hasReading() && !extra) {

        for (const [root,item] of roots) remove(root,item);
        return;
      }
      prune(); add(page);
      if (shadow?.host.isConnected && dialog?.open) add(shadow);
      for (const [root,item] of roots) if(root!==shadow || dialog?.open)draw(root,item);
    }
    return {
      commit,recover,fontStack,
      wordPreview(id,r){
        const sel='#pt-proof-'+id+' span[data-hit]:not(#pp1#pp2#pp3#pp4#pp5#pp6#pp7#pp8#pp9#pp10)';
        return ruleCss(sel,r);
      },
      destroy(){dead=true;cancelAnimationFrame(refreshFrame);for(const [root,item] of roots)remove(root,item);},
      setFont(name,newFaces) {
        if(family===name && globalFaces===newFaces)return;
        family=name;globalFaces=newFaces;faces=globalFaces.concat(quoteFaces,extraFaces);refresh();
      },
      setQuoteFont(name,newFaces){
        quoteName=name;quoteFaces=newFaces;faces=globalFaces.concat(quoteFaces,extraFaces);refresh();
      },
      setQuoteSize(value){if(value!==quoteScale){quoteScale=value;refresh();}
      },
      setStudio(next,mix,demo,assets,run={rules:[]}){
        runtimePrefs=run;
        extra=next;mixNames=mix;demoNames=demo;
        if(extraFaces.length!==assets.length||assets.some((f,i)=>extraFaces[i]!==f)){
          extraFaces=assets;faces=globalFaces.concat(quoteFaces,extraFaces);
        }
        refresh();
      },
      setReading(next){readingPrefs=next;refresh();},
      readHost(fn){
        const sheet=roots.get(page)?.style.sheet;
        const prior=sheet?.disabled;
        try{if(sheet)sheet.disabled=true;return fn();}
        finally{if(sheet)sheet.disabled=prior;}
      },
      setInks(next,preview=null){inkColors=next;previewPalette=preview;refresh();},
      setDecor(value){
        decoration=value;refresh();
      },
      setWeight(value) { if (weight!==value) { weight=value; commit(); } },
      attach(root) { refresh();if (family || weight || decoration?.enabled || hasQuoteType() || hasInks() || hasReading() || extra) add(root); }
    };
  }



  const powerKey='puppytype.enabled';
  let enabled=true,powerBox;
  function togglePlugin(value){
    if(fonts?.locked()){if(powerBox)powerBox.checked=enabled;return;}
    prefs.setItem(powerKey,String(value));
    restart(value);
  }
  function restart(value,notice){
    const reopen=dialog?.open;
    fonts?.dispose();typography?.destroy();
    dialog?.remove();dialog=shadow=fonts=typography=null;
    enabled=value;
    if(powerBox)powerBox.checked=enabled;
    if(enabled){typography=createTypography(doc);fonts=createFontLibrary(host,typography);}
    if(reopen){
      openPanel();
      if(notice)shadow.getElementById('pt-feedback').textContent=notice;
    }
  }

  function openPanel(){
    if(!dialog){
      dialog=doc.createElement('dialog');
      dialog.id='gaga-font-dialog';
      dialog.setAttribute('aria-label','嘎嘎字体');
      const holder=doc.createElement('div');
      dialog.append(holder);
      shadow=holder.attachShadow({mode:'open'});
      const css=doc.createElement('style');
      css.textContent=":host{all:initial;display:block;color-scheme:light;font:15px/1.55 system-ui,sans-serif;color:#202f29;background:#fcfaf4;--line:#d8dbce;--green:#23574a}*{box-sizing:border-box}[hidden]{display:none!important}button,input,textarea,select{font:inherit;color:inherit}button,summary,select{cursor:pointer}button,select,input,textarea{border:1px solid #c6cdbf;border-radius:9px;background:#fffef9;padding:9px 12px;min-height:42px}button:hover,summary:hover{background:#eaf0e5}button:disabled{opacity:.5;cursor:default}:focus-visible{outline:3px solid #408f79;outline-offset:2px}button.primary{background:var(--green);color:white;border-color:var(--green)}.sheet{max-height:86vh;max-height:min(86dvh,780px);display:flex;flex-direction:column}header{display:flex;justify-content:space-between;align-items:center;padding:18px 24px 15px;border-bottom:1px solid var(--line);flex-shrink:0}.brand{display:flex;align-items:center;gap:9px}.puppy-painter{display:block;object-fit:contain;flex:none}h1{font:650 22px/1.2 system-ui,sans-serif;letter-spacing:.07em;margin:0}.close{height:42px;width:42px;padding:0;border:0;background:transparent;font-size:27px;color:#496056}main{overflow:auto;overscroll-behavior:contain;padding:20px 24px 24px;scrollbar-width:thin}.proof{background:#e8eee1;color:#1c4438;padding:16px 20px;border:1px solid #cbd6c3;border-radius:13px}.proof-top,.glyphs{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.proof-top{font-size:12px;color:#415d4f}.proof-top strong{overflow-wrap:anywhere}.proof p{font-size:clamp(30px,8vw,44px);line-height:1.45;letter-spacing:.075em;margin:10px 0 7px}.glyphs{border-top:1px solid #beccba;padding-top:9px;font-size:14px;flex-wrap:wrap}.glyphs span{letter-spacing:.09em}.settings{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px;margin:20px 0 8px}label{display:block;margin-bottom:5px;font-size:13px;font-weight:600;color:#405447}select,input,textarea{width:100%;min-width:0}textarea{resize:vertical}.status,small{font-size:13px;color:#516252;overflow-wrap:anywhere}.status{margin:8px 0 17px}.actions{display:flex;gap:7px;margin-top:9px}.actions button{font-size:13px}details{border-top:1px solid var(--line)}summary{display:flex;justify-content:space-between;align-items:center;list-style:none;padding:12px 2px;font-weight:600;min-height:44px}summary::-webkit-details-marker{display:none}summary::after{content:'＋';color:var(--green)}details[open]>summary::after{content:'－'}.inside{display:grid;gap:8px;padding:4px 2px 15px}.inside label{margin:4px 0 0}@media(max-width:450px){header{padding:12px 16px}main{padding:14px 16px 18px}.settings{gap:8px}.proof{padding:13px 15px}}@media(max-width:340px){.settings{grid-template-columns:1fr}}.enable-decor{display:flex;align-items:center;gap:8px;min-height:40px}.enable-decor input{width:18px;min-height:18px;height:18px;margin:0;accent-color:var(--green)}.decor-grid{display:grid;gap:8px}.swatches{display:flex;gap:16px}.swatches label{display:flex;align-items:center;gap:7px}.swatches input{width:36px;height:32px;min-height:32px;padding:2px;cursor:pointer}.setting-range{display:grid;grid-template-columns:1fr auto;align-items:center}.setting-range input{grid-column:1/-1;min-height:27px;padding:0;accent-color:var(--green)}output{font-size:12px;font-variant-numeric:tabular-nums}.example{padding:12px 14px;border:1px solid var(--line);border-radius:8px;background:#fffef9}.glyphs .sample-body{min-width:0;line-height:1.85;overflow-wrap:anywhere}.glyphs .sample-quote{quotes:\"“\" \"”\" \"‘\" \"’\"}.glyphs .sample-bold{letter-spacing:.08em;white-space:nowrap}.ink-list{display:grid}.ink-row{display:grid;grid-template-columns:minmax(0,1fr) 46px auto;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)}.ink-row label{margin:0}.ink-caption small{display:block;font-size:12px;font-weight:400}.ink-row input[type=color]{width:44px;height:40px;min-height:40px;padding:3px;cursor:pointer}.ink-enable{display:flex;align-items:center;gap:5px;min-height:40px;cursor:pointer}.ink-enable input{width:17px;height:17px;min-height:17px;margin:0;accent-color:var(--green)}.glyphs .reading-sample{flex:1 1 100%}.proof .reading-sample p{font:inherit;line-height:inherit;letter-spacing:normal;margin:0}.proof .reading-sample p+p{margin-top:.55em}.gradient-controls{padding:2px 0 10px}#gaga-font-read-strip{height:9px;border-radius:5px}.gx-pair,.gx-role{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end}.gx-wide{grid-template-columns:minmax(0,1fr) auto}.gx-role{grid-template-columns:minmax(0,1fr) 46px;align-items:center}.gx-swatch{display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap}.gx-swatch input,.gx-role input[type=color]{padding:3px;width:43px;height:38px;min-height:38px;cursor:pointer}.gx-sub,.gx-choice{display:grid;gap:9px;padding:12px;background:#eaf0e7;border-radius:11px;min-width:0}.gx-line{font-size:19px;line-height:1.8;overflow-wrap:anywhere;white-space:pre-wrap}.gx-choice select{max-width:100%}.inside,.inside>*,.gx-pair>*,.settings>*{min-width:0}.inside{grid-template-columns:minmax(0,1fr)}.sheet{overflow-wrap:anywhere}.sheet small:empty{display:none}#gx-notice:not(:empty){display:block;margin:8px 0}.sheet[data-panel=dark]{--gx-paper:#192924;--gx-fg:#f2efde;--gx-muted:#bfd0c5;--gx-tile:#243a33;--gx-rule:#415c50;--gx-accent:#a7d8b8;--gx-on:#13231c;color-scheme:dark}\n.sheet:not([data-panel=cream]){--green:var(--gx-accent);--line:var(--gx-rule);background:var(--gx-paper);color:var(--gx-fg)}\n.sheet:not([data-panel=cream]) :is(button,input,select,textarea,.example,.proof,.gx-sub,.gx-choice){background-color:var(--gx-tile);border-color:var(--gx-rule);color:var(--gx-fg)}\n.sheet:not([data-panel=cream]) :is(small,label,output,.status,.proof-top){color:var(--gx-muted)}\n.sheet:not([data-panel=cream]) :is(summary:hover,button:hover){background:var(--gx-rule)}\n.sheet:not([data-panel=cream]) .primary{background:var(--gx-accent);color:var(--gx-on)}\n.sheet:not([data-panel=cream]) .glyphs{border-color:var(--gx-rule)}.sheet select{overflow:hidden;text-overflow:ellipsis}.sheet input[type=time]{max-width:100%}.sheet button{overflow-wrap:anywhere}.sheet .gx-pair button{padding-inline:7px}@media(max-width:365px){.gx-pair:not(.gx-wide){grid-template-columns:minmax(0,1fr)}}\n.sheet[data-preview=light] :is(.proof,.example){background:#f2f3e9!important;color:#233d34!important;border-color:#c5ccbd!important}\n.sheet[data-preview=light] .proof .proof-top{color:#466052}\n.sheet[data-preview=dark] :is(.proof,.example){background:#1e302e!important;color:#f6f3e8!important;border-color:#51645c!important}\n.sheet[data-preview=dark] .proof .proof-top{color:#c0d1c5}\n.sheet[data-preview] .proof .glyphs{border-color:#869b9044}\n.sheet:has(.proof) main{min-height:0}\n";
      shadow.innerHTML="<div class=\"sheet\">\n<header><div class=\"brand\"><img class=\"puppy-painter\" width=\"68\" height=\"53\" alt=\"\" draggable=\"false\"><h1>嘎嘎字体</h1></div><button class=\"close\" id=\"dismiss\" type=\"button\" aria-label=\"关闭字体面板\">×</button></header>\n<main>\n<section class=\"proof\" aria-label=\"当前字体预览\"><div class=\"proof-top\"><span>字样预览</span><strong id=\"gaga-font-preview-name\">酒馆原字体</strong></div><p class=\"sample-body\">山月照归人</p><div class=\"glyphs\"><div class=\"reading-sample sample-body\"><p><em class=\"sample-italic\">夜风微凉</em>，他说<q class=\"sample-quote\">晚安，Good night.</q></p><p>街口的<strong class=\"sample-bold\">灯亮了</strong>，归人推开木门。</p></div></div></section>\n<div class=\"settings\"><div><label for=\"gaga-font-list\">全局字体</label><select id=\"gaga-font-list\"></select></div><div><label for=\"gaga-font-weight\">字重</label><select id=\"gaga-font-weight\"></select></div></div>\n<div class=\"actions\" id=\"gaga-font-manage\" hidden><button id=\"gaga-font-rename\" type=\"button\">重命名</button><button id=\"gaga-font-remove\" type=\"button\">移除字体</button></div>\n<div class=\"status\" role=\"status\" aria-live=\"polite\" id=\"gaga-font-status\"></div>\n<div class=\"gx-pair\"><button type=\"button\" id=\"gx-favorite\" class=\"\">☆ 收藏字体</button><button type=\"button\" id=\"gx-compareNow\" class=\"\">对比试读</button></div><small id=\"gx-notice\" role=\"status\"></small><details id=\"gx-presets\"><summary>排版预设与分享</summary><div class=\"inside\"><div class=\"gx-pair gx-wide\"><div><label for=\"gx-saved\">我的预设</label><select id=\"gx-saved\"></select></div><button type=\"button\" id=\"gx-use\" class=\"primary\">应用</button></div>\n  <label for=\"gx-presetName\">预设名称</label><input id=\"gx-presetName\" maxlength=\"48\" placeholder=\"例如 月下读书\">\n  <div class=\"gx-pair\"><button type=\"button\" id=\"gx-save\" class=\"\">另存当前搭配</button><button type=\"button\" id=\"gx-overwrite\" class=\"\">更新所选预设</button></div>\n  <button type=\"button\" id=\"gx-delete\" class=\"\">删除所选预设</button>\n  <label for=\"gx-code\">分享码</label><textarea id=\"gx-code\" rows=\"2\" placeholder=\"粘贴分享码，或生成当前搭配的分享码\"></textarea>\n  <div class=\"gx-pair\"><button type=\"button\" id=\"gx-export\" class=\"\">生成并复制</button><button type=\"button\" id=\"gx-import\" class=\"\">导入为预设</button></div><small>分享码只含排版设置和字体标识。自定义字体需在接收设备上另行导入。</small><small id=\"gx-presetNote\" role=\"status\"></small></div></details><details><summary>字号与排版</summary><div class=\"inside\"><div class=\"setting-range\"><label for=\"gx-tracking\">字间距</label><output id=\"gx-show-tracking\" for=\"gx-tracking\"></output><input type=\"range\" id=\"gx-tracking\" data-opt=\"tracking\" min=\"-1\" max=\"5\" step=\"0.1\"></div><div class=\"setting-range\"><label for=\"gx-inset\">正文左右边距</label><output id=\"gx-show-inset\" for=\"gx-inset\"></output><input type=\"range\" id=\"gx-inset\" data-opt=\"inset\" min=\"0\" max=\"48\" step=\"1\"></div><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-indent\" data-opt=\"indent\">首行缩进两字</label><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-strict\" data-opt=\"strict\">严格中文标点换行</label><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gaga-font-read-bodySizeOn\">自定义正文字号</label><div class=\"setting-range\"><label for=\"gaga-font-read-bodySize\">正文字号</label><output id=\"gaga-font-read-bodySize-out\" for=\"gaga-font-read-bodySize\"></output><input type=\"range\" id=\"gaga-font-read-bodySize\" min=\"12\" max=\"36\" step=\"1\"></div><button type=\"button\" id=\"gaga-font-read-bodySize-reset\">恢复正文字号</button><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gaga-font-read-uiSizeOn\">自定义界面字号</label><div class=\"setting-range\"><label for=\"gaga-font-read-uiSize\">界面字号</label><output id=\"gaga-font-read-uiSize-out\" for=\"gaga-font-read-uiSize\"></output><input type=\"range\" id=\"gaga-font-read-uiSize\" min=\"12\" max=\"24\" step=\"1\"></div><button type=\"button\" id=\"gaga-font-read-uiSize-reset\">恢复界面字号</button><label class=\"enable-decor\"><input id=\"gaga-font-read-lineOn\" type=\"checkbox\">自定义行高</label><div class=\"setting-range\"><label for=\"gaga-font-read-line\">行高</label><output id=\"gaga-font-read-line-out\" for=\"gaga-font-read-line\"></output><input id=\"gaga-font-read-line\" type=\"range\" min=\"1.2\" max=\"3\" step=\"0.05\"></div><label class=\"enable-decor\"><input id=\"gaga-font-read-paraOn\" type=\"checkbox\">自定义段落间距</label><div class=\"setting-range\"><label for=\"gaga-font-read-para\">段落间距</label><output id=\"gaga-font-read-para-out\" for=\"gaga-font-read-para\"></output><input id=\"gaga-font-read-para\" type=\"range\" min=\"0\" max=\"2.5\" step=\"0.05\"></div></div></details><details id=\"ink-panel\"><summary>文字颜色</summary><div class=\"inside\"><label class=\"enable-decor\"><input id=\"gaga-font-auto-on\" type=\"checkbox\">自动配色</label><label for=\"gaga-font-auto-source\">配色来源</label><select id=\"gaga-font-auto-source\"><option value=\"page\">读取页面</option><option value=\"wall\">读取壁纸</option></select><small id=\"gaga-font-auto-note\" role=\"status\"></small><button id=\"gaga-font-auto-now\" type=\"button\">重新取色</button><div class=\"ink-list\"><div class=\"ink-row\"><label class=\"ink-caption\" for=\"gaga-font-ink-ui\">界面文字<small id=\"gaga-font-ink-value-ui\">跟随主题</small></label><input id=\"gaga-font-ink-ui\" type=\"color\" aria-label=\"界面文字颜色\"><label class=\"ink-enable\"><input id=\"gaga-font-ink-on-ui\" type=\"checkbox\" aria-label=\"启用界面文字自定义颜色\">自定义</label></div><div class=\"ink-row\"><label class=\"ink-caption\" for=\"gaga-font-ink-body\">正文<small id=\"gaga-font-ink-value-body\">跟随主题</small></label><input id=\"gaga-font-ink-body\" type=\"color\" aria-label=\"正文颜色\"><label class=\"ink-enable\"><input id=\"gaga-font-ink-on-body\" type=\"checkbox\" aria-label=\"启用正文自定义颜色\">自定义</label></div><div class=\"ink-row\"><label class=\"ink-caption\" for=\"gaga-font-ink-quote\">引用<small id=\"gaga-font-ink-value-quote\">跟随主题</small></label><input id=\"gaga-font-ink-quote\" type=\"color\" aria-label=\"引用颜色\"><label class=\"ink-enable\"><input id=\"gaga-font-ink-on-quote\" type=\"checkbox\" aria-label=\"启用引用自定义颜色\">自定义</label></div><div class=\"ink-row\"><label class=\"ink-caption\" for=\"gaga-font-ink-italic\">斜体与思维链<small id=\"gaga-font-ink-value-italic\">跟随主题</small></label><input id=\"gaga-font-ink-italic\" type=\"color\" aria-label=\"斜体与思维链颜色\"><label class=\"ink-enable\"><input id=\"gaga-font-ink-on-italic\" type=\"checkbox\" aria-label=\"启用斜体与思维链自定义颜色\">自定义</label></div><div class=\"ink-row\"><label class=\"ink-caption\" for=\"gaga-font-ink-bold\">粗体<small id=\"gaga-font-ink-value-bold\">跟随主题</small></label><input id=\"gaga-font-ink-bold\" type=\"color\" aria-label=\"粗体颜色\"><label class=\"ink-enable\"><input id=\"gaga-font-ink-on-bold\" type=\"checkbox\" aria-label=\"启用粗体自定义颜色\">自定义</label></div></div><button type=\"button\" id=\"gaga-font-ink-reset\">全部跟随主题</button></div></details><details id=\"decor-panel\"><summary>引用字体与装饰</summary><div class=\"inside\"><div><label for=\"gx-marks\">引用符号</label><select id=\"gx-marks\" data-opt=\"marks\"><option value=\"default\">跟随主题</option><option value=\"corner\">「 」</option><option value=\"double\">『 』</option><option value=\"curl\">“ ”</option><option value=\"vertical\">﹁ ﹂</option><option value=\"book\">〈 〉</option></select></div><label for=\"gaga-font-quote-face\">引用字体</label><select id=\"gaga-font-quote-face\"></select><small role=\"status\" aria-live=\"polite\" id=\"gaga-font-quote-feedback\"></small><div class=\"setting-range\"><label for=\"gaga-font-quote-size\">引用字号</label><output for=\"gaga-font-quote-size\" id=\"gaga-font-quote-size-out\"></output><input id=\"gaga-font-quote-size\" type=\"range\" min=\"70\" max=\"160\" step=\"1\"></div><button id=\"gaga-font-quote-reset-size\" type=\"button\">恢复默认字号</button><label class=\"enable-decor\"><input id=\"gaga-font-read-gradient\" type=\"checkbox\">引用文字渐变</label><div id=\"gaga-font-read-gradient-controls\" class=\"inside gradient-controls\" hidden><label for=\"gaga-font-read-preset\">渐变配色</label><select id=\"gaga-font-read-preset\"></select><div id=\"gaga-font-read-strip\" aria-hidden=\"true\"></div><div class=\"swatches\"><label>起始色<input type=\"color\" id=\"gaga-font-read-from\"></label><label>结束色<input type=\"color\" id=\"gaga-font-read-to\"></label></div><div class=\"setting-range\"><label for=\"gaga-font-read-angle\">渐变方向</label><output id=\"gaga-font-read-angle-out\" for=\"gaga-font-read-angle\"></output><input id=\"gaga-font-read-angle\" type=\"range\" min=\"0\" max=\"360\" step=\"5\"></div></div><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gaga-font-decor-enabled\">启用引用装饰</label><div class=\"example\"><q class=\"sample-quote\">微风吹过书页。</q></div><div id=\"gaga-font-decor-controls\" class=\"decor-grid\"><label for=\"gaga-font-decor-style\">装饰样式</label><select id=\"gaga-font-decor-style\"><optgroup label=\"基础线条\"><option value=\"none\">仅底色 · 无线条</option><option value=\"solid\">细实线</option><option value=\"dashed\">细虚线</option><option value=\"dotted\">细点线</option><option value=\"wavy\">波浪线</option><option value=\"double\">双线</option></optgroup><optgroup label=\"间隔与渐变\"><option value=\"dashlong\">疏长虚线</option><option value=\"morse\">点划线</option><option value=\"stitch\">斜针短线</option><option value=\"fade\">两端渐隐线</option></optgroup><optgroup label=\"纸面标记\"><option value=\"marker\">半高荧光笔</option><option value=\"wash\">渐淡墨带</option><option value=\"rails\">上下双栏线</option><option value=\"margin\">页边竖线</option></optgroup><optgroup label=\"边框与角标\"><option value=\"frame\">圆角细框</option><option value=\"diagonal\">对角书签</option><option value=\"corners\">四角定位线</option><option value=\"aqua\">水彩笔刷</option><option value=\"sketch\">手绘波浪线</option><option value=\"pencil\">铅笔划线</option><option value=\"tape\">撕纸胶带</option><option value=\"spark\">星点虚线</option><option value=\"lace\">花边底纹</option><option value=\"weave\">双层交错线</option><option value=\"bleed\">墨迹晕染</option><option value=\"folio\">复古书页批注</option></optgroup></select><div class=\"swatches\"><label>装饰颜色<input type=\"color\" id=\"gaga-font-decor-line\"></label><label>引用底色<input type=\"color\" id=\"gaga-font-decor-fill\"></label></div><div class=\"setting-range\"><label for=\"gaga-font-decor-thickness\">装饰粗细</label><output id=\"gaga-font-out-thickness\" for=\"gaga-font-decor-thickness\"></output><input type=\"range\" id=\"gaga-font-decor-thickness\" min=\"0.5\" max=\"4\" step=\"0.25\"></div><div class=\"setting-range\" id=\"gaga-font-gap-row\" hidden><label id=\"gaga-font-gap-label\" for=\"gaga-font-decor-gap\">线条距文字</label><output id=\"gaga-font-out-gap\" for=\"gaga-font-decor-gap\"></output><input type=\"range\" id=\"gaga-font-decor-gap\" min=\"0\" max=\"8\" step=\"0.5\" value=\"0\"></div><div class=\"setting-range\" id=\"gaga-font-padY-row\" hidden><label id=\"gaga-font-padY-label\" for=\"gaga-font-decor-padY\">上下留白</label><output id=\"gaga-font-out-padY\" for=\"gaga-font-decor-padY\"></output><input type=\"range\" id=\"gaga-font-decor-padY\" min=\"0\" max=\"10\" step=\"0.5\" value=\"0\"></div><div class=\"setting-range\" id=\"gaga-font-padX-row\" hidden><label id=\"gaga-font-padX-label\" for=\"gaga-font-decor-padX\">左右留白</label><output id=\"gaga-font-out-padX\" for=\"gaga-font-decor-padX\"></output><input type=\"range\" id=\"gaga-font-decor-padX\" min=\"0\" max=\"12\" step=\"0.5\" value=\"0\"></div><div class=\"setting-range\"><label for=\"gaga-font-decor-alpha\">装饰不透明度</label><output id=\"gaga-font-out-alpha\" for=\"gaga-font-decor-alpha\"></output><input type=\"range\" id=\"gaga-font-decor-alpha\" min=\"0\" max=\"100\" step=\"1\"></div><div class=\"setting-range\"><label for=\"gaga-font-decor-tint\">底色不透明度</label><output id=\"gaga-font-out-tint\" for=\"gaga-font-decor-tint\"></output><input type=\"range\" id=\"gaga-font-decor-tint\" min=\"0\" max=\"100\" step=\"1\"></div></div></div></details><details id=\"gx-roles\"><summary>我和角色的字色</summary><div class=\"inside\"><div class=\"gx-role\"><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-userOn\" data-opt=\"userOn\">我的正文</label><input type=\"color\" aria-label=\"我的正文颜色\" data-opt=\"userInk\" id=\"gx-userInk\"></div><div class=\"gx-role\"><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-userQOn\" data-opt=\"userQOn\">我的引用</label><input type=\"color\" aria-label=\"我的引用颜色\" data-opt=\"userQInk\" id=\"gx-userQInk\"></div><div class=\"gx-role\"><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-charOn\" data-opt=\"charOn\">角色正文</label><input type=\"color\" aria-label=\"角色正文颜色\" data-opt=\"charInk\" id=\"gx-charInk\"></div><div class=\"gx-role\"><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-charQOn\" data-opt=\"charQOn\">角色引用</label><input type=\"color\" aria-label=\"角色引用颜色\" data-opt=\"charQInk\" id=\"gx-charQInk\"></div><small>勾选后优先使用该项单色。点击色块可直接启用。</small></div></details><details id=\"gx-effects\"><summary>渐变、阴影与描边</summary><div class=\"inside\"><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-bodyGrad\" data-opt=\"bodyGrad\">正文渐变</label><div data-when=\"bodyGrad\" class=\"gx-sub\" hidden><div class=\"gx-pair\"><label class=\"gx-swatch\">起始色<input type=\"color\" id=\"gx-bodyFrom\" data-opt=\"bodyFrom\"></label><label class=\"gx-swatch\">结束色<input type=\"color\" id=\"gx-bodyTo\" data-opt=\"bodyTo\"></label></div><div class=\"setting-range\"><label for=\"gx-bodyAngle\">渐变方向</label><output id=\"gx-show-bodyAngle\" for=\"gx-bodyAngle\"></output><input type=\"range\" id=\"gx-bodyAngle\" data-opt=\"bodyAngle\" min=\"0\" max=\"360\" step=\"5\"></div></div><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-boldGrad\" data-opt=\"boldGrad\">粗体渐变</label><div data-when=\"boldGrad\" class=\"gx-sub\" hidden><div class=\"gx-pair\"><label class=\"gx-swatch\">起始色<input type=\"color\" id=\"gx-boldFrom\" data-opt=\"boldFrom\"></label><label class=\"gx-swatch\">结束色<input type=\"color\" id=\"gx-boldTo\" data-opt=\"boldTo\"></label></div><div class=\"setting-range\"><label for=\"gx-boldAngle\">渐变方向</label><output id=\"gx-show-boldAngle\" for=\"gx-boldAngle\"></output><input type=\"range\" id=\"gx-boldAngle\" data-opt=\"boldAngle\" min=\"0\" max=\"360\" step=\"5\"></div></div><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-italicGrad\" data-opt=\"italicGrad\">斜体渐变</label><div data-when=\"italicGrad\" class=\"gx-sub\" hidden><div class=\"gx-pair\"><label class=\"gx-swatch\">起始色<input type=\"color\" id=\"gx-italicFrom\" data-opt=\"italicFrom\"></label><label class=\"gx-swatch\">结束色<input type=\"color\" id=\"gx-italicTo\" data-opt=\"italicTo\"></label></div><div class=\"setting-range\"><label for=\"gx-italicAngle\">渐变方向</label><output id=\"gx-show-italicAngle\" for=\"gx-italicAngle\"></output><input type=\"range\" id=\"gx-italicAngle\" data-opt=\"italicAngle\" min=\"0\" max=\"360\" step=\"5\"></div></div><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-shade\" data-opt=\"shade\">文字阴影</label><div data-when=\"shade\" class=\"gx-sub\" hidden><label class=\"gx-swatch\">阴影颜色<input type=\"color\" id=\"gx-shadeColor\" data-opt=\"shadeColor\"></label><div class=\"setting-range\"><label for=\"gx-shadeAlpha\">阴影不透明度</label><output id=\"gx-show-shadeAlpha\" for=\"gx-shadeAlpha\"></output><input type=\"range\" id=\"gx-shadeAlpha\" data-opt=\"shadeAlpha\" min=\"0\" max=\"100\" step=\"1\"></div><div class=\"setting-range\"><label for=\"gx-blur\">模糊半径</label><output id=\"gx-show-blur\" for=\"gx-blur\"></output><input type=\"range\" id=\"gx-blur\" data-opt=\"blur\" min=\"0\" max=\"10\" step=\"0.5\"></div><div class=\"setting-range\"><label for=\"gx-offset\">垂直偏移</label><output id=\"gx-show-offset\" for=\"gx-offset\"></output><input type=\"range\" id=\"gx-offset\" data-opt=\"offset\" min=\"-3\" max=\"4\" step=\"0.5\"></div></div><label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-stroke\" data-opt=\"stroke\">文字描边</label><div data-when=\"stroke\" class=\"gx-sub\" hidden><label class=\"gx-swatch\">描边颜色<input type=\"color\" id=\"gx-strokeColor\" data-opt=\"strokeColor\"></label><div class=\"setting-range\"><label for=\"gx-strokeWidth\">描边粗细</label><output id=\"gx-show-strokeWidth\" for=\"gx-strokeWidth\"></output><input type=\"range\" id=\"gx-strokeWidth\" data-opt=\"strokeWidth\" min=\"0.1\" max=\"1.5\" step=\"0.1\"></div><div class=\"setting-range\"><label for=\"gx-strokeAlpha\">描边不透明度</label><output id=\"gx-show-strokeAlpha\" for=\"gx-strokeAlpha\"></output><input type=\"range\" id=\"gx-strokeAlpha\" data-opt=\"strokeAlpha\" min=\"0\" max=\"100\" step=\"1\"></div></div><div><label for=\"gx-emphasis\">粗体标记</label><select id=\"gx-emphasis\" data-opt=\"emphasis\"><option value=\"none\">跟随主题</option><option value=\"dot\">下方圆点</option><option value=\"circle\">空心圆</option><option value=\"star\">小星号</option><option value=\"line\">细下划线</option><option value=\"wash\">淡色底纹</option></select></div><div data-when=\"emphasis\" class=\"gx-sub\" hidden><label class=\"gx-swatch\">标记颜色<input type=\"color\" id=\"gx-markColor\" data-opt=\"markColor\"></label><div class=\"setting-range\"><label for=\"gx-markAlpha\">标记不透明度</label><output id=\"gx-show-markAlpha\" for=\"gx-markAlpha\"></output><input type=\"range\" id=\"gx-markAlpha\" data-opt=\"markAlpha\" min=\"0\" max=\"100\" step=\"1\"></div></div></div></details><details id=\"gx-scripts\"><summary>多语言与数字混排</summary><div class=\"inside\"><div><label for=\"gx-zh\">中文字体</label><select id=\"gx-zh\" data-opt=\"zh\"></select></div><div><label for=\"gx-en\">英文字体</label><select id=\"gx-en\" data-opt=\"en\"></select></div><div><label for=\"gx-ko\">韩语字体</label><select id=\"gx-ko\" data-opt=\"ko\"></select></div><div><label for=\"gx-num\">数字字体</label><select id=\"gx-num\" data-opt=\"num\"></select></div><small role=\"status\" id=\"gx-mixNote\"></small></div></details><details id=\"gx-automatic\"><summary>角色与日夜切换</summary><div class=\"inside\"><strong id=\"gx-character\"></strong><div><label for=\"gx-bind\">当前角色的预设</label><select id=\"gx-bind\"></select></div><small id=\"gx-bindNote\"></small>\n  <label class=\"enable-decor\"><input type=\"checkbox\" id=\"gx-cycle\">按本地时间自动切换</label>\n  <div id=\"gx-schedule\" class=\"gx-sub\" hidden><div class=\"gx-pair\"><label>白天开始<input id=\"gx-dayStart\" type=\"time\"></label><label>夜晚开始<input id=\"gx-nightStart\" type=\"time\"></label></div><div><label for=\"gx-day\">白天预设</label><select id=\"gx-day\"></select></div><div><label for=\"gx-night\">夜晚预设</label><select id=\"gx-night\"></select></div></div><small id=\"gx-autoNote\" role=\"status\"></small></div></details><details id=\"gx-compare\"><summary>字体对比试读</summary><div class=\"inside\"><label for=\"gx-trial\">试读文字</label><textarea id=\"gx-trial\" rows=\"2\" maxlength=\"500\">山月照归人，灯火可亲。Chapter 12</textarea><div class=\"gx-choice\"><div><label for=\"gx-pick-a\">字体 A</label><select id=\"gx-pick-a\"></select></div><div class=\"gx-line\" id=\"gx-demo-a\"></div><button type=\"button\" id=\"gx-apply-a\" class=\"\">用作全局字体</button></div><div class=\"gx-choice\"><div><label for=\"gx-pick-b\">字体 B</label><select id=\"gx-pick-b\"></select></div><div class=\"gx-line\" id=\"gx-demo-b\"></div><button type=\"button\" id=\"gx-apply-b\" class=\"\">用作全局字体</button></div><div class=\"gx-choice\"><div><label for=\"gx-pick-c\">字体 C</label><select id=\"gx-pick-c\"></select></div><div class=\"gx-line\" id=\"gx-demo-c\"></div><button type=\"button\" id=\"gx-apply-c\" class=\"\">用作全局字体</button></div><small id=\"gx-compareNote\" role=\"status\"></small></div></details><details id=\"gx-appearance\"><summary>面板外观</summary><div class=\"inside\"><div><label for=\"gx-panel\">面板外观</label><select id=\"gx-panel\" data-opt=\"panel\"><option value=\"cream\">奶油白</option><option value=\"dark\">夜松绿</option><option value=\"theme\">跟随酒馆美化</option></select></div></div></details><details id=\"gaga-font-import\"><summary>导入自己的字体 · 支持批量与 ZIP</summary><div id=\"gaga-font-import-area\" class=\"inside\"></div></details>\n<details><summary>启动预缓存</summary><div class=\"inside\"><label for=\"gaga-font-warm\">启动时提前下载</label><select id=\"gaga-font-warm\"></select><small>提前保存一款常用字体，下载完成后可离线切换。</small></div></details>\n</main></div>";
      shadow.querySelector('.puppy-painter').src=new URL('./puppy-painter.png',import.meta.url).href;
      shadow.getElementById('gaga-font-import-area').innerHTML=`
        <label for="gaga-font-url">字体网址或 @import 代码</label>
        <textarea id="gaga-font-url" rows="2" placeholder="支持批量粘贴，每行一条链接"></textarea>
        <button type="button" id="gaga-font-pick">选择字体文件或 ZIP（可多选）</button>
        <input hidden multiple id="gaga-font-file" type="file" accept=".ttf,.otf,.woff,.woff2,.zip,application/zip,application/x-zip-compressed">
        <small id="gaga-font-picked"></small>
        <small id="gaga-font-tip"></small>
        <div id="gaga-font-family-row" hidden><label for="gaga-font-family">链接中的字体</label><select id="gaga-font-family"></select></div>
        <div id="gaga-font-name-row"><label for="gaga-font-name">显示名称（选填）</label><input id="gaga-font-name" placeholder="沿用字体原名"></div>
        <div class="import-actions">
          <button type="button" class="primary" id="gaga-font-apply">导入并应用</button>
          <button type="button" hidden id="gaga-font-clear">清空选择</button>
          <button type="button" hidden id="gaga-font-cancel">停止导入</button>
        </div>
        <small id="gaga-font-progress" role="status"></small>
        <details hidden id="gaga-font-report"><summary>导入明细</summary><div id="gaga-font-results"></div></details>`;
      css.textContent+=`
        .import-actions{display:flex;flex-wrap:wrap;gap:8px}
        .import-actions .primary{flex:1}
        #gaga-font-results{font-size:13px;line-height:1.6;max-height:180px;overflow:auto}
        #gaga-font-results div{padding:5px 0;border-top:1px solid var(--line)}
        #gaga-font-progress,#gaga-font-picked,#gaga-font-results{overflow-wrap:anywhere}
      `;
      shadow.prepend(css);
      doc.body.append(dialog);
      if(enabled)fonts.attach(shadow);
      else panel(shadow,{enabled:false,toggle:togglePlugin});
      const warning=doc.createElement('div');
      warning.id='pt-storage';
      warning.setAttribute('role','alert');
      warning.style.cssText='padding:6px 14px;font-size:13px;line-height:1.5;color:var(--gx-ink,#753820)';
      shadow.querySelector('header').after(warning);
      storageStatus(storageWarning);
      shadow.getElementById('dismiss').addEventListener('click',()=>dialog.close());
      dialog.addEventListener('click',event=>{
        if(event.target!==dialog)return;
        const r=dialog.getBoundingClientRect();
        if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom)dialog.close();
      });
      dialog.addEventListener('close',()=>menuEntry?.focus({preventScroll:true}));
    }
    if(isTT&&!dialog.isConnected){
      dialog.removeAttribute('open');
      doc.body.append(dialog);
    }
    if(!dialog.open)dialog.showModal();
    fonts?.studioOpen();
  }
  let mountTimer,hostObserver,hostTimer,watched;
  function checkHost(){
    if(disposed||doc.hidden||!doc.body||!doc.head)return;
    const changed=watched&&(watched.chat!==doc.getElementById('chat')||watched.head!==doc.head||watched.body!==doc.body);
    mountEntries();
    if(changed)fonts?.checkRole();
  }
  function scheduleHost(){
    if(disposed||hostTimer||doc.hidden)return;
    hostTimer=window.setTimeout(()=>{hostTimer=0;checkHost();},80);
  }
  function watchHost(menu,settings){
    const chat=doc.getElementById('chat');
    if(watched&&watched.menu===menu&&watched.settings===settings&&watched.chat===chat&&
       watched.head===doc.head&&watched.body===doc.body&&watched.parents.every(n=>n.isConnected))return;
    hostObserver??=new window.MutationObserver(records=>{
      if(fonts&&records.some(r=>r.target===doc.body&&[...r.removedNodes].some(n=>n.id==='puppytype-scroll')))
        fonts.checkRole();
      scheduleHost();
    });
    hostObserver.disconnect();
    // Follow host replacements without observing chat messages or their text.
    const targets=new Set([doc.documentElement,doc.body]);
    for(let n of [menu,settings,chat?.parentElement]){
      while(n&&!targets.has(n)&&n!==chat){targets.add(n);n=n.parentElement;}
    }
    for(const n of targets)hostObserver.observe(n,{childList:true});
    watched={menu,settings,chat,head:doc.head,body:doc.body,parents:[...targets]};
  }
  function lateMenu(event){
    if(!menuEntry.isConnected||!settingsEntry.isConnected||event.target?.closest?.('#extensionsMenuButton,#extensions_settings_drawer'))scheduleHost();
  }
  function mountEntry(container,entry){
    if(!container||entry.isConnected)return;
    const copy=doc.getElementById(entry.id);
    if(!copy)container.append(entry);
    else if(isTT&&container.contains(copy))copy.replaceWith(entry);
  }
  function mountEntries(){
    if(disposed||!menuEntry||!settingsEntry)return;
    const menu=doc.getElementById('extensionsMenu');
    const settings=doc.getElementById('extensions_settings2')||doc.getElementById('extensions_settings');
    if(!menuStyle.isConnected)doc.head?.append(menuStyle);
    mountEntry(menu,menuEntry);
    mountEntry(settings,settingsEntry);
    if(isTT&&doc.body)watchHost(menu,settings);
  }
  async function start(){
    if(disposed)return;
    host=window;
    doc=document;
    if(!isTT&&!doc.querySelector('#extensionsMenu,#extensions_settings2,#extensions_settings')){
      console.warn('[PuppyType] 找不到酒馆扩展菜单或设置面板。');
      return;
    }
    host[singleton]?.dispose();
    host[singleton]={dispose};
    prefs=await openPreferences(host,storageStatus);
    if(disposed){prefs.close();return;}
    enabled=prefs.getItem(powerKey)!=='false';
    restart(enabled);
    menuStyle=doc.createElement('style');
    menuStyle.textContent=`dialog#gaga-font-dialog{position:fixed;inset:0;margin:auto;padding:0;width:min(490px, calc(100vw - 24px));height:fit-content;max-height:92vh;max-height:92dvh;max-width:calc(100vw - 24px);box-sizing:border-box;border:1px solid #bbc4b6;border-radius:19px;overflow:hidden;background:#fcfaf4;color:#202f29;box-shadow:0 16px 48px #1b2c2933;text-align:left}dialog#gaga-font-dialog::backdrop{background:rgba(17,31,27,.48)}dialog#gaga-font-dialog:not([open]){display:none}`;
    menuStyle.textContent+=`
      #puppytype-settings .inline-drawer-content > button.menu_button {
        display:flex; align-items:center; justify-content:center;
        box-sizing:border-box; width:100% !important; max-width:100% !important;
        height:auto !important; min-height:2.5em; margin-inline:0;
      }
      #puppytype-settings .inline-drawer-content > button.menu_button,
      #puppytype-settings .inline-drawer-content > button.menu_button > span {
        writing-mode:horizontal-tb !important; white-space:nowrap !important;
        text-align:center;
      }`;
    doc.head.append(menuStyle);
    menuEntry=doc.createElement('div');
    menuEntry.className='list-group-item flex-container flexGap5';
    menuEntry.id='gaga-font-menu';
    menuEntry.setAttribute('role','button');
    menuEntry.setAttribute('aria-haspopup','dialog');
    menuEntry.tabIndex=0;
    const icon=doc.createElement('i');
    icon.className='fa-fw fa-solid fa-paw extensionsMenuExtensionButton';
    icon.setAttribute('aria-hidden','true');
    const label=doc.createElement('span');
    label.textContent='嘎嘎字体';
    menuEntry.append(icon,label);
    menuEntry.addEventListener('click',openPanel);
    menuEntry.addEventListener('keydown',e=>{
      if(e.key===' '||e.key==='Enter'){e.preventDefault();openPanel();}
    });
    {
      settingsEntry=doc.createElement('div');
      settingsEntry.id='puppytype-settings';
      settingsEntry.className='extension_container';
      settingsEntry.innerHTML=`
        <div class="inline-drawer">
          <div class="inline-drawer-toggle inline-drawer-header">
            <b>嘎嘎字体</b>
            <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
          </div>
          <div class="inline-drawer-content">
            <label class="checkbox_label"><input type="checkbox"><span>启用嘎嘎字体</span></label>
            <button type="button" class="menu_button" aria-haspopup="dialog"><span>打开字体设置</span></button>
          </div>
        </div>`;
      powerBox=settingsEntry.querySelector('input');
      powerBox.checked=enabled;
      powerBox.onchange=()=>togglePlugin(powerBox.checked);
      settingsEntry.querySelector('button').addEventListener('click',openPanel);
    }
    mountEntries();
    if(isTT){
      window.addEventListener('pageshow',checkHost);
      doc.addEventListener('visibilitychange',checkHost);
      doc.addEventListener('click',lateMenu,true);
      const delays=[400,1200,3000,6000];
      function retryMount(){
        if(disposed)return;
        checkHost();
        if(delays.length&&(!settingsEntry.isConnected||!menuEntry.isConnected||!watched?.chat))
          mountTimer=window.setTimeout(retryMount,delays.shift());
      }
      retryMount();
    }
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    if(isTT){
      window.clearTimeout(mountTimer);
      window.clearTimeout(hostTimer);
      hostObserver?.disconnect();watched=null;
      window.removeEventListener('pageshow',checkHost);
      doc.removeEventListener('visibilitychange',checkHost);
      doc.removeEventListener('click',lateMenu,true);
    }
    settingsEntry?.remove();
    fonts?.dispose();typography?.destroy();
    prefs?.close();
    dialog?.remove();
    menuEntry?.remove();
    menuStyle?.remove();
    if(host?.[singleton]?.dispose===dispose)delete host[singleton];
    window.removeEventListener('pagehide',onHide);
  }
  function onHide(event){
    fonts?.flushSizes();
    if(!event.persisted)dispose();
  }
  window.addEventListener('pagehide',onHide);
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',start,{once:true});
  }else start();
})();
