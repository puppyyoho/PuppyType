export const channels=['font','size','color','line','words'];
export const regions=[
  ['状态栏',':is([role="status"],[data-status],[data-status-bar],[class*="status" i],[id*="status" i],[class*="状态栏"])'],
  ['思维链',':is(.mes_reasoning,.mes_reasoning_content,.reasoning-content,[data-role="reasoning-content"])'],
  ['折叠卡片','details'],['表格','table'],['代码块',':is(pre,code)'],['自定义','']
];
export const targets={quote:'引用',body:'正文',italic:'斜体',bold:'粗体'};
export const presets=[
  ['春山','#255848','#54998b','#706598'],['落日','#a74058','#db8555','#835687'],
  ['月光','#537fbc','#9274bd','#488c9c'],['鎏金','#91612d','#c79850','#805537'],
  ['玫瑰','#a44968','#da7990','#884f95'],['雾蓝','#b5daf3','#fff1dc','#cdb7fa'],
  ['青瓷','#276e77','#8db29f','#426a73'],['樱雪','#ffb6c3','#fff2da','#eac4ff']
];
export const palette=p=>({on:false,radial:false,angle:90,stops:p.slice(1).map((color,i)=>({color,pos:i*50}))});
export const validArea=s=>typeof s==='string'&&/^[.#][\w\u0080-\uffff-]{1,72}$/.test(s)&&s.slice(1)!=='-'&&!/[0-9]/.test(s[1])&&!/^.-[0-9]/.test(s);
export function gradient(p){
  return (p.radial?'radial-gradient(circle,':'linear-gradient('+p.angle+'deg,')+
    [...p.stops].sort((a,b)=>a.pos-b.pos).map(s=>s.color+' '+s.pos+'%').join(',')+')';
}
export function defaults(){
  return {split:false,gap:.5,indent:0,align:'start',focus:'off',fade:45,band:36,speed:32,hide:false,
    low:false,compat:false,custom:'',allow:regions.map(()=>channels.map(()=>true)),
    paints:Object.fromEntries(Object.keys(targets).map((k,i)=>[k,palette(presets[i])])),saved:[]};
}
export function normalize(t){
  const v=defaults();
  if(!t||typeof t!=='object')return v;
  const num=(x,min,max,def)=>Number.isFinite(x)?Math.max(min,Math.min(max,x)):def;
  for(const k of ['split','hide','low','compat'])v[k]=t[k]===true;
  for(const [key,a,b] of [['gap',0,2],['indent',0,4],['fade',10,85],['band',10,85],['speed',5,160]])v[key]=num(t[key],a,b,v[key]);
  if(['start','center','end'].includes(t.align))v.align=t.align;
  if(['off','auto','tap'].includes(t.focus))v.focus=t.focus;
  if(validArea(t.custom))v.custom=t.custom;
  v.allow=v.allow.map((row,i)=>row.map((_,j)=>t.allow?.[i]?.[j]!==false));
  function read(p){
    if(!Array.isArray(p?.stops)||p.stops.length<2||p.stops.length>8)return null;
    if(!p.stops.every(s=>typeof s?.color==='string'&&/^#[0-9a-f]{6}$/i.test(s.color)))return null;
    return {on:p.on===true,radial:p.radial===true,angle:num(p.angle,0,360,90),
      stops:p.stops.map(s=>({color:s.color,pos:num(s.pos,0,100,0)}))};
  }
  for(const k of Object.keys(targets))v.paints[k]=read(t.paints?.[k])||v.paints[k];
  if(Array.isArray(t.saved))for(const item of t.saved.slice(0,30)){
    const p=read(item);
    if(p&&typeof item.name==='string')v.saved.push({...p,name:item.name.slice(0,30)});
  }
  return v;
}
export function exclusions(t){
  if(!t?.compat)return {};
  const result={};
  for(const [j,channel] of channels.entries()){
    const selectors=regions.map(([,sel],i)=>t.allow[i][j]?'':sel||t.custom).filter(Boolean);
    if(selectors.length)result[channel]=':is('+selectors.join(',')+')';
  }
  return result;
}

// Only live DOM elements are decorated. No message or swipe data is changed.
export function readingTools(doc){
  const win=doc.defaultView;
  let chat,config,active,mode,focusFrame=0,scrollFrame=0,button,last=0,carry=0,paused=true;
  let observed,mutations,focusKey='',picked;
  const visible=new Set(),dimmed=new Set();
  const para='.mes_text > p';
  function undim(){
    for(const p of dimmed)p.removeAttribute('data-pt-dim');
    dimmed.clear();
  }
  function paint(){
    focusFrame=0;
    if(!chat||!mode||doc.hidden)return;
    const rect=chat.getBoundingClientRect(),middle=(rect.top+rect.bottom)/2;
    const half=config.band*rect.height/200;
    const bright=new Set();
    if(mode==='tap'){
      if(!picked?.isConnected){undim();return;}
      bright.add(picked);
    }else{
      let nearest,delta=Infinity;
      for(const p of visible){
        const box=p.getBoundingClientRect();
        if(box.bottom>middle-half&&box.top<middle+half)bright.add(p);
        const dist=Math.abs((box.top+box.bottom)/2-middle);
        if(dist<delta){nearest=p;delta=dist;}
      }
      if(!bright.size&&nearest)bright.add(nearest);
    }
    for(const p of visible){
      if(bright.has(p)){if(dimmed.delete(p))p.removeAttribute('data-pt-dim');}
      else if(!dimmed.has(p)){p.dataset.ptDim='';dimmed.add(p);}
    }
  }
  function schedule(){
    if(mode&&!focusFrame)focusFrame=win.requestAnimationFrame(paint);
  }
  function untrack(p){
    observed?.unobserve(p);visible.delete(p);
    if(dimmed.delete(p))p.removeAttribute('data-pt-dim');
    if(picked===p){picked=null;schedule();}
  }
  function scan(n,add){
    if(n.nodeType!==1)return;
    const visit=p=>{if(!add)untrack(p);else if(observed)observed.observe(p);else visible.add(p);};
    if(add?n.matches(para):n.matches('p'))visit(n);
    if(n.childElementCount)n.querySelectorAll(add?para:'p').forEach(visit);
  }
  function detach(){
    mode=null;picked=null;observed?.disconnect();observed=null;mutations?.disconnect();mutations=null;
    win.cancelAnimationFrame(focusFrame);focusFrame=0;visible.clear();undim();
    chat?.removeEventListener('scroll',schedule);
    win.removeEventListener('resize',schedule);
  }
  function attach(){
    mode=config.focus;
    if(mode==='off'||!chat){mode=null;return;}
    if(win.IntersectionObserver){
      observed=new win.IntersectionObserver((items,io)=>{
        if(io!==observed)return;
        for(const {target,isIntersecting} of items){
          if(isIntersecting)visible.add(target);
          else{visible.delete(target);if(dimmed.delete(target))target.removeAttribute('data-pt-dim');}
        }
        schedule();
      },{root:chat});
    }
    scan(chat,true);
    mutations=new win.MutationObserver(records=>{
      let changed=false;
      for(const r of records){
        if(r.target.closest('p'))continue;
        for(const n of r.removedNodes)if(n.nodeType===1){scan(n,false);changed=true;}
        for(const n of r.addedNodes)if(n.nodeType===1){scan(n,true);changed=true;}
      }
      if(changed)schedule();
    });
    mutations.observe(chat,{subtree:true,childList:true});
    if(mode==='auto')chat.addEventListener('scroll',schedule,{passive:true});
    win.addEventListener('resize',schedule);schedule();
  }
  function label(){
    if(!button)return;
    button.hidden=config.hide;
    button.style.display=config.hide?'none':'inline-flex';
    button.textContent=paused?'▶ 继续':'Ⅱ 暂停';
    button.title='点击暂停或继续，双击结束';
  }
  function stop(){
    active=false;paused=true;
    win.cancelAnimationFrame(scrollFrame);scrollFrame=0;
    button?.remove();button=null;
    chat?.removeEventListener('touchmove',pause);
    chat?.removeEventListener('pointerdown',drag);
    chat?.removeEventListener('wheel',pause);
    win.removeEventListener('keydown',key);
    bindClick();
  }
  function pause(){
    if(!active||paused)return;
    paused=true;win.cancelAnimationFrame(scrollFrame);scrollFrame=0;label();
  }
  function step(now){
    if(!active||paused)return;
    if(!chat?.isConnected||doc.hidden){stop();return;}
    const dt=last?Math.min(100,now-last):0;
    if(config.low&&last&&dt<33){scrollFrame=win.requestAnimationFrame(step);return;}
    last=now;carry+=dt*config.speed/1000;
    if(carry>=1){
      const start=chat.scrollTop,move=Math.floor(carry);
      chat.scrollTo({top:start+move,behavior:'instant'});carry-=move;
      if(chat.scrollTop<=start){stop();return;}
    }
    scrollFrame=win.requestAnimationFrame(step);
  }
  function toggle(){
    if(!paused){pause();return;}
    if(!active||doc.hidden)return;
    last=carry=0;paused=false;label();scrollFrame=win.requestAnimationFrame(step);
  }
  function key(e){
    if(e.key==='Escape')stop();
    if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key))pause();
  }
  function click(e){
    if(!e.target.closest('.mes_text')||e.target.closest('a,button,input,textarea,select,summary,[role=button],[contenteditable=true],.mes_buttons')||!win.getSelection()?.isCollapsed)return;
    if(active){toggle();return;}
    if(mode==='tap'){
      const p=e.target.closest(para);
      if(p){picked=picked===p?null:p;schedule();}
    }
  }
  function bindClick(){
    chat?.removeEventListener('click',click);
    if(active||mode==='tap')chat?.addEventListener('click',click);
  }
  function drag(e){if(e.target===chat&&e.pointerType==='mouse')pause();}
  function start(){
    if(active){stop();return;}
    if(!chat||chat.scrollHeight<=chat.clientHeight)throw Error('当前聊天没有可滚动的内容。');
    const reverse=win.getComputedStyle(chat).flexDirection==='column-reverse';
    if(chat.scrollTop>=(reverse?0:chat.scrollHeight-chat.clientHeight)-.5)throw Error('已经到底了，请先向上翻到想读的位置。');
    active=true;
    button=doc.createElement('button');button.type='button';
    button.style.cssText='position:fixed;right:16px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:99999;padding:9px 15px;border:1px solid #fff6;border-radius:24px;background:#204a40;color:#fff;box-shadow:0 3px 16px #0002';
    button.onclick=toggle;button.ondblclick=stop;
    doc.body.append(button);
    chat.addEventListener('touchmove',pause,{passive:true});
    chat.addEventListener('pointerdown',drag,{passive:true});
    chat.addEventListener('wheel',pause,{passive:true});
    win.addEventListener('keydown',key);bindClick();toggle();
  }
  function update(t){
    const next=doc.getElementById('chat');
    if(next!==chat){
      stop();detach();chat?.removeEventListener('click',click);
      chat=next;focusKey='';
    }
    config=t;
    if(t.focus!==focusKey){detach();focusKey=t.focus;attach();bindClick();}
    label();schedule();
  }
  function visibility(){if(doc.hidden)pause();else schedule();}
  doc.addEventListener('visibilitychange',visibility);
  return {start,update,pause,stop,running:()=>!!active,resume:toggle,
    dispose(){stop();detach();bindClick();doc.removeEventListener('visibilitychange',visibility);}};
}
