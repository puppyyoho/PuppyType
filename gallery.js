export function gallery(root,api){
  const get=id=>root.getElementById('pt-'+id),section=get('gallery'),cards=get('cards');
  const selected=new Set();
  let page=0,seen=[],list=[],io,active=false,queryTimer,bulk=false,deleting=false;
  let previousView;
  const summary=section.querySelector('summary span'),title=summary.textContent;
  const msg=t=>get('lib-msg').textContent=t;
  const button=(text,label,fn)=>{
    const b=document.createElement('button');b.textContent=text;b.type='button';b.setAttribute('aria-label',label);b.onclick=fn;return b;
  };
  const group=()=>api.groups().get(get('filter').value.slice(2));
  function filters(){
    const el=get('filter'),last=el.value;
    el.replaceChildren(...[['all','全部字体'],['star','我的收藏'],['recent','最近使用'],['custom','我的字体'],['builtin','内置字体'],
      ...Array.from(api.groups().keys(),n=>['g:'+n,'分组 · '+n])].map(([k,v])=>new Option(v,k)));
    el.value=[...el.options].some(o=>o.value===last)?last:'all';
  }
  function clear(){
    clearTimeout(queryTimer);queryTimer=0;io?.disconnect();
    for(const el of seen)api.free(el.dataset.key);
    seen=[];cards.replaceChildren();
  }
  function state(){
    get('selected').textContent='已选 '+selected.size+' 款';
    const count=bulk?selected.size:api.entries().filter(e=>e.kind!=='builtin'&&selected.has(e.id)).length;
    get('delete').disabled=deleting||!count;
    get('delete').textContent=deleting?'正在删除…':count?'删除选中（'+count+'）':'批量删除';
    get('none').disabled=!selected.size;
    get('all').disabled=!list.length;
    for(const b of get('manage').querySelectorAll('button'))b.disabled=!selected.size;
    get('ungroup').hidden=!group();
    get('delete-group').hidden=!group();
  }
  function start(el){
    if(el.isConnected)api.preview(el.dataset.key,el.dataset.id,el);
  }
  function show(){
    if(!section.open||!api.visible())return;
    clear();active=true;
    const mode=get('filter').value,keys=new Set(group()||[]),search=get('search').value.trim().toLowerCase();
    const entries=api.entries();
    list=mode==='recent'?api.recent().map(id=>entries.find(e=>e.id===id)).filter(Boolean):
      entries.filter(e=>mode==='all'||(mode==='custom'?e.kind!=='builtin':mode==='builtin'?e.kind==='builtin':mode==='star'?api.stars.has(e.id):keys.has(e.id)));
    list=list.filter(e=>(e.name+' '+e.family).toLowerCase().includes(search));
    const pages=Math.max(1,Math.ceil(list.length/12));
    page=Math.min(page,pages-1);
    get('pages').textContent=`${list.length} 款 · ${page+1} / ${pages}`;
    get('prev').disabled=page===0;get('next').disabled=page>=pages-1;
    if(!bulk&&window.IntersectionObserver)io=new IntersectionObserver(items=>{
      for(const {target,isIntersecting} of items){
        if(!target.isConnected)continue;
        if(isIntersecting)start(target);
        else api.free(target.dataset.key);
      }
    },{root:root.querySelector('main'),rootMargin:'45px'});
    const sample=get('sample').value.trim()||'山月照归人 Aa 123';
    for(const [i,e] of list.slice(page*12,page*12+12).entries()){
      const check=document.createElement('input');check.type='checkbox';check.checked=selected.has(e.id);
      check.setAttribute('aria-label','选择 '+e.name);
      check.onchange=()=>{
        if(check.checked)selected.add(e.id);else selected.delete(e.id);
        check.parentElement.classList.toggle('pt-picked',check.checked);
        state();
      };
      if(bulk){
        const label=document.createElement('label'),hint=document.createElement('small');
        label.className='pt-delete-item'+(check.checked?' pt-picked':'');
        hint.textContent=api.inUse(e.id)?'使用中':e.kind==='file'?'本地文件':'网络字体';
        label.append(check,document.createTextNode(e.name),hint);
        cards.append(label);
        continue;
      }
      const row=document.createElement('div');
      row.className='pt-card';
      const body=button('', '应用 '+e.name,async()=>{
        msg('正在加载「'+e.name+'」…');
        await api.use(e.id);
        if(!body.isConnected)return;
        msg(api.status());
        for(const item of seen)item.parentElement.setAttribute('aria-pressed',String(item.dataset.id===api.active()));
      });
      const title=document.createElement('small');title.textContent=e.name;
      const preview=document.createElement('span');preview.textContent=sample;preview.dataset.key='tile'+i;preview.dataset.id=e.id;
      body.append(title,preview);body.setAttribute('aria-pressed',String(api.active()===e.id));
      const star=button(api.stars.has(e.id)?'★':'☆','收藏或取消收藏 '+e.name,()=>{
        api.star([e.id],!api.stars.has(e.id));star.textContent=api.stars.has(e.id)?'★':'☆';
        if(mode==='star')show();
      });
      row.append(check,body,star);cards.append(row);seen.push(preview);
      if(io)io.observe(preview);else start(preview);
    }
    if(!list.length)cards.textContent=bulk&&!search?'还没有导入字体。内置字体不会被删除。':'这里还没有匹配的字体。';
    state();
  }
  function setBulk(on){
    if(bulk===on)return;
    if(on)previousView={mode:get('filter').value,query:get('search').value,page,selected:[...selected]};
    bulk=on;
    selected.clear();
    if(!on)for(const id of previousView.selected)selected.add(id);
    section.classList.toggle('pt-bulk',on);
    summary.textContent=on?'批量删除 · 我的字体':title;
    get('exit-bulk').hidden=!on;
    filters();
    get('filter').value=on?'custom':previousView.mode||'all';
    get('search').value=on?'':previousView.query;
    page=on?0:previousView.page;
    msg(on?'仅列出导入的字体。可跨页勾选，点击整行即可选中。':'');
  }
  function close(){clear();active=false;setBulk(false);}
  get('bulk').onclick=()=>{
    setBulk(true);
    if(!section.open)section.open=true;else refresh();
    section.scrollIntoView({block:'start'});
  };
  get('exit-bulk').onclick=()=>{setBulk(false);refresh();section.scrollIntoView({block:'start'});};
  function refresh(){
    const available=new Set(api.entries().map(e=>e.id));
    for(const id of selected)if(!available.has(id))selected.delete(id);
    filters();show();
  }
  function complete(){selected.clear();api.persist();refresh();}
  get('search').oninput=()=>{
    clearTimeout(queryTimer);page=0;
    if(bulk)show();else queryTimer=setTimeout(show,160);
  };
  get('sample').oninput=e=>{
    for(const el of seen)el.textContent=e.target.value||'山月照归人 Aa 123';
    clearTimeout(queryTimer);
    queryTimer=setTimeout(show,350);
  };
  get('filter').onchange=()=>{page=0;show();};
  for(const [id,step] of [['prev',-1],['next',1]])get(id).onclick=()=>{page+=step;show();get('search').scrollIntoView({block:'nearest'});};
  get('all').onclick=()=>{if(queryTimer)show();for(const e of list)selected.add(e.id);show();};
  get('none').onclick=()=>{selected.clear();show();};
  for(const [id,on] of [['star',true],['unstar',false]])get(id).onclick=()=>{api.star(selected,on);complete();};
  get('group').onclick=()=>{
    const name=window.prompt('输入新分组或已有分组名称')?.trim().slice(0,36);
    if(!name)return;
    const groups=api.groups();
    groups.set(name,[...new Set([...(groups.get(name)||[]),...selected])]);
    filters();get('filter').value='g:'+name;complete();
  };
  get('ungroup').onclick=()=>{api.groups().set(get('filter').value.slice(2),group().filter(id=>!selected.has(id)));complete();};
  get('delete-group').onclick=()=>{
    if(!confirm('删除这个分组？分组里的字体将保留。'))return;
    api.groups().delete(get('filter').value.slice(2));complete();
  };
  get('delete').onclick=async()=>{
    if(deleting)return;
    const targets=api.entries().filter(e=>e.kind!=='builtin'&&selected.has(e.id));
    if(!targets.length){msg('内置字体无法删除。');return;}
    const used=targets.filter(e=>api.inUse(e.id));
    const hidden=targets.length-list.filter(e=>e.kind!=='builtin'&&selected.has(e.id)).length;
    const names=items=>items.slice(0,6).map(e=>e.name).join('、')+(items.length>6?' 等':'');
    const lines=['确认删除 '+targets.length+' 款导入字体？',names(targets)];
    if(hidden>0)lines.push('其中 '+hidden+' 款不在当前筛选结果内。');
    if(used.length)lines.push('正在使用的字体将恢复默认或跟随全局：'+names(used));
    if(targets.some(e=>e.kind==='file'))lines.push('将清理插件内的字体副本，保留设备上的原文件。');
    lines.push('此操作无法撤销。');
    if(!confirm(lines.join('\n')))return;
    deleting=true;state();
    try{
      const warning=await api.remove(targets.map(e=>e.id));
      selected.clear();refresh();
      msg('已删除 '+targets.length+' 款字体。'+(warning||''));
    }catch(e){msg(e.message);}
    finally{deleting=false;state();get('lib-msg').scrollIntoView({block:'center'});}
  };
  section.addEventListener('toggle',()=>section.open?refresh():close());
  return {close,refresh,changed(){if(active)refresh();}};
}
