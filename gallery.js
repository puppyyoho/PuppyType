export function gallery(root,api){
  const get=id=>root.getElementById('pt-'+id),section=get('gallery'),cards=get('cards');
  const selected=new Set();
  let page=0,seen=[],list=[],io,active=false,queryTimer;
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
    clearTimeout(queryTimer);io?.disconnect();
    for(const el of seen)api.free(el.dataset.key);
    seen=[];cards.replaceChildren();
  }
  function state(){
    get('selected').textContent='已选 '+selected.size+' 款';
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
    if(window.IntersectionObserver)io=new IntersectionObserver(items=>{
      for(const {target,isIntersecting} of items){
        if(!target.isConnected)continue;
        if(isIntersecting)start(target);
        else api.free(target.dataset.key);
      }
    },{root:root.querySelector('main'),rootMargin:'45px'});
    const sample=get('sample').value.trim()||'山月照归人 Aa 123';
    for(const [i,e] of list.slice(page*12,page*12+12).entries()){
      const row=document.createElement('div');
      row.className='pt-card';
      const check=document.createElement('input');check.type='checkbox';check.checked=selected.has(e.id);
      check.setAttribute('aria-label','选择 '+e.name);
      check.onchange=()=>{if(check.checked)selected.add(e.id);else selected.delete(e.id);state();};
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
    if(!list.length)cards.textContent='这里还没有匹配的字体。';
    state();
  }
  function close(){clear();active=false;}
  function refresh(){
    const available=new Set(api.entries().map(e=>e.id));
    for(const id of selected)if(!available.has(id))selected.delete(id);
    filters();show();
  }
  function complete(){selected.clear();api.persist();refresh();}
  get('search').oninput=()=>{clearTimeout(queryTimer);queryTimer=setTimeout(()=>{page=0;show();},160);};
  get('sample').oninput=e=>{
    for(const el of seen)el.textContent=e.target.value||'山月照归人 Aa 123';
    clearTimeout(queryTimer);
    queryTimer=setTimeout(show,350);
  };
  get('filter').onchange=()=>{page=0;show();};
  for(const [id,step] of [['prev',-1],['next',1]])get(id).onclick=()=>{page+=step;show();get('search').scrollIntoView({block:'nearest'});};
  get('all').onclick=()=>{for(const e of list)selected.add(e.id);show();};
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
    const ids=api.entries().filter(e=>e.kind!=='builtin'&&selected.has(e.id)).map(e=>e.id);
    if(!ids.length){msg('内置字体无法删除。');return;}
    if(!confirm('移除选中的 '+ids.length+' 款自定义字体？此操作无法撤销。'))return;
    try{await api.remove(ids);complete();msg('已删除 '+ids.length+' 款字体');}catch(e){msg(e.message);}
  };
  section.addEventListener('toggle',()=>section.open?refresh():close());
  return {close,refresh,changed(){if(active)refresh();}};
}
