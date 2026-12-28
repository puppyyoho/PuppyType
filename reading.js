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
  return {focus:'off',fade:45,band:36,speed:32,showPet:false,petSize:52,petFade:15,petDock:true,
    low:false,compat:false,custom:'',allow:regions.map(()=>channels.map(()=>true)),
    paints:Object.fromEntries(Object.keys(targets).map((k,i)=>[k,palette(presets[i])])),saved:[]};
}
export function normalize(t){
  const v=defaults();
  if(!t||typeof t!=='object')return v;
  const num=(x,min,max,def)=>Number.isFinite(x)?Math.max(min,Math.min(max,x)):def;
  for(const k of ['showPet','low','compat'])v[k]=t[k]===true;
  v.petDock=t.petDock!==false;
  for(const [key,a,b] of [['fade',10,85],['band',10,85],['speed',5,160],['petSize',36,80],['petFade',0,70]])v[key]=num(t[key],a,b,v[key]);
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
      all:initial;position:fixed;display:block;z-index:99999;
      --size:var(--puppy-size,52px);--height:max(48px,var(--size));--inset:10px;
      --left:calc(var(--inset) + env(safe-area-inset-left));--right:calc(var(--inset) + env(safe-area-inset-right));
      width:var(--size);height:var(--height);
      left:clamp(var(--left),calc(var(--puppy-x,100%) - var(--size)/2),calc(100% - var(--size) - var(--right)));
      top:clamp(calc(10px + env(safe-area-inset-top)),calc(var(--puppy-y,100% - 126px - env(safe-area-inset-bottom)) - var(--height)/2),calc(100% - var(--height) - 10px - env(safe-area-inset-bottom)));
    }
    :host([data-edge=left]){left:var(--left)}
    :host([data-edge=right]){left:auto;right:var(--right)}
    :host([data-folded]){--inset:0px;--height:clamp(52px,calc(var(--size) + 10px),72px);width:26px}
    button{
      all:unset;display:grid;place-items:center;box-sizing:border-box;width:100%;height:100%;
      cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
      -webkit-tap-highlight-color:transparent;border-radius:43%;opacity:var(--puppy-opacity,1);
    }
    span{
      position:relative;display:grid;place-items:center;box-sizing:border-box;width:var(--size);height:var(--size);
      pointer-events:none;border-radius:43%;border:2px solid white;
      background:linear-gradient(150deg,#fffdf5 20%,#f3ecff 90%);
      box-shadow:0 2px 0 #c2addf,0 4px 12px #30245135,inset 0 0 0 1px #e8def5;
    }
    button:focus-visible{outline:3px solid #6f53b0;outline-offset:4px}
    button:active{transform:scale(.95)}
    button[aria-pressed=true] span{background:linear-gradient(140deg,#fff6cc,#ffe3ad);box-shadow:0 2px 0 #e1ac59,0 4px 12px #38271438}
    img{width:calc(var(--size)*.82);height:calc(var(--size)*.75);object-fit:contain;pointer-events:none}
    i{position:absolute;bottom:-3px;right:-4px;display:grid;place-items:center;width:max(14px,calc(var(--size)*.32));aspect-ratio:1;
      border:2px solid #fff;border-radius:50%;background:#69519e;box-shadow:0 1px 4px #29194235;pointer-events:none}
    i::after{content:"";margin-left:2px;border-left:7px solid white;border-block:5px solid transparent}
    [aria-pressed=true] i{background:#d56040}
    [aria-pressed=true] i::after{width:8px;height:8px;margin:0;border:0;border-radius:2px;background:white}
    .peek,:host([data-folded]) span{display:none}
    :host([data-folded]) .peek{
      display:block;width:26px;height:var(--height);object-position:right center;
      filter:drop-shadow(0 1px 1px #0002)
    }
    :host([data-folded][data-edge=left]) .peek{transform:scaleX(-1)}
    :host([data-folded]) button[aria-pressed=true]::after{
      content:"";position:absolute;top:1px;right:9px;width:5px;height:5px;
      border:1px solid white;border-radius:50%;background:#ed8044;pointer-events:none
    }
    :host([data-edge=left]) button[aria-pressed=true]::after{right:auto;left:9px}
    @media (prefers-reduced-motion:no-preference){
      :host([data-folded]) button{animation:slide .16s ease-out}
      :host([data-edge=left]) button{--from:-10px}
      @keyframes slide{from{transform:translateX(var(--from,10px))}}
    }
    output{position:fixed;left:50%;bottom:calc(85px + env(safe-area-inset-bottom));transform:translateX(-50%);
      width:max-content;max-width:75vw;padding:8px 14px;border-radius:16px;color:white;background:#302b43ee;
      font:14px/1.5 system-ui,sans-serif;text-align:center;pointer-events:none}
    output:empty{display:none}
  </style><button type="button"><span><img alt="" draggable="false"><i aria-hidden="true"></i></span><img class="peek" alt="" draggable="false"></button><output role="status"></output>`;
  const el=root.querySelector('button'),notice=root.querySelector('output');
  root.querySelector('span img').src=new URL('./puppy-scroll.png',import.meta.url).href;
  root.querySelector('.peek').src=new URL('./puppy-peek.png',import.meta.url).href;
  let pointer,moved=false,timer,idle,edge='right',folded=false,dock,size,fade,action='开始自动滚动';
  function locate(x,y){
    host.style.setProperty('--puppy-x',x+'%');
    host.style.setProperty('--puppy-y',y+'%');
  }
  try{
    const pos=JSON.parse(prefs.getItem(positionKey));
    if(Number.isFinite(pos?.x)&&Number.isFinite(pos?.y)){
      // Older versions saved the top left of a 56 px button.
      const x=pos.x+(pos.center?0:2800/win.innerWidth);
      locate(x,pos.y+(pos.center?0:2800/win.innerHeight));
      edge=x<50?'left':'right';
    }
  }catch{}
  function describe(){
    const label=folded?'展开小狗 · '+action:action;
    el.setAttribute('aria-label',label);
    el.title=label;
  }
  function fold(value){
    folded=value;
    host.toggleAttribute('data-folded',value);
    describe();
  }
  function scheduleFold(){
    win.clearTimeout(idle);
    if(dock&&!pointer&&!folded)idle=win.setTimeout(()=>fold(true),3000);
  }
  function snap(){
    if(dock)host.dataset.edge=edge;
    else delete host.dataset.edge;
    scheduleFold();
  }
  el.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    win.clearTimeout(idle);
    const box=host.getBoundingClientRect();
    moved=false;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,cx:box.left+box.width/2,cy:box.top+box.height/2};
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove=e=>{
    if(pointer?.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!moved&&Math.hypot(dx,dy)<6)return;
    if(!moved){moved=true;fold(false);delete host.dataset.edge;}
    locate(100*(pointer.cx+dx)/win.innerWidth,100*(pointer.cy+dy)/win.innerHeight);
  };
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return;
    pointer=null;
    if(!moved){scheduleFold();return;}
    const box=host.getBoundingClientRect();
    const pos={x:100*(box.left+box.width/2)/win.innerWidth,y:100*(box.top+box.height/2)/win.innerHeight,center:true};
    edge=pos.x<50?'left':'right';
    locate(pos.x,pos.y);
    snap();
    prefs.setItem(positionKey,JSON.stringify(pos));
  };
  function clear(){win.clearTimeout(timer);notice.textContent='';}
  el.onclick=e=>{
    if(moved&&e.detail)return;
    clear();
    if(folded){fold(false);scheduleFold();return;}
    scheduleFold();
    try{press();}
    catch(error){notice.textContent=error.message;timer=win.setTimeout(clear,2200);}
  };
  doc.body.append(host);
  return {
    configure(t,reattach){
      if(reattach&&!host.isConnected&&doc.body){
        const copy=doc.getElementById(host.id);
        if(copy)copy.replaceWith(host);else doc.body.append(host);
      }
      if(size===t.petSize&&fade===t.petFade&&dock===t.petDock)return;
      size=t.petSize;fade=t.petFade;dock=t.petDock;
      host.style.setProperty('--puppy-size',size+'px');
      host.style.setProperty('--puppy-opacity',1-fade/100);
      fold(false);snap();
    },
    state(active,paused){
      action=!active?'开始自动滚动':paused?'继续自动滚动':'结束自动滚动';
      el.setAttribute('aria-pressed',String(active&&!paused));
      describe();
    },
    remove(){clear();win.clearTimeout(idle);pointer=null;host.remove();}
  };
}

// Only live DOM elements are decorated. No message or swipe data is changed.
export function readingTools(doc,prefs,reattach=false){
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
    if(!chat||!config.showPet){button?.remove();button=null;}
    else{
      button??=puppyButton(doc,prefs,press);
      button.configure(t,reattach);
    }
    if(t.focus!==focusKey){detach();focusKey=t.focus;attach();bindClick();}
    label();schedule();
  }
  function visibility(){if(doc.hidden)pause();else schedule();}
  doc.addEventListener('visibilitychange',visibility);
  return {start,update,pause,stop,running:()=>!!active,resume:toggle,
    dispose(){stop();button?.remove();button=null;detach();bindClick();doc.removeEventListener('visibilitychange',visibility);}};
}
