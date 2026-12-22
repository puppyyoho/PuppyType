const prefix='gaga-font-library-v1';
const legacyKeys=['puppytype.enabled', ...[
  '', '-warm', '-quote-v1', '-regions-v1', '-type-quote-v1', '-colors-v1',
  '-page-palette-v1', '-page-palette-v1-source', '-reading-v1', '-studio-v1', '-previous'
].map(s=>prefix+s)];

function legacy(win){
  const entries=new Map();
  for(const key of legacyKeys){
    const value=win.localStorage.getItem(key);
    if(value!==null)entries.set(key,value);
  }
  return entries;
}

function connect(win){
  return new Promise((resolve,reject)=>{
    const request=win.indexedDB.open('PuppyType',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('settings',{keyPath:'key'});
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      db.onversionchange=()=>db.close();
      resolve(db);
    };
  });
}

function transaction(db,run){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('settings','readwrite');
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error||Error('设置未写入，请检查浏览器存储空间。'));
    try{run(tx.objectStore('settings'));}
    catch(error){tx.abort();reject(error);}
  });
}

async function load(win,db){
  // Serialize first launch across tabs. Never delete an old value before commit.
  let copied,cache;
  await transaction(db,store=>{
    const marker=store.get('migration');
    marker.onsuccess=()=>{
      if(!marker.result){
        try{copied=legacy(win);}
        catch{store.transaction.abort();return;}
        for(const [key,value] of copied)store.add({key,value});
        store.add({key:'migration',value:'1'});
      }
      const read=store.getAll();
      read.onsuccess=()=>{
        cache=new Map(read.result.map(({key,value})=>[key,value]));
        if(copied)for(const [key,value] of copied){
          if(cache.get(key)!==value){store.transaction.abort();break;}
        }
      };
    };
  });
  if(copied)for(const [key,value] of copied){
    try{if(win.localStorage.getItem(key)===value)win.localStorage.removeItem(key);}
    catch{/* A retained copy is safer than retrying cleanup on a later launch. */}
  }
  return cache;
}

export async function openPreferences(win,report){
  let db,cache;
  try{
    db=await connect(win);
    cache=await load(win,db);
  }catch(error){
    db?.close();
    db=null;
    console.warn('[PuppyType] 无法读取或迁移本机设置',error);
    try{cache=legacy(win);}catch{cache=new Map();}
    report('无法打开设置数据库。旧数据未清除，本次更改仅在当前页面有效。');
  }

  // Batch synchronous changes from the same action without a delayed save timer.
  const dirty=new Map();
  let scheduled=false,pending=Promise.resolve(true),restoring=false;
  function write(records){
    return transaction(db,store=>{
      for(const record of records)store.put(record);
    });
  }
  function flush(){
    if(!db)return Promise.resolve(false);
    if(!scheduled)return pending;
    scheduled=false;
    const changes=[...dirty.values()];
    pending=write(changes).then(()=>{
      // Later edits can have the same value but belong to a different transaction.
      for(const record of changes)if(dirty.get(record.key)===record)dirty.delete(record.key);
      report('');
      return true;
    },error=>{
      console.warn('[PuppyType] 设置写入失败',error);
      report('本次更改尚未保存，请检查浏览器存储空间，或先导出备份。');
      return false;
    });
    return pending;
  }
  return {
    getItem(key){return cache.get(key)??null;},
    setItem(key,value){
      if(restoring)return;
      if(cache.get(key)===value&&!dirty.has(key))return;
      cache.set(key,value);
      if(!db)return;
      dirty.set(key,{key,value});
      if(!scheduled){scheduled=true;queueMicrotask(flush);}
    },
    flush,
    async replace(values){
      if(!db)throw Error('设置数据库不可用，无法保存更改。');
      restoring=true;
      try{
        await flush();
        const changes=new Map(dirty);
        for(const [key,value] of values)changes.set(key,{key,value});
        await write(changes.values());
        for(const [key,value] of values)cache.set(key,value);
        dirty.clear();
        report('');
      }finally{restoring=false;}
    },
    close(){flush();db?.close();}
  };
}
