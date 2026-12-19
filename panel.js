export function panel(root,api){
  const $=id=>root.getElementById('pt-'+id);
  const node=(tag,html='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n;};
  const head=root.querySelector('header'),main=root.querySelector('main');
  const sheet=root.querySelector('.sheet');
  const row=(label,id)=>`<label class="pt-check"><input type="checkbox" id="pt-${id}">${label}</label>`;
  const range=(label,id,a,b,s=1)=>`<label>${label} <output id="pt-${id}-val"></output><input type="range" id="pt-${id}" min="${a}" max="${b}" step="${s}"></label>`;
  const button=(id,label)=>`<button type="button" id="pt-${id}">${label}</button>`;
  const section=(id,title,body)=>{const d=node('details',`<summary>${title}</summary><div class="inside">${body}</div>`);d.id='pt-'+id;return d;};
  const power=node('button','已启用','pt-power');power.id='pt-power';power.type='button';
  power.setAttribute('aria-label','启用嘎嘎字体');power.setAttribute('aria-pressed',String(api.enabled));
  power.textContent=api.enabled?'已启用':'已关闭';
  power.onclick=()=>api.toggle(!api.enabled);
  head.insertBefore(power,head.lastElementChild);
  const style=node('style');
  style.textContent=`
  .sheet{--pt-a:var(--gx-accent,#23574a);--pt-l:var(--gx-rule,#d4dbcf);--pt-s:var(--gx-tile,#f0f3e9)}
  .sheet header{padding:9px 14px}.sheet header h1{font-size:20px}.sheet header .brand{gap:5px}
  .sheet .pt-power{margin-left:auto;margin-right:7px;min-height:32px;font-size:13px;border-radius:20px;padding:4px 11px;white-space:nowrap}
  .sheet button[aria-pressed=true]{background:var(--pt-a);color:var(--gx-on,#fff);border-color:var(--pt-a)}
  .sheet button[aria-pressed=true] small{color:inherit}
  .pt-tabs,.pt-tools{display:flex;gap:4px;padding:4px 14px;flex-shrink:0}
  .pt-tabs{border-bottom:1px solid var(--pt-l);padding-bottom:8px}
  .pt-tools{padding:6px 14px 2px}
  .sheet .pt-tools button,.sheet .pt-tabs button{font-size:13px;min-height:32px;padding:4px 5px;flex:1;white-space:nowrap;background:transparent;border-color:transparent}
  .sheet .pt-tools button{border-color:var(--pt-l)}
  .sheet .pt-tabs [aria-current=true]{color:var(--pt-a);background:var(--pt-s);font-weight:bold}
  .sheet .pt-tools [aria-pressed=true]{color:var(--gx-on,#fff);background:var(--pt-a)}
  .sheet .pt-note:not(:empty){padding:5px 16px;background:var(--pt-s);font-size:13px;max-height:56px;overflow:auto;flex-shrink:0}
  .sheet .pt-check{display:flex;align-items:center;gap:8px;margin:0;min-height:35px}
  .pt-check input,.pt-card input{flex:none;min-height:0;width:17px;height:17px;margin:0;accent-color:var(--pt-a)}
  .pt-line{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .pt-line>*{flex:1;min-width:0}
  .pt-line button{font-size:13px;padding:6px 8px;min-height:36px;flex:1 0 auto}
  .pt-line small{flex:2;text-align:center;white-space:nowrap}
  .pt-card{display:grid;grid-template-columns:19px minmax(0,1fr) 38px;gap:6px;align-items:center;margin-bottom:6px}
  .pt-card button{padding:4px;min-height:40px;font-size:20px}
  .pt-card button:first-of-type{text-align:left;padding:7px 11px}
  .pt-card span,.pt-card small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .pt-rule,.pt-block{border:1px solid var(--pt-l);border-radius:12px;padding:10px;display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}
  .pt-rule{margin-bottom:9px}.pt-rule label{font-size:13px}.sheet .pt-rule input[type=color]{min-width:32px;height:36px;padding:2px;width:100%}
  .pt-rule summary{font-size:14px;overflow-wrap:anywhere;padding:5px}
  .pt-rule select,.pt-rule input,.pt-rule textarea{font-size:14px}
  .sheet .pt-rule .inside{padding-bottom:0}.sheet .pt-reset{font-size:13px;min-height:32px;border:0;background:transparent;color:var(--pt-a);justify-self:end;padding:3px 0}
  .sheet .pt-block output{float:right;color:var(--pt-a)}
  .sheet main{overscroll-behavior:contain;min-height:0}.sheet .pt-rule option{color:inherit}
  @media(max-width:365px){.sheet .puppy-painter{width:49px;height:40px}.sheet header h1{font-size:17px}.sheet .pt-tools,.sheet .pt-tabs{padding-inline:7px}.sheet .pt-tools button{font-size:12px}}
  @media(max-height:520px){.sheet header{padding-block:1px}.sheet .puppy-painter{height:36px;width:46px}.sheet .pt-tabs{padding-block:1px}}
  `;
  root.prepend(style);
  if(!api.enabled){
    main.replaceChildren(node('div','<p>字体与美化已暂停，个人设置已保留。</p><button class="primary">重新启用嘎嘎字体</button>','pt-block'));
    main.querySelector('button').onclick=()=>api.toggle(true);
    return;
  }
  const tools=node('div',button('undo','↶ 撤销')+button('redo','↷ 重做')+button('previous','上次搭配')+button('focus','阅读模式'),'pt-tools');
  const nav=node('nav','','pt-tabs'),feedback=node('div','','pt-note');
  feedback.setAttribute('role','status');feedback.id='pt-feedback';
  head.after(tools,nav,feedback);
  const gallery=section('gallery','字样库 · 搜索与分组',`
    <div class="pt-line"><input id="pt-search" placeholder="搜索字体" aria-label="搜索字体"><select id="pt-filter" aria-label="字体分类"></select></div>
    <input id="pt-sample" placeholder="山月照归人 Aa 123" maxlength="100" aria-label="自定义试读">
    <div class="pt-line">${button('all','全选结果')}${button('none','清空')}<small id="pt-selected"></small></div>
    <div class="pt-line" id="pt-manage">${button('star','收藏')}${button('unstar','取消收藏')}${button('group','加入分组')}${button('ungroup','移出分组')}${button('delete','删除')}</div>
    ${button('delete-group','删除当前分组')}<small id="pt-lib-msg" role="status"></small>
    <div id="pt-cards"></div><div class="pt-line">${button('prev','上一页')}<small id="pt-pages"></small>${button('next','下一页')}</div>`);
  const words=section('words','关键词美化',`${row('启用关键词美化','keywords')}
    <small>用逗号或换行分隔。{{user}} 和 {{char}} 会替换为当前名字。较长的词优先，同词按规则顺序匹配。</small>
    <div id="pt-rules"></div>${button('add','＋ 新建规则')}`);
  const focus=section('reader','专属阅读模式',`
    ${row('开启阅读模式','reading')}
    <small>临时调整阅读区，关闭后恢复原有搭配。</small>
    <div class="pt-block">${range('正文字号','size',12,36)}${range('行高','line',1.2,3,.05)}
    ${range('段间距','para',0,2.5,.05)}${range('左右留白','inset',0,64)}
    ${row('柔化字色','soft')}${row('弱化时间、楼层及 Token','dim')}${row('暂停装饰、渐变和关键词','simple')}</div>`);
  const guard=node('div',`${row('智能对比度保护','guard')}<select id="pt-level" aria-label="保护强度"><option value="3">轻度</option><option value="4.5">标准</option><option value="7">强力</option></select>${row('同时保护手动字色','manual')}<small>按阅读底色调整文字明暗，保留对比度足够的颜色。</small>`,'pt-block');
  root.getElementById('gaga-font-auto-now').after(guard);
  const backup=section('backup','备份与恢复',`
    <small>轻量备份保存设置、字体列表和网络链接。完整备份另含导入的本地字体，请妥善保管。</small>
    <div class="pt-line">${button('json','导出 JSON')}${button('zip','导出 ZIP')}</div>
    <div class="pt-block"><label>导入方式<select id="pt-mode"><option value="merge">合并 · 保留当前搭配</option><option value="replace">覆盖 · 先创建还原点</option></select></label>
    <small>仅导入可信备份，网络字体会访问对应网址。合并会将对方的当前搭配另存为预设，冲突的角色绑定沿用本机设置。</small>
    <input id="pt-file" type="file" accept=".json,.zip" hidden>${button('restore','选择备份并导入')}${button('rollback','恢复覆盖前的备份')}</div>
    <small role="status" id="pt-backup-msg"></small>`);
  const sections=[...main.querySelectorAll(':scope > details')];
  const [presets,type,color,quotes,roles,effects,mix,automatic,compare,appearance,imports,warm]=sections;
  const groups=[
    ['字体',[gallery,imports,mix,compare,warm]],
    ['排版',[type,focus]],
    ['美化',[color,quotes,words,roles,effects]],
    ['预设',[presets,automatic]],
    ['设置',[appearance,backup]]
  ];
  const proof=main.querySelector('.proof');
  const controls=[...main.children].filter(e=>e!==proof&&e.tagName!=='DETAILS');
  for(const [,nodes] of groups)main.append(...nodes);
  function tab(i){
    groups.forEach(([,nodes],k)=>{for(const n of nodes)n.hidden=k!==i;nav.children[k].setAttribute('aria-current',String(k===i));});
    controls.forEach(el=>{if(!el.dataset.ptWas)el.dataset.ptWas=el.style.display||'default';el.style.display=i===0?'':'none';});
    proof.hidden=i>2;
    if(i!==0){gallery.open=false;compare.open=false;api.hideGallery();}
    if(i>0&&i<4&&!groups[i][1].some(n=>n.open))groups[i][1][0].open=true;
    main.scrollTop=0;
  }
  groups.forEach(([name],i)=>{const el=node('button',name);el.type='button';el.onclick=()=>tab(i);nav.append(el);});
  tab(0);
  root.getElementById('gx-compareNow').addEventListener('click',()=>{compare.open=true;});
  for(const [key,el] of Object.entries({type,focus,color,quotes,words,roles,effects,mix,appearance})){
    const reset=node('button','恢复本项默认','pt-reset');reset.type='button';reset.onclick=()=>api.reset(key);
    el.querySelector('.inside').append(reset);
  }
  const fontReset=node('button','恢复字体与字重','pt-reset');
  fontReset.onclick=()=>api.reset('font');gallery.querySelector('.inside').append(fontReset);
  $('focus').onclick=()=>api.set('reading',!api.options().reading,true);
  for(const id of ['undo','redo','previous'])$(id).onclick=()=>api.history(id);
  for(const id of ['reading','guard','keywords','level','manual','size','line','para','inset','soft','dim','simple']){
    const el=$(id);
    const change=save=>{
      const value=el.type==='checkbox'?el.checked:Number(el.value);
      api.set(id,value,save);
    };
    if(el.type==='range')el.oninput=()=>change(false);
    el.onchange=()=>change(true);
  }
  function draw(){
    const v=api.options();
    for(const [key,value] of Object.entries(v)){
      const el=$(key);if(!el||key==='rules')continue;
      if(el.type==='checkbox')el.checked=value;
      else el.value=String(value);
      if($(key+'-val'))$(key+'-val').textContent=value+({size:' px',line:' 倍',para:' em',inset:' px'}[key]||'');
    }
    $('focus').setAttribute('aria-pressed',String(v.reading));
    $('level').disabled=$('manual').disabled=!v.guard;
  }
  function rules(open=-1){
    const el=$('rules');el.replaceChildren();
    const list=api.options().rules;
    list.forEach((r,i)=>{
      const d=node('details','<summary></summary><div class="inside"></div>','pt-rule');
      const box=d.lastElementChild,title=d.firstElementChild;
      d.open=i===open;
      const caption=()=>{title.textContent=(r.enabled?'':'已停用 · ')+(r.words.trim().slice(0,32)||'新规则');};
      caption();
      function control(k,label,type,choices,container=box){
        const wrap=node('label');wrap.textContent=label;
        const input=node(type==='textarea'||type==='select'?type:'input');
        if(input.tagName==='INPUT')input.type=type;
        if(type==='textarea'){input.maxLength=600;input.rows=2;input.placeholder='喜欢，爱，{{char}}';}
        if(type==='checkbox'){wrap.className='pt-check';input.checked=r[k];wrap.prepend(input);}
        else{
          if(type==='select')input.append(...choices.map(([v,l])=>new Option(l,v)));
          if(type==='number'){input.min=60;input.max=200;}
          input.value=String(r[k]);wrap.append(input);
        }
        input.dataset.ptField=k;
        input.onchange=()=>{
          r[k]=type==='checkbox'?input.checked:type==='number'?Math.min(200,Math.max(60,Number(input.value)||100)):input.value;
          if(type==='number')input.value=r[k];
          caption();api.set('rules',list,true);
        };
        container.append(wrap);
      }
      control('enabled','启用此规则','checkbox');
      control('words','关键词','textarea');
      control('scope','生效范围','select',[['all','全部'],['user','仅我'],['char','仅角色']]);
      control('font','字体','select',[['','跟随正文'],...api.entries().map(e=>[e.id,e.name])]);
      const pair=node('div','','pt-line');box.append(pair);
      control('size','字号 %','number',null,pair);
      control('weight','字重','select',[['','跟随正文'],...['300','400','500','600','700','800'].map(s=>[s,s])],pair);
      control('mode','字色','select',[['solid','单色'],['gradient','双色渐变'],['keep','保留字色']]);
      const colors=node('div','','pt-line');box.append(colors);
      for(const [key,name] of [['from','起始色'],['to','结束色'],['fill','底色'],['line','装饰色']])control(key,name,'color',null,colors);
      control('tint','淡色底纹','checkbox');
      control('style','装饰','select',Array.from(root.getElementById('gaga-font-decor-style').options,o=>[o.value,o.value==='none'?'无装饰':o.textContent]));
      const remove=node('button','移除此规则');remove.onclick=()=>{list.splice(i,1);api.set('rules',list,true);rules();};
      box.append(remove);
      el.append(d);
    });
  }
  $('add').onclick=()=>{
    const list=api.options().rules;
    if(list.length>=50)return api.tell('最多保存 50 条关键词规则');
    list.push(api.makeRule());api.set('rules',list,true);rules(list.length-1);
    $('rules').lastElementChild.querySelector('textarea').focus();
  };
  draw();rules();
  return {draw,rules,tab};
}
