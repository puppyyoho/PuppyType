import {checksum,maxFontBytes,readZip} from './font-zip.js';

function makeZip(){
  const parts=[],directory=[];
  let offset=0,count=0;
  function append(path,data){
    if(data.byteLength>maxFontBytes||offset+data.byteLength>0xff000000||count>=9999)throw Error('备份过大，请先精简字体库');
    const name=new TextEncoder().encode(path);
    const l=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46));
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,2048,true);
    l.setUint32(14,checksum(data),true);
    l.setUint32(18,data.byteLength,true);l.setUint32(22,data.byteLength,true);l.setUint16(26,name.length,true);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);
    new Uint8Array(c.buffer).set(new Uint8Array(l.buffer,4),6);
    c.setUint32(42,offset,true);
    parts.push(l,name,new Blob([data]));directory.push(c,name);
    offset+=30+name.length+data.byteLength;count++;
  }
  function finish(){
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);end.setUint16(8,count,true);end.setUint16(10,count,true);
    end.setUint32(12,directory.reduce((n,v)=>n+v.byteLength,0),true);end.setUint32(16,offset,true);
    return new Blob([...parts,...directory,end],{type:'application/zip'});
  }
  return {append,finish};
}

export async function archive(data,fileStore,full,progress){
  const json=JSON.stringify(data,null,2);
  if(!full)return new Blob([json],{type:'application/json'});
  const zip=makeZip();
  zip.append('puppytype.json',new TextEncoder().encode(json));
  for(const [i,e] of data.entries.entries()){
    if(e.kind!=='file')continue;
    progress('正在打包「'+e.name+'」');
    const bytes=await fileStore('get',e.id);
    if(!bytes)throw Error('本地文件缺失，无法完整备份「'+e.name+'」');
    zip.append('fonts/'+i+'.bin',bytes);
  }
  return zip.finish();
}

export async function prepare(file,old,replace,store,progress,signal,fontKeys=['zh','en','ko','num']){
  const zip=file.type==='application/zip'||/\.zip$/i.test(file.name||'')?await readZip(file,true):null;
  const items=new Map(zip?.map(item=>[item.name,item]));
  const meta=items.get('puppytype.json');
  if(zip&&!meta)throw Error('压缩包内没有 PuppyType 设置');
  if((meta||file).size>12*1024*1024)throw Error('设置文件过大');
  const data=JSON.parse(meta?new TextDecoder().decode(await meta.read(signal)):await file.text());
  const check=(pass,msg='备份格式不正确')=>{if(!pass)throw Error(msg);};
  check(data.format==='PuppyType/1'&&Array.isArray(data.entries)&&Array.isArray(data.presets)&&Array.isArray(data.stars)&&Array.isArray(data.bindings)&&data.current?.extras);
  const fresh=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,11);
  const entries=replace?[]:[...old.entries], staged=[],ids=new Map(),missing=[];
  function remap(id){return typeof id==='string'&&/^zeoseven-\d+$/.test(id)?id:ids.get(id)||'';}
  try{
    for(const [i,e] of data.entries.entries()){
      signal.throwIfAborted();
      check(typeof e?.id==='string'&&!ids.has(e.id)&&typeof e.name==='string'&&typeof e.family==='string');
      const item={id:'f'+fresh(),family:e.family,name:e.name,url:''};
      let same;
      if(e.kind==='file'){
        item.kind='file';
        const part=items.get(i+'.bin');
        if(zip){
          check(part,'缺少字体文件「'+e.name+'」');
          progress('校验「'+e.name+'」');
          const bytes=await part.read(signal);
          item.fileKey=part.size+':'+part.crc;
          for(const candidate of old.entries){
            if(candidate.kind!=='file'||(candidate.fileKey && candidate.fileKey!==item.fileKey))continue;
            const prev=await store('get',candidate.id);
            if(prev?.byteLength!==bytes.byteLength)continue;
            let j=0;const a=new Uint8Array(prev),b=new Uint8Array(bytes);
            while(j<a.length&&a[j]===b[j])j++;
            if(j===a.length){same=candidate;break;}
          }
          if(!same){
            await new FontFace('PuppyRestore',bytes).load();
            await store('put',item.id,bytes);staged.push(item.id);
          }
        }else{
          same=old.entries.find(c=>c.kind==='file' && (e.fileKey?c.fileKey===e.fileKey:c.family===e.family));
          if(!same||!await store('get',same.id)){missing.push(e.name);ids.set(e.id,'');continue;}
        }
      }else{
        const url=new URL(e.url);
        check(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password,'不支持的字体网址');
        item.url=url.href;
        same=entries.find(c=>c.url===item.url&&c.family===item.family);
      }
      if(same)item.id=same.id;
      ids.set(e.id,item.id);
      if(!entries.some(c=>c.id===item.id))entries.push(item);
    }
    const mapLayout=p=>{
      check(p?.extras&&p.reading&&p.inks&&p.decor);
      const v=structuredClone(p);
      v.active=remap(p.active);v.quoteId=remap(p.quoteId);
      for(const key of fontKeys)v.extras[key]=remap(p.extras[key]);
      for(const rule of v.plus?.rules||[])rule.font=remap(rule.font);
      for(const k of ['char','user']){
        const r=v.plus?.names?.[k];
        if(r && typeof r==='object')r.font=remap(r.font);
      }
      return v;
    };
    const presets=replace?[]:[...old.presets],pids=new Map();
    for(const p of data.presets){
      check(typeof p?.id==='string'&&typeof p.name==='string');
      const id='p'+fresh();pids.set(p.id,id);
      presets.push({id,name:p.name.slice(0,48),data:mapLayout(p.data)});
    }
    const current=mapLayout(data.current);
    if(!replace)presets.push({id:'p'+fresh(),name:'备份中的搭配',data:current});
    const bindings=new Map(replace?[]:old.bindings);
    for(const [key,value] of data.bindings)if(typeof key==='string'&&pids.has(value)&&!bindings.has(key))bindings.set(key,pids.get(value));
    const clock={...old.clock};
    if(replace){
      const time=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
      const c=data.clock||{};
      Object.assign(clock,{cycle:c.cycle===true,dayStart:time(c.dayStart)?c.dayStart:'07:00',nightStart:time(c.nightStart)?c.nightStart:'19:00',day:pids.get(c.day)||'',night:pids.get(c.night)||''});
    }
    const list=a=>Array.isArray(a)?a.map(remap).filter(Boolean):[];
    const groups=new Map(replace?[]:old.groups);
    for(const [name,values] of data.groups||[]){
      check(typeof name==='string'&&name.trim());
      groups.set(name,[...new Set([...(groups.get(name)||[]),...list(values)])]);
    }
    const join=(a,b)=>[...new Set([...(replace?[]:a),...list(b)])];
    return {entries,current:replace?current:old.current,presets,clock,bindings:[...bindings],stars:join(old.stars,data.stars),
      recent:join(old.recent,data.recent).slice(0,20),groups:[...groups],missing,staged,warm:replace?remap(data.warm):old.warm,
      baseline:replace?(data.baseline?mapLayout(data.baseline):null):old.baseline};
  }catch(error){
    for(const id of staged)await store('delete',id).catch(()=>{});
    throw error;
  }
}
