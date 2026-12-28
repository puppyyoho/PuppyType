import {catalogPattern,autoIndex} from './word-packs.js';

export const wrapTypes=[
  ['圆括号','（）()','#427d71'],['方括号','［］[]','#546e9a'],
  ['方头括号','【】','#966147'],['单直角引号','「」','#90638b'],
  ['双直角引号','『』','#7661a3'],['双引号','“”','#ad566d'],
  ['书名号','《》','#896a35'],['花括号','｛｝{}','#397985']
];

// Match first so an unfinished reply never colors the rest of a paragraph.
function wrapRanges(nodes,types,signs,skip){
  const ranges=new Map(),opens=new Map(),closes=new Map();
  for(const id of types){
    const chars=wrapTypes[id][1];
    for(let i=0;i<chars.length;i+=2){
      opens.set(chars[i],id);closes.set(chars[i+1],id);
    }
  }
  const stack=[],marks=new Map();
  let block;
  for(const node of nodes){
    const el=node.parentElement;
    if(skip&&el.closest(skip)){stack.length=0;continue;}
    const parent=el.closest('p,div,li,td,th,blockquote,section,article,summary,h1,h2,h3,h4,h5,h6');
    if(block!==parent){stack.length=0;block=parent;}
    const value=node.nodeValue;
    for(let i=0;i<value.length;i++){
      const ch=value[i],start=opens.get(ch),top=stack[stack.length-1];
      if(start===undefined&&(!top||closes.get(ch)!==top.id))continue;
      const token={i,id:start};
      if(!marks.has(node))marks.set(node,[]);
      marks.get(node).push(token);
      if(start!==undefined)stack.push(token);
      else {token.matched=top.matched=true;stack.pop();}
    }
  }
  stack.length=0;
  for(const node of nodes){
    let pos=0;
    const add=end=>{
      if(!stack.length||pos>=end)return;
      if(!ranges.has(node))ranges.set(node,[]);
      ranges.get(node).push({start:pos,end,id:stack[stack.length-1]});
    };
    for(const token of marks.get(node)||[]){
      if(!token.matched)continue;
      const open=token.id!==undefined;
      add(token.i+Number(!open&&signs));
      if(open)stack.push(token.id);else stack.pop();
      pos=token.i+Number(!open||!signs);
    }
    add(node.nodeValue.length);
  }
  return ranges;
}

export function speakerNames(ctx){
  return {user:String(ctx?.name1||ctx?.userName||'').trim(),
    char:String(ctx?.name2||ctx?.characters?.[ctx?.characterId]?.name||'').trim()};
}

export function keywordEngine(page,ctx,ensureFont){
  let observer,visibility,chat,signature='',matchers,frame,dirtyTimer;
  let painted=new WeakSet(),batch='';
  const queue=new Set(),visible=new Set(),tracked=new Set();
  let selector='.mes_text';
  const mark='span[data-pt-word],span[data-pt-wrap]';
  let wraps=[],signs=false,skipWrap='';
  let low=false,skipWords='',inProgress=false;
  const ignore='a,code,pre,button,textarea,script,style,svg,select,[contenteditable]:not([contenteditable="false"]),.mes_edit_textarea';
  function clear(box){
    const parents=new Set();
    for(const tag of box.querySelectorAll(mark)){
      parents.add(tag.parentNode);
      if(tag.dataset.ptOriginal!==undefined && tag.textContent===tag.dataset.ptDisplay){
        tag.textContent=tag.dataset.ptOriginal;
      }
      tag.replaceWith(...tag.childNodes);
    }
    parents.forEach(p=>p.normalize());
  }
  function highlight(box){
    if(!box.isConnected||!matchers||painted.has(box))return;
    painted.add(box);
    clear(box);
    if(box.closest(ignore))return;
    const role=box.closest('.mes')?.getAttribute('is_user')?.toLowerCase()==='true'?'user':'char';
    const {matcher,byTerm}=matchers[role];
    const wrap=wraps.length&&box.matches('.mes_text');
    if(!matcher&&!batch&&!wrap)return;
    const walker=page.createTreeWalker(box,4);
    const nodes=[];
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(node.nodeValue.trim()&&!node.parentElement.closest(ignore))nodes.push(node);
    }
    const ranges=wrap?wrapRanges(nodes,wraps,signs,skipWrap):null;
    for(const node of nodes){
      const runs=ranges?.get(node);
      const words=(matcher||batch)&&!(skipWords&&node.parentElement.closest(skipWords));
      if(!runs&&!words)continue;
      const value=node.nodeValue;
      let last=0,frag,run=0;
      function append(start,end,word){
        if(!runs){
          if(word||start<end)frag.append(word||value.slice(start,end));
          return;
        }
        while(start<end){
          while(runs[run]?.end<=start)run++;
          const r=runs[run];
          if(word){
            if(r&&r.start<=start&&end<=r.end)word.dataset.ptWrap=r.id;
            frag.append(word);return;
          }
          if(!r||start<r.start){
            const until=r?Math.min(r.start,end):end;
            frag.append(value.slice(start,until));start=until;
          }else{
            const span=page.createElement('span');
            span.dataset.ptWrap=r.id;
            const until=Math.min(end,r.end);
            span.textContent=value.slice(start,until);
            frag.append(span);start=until;
          }
        }
      }
      // Manual matches reserve their entire range before automatic matching.
      function gap(end){
        if(end<=last)return;
        const chunk=value.slice(last,end);
        let cursor=0;
        if(batch&&words){
          for(const found of chunk.matchAll(catalogPattern())){
            frag??=page.createDocumentFragment();
            append(last+cursor,last+found.index);
            const span=page.createElement('span');
            span.dataset.ptWord='auto-'+autoIndex(found[0],batch);
            span.textContent=found[0];append(last+found.index,last+found.index+found[0].length,span);
            cursor=found.index+found[0].length;
          }
        }
        if(runs)frag??=page.createDocumentFragment();
        if(frag)append(last+cursor,end);
      }
      for(const found of words&&matcher?value.matchAll(matcher):[]){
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
        span.textContent=rule.nickname||found[0];append(found.index,found.index+found[0].length,span);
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
    low=config.low;skipWords=config.skip;
    wraps=config.wraps||[];signs=config.signs;skipWrap=config.skipWrap;
    if(!nextChat||(!rules.length&&!nextBatch&&!wraps.length))return;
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
