import {catalogPattern,autoIndex} from './word-packs.js';

export function speakerNames(ctx){
  return {user:String(ctx?.name1||ctx?.userName||'').trim(),
    char:String(ctx?.name2||ctx?.characters?.[ctx?.characterId]?.name||'').trim()};
}

export function keywordEngine(page,ctx,ensureFont){
  let observer,visibility,chat,signature='',matchers,frame,dirtyTimer;
  let painted=new WeakSet(),batch='';
  const queue=new Set(),visible=new Set(),tracked=new Set();
  let selector='.mes_text';
  const mark='span[data-pt-word]';
  let split=false,low=false,skipWords='',excluded='',inProgress=false;
  const speech='span[data-pt-speech]';
  const dialogue=/“[^”\n]+”|「[^」\n]+」|『[^』\n]+』|"[^"\n]+"/gu;
  const ignore='a,code,pre,button,textarea,script,style,svg,select,[contenteditable]:not([contenteditable="false"]),.mes_edit_textarea';
  function clear(box){
    const parents=new Set();
    for(const tag of box.querySelectorAll(mark+','+speech)){
      parents.add(tag.parentNode);
      if(tag.dataset.ptOriginal!==undefined && tag.textContent===tag.dataset.ptDisplay){
        tag.textContent=tag.dataset.ptOriginal;
      }
      tag.replaceWith(...tag.childNodes);
    }
    parents.forEach(p=>p.normalize());
  }
  function separate(box){
    const walker=page.createTreeWalker(box,4),texts=[];
    while(walker.nextNode()){
      const n=walker.currentNode;
      if(/[“「『"]/.test(n.data)&&!n.parentElement.closest(ignore+',q,blockquote,.quote,details,table,aside,'+excluded))texts.push(n);
    }
    for(const n of texts){
      let last=0;
      const frag=page.createDocumentFragment();
      for(const m of n.data.matchAll(dialogue)){
        const span=page.createElement('span');
        span.dataset.ptSpeech='';span.textContent=m[0];
        frag.append(n.data.slice(last,m.index),span);
        last=m.index+m[0].length;
      }
      if(last){frag.append(n.data.slice(last));n.replaceWith(frag);}
    }
  }
  function highlight(box){
    if(!box.isConnected||!matchers||painted.has(box))return;
    painted.add(box);
    clear(box);
    if(box.closest(ignore))return;
    if(split&&box.matches('.mes_text'))separate(box);
    const role=box.closest('.mes')?.getAttribute('is_user')?.toLowerCase()==='true'?'user':'char';
    const {matcher,byTerm}=matchers[role];
    if(!matcher&&!batch)return;
    const walker=page.createTreeWalker(box,4);
    const nodes=[];
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(node.nodeValue.trim()&&!node.parentElement.closest(skipWords?ignore+','+skipWords:ignore))nodes.push(node);
    }
    for(const node of nodes){
      const value=node.nodeValue;
      let last=0,frag;
      // Manual matches reserve their entire range before automatic matching.
      function gap(end){
        if(end<=last)return;
        const chunk=value.slice(last,end);
        let cursor=0;
        if(batch){
          for(const found of chunk.matchAll(catalogPattern())){
            frag??=page.createDocumentFragment();
            frag.append(chunk.slice(cursor,found.index));
            const span=page.createElement('span');
            span.dataset.ptWord='auto-'+autoIndex(found[0],batch);
            span.textContent=found[0];frag.append(span);
            cursor=found.index+found[0].length;
          }
        }
        if(frag)frag.append(chunk.slice(cursor));
      }
      for(const found of matcher?value.matchAll(matcher):[]){
        const rule=byTerm.get(found[0]);
        if(!rule)continue;
        frag??=page.createDocumentFragment();
        gap(found.index);
        const span=page.createElement('span');
        span.dataset.ptWord=String(rule.index);
        if(rule.nickname && rule.nickname!==found[0]){
          span.dataset.ptOriginal=found[0];
          span.dataset.ptDisplay=rule.nickname;
        }
        span.textContent=rule.nickname||found[0];frag.append(span);
        if(rule.font)ensureFont(rule.font);
        last=found.index+found[0].length;
      }
      gap(value.length);
      if(frag)node.replaceWith(frag);
    }
  }
  function schedule(box){
    if(!visible.has(box))return;
    if(low&&inProgress){dirty.add(box);return;}
    queue.add(box);
    if(!frame)frame=requestAnimationFrame(flush);
  }
  function flush(){
    frame=0;
    if(!observer)return;
    const start=performance.now();
    // Disconnect only for our synchronous DOM edits to avoid observing our own wrappers.
    const records=observer.takeRecords();
    if(records.length)changes(records);
    observer.disconnect();
    try{
      for(const box of queue){
        queue.delete(box);
        if(visible.has(box))highlight(box);
        if(performance.now()-start>(low?3:7))break;
      }
    }finally{
      observer.observe(chat,{childList:true,subtree:true,characterData:true});
      if(queue.size&&!frame)frame=requestAnimationFrame(flush);
    }
  }
  function track(box){
    if(tracked.has(box))return;
    tracked.add(box);
    if(visibility)visibility.observe(box);
    else {visible.add(box);schedule(box);}
  }
  const dirty=new Set();
  function changes(records){
    for(const r of records){
      const el=r.target.nodeType===1?r.target:r.target.parentElement;
      const box=el?.closest(selector);
      if(box){painted.delete(box);dirty.add(box);continue;}
      for(const n of r.addedNodes){
        if(n.nodeType!==1)continue;
        if(n.matches(selector))track(n);
        n.querySelectorAll(selector).forEach(track);
      }
      for(const n of r.removedNodes){
        if(n.nodeType!==1||n.isConnected)continue;
        const untrack=b=>{visibility?.unobserve(b);tracked.delete(b);visible.delete(b);dirty.delete(b);queue.delete(b);painted.delete(b);clear(b);};
        if(n.matches(selector))untrack(n);
        n.querySelectorAll(selector).forEach(untrack);
      }
    }
    if(low&&dirty.size){clearTimeout(dirtyTimer);dirtyTimer=0;}
    if(dirty.size&&!dirtyTimer&&!(low&&inProgress))dirtyTimer=setTimeout(()=>{
      dirtyTimer=0;dirty.forEach(schedule);dirty.clear();
    },low?550:130);
  }
  function stop(){
    observer?.disconnect();visibility?.disconnect();
    clearTimeout(dirtyTimer);cancelAnimationFrame(frame);
    if(chat)clear(chat);
    tracked.clear();visible.clear();queue.clear();dirty.clear();
    painted=new WeakSet();batch='';
    dirtyTimer=frame=0;signature='';chat=observer=visibility=matchers=null;
  }
  function update(rules,nextBatch='',config={}){
    const context=ctx(), nextChat=page.getElementById('chat');
    const values=speakerNames(context);
    const key=JSON.stringify([rules.map(r=>[r.enabled,r.words,r.scope,r.font,r.nickname]),values,config]);
    if(key===signature&&chat===nextChat){
      if(batch!==nextBatch){
        batch=nextBatch;
        painted=new WeakSet();
        visible.forEach(schedule);
      }
      return;
    }
    stop();
    selector=config.reasoning?'.mes_text,:is(.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"]):not(.mes_text *)':'.mes_text';
    split=config.split;low=config.low;skipWords=config.skip;excluded=config.cards||'details';
    if(!nextChat||(!rules.length&&!nextBatch&&!split))return;
    batch=nextBatch;
    const groups={user:new Map(),char:new Map()};
    rules.forEach((rule,index)=>{
      if(!rule.enabled)return;
      for(const raw of rule.words.split(/[,，、\n]+/)){
        const word=raw.trim().replace(/\{\{(char|user)\}\}/gi,(_,k)=>values[k.toLowerCase()]);
        if(!word)continue;
        for(const [role,map] of Object.entries(groups)){
          if((rule.scope==='all'||rule.scope===role)&&(!map.has(word)||rule.speaker===role)){
            map.set(word,{font:rule.font,index,nickname:rule.nickname?.trim()||''});
          }
        }
      }
    });
    matchers={};
    for(const [role,byTerm] of Object.entries(groups)){
      const terms=[...byTerm.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
      matchers[role]={byTerm,matcher:terms.length?new RegExp(terms.join('|'),'gu'):null};
    }
    signature=key;chat=nextChat;
    observer=new MutationObserver(changes);
    if(window.IntersectionObserver)visibility=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(isIntersecting){visible.add(target);schedule(target);}
        else visible.delete(target);
      }
    },{rootMargin:low?'0px':'180px'});
    chat.querySelectorAll(selector).forEach(track);
    observer.observe(chat,{childList:true,subtree:true,characterData:true});
  }
  function generating(v){
    inProgress=v;
    if(!v&&low&&observer)changes([]);
  }
  return {update,stop,generating};
}

export function fineDecor(d,props,ink,rgba,edgeLine,strip){
  const a=rgba(d.line,d.alpha*.48),t=d.thickness;
  const svg=(w,h,body)=>'url("data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><g fill="none" stroke="${d.line}" opacity="${d.alpha/100}" stroke-width="${t}" stroke-linecap="round">${body}</g></svg>` )+'")';
  function ribbon(h,body,w=80){
    props['border-image-source']=svg(w,h+1,`<g transform="translate(0 1)">${body}</g>`);
    props['border-image-slice']=`0 0 ${h} 0`;
    props['border-image-width']=`0 0 ${h}px 0`;
    props['border-image-outset']=`0 0 ${d.gap}px 0`;
    props['border-image-repeat']='round';
  }
  switch(d.style){
    case 'aqua':
      strip(svg(240,24,`<path fill="${d.line}" opacity=".36" stroke="none" d="M1 8Q24 2 62 6T161 5L235 3L230 8L240 10L232 19Q190 15 132 21L5 20L12 17L0 14Z"/><path opacity=".44" d="M9 15Q81 8 231 12M28 19Q130 15 212 17"/>`),`calc(.64em + ${t}px)`);break;
    case 'sketch':ribbon(9,'<path d="M0 4Q10 -1 20 4T40 4Q51 0 60 4T80 4"/>');break;
    case 'pencil':ribbon(7,'<path d="M0 4L22 3L41 4L60 2.7L80 4"/><path opacity=".5" stroke-width=".7" d="M7 5L32 4M36 3L62 1M55 5L75 4"/>');break;
    case 'tape':
      strip(svg(180,32,`<path fill="${d.line}" opacity=".48" stroke="none" d="M1 3L180 0L176 6L180 11L176 16L180 23L177 27L180 30L0 32L3 27L0 23L4 19L1 14L3 9Z"/><path opacity=".4" stroke-dasharray="3 3" d="M6 28L173 26"/>`),'100%');props['padding-inline']='.25em';break;
    case 'spark':ribbon(10,`<path d="M0 5H9M23 5H32"/><path stroke="none" fill="${d.line}" d="M16 0Q16 5 21 5Q16 5 16 10Q16 5 11 5Q16 5 16 0"/>`,32);break;
    case 'lace':ribbon(11,`<path d="M0 2Q7 15 14 2T28 2M0 2H28"/><circle cx="7" cy="4" r="1"/>`,28);break;
    case 'weave':ribbon(10,'<path d="M0 5Q8 -2 16 5T32 5"/><path opacity=".66" d="M0 5Q8 12 16 5T32 5"/>',32);break;
    case 'bleed':
      strip(`radial-gradient(ellipse closest-side,${ink},${a} 65%,transparent)`,`calc(.55em + ${t}px)`);break;
    case 'folio':
      props['border-inline-start']=`${t}px double ${ink}`;
      props['padding-inline']='.38em';
      props['box-shadow']=`inset 0 -1px ${a},inset 0 1px ${a},inset 4px 0 ${a}`;
      strip(`linear-gradient(90deg,${a},transparent)`,'100%');break;
  }
}
