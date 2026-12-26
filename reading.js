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
  return {focus:'off',fade:45,band:36,speed:32,hide:false,
    low:false,compat:false,custom:'',allow:regions.map(()=>channels.map(()=>true)),
    paints:Object.fromEntries(Object.keys(targets).map((k,i)=>[k,palette(presets[i])])),saved:[]};
}
export function normalize(t){
  const v=defaults();
  if(!t||typeof t!=='object')return v;
  const num=(x,min,max,def)=>Number.isFinite(x)?Math.max(min,Math.min(max,x)):def;
  for(const k of ['hide','low','compat'])v[k]=t[k]===true;
  for(const [key,a,b] of [['fade',10,85],['band',10,85],['speed',5,160]])v[key]=num(t[key],a,b,v[key]);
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

function puppyButton(doc,prefs,press){
  const win=doc.defaultView,positionKey='puppytype.scroll.position';
  const host=doc.createElement('div');
  host.id='puppytype-scroll';
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
    :host{
      all:initial;position:fixed;display:block;width:56px;height:56px;z-index:99999;
      left:clamp(calc(10px + env(safe-area-inset-left)),var(--puppy-x,calc(100% - 74px)),calc(100% - 68px - env(safe-area-inset-right)));
      top:clamp(calc(10px + env(safe-area-inset-top)),var(--puppy-y,calc(100% - 154px - env(safe-area-inset-bottom))),calc(100% - 68px - env(safe-area-inset-bottom)));
    }
    button{
      all:unset;display:grid;place-items:center;box-sizing:border-box;width:100%;height:100%;
      cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
      -webkit-tap-highlight-color:transparent;border-radius:43%;border:2px solid white;
      background:linear-gradient(150deg,#fffdf5 20%,#f3ecff 90%);
      box-shadow:0 2px 0 #c2addf,0 4px 12px #30245135,inset 0 0 0 1px #e8def5;
    }
    button:focus-visible{outline:3px solid #6f53b0;outline-offset:4px}
    button:active{transform:scale(.95)}
    button[aria-pressed=true]{background:linear-gradient(140deg,#fff6cc,#ffe3ad);box-shadow:0 2px 0 #e1ac59,0 4px 12px #38271438}
    img{width:46px;height:42px;object-fit:contain;pointer-events:none}
    i{position:absolute;bottom:-3px;right:-4px;display:grid;place-items:center;width:18px;height:18px;
      border:2px solid #fff;border-radius:50%;background:#69519e;box-shadow:0 1px 4px #29194235;pointer-events:none}
    i::after{content:"";margin-left:2px;border-left:7px solid white;border-block:5px solid transparent}
    [aria-pressed=true] i{background:#d56040}
    [aria-pressed=true] i::after{width:8px;height:8px;margin:0;border:0;border-radius:2px;background:white}
    output{position:fixed;left:50%;bottom:calc(85px + env(safe-area-inset-bottom));transform:translateX(-50%);
      width:max-content;max-width:75vw;padding:8px 14px;border-radius:16px;color:white;background:#302b43ee;
      font:14px/1.5 system-ui,sans-serif;text-align:center;pointer-events:none}
    output:empty{display:none}
  </style><button type="button"><img alt="" draggable="false"><i aria-hidden="true"></i></button><output role="status"></output>`;
  const el=root.querySelector('button'),notice=root.querySelector('output');
  root.querySelector('img').src=new URL('./puppy-scroll.png',import.meta.url).href;
  let pointer,moved=false,timer;
  function locate(x,y){
    host.style.setProperty('--puppy-x',x+'%');
    host.style.setProperty('--puppy-y',y+'%');
  }
  try{
    const pos=JSON.parse(prefs.getItem(positionKey));
    if(Number.isFinite(pos?.x)&&Number.isFinite(pos?.y))locate(pos.x,pos.y);
  }catch{}
  el.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    const box=host.getBoundingClientRect();
    moved=false;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.left,top:box.top};
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove=e=>{
    if(pointer?.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!moved&&Math.hypot(dx,dy)<6)return;
    moved=true;
    locate(100*(pointer.left+dx)/win.innerWidth,100*(pointer.top+dy)/win.innerHeight);
  };
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return;
    pointer=null;
    if(!moved)return;
    const box=host.getBoundingClientRect();
    const pos={x:100*box.left/win.innerWidth,y:100*box.top/win.innerHeight};
    locate(pos.x,pos.y);
    prefs.setItem(positionKey,JSON.stringify(pos));
  };
  function clear(){win.clearTimeout(timer);notice.textContent='';}
  el.onclick=e=>{
    if(moved&&e.detail)return;
    clear();
    try{press();}
    catch(error){notice.textContent=error.message;timer=win.setTimeout(clear,2200);}
  };
  doc.body.append(host);
  return {
    state(active,paused){
      const label=!active?'开始自动滚动':paused?'继续自动滚动':'结束自动滚动';
      el.setAttribute('aria-label',label);el.setAttribute('aria-pressed',String(active&&!paused));
      el.title=label+' · 可拖动';
    },
    remove(){clear();host.remove();}
  };
}

// Only live DOM elements are decorated. No message or swipe data is changed.
export function readingTools(doc,prefs){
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
  function label(){button?.state(active,paused);}
  function press(){
    if(!active)start();
    else if(paused)toggle();
    else stop();
  }
  function stop(){
    active=false;paused=true;
    win.cancelAnimationFrame(scrollFrame);scrollFrame=0;
    label();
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
    if(!chat||config.hide){button?.remove();button=null;}
    else button??=puppyButton(doc,prefs,press);
    if(t.focus!==focusKey){detach();focusKey=t.focus;attach();bindClick();}
    label();schedule();
  }
  function visibility(){if(doc.hidden)pause();else schedule();}
  doc.addEventListener('visibilitychange',visibility);
  return {start,update,pause,stop,running:()=>!!active,resume:toggle,
    dispose(){stop();button?.remove();button=null;detach();bindClick();doc.removeEventListener('visibilitychange',visibility);}};
}
