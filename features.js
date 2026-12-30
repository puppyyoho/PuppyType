import {defaults,regions,channels,targets,presets,palette,gradient,validArea} from './reading.js';

export function features(root,api,{section,node}){
  const current=()=>api.options().tools;
  const copy=x=>JSON.parse(JSON.stringify(x));
  const set=(key,value,save=true)=>api.set('tools',{...current(),[key]:value},save);
  const btn=(id,title)=>'<button type="button" id="pt-x-'+id+'">'+title+'</button>';
  const field=(id,label)=>'<label class="pt-check"><input type="checkbox" data-tool="'+id+'">'+label+'</label>';
  const slider=(id,label,min,max,step,unit)=>'<label>'+label+'<output data-for="'+id+'" data-unit="'+unit+'"></output><input type="range" data-tool="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
  const select=(id,label,items)=>'<label>'+label+'<select data-tool="'+id+'">'+items.map(([key,title])=>'<option value="'+key+'">'+title+'</option>').join('')+'</select></label>';
  const block=inner=>'<div class="pt-block pt-x">'+inner+'</div>';
  const style=node('style',`
    .pt-x{gap:10px}.pt-x small{display:block;line-height:1.6}
    .pt-x label{font-size:14px}.sheet .pt-x input[type=range]{accent-color:var(--pt-a)}.pt-x label select{margin-top:5px}
    .pt-x :is(button,select,input){min-width:0}.pt-x label input[type=range]{width:100%;display:block}
    .pt-x output{font-variant-numeric:tabular-nums}
    .pt-dog-options{display:grid;grid-template-columns:minmax(0,1fr) 88px;align-items:center;gap:6px 12px}
    .pt-dog-options label{grid-column:1}
    .pt-dog-options aside{grid-area:1/2/3/3;display:grid;place-items:center;height:96px;border-radius:16px;background:linear-gradient(140deg,#c4b9d9,#f3d6c0)}
    #pt-x-dog{box-sizing:border-box;border-radius:43%;padding:7%;background:linear-gradient(150deg,#fffdf5,#f3ecff);border:2px solid white;box-shadow:0 2px 0 #c2addf,0 4px 12px #30245135;object-fit:contain}
    .pt-x .pt-pairs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .pt-x .pt-pairs button,.pt-x .pt-line button{min-height:36px;padding:6px;font-size:13px}
    .pt-zones{display:grid;gap:0;grid-template-columns:minmax(56px,1.8fr) repeat(5,minmax(29px,1fr));align-items:center;font-size:12px;text-align:center}
    .pt-zones>*{display:grid;place-content:center;min-height:36px;border-bottom:1px solid var(--pt-l)}
    .sheet .pt-zones label{margin:0;cursor:pointer}
    .sheet .pt-zones input{min-height:0;width:17px;height:17px;accent-color:var(--pt-a)}
    .pt-zones b{text-align:left;justify-content:start;font-weight:500}
    #pt-x-preview{font-size:23px;font-weight:600;text-align:center;line-height:1.7;overflow-wrap:anywhere;padding:9px 8px;border-radius:10px;background:#f8f6ef;color:#223631}
    #pt-x-preview[data-dark]{background:#1e302e;color:#f8f6ef}
    #pt-x-preview span{display:inline-block;max-width:100%;text-shadow:none!important;-webkit-text-stroke-width:0!important}
    @supports ((background-clip:text) or (-webkit-background-clip:text)){
      #pt-x-preview span{background-image:var(--pt-preview-paint)!important;-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important}
    }
    @media (forced-colors:active){#pt-x-preview span{-webkit-text-fill-color:currentColor!important}}
    #pt-x-track{height:35px;position:relative;margin:4px 10px;border-radius:7px;touch-action:pan-y}
    #pt-x-track button{position:absolute;top:50%;transform:translate(-50%,-50%);width:21px;min-height:27px;border:2px solid white;border-radius:8px;padding:0;box-shadow:0 1px 4px #0006;touch-action:none}
    #pt-x-track [aria-pressed=true]{outline:2px solid var(--pt-a);z-index:2}
    .pt-x-pick{display:grid;align-items:center;gap:10px;grid-template-columns:46px minmax(0,1fr)}
    .pt-x-pick input[type=color]{width:44px;height:39px;padding:3px}
    .pt-x-swatches{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
    .sheet .pt-x-swatches button{font-size:12px;padding:5px;min-height:39px}
    .pt-x-swatches i{display:block;height:9px;border-radius:5px;margin-bottom:5px}
    #pt-x-report{display:grid;grid-template-columns:auto minmax(0,1fr);font-size:13px;gap:6px 10px;line-height:1.6}
    #pt-x-report b{font-weight:500;color:var(--pt-a)}#pt-x-report span{text-align:right;overflow-wrap:anywhere}
    .pt-x button:disabled{opacity:.5}
  `);
  root.append(style);
  const focus=section('focus-mode','视觉阅读焦点',block(
    select('focus','聚焦方式',[['off','关闭'],['auto','跟随屏幕中央'],['tap','轻点段落聚焦']])+
    slider('fade','其他段落淡化',10,85,5,'%')+slider('band','中央清晰区域',10,85,5,'%')+
    '<small>中央模式会保留与清晰区域相交的完整段落。轻点模式再点一次可取消聚焦。</small>'));
  const scroll=section('scroll','自动滚动阅读',block(
    slider('speed','滚动速度',5,160,1,' px/秒')+
    '<div class="pt-line">'+btn('run','开始滚动')+btn('stop','结束')+'</div>'+
    field('showPet','显示小狗悬浮按钮')+'<div id="pt-x-pet-options" class="pt-block"><div class="pt-dog-options">'+slider('petSize','小狗大小',36,80,2,' px')+slider('petFade','透明度',0,70,5,'%')+
    '<aside><img id="pt-x-dog" alt="悬浮按钮预览" draggable="false"></aside></div>'+
    field('petDock','自动贴边')+'<small>点小狗脸展开，再点按钮开始或结束滚动。拖动可换位置。</small></div>'+
    '<small>轻点正文暂停或继续，手动滑动、切到后台或打开面板时暂停。切换聊天或到底时结束。</small>'));
  const colors=section('paint','多色渐变编辑器',block(
    '<label>作用范围<select id="pt-x-target"></select></label>'+
    '<label class="pt-check"><input type="checkbox" id="pt-x-use">启用此处的多色渐变</label>'+
    '<div id="pt-x-preview"><span>月光落在你的肩上</span></div><small id="pt-x-paint-note" hidden></small><div id="pt-x-track"></div>'+
    '<div class="pt-x-pick"><input aria-label="节点颜色" id="pt-x-color" type="color"><label>节点位置<output id="pt-x-posval"></output><input id="pt-x-pos" type="range" min="0" max="100"></label></div>'+
    '<div class="pt-line">'+btn('more','＋ 添加节点')+btn('less','移除节点')+'</div>'+
    '<small>点选或拖动色条上的节点，支持 2～8 色。选用后优先于原双色渐变，关闭即可恢复。</small>'+
    '<select id="pt-x-kind" aria-label="渐变类型"><option value="linear">线性渐变</option><option value="radial">径向渐变</option></select>'+
    '<label>角度<output id="pt-x-angleval"></output><input type="range" min="0" max="360" id="pt-x-angle"></label>'+
    '<div class="pt-x-swatches" id="pt-x-swatches"></div>'+
    '<select id="pt-x-saved" aria-label="我的配色"></select><div class="pt-pairs">'+btn('save','保存配色')+btn('remove','删除配色')+'</div>'+
    '<small>配色随当前搭配保存。角色独立字色、简化装饰与低性能模式可能覆盖效果。</small>'));
  const compat=section('compat','正则美化兼容中心',block(
    field('compat','按区域限制美化')+'<small>取消勾选可阻止对应样式直接覆盖该区域。无独立样式的文字仍可能继承外层设置。已有的正则字体优先、状态栏原配色和代码保护继续生效。</small>'+
    '<div class="pt-zones" id="pt-x-grid"></div><label>自定义区域<input id="pt-x-custom" type="text" placeholder=".card 或 #panel" maxlength="73"></label>'+
    '<small>填写一个类名或 ID，含开头的 . 或 #。嵌套区域按更严格的设置处理。</small>'+
    '<div class="pt-pairs">'+btn('protect','全部保护')+btn('reset','恢复默认')+'</div>'));
  const low=section('low','低性能设备模式',block(field('low','开启轻量运行')+
    '<small>暂停后台预下载与字样库预览下载，减轻文字阴影和渐变，延后流式消息的关键词处理，降低自动滚动刷新频率。关闭后恢复原设置。</small>'));
  const diagnostics=section('health','字体诊断与修复',block(
    '<div id="pt-x-report" aria-live="polite"></div><small id="pt-x-note" role="status"></small>'+
    '<div class="pt-pairs">'+btn('inspect','检查字体源')+btn('fix','一键修复')+btn('copy','复制诊断')+btn('cancel','停止检查或修复')+'</div>'));
  const sections=[focus,scroll,colors,compat,low,diagnostics];
  const elements=new Map(sections.flatMap(s=>[...s.querySelectorAll('[id^="pt-x-"]')].map(el=>[el.id.slice(5),el])));
  const get=id=>elements.get(id);
  const dog=get('dog');
  function dogPreview(){
    const {showPet,petSize,petFade}=current();
    get('pet-options').hidden=!showPet;
    if(!showPet)return;
    if(!dog.hasAttribute('src'))dog.src=new URL('./puppy-scroll.png',import.meta.url).href;
    dog.style.width=dog.style.height=petSize+'px';
    dog.style.opacity=1-petFade/100;
  }
  const controls=sections.flatMap(s=>[...s.querySelectorAll('[data-tool]')]);
  const outputs=new Map(sections.flatMap(s=>[...s.querySelectorAll('[data-for]')].map(e=>[e.dataset.for,e])));
  for(const el of controls){
    const k=el.dataset.tool;
    const change=save=>{
      const val=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;
      if(outputs.has(k))outputs.get(k).textContent=val+outputs.get(k).dataset.unit;
      set(k,val,save);
      if(k==='petSize'||k==='petFade')dogPreview();
    };
    if(el.type==='range')el.oninput=()=>change(false);
    el.onchange=()=>change(true);
  }
  function scrollButtons(){
    get('run').textContent=api.reader.running()?'继续滚动':'开始滚动';
    get('stop').disabled=!api.reader.running();
  }
  get('run').onclick=()=>{
    try{api.scroll();}catch(e){api.tell(e.message);}
    scrollButtons();
  };
  get('stop').onclick=()=>{api.reader.stop();scrollButtons();};
  const grid=get('grid'),cells=[],labels=['字体','字号','字色','行高','词条'];
  for(const title of ['区域',...labels])grid.append(node('span',title));
  regions.forEach(([name],i)=>{
    grid.append(node('b',name));
    channels.forEach((_,j)=>{
      const wrap=node('label','<input type="checkbox">'),el=wrap.firstChild;
      if(name==='代码块'&&channels[j]==='words'){
        grid.append(node('span','—'));return;
      }
      el.setAttribute('aria-label',name+' · '+labels[j]);grid.append(wrap);cells.push([el,i,j]);
      el.onchange=()=>{const v=copy(current().allow);v[i][j]=el.checked;set('allow',v);};
    });
  });
  get('protect').onclick=()=>{set('allow',regions.map(()=>channels.map(()=>false)),false);set('compat',true);};
  get('reset').onclick=()=>{set('allow',defaults().allow,false);set('custom','',false);set('compat',false);};
  get('custom').onchange=e=>{
    const v=e.target.value.trim();
    if(v&&!validArea(v)){api.tell('请填写一个类名或 ID，如 .my-card 或 #my-card');e.target.value=current().custom;return;}
    set('custom',v);
  };
  const quoteNote=node('small');
  quoteNote.id='pt-quote-gradient-note';
  quoteNote.setAttribute('role','status');
  root.getElementById('gaga-font-read-gradient-controls').before(quoteNote);
  function gradientNotes(){
    const {mine,character,gradient}=api.quoteColors();
    const t=current(),settings=api.options();
    const paused=[
      t.low&&'轻量运行已暂停渐变，可在「设置 → 低性能设备模式」关闭。',
      settings.reading&&settings.simple&&'阅读模式已暂停渐变，可在「排版」取消「暂停装饰、渐变和关键词」。'
    ].filter(Boolean).join('');
    const roles=[mine&&'「我的引用」',character&&'「角色引用」'].filter(Boolean).join('和');
    const priority=roles?'「我和角色的字色」中的'+roles+'优先使用单色，取消勾选即可显示渐变。':'';
    const multi=t.paints.quote.on?'当前使用「多色渐变编辑器」的引用配色，关闭该项可恢复双色渐变。':'';
    const show=(el,msg)=>{
      if(el.textContent!==msg)el.textContent=msg;
      el.hidden=!msg;
    };
    show(quoteNote,gradient?(paused||priority+multi):'');
    show(get('paint-note'),chosen().on?(paused||(pick.value==='quote'?priority:'')):'');
  }
  for(const id of ['gaga-font-read-gradient','gx-roles']){
    root.getElementById(id).addEventListener('change',gradientNotes);
  }
  function draw(){
    const t=current();
    for(const el of controls){
      const k=el.dataset.tool;
      if(el.type==='checkbox')el.checked=t[k];else el.value=t[k];
      if(outputs.has(k))outputs.get(k).textContent=t[k]+outputs.get(k).dataset.unit;
    }
    for(const [el,i,j] of cells){el.checked=t.allow[i][j];el.disabled=!t.compat;}
    if(root.activeElement!==get('custom'))get('custom').value=t.custom;
    dogPreview();scrollButtons();if(colors.open&&!colors.hidden)paint();else gradientNotes();
  }
  let stop=0,drag=null;
  const pick=get('target'),track=get('track'),saved=get('saved');
  pick.replaceChildren(...Object.entries(targets).map(([k,v])=>new Option(v+'文字',k)));
  const chosen=()=>current().paints[pick.value];
  function edit(fn,save=true){
    const p=copy(chosen());fn(p);
    set('paints',{...current().paints,[pick.value]:p},save);paint();
  }
  function paint(){
    const p=chosen();stop=Math.min(stop,p.stops.length-1);
    if(track.children.length!==p.stops.length){
      track.replaceChildren();
      p.stops.forEach((_,i)=>{
        const el=node('button');el.type='button';el.setAttribute('aria-label','节点 '+(i+1));
        el.onclick=()=>{stop=i;paint();};
        el.onpointerdown=e=>{stop=i;drag=e.pointerId;el.setPointerCapture(e.pointerId);paint();};
        el.onpointermove=e=>{
          if(drag!==e.pointerId||stop!==i)return;
          const rect=track.getBoundingClientRect();
          const pos=Math.max(0,Math.min(100,Math.round(100*(e.clientX-rect.left)/rect.width)));
          if(pos!==chosen().stops[i].pos)edit(v=>v.stops[i].pos=pos,false);
        };
        el.onlostpointercapture=()=>{if(drag!==null){drag=null;edit(()=>{});}};
        track.append(el);
      });
    }
    track.style.background=gradient({...p,angle:90,radial:false});
    p.stops.forEach((s,i)=>{
      const el=track.children[i];el.style.left=s.pos+'%';el.style.background=s.color;
      el.setAttribute('aria-pressed',String(i===stop));
    });
    const preview=get('preview');
    preview.toggleAttribute('data-dark',api.darkPaper(p.stops.map(s=>s.color)));
    preview.style.setProperty('--pt-preview-paint',gradient(p));
    gradientNotes();
    get('use').checked=p.on;get('kind').value=p.radial?'radial':'linear';
    get('angle').parentElement.hidden=p.radial;get('angle').value=p.angle;get('angleval').textContent=p.angle+'°';
    get('color').value=p.stops[stop].color;get('pos').value=p.stops[stop].pos;get('posval').textContent=p.stops[stop].pos+'%';
    get('less').disabled=p.stops.length<=2;get('more').disabled=p.stops.length>=8;
    const names=current().saved.map(s=>s.name),key=JSON.stringify(names);
    if(saved.dataset.names!==key){
      saved.replaceChildren(new Option('我的配色',''),...names.map((n,i)=>new Option(n,i)));saved.dataset.names=key;
    }
    get('remove').disabled=!saved.value;
  }
  colors.ontoggle=()=>{if(colors.open)paint();};
  pick.onchange=()=>{stop=0;paint();};
  get('use').onchange=e=>edit(p=>p.on=e.target.checked);
  get('kind').onchange=e=>edit(p=>p.radial=e.target.value==='radial');
  for(const k of ['angle','pos','color']){
    const change=save=>edit(p=>{
      const v=get(k).value;
      if(k==='angle')p.angle=Number(v);
      else p.stops[stop][k]=k==='pos'?Number(v):v;
    },save);
    get(k).oninput=()=>change(false);get(k).onchange=()=>change(true);
  }
  get('more').onclick=()=>edit(p=>{
    const points=[0,...p.stops.map(x=>x.pos),100].sort((a,b)=>a-b);
    let gap=0,pos=50;
    for(let i=1;i<points.length;i++)if(points[i]-points[i-1]>gap){gap=points[i]-points[i-1];pos=Math.round(points[i]-gap/2);}
    p.stops.push({color:p.stops[stop].color,pos});stop=p.stops.length-1;
  });
  get('less').onclick=()=>edit(p=>{p.stops.splice(stop,1);stop=0;});
  function adopt(p){stop=0;edit(v=>Object.assign(v,{on:true,angle:p.angle,radial:p.radial,stops:copy(p.stops)}));}
  for(const scheme of presets){
    const el=node('button','<i></i>'+scheme[0]);el.type='button';
    el.firstChild.style.background=gradient(palette(scheme));el.onclick=()=>adopt(palette(scheme));get('swatches').append(el);
  }
  saved.onchange=()=>{if(saved.value)adopt(current().saved[Number(saved.value)]);paint();};
  get('save').onclick=()=>{
    if(current().saved.length>=30)return api.tell('最多保存 30 套配色');
    const name=window.prompt('给配色取个名字')?.trim().slice(0,30);
    if(name){set('saved',[...current().saved,{...copy(chosen()),name}]);saved.value=current().saved.length-1;paint();}
  };
  get('remove').onclick=()=>{if(saved.value)set('saved',current().saved.filter((_,i)=>i!==Number(saved.value)));};
  let report='',serial=0,busy=false;
  const note=get('note');
  async function inspect(action='local'){
    if(busy||!diagnostics.isConnected)return;
    const ticket=++serial;
    busy=action!=='local';
    get('fix').disabled=get('inspect').disabled=busy;
    get('cancel').disabled=!busy;if(busy)note.textContent='检查中…';
    try{
      const data=await api.inspect(action,s=>note.textContent=s);
      if(ticket!==serial)return;
      const next=data.map(([label,value])=>label+' · '+value+'\n').join('');
      if(report===next)return;
      const box=get('report');box.replaceChildren();report=next;
      for(const [label,value] of data){
        const name=node('b'),content=node('span');name.textContent=label;content.textContent=value;
        box.append(name,content);
      }
    }catch(e){if(ticket===serial)note.textContent=e.message;}
    finally{if(ticket===serial){busy=false;get('cancel').disabled=true;get('fix').disabled=get('inspect').disabled=false;}}
  }
  get('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(report);api.tell('诊断报告已复制');}
    catch{window.prompt('复制诊断报告',report);}
  };
  get('inspect').onclick=()=>inspect('network');get('fix').onclick=()=>inspect('repair');
  get('cancel').onclick=()=>api.cancelInspection();

  let timer;
  function monitor(){
    clearInterval(timer);
    if(api.visible()&&colors.open&&!colors.hidden)paint();
    if(diagnostics.isConnected&&api.visible()&&!diagnostics.hidden&&diagnostics.open){void inspect();timer=setInterval(()=>{
      if(!document.hidden&&api.visible()&&!busy)void inspect();
    },2500);}
  }
  diagnostics.addEventListener('toggle',monitor);
  return {focus,scroll,colors,compat,low,diagnostics,draw,monitor,dispose(){clearInterval(timer);api.cancelInspection();}};
}
