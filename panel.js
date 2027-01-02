import {packs,looks,makeLook} from './word-packs.js';
import {features} from './features.js';
import {wrapTypes} from './details.js';
export const maxRules=120;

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
  .sheet.pt-active{height:86vh;height:min(86dvh,780px)}
  .sheet.pt-active main{flex:1}
  .sheet header{padding:8px 12px 5px 16px;border:0;gap:6px}
  .sheet header h1{font-size:19px}.sheet header .brand{gap:8px}
  .sheet .puppy-painter{width:49px;height:38px}
  .sheet .pt-power{margin-left:auto;min-height:30px;font-size:12px;border-radius:20px;padding:3px 11px;white-space:nowrap}
  .sheet header .close{width:32px;height:36px;min-height:36px;font-size:23px;border:0;background:transparent;color:var(--pt-a)}
  .sheet[data-panel] button[aria-pressed=true]{background:var(--pt-a);color:var(--gx-on,#fff);border-color:var(--pt-a)}
  .sheet button[aria-pressed=true] small{color:inherit}
  .pt-tabs,.pt-tools{display:flex;align-items:center;flex-shrink:0;gap:3px}
  .pt-tabs{border-bottom:1px solid var(--pt-l);padding:0 12px}
  .pt-tools{padding:6px 12px;border-top:1px solid var(--pt-l)}
  .sheet .pt-tools button,.sheet .pt-tabs button{display:flex;align-items:center;justify-content:center;gap:5px;font-size:14px;min-width:0;min-height:39px;padding:4px 2px;flex:1;white-space:nowrap;background:transparent;border:0}
  .sheet .pt-tools button{min-height:36px;font-size:13px;flex:auto}
  .sheet .pt-tools #pt-focus{background:var(--pt-s);color:var(--pt-a);padding-inline:6px}
  .sheet .pt-tabs button{position:relative;color:var(--gx-muted,#58685f)}
  .sheet .pt-tabs [aria-current=true]{color:var(--pt-a);font-weight:bold}
  .sheet .pt-tabs [aria-current=true]::after{content:"";position:absolute;bottom:-1px;width:2.35em;height:3px;border-radius:3px;background:currentColor}
  .sheet .pt-tools #pt-focus[aria-pressed=true]{color:var(--gx-on,#fff);background:var(--pt-a)}
  .sheet .pt-note:not(:empty){padding:5px 16px;background:var(--pt-s);font-size:13px;max-height:56px;overflow:auto;flex-shrink:0}
  .pt-part-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
  .sheet .pt-part-grid button{min-width:0;min-height:56px;padding:7px 3px;border-radius:11px;font-size:14px}
  .pt-part-grid small{display:block;font-size:11px;line-height:1.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pt-part-grid button[data-set] small{font-weight:600;color:var(--pt-a)}
  .sheet .pt-part-grid button[aria-pressed=true] small{color:inherit}
  #pt-part-sample{border-radius:10px;background:var(--pt-s);text-align:center;padding:12px 4px;font-size:20px;line-height:1.6}
  #pt-part-note:empty{display:none}
  .sheet .pt-check{display:flex;align-items:center;gap:8px;margin:0;min-height:35px}
  .pt-check input,.pt-card input{flex:none;min-height:0;width:17px;height:17px;margin:0;accent-color:var(--pt-a)}
  .pt-line{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .pt-line>*{flex:1;min-width:0}
  .pt-line button{font-size:13px;padding:6px 8px;min-height:36px;flex:1 0 auto}
  .pt-line small{flex:2;text-align:center;white-space:nowrap}
  .sheet .pt-wrap-row{display:grid;grid-template-columns:minmax(0,1fr) 42px;align-items:center;gap:6px}
  .pt-wrap-row+.pt-wrap-row{padding-top:7px;border-top:1px solid var(--pt-l)}
  .sheet .pt-wrap-row label{cursor:pointer;font-size:14px}
  .pt-wrap-row .pt-example{margin-left:auto;white-space:nowrap;font-size:16px}
  .sheet .pt-wrap-row input[type=color]{padding:3px;width:42px;min-width:0;height:36px}
  .pt-card{display:grid;grid-template-columns:19px minmax(0,1fr) 38px;gap:6px;align-items:center;margin-bottom:6px}
  .pt-card button{padding:4px;min-height:40px;font-size:20px}
  .pt-card button:first-of-type{text-align:left;padding:7px 11px}
  .pt-card span,.pt-card small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  #pt-gallery.pt-bulk .pt-reset,#pt-gallery.pt-bulk #pt-manage,#pt-gallery.pt-bulk #pt-sample,#pt-gallery.pt-bulk #pt-filter{display:none}
  #pt-gallery.pt-bulk #pt-bulk-actions{position:sticky;top:0;z-index:1;padding:5px 0;background:var(--gx-paper,#fcfaf4);border-bottom:1px solid var(--pt-l)}
  #pt-gallery #pt-delete:enabled{background:#933f36;color:#fff7f3;border-color:#933f36}
  #pt-gallery .pt-delete-item{display:flex;align-items:center;gap:10px;min-height:50px;padding:9px 12px;border:1px solid var(--pt-l);border-radius:10px;cursor:pointer;font-size:15px}
  #pt-gallery .pt-delete-item.pt-picked{background:var(--pt-s);border-color:var(--pt-a)}
  .pt-delete-item input{width:18px;height:18px;min-height:0;flex:none;margin:0;accent-color:var(--pt-a)}
  .pt-delete-item small{margin-left:auto;flex:none}
  .pt-rule,.pt-block{border:1px solid var(--pt-l);border-radius:12px;padding:10px;display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}
  .pt-rule{margin-bottom:9px}.pt-rule label{font-size:13px}.sheet .pt-rule input[type=color]{min-width:32px;height:36px;padding:2px;width:100%}
  .pt-rule summary{font-size:14px;overflow-wrap:anywhere;padding:5px}
  .pt-rule select,.pt-rule input,.pt-rule textarea{font-size:14px}
  .pt-paper{background:var(--pt-s);border:1px solid var(--pt-l);padding:12px 14px;border-radius:12px;overflow-wrap:anywhere}
  .pt-paper .pt-line{justify-content:space-between;gap:8px}
  .sheet .pt-paper .pt-line small,.sheet .pt-paper>small{color:inherit;text-align:left;white-space:normal;font-size:12px}
  .pt-paper .pt-line button{font-size:12px;min-height:30px;padding:3px 9px;flex:none}
  .pt-paper p{margin:7px 0 2px;font-size:17px;line-height:2;max-height:6em;overflow:auto;padding-bottom:3px}
  .pt-paper [data-hit]{box-decoration-break:clone;-webkit-box-decoration-break:clone}
  .pt-rule .pt-paper{position:sticky;top:-1px;z-index:1}
  .pt-palette{display:flex;gap:6px;align-items:center}
  .pt-palette i{width:12px;height:12px;border-radius:50%;border:1px solid #8883}
  .pt-palette i+i{margin-left:-10px}
  #pt-names-list .pt-rule:last-child{margin-bottom:0}
  .pt-wordlist{font-size:13px;color:var(--gx-muted,#52685f);line-height:1.7}
  .pt-wordlist mark{background:var(--pt-a);color:var(--gx-on,#fff);border-radius:4px;padding:1px 3px}
  .pt-kit .pt-browse{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);gap:6px}
  .pt-kit .pt-browse>*{min-width:0;padding-inline:8px}
  .pt-kit .pt-legend{display:flex;align-items:center;justify-content:space-between;gap:6px}
  .pt-legend button{min-height:30px;padding:2px 9px;font-size:12px}
  .pt-kit{display:grid;gap:9px;grid-template-columns:minmax(0,1fr)}
  .pt-kit .pt-line select{flex:1 1 110px;min-width:0}
  .pt-kit .pt-line button{flex:0 1 auto}
  #pt-random-area{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}
  .pt-shuffle{display:flex;gap:8px;align-items:center;justify-content:space-between}
  #pt-shuffle{font-size:13px;min-height:34px;padding:4px 12px}
  #pt-random-card{line-height:2;overflow-wrap:anywhere}
  #pt-random-card p{margin:0}
  #pt-random-card small{color:inherit;font-size:12px}
  .sheet #pt-manual-toggle{min-height:36px;font-size:13px}
  .pt-rule select{min-width:0}
  .sheet .pt-rule .inside{padding-bottom:0}.sheet .pt-reset{font-size:13px;min-height:32px;border:0;background:transparent;color:var(--pt-a);justify-self:end;padding:3px 0}
  .sheet .pt-block output{float:right;color:var(--pt-a)}
  .sheet .pt-size-step{display:grid;align-items:center;grid-template-columns:36px minmax(0,1fr) 36px;gap:8px;grid-column:1/-1}
  .sheet .pt-size-step input[type=range]{grid-column:auto;min-width:0;width:100%;margin:0}
  .sheet .pt-size-step button{font:18px/1 system-ui;min-height:36px;padding:0;touch-action:manipulation}
  .sheet main{overscroll-behavior:contain;min-height:0;padding:14px 17px 18px;scroll-padding-top:8px}
  .sheet .pt-rule option{color:inherit}
  .sheet main>.proof{position:relative;isolation:isolate;overflow:hidden;background:#e9efe6;border-color:transparent;padding:12px 15px}
  .sheet .proof .proof-top{align-items:center;gap:6px}
  .sheet .proof .proof-top strong{margin-left:auto;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;max-width:58%}
  .sheet .proof>p{font-size:clamp(24px,7.6vw,34px);margin:6px 0 7px;line-height:1.3}
  .sheet .proof .glyphs{gap:0;padding-top:7px}
  .sheet .proof .reading-sample{line-height:1.7}
  .sheet .proof .reading-sample p+p{margin-top:2px}
  .sheet .proof .pt-landscape{position:absolute;right:0;top:25px;width:44%;height:64px;pointer-events:none;z-index:-1;color:currentColor}
  .sheet .proof[data-folded] .pt-landscape{display:none}
  .sheet .proof .proof-top button{min-height:28px;width:30px;padding:0;margin:-5px -6px -5px 0;color:inherit;border:0;background:transparent;display:grid;place-items:center}
  .sheet .proof[data-folded] button svg{transform:rotate(180deg)}
  .sheet .settings{margin:14px 0 6px;grid-template-columns:minmax(0,1.6fr) minmax(112px,1fr);gap:9px}
  .sheet #gaga-font-weight{padding-inline:5px}
  .sheet :is(.settings,.inside) select{padding:7px 8px;text-overflow:ellipsis}
  .sheet .status{font-size:12px;margin:5px 0 8px}
  .sheet .gx-pair.pt-quick{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .sheet .pt-quick button{min-height:34px;font-size:13px;padding:4px 1px}
  .sheet .pt-group{margin:17px 0 6px;display:flex;align-items:center;gap:10px;font-size:12px;letter-spacing:.1em;color:var(--gx-muted,#617469)}
  .sheet .pt-group::after{content:"";height:1px;flex:1;background:var(--pt-l)}
  .sheet main>details{background:var(--gx-tile,#fffefb);border:1px solid var(--pt-l);border-radius:12px;margin:0 0 7px}
  .sheet main>details>summary{min-height:46px;padding:10px 13px;gap:10px;border-radius:11px;font-size:15px;justify-content:flex-start}
  .sheet main>details>summary::after{content:"";margin-left:auto;flex:none;width:7px;height:7px;border:solid currentColor;border-width:0 1.6px 1.6px 0;transform:translate(-3px,-2px) rotate(45deg);opacity:.7}
  .sheet main>details[open]>summary::after{transform:translate(-3px,2px) rotate(225deg)}
  .sheet main>details[open]>summary{color:var(--pt-a)}
  .sheet main>details>.inside{gap:11px;padding:2px 12px 12px}
  .sheet .pt-symbol{width:18px;height:18px;flex:none;display:block;color:var(--pt-a)}
  .sheet .pt-tools .pt-symbol{width:16px;height:16px;color:inherit}
  .sheet .pt-badge{font-size:12px;font-weight:400;color:var(--gx-muted,#5b7266);margin-left:auto;letter-spacing:0}
  .sheet main>details>summary:has(.pt-badge)::after{margin-left:3px}
  .sheet .pt-mix-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .sheet .pt-mix-grid label{margin:0 0 4px}
  .sheet .pt-mix-proof{display:grid;gap:5px;padding:12px;font-size:16px;line-height:1.7;overflow-wrap:anywhere}
  .sheet .pt-mix-proof q{quotes:"“" "”"}
  .sheet .pt-mix-proof small{font-size:12px;color:inherit;opacity:.82}
  .sheet[data-panel] :is(.pt-tabs button,.pt-tools button:not(#pt-focus),header .close,.proof-top button){background:transparent}
  .sheet .pt-tools button{overflow-wrap:normal}
  .sheet[data-large-ui] :is(.settings,.pt-mix-grid){grid-template-columns:minmax(0,1fr)}
  .sheet[data-large-ui] .pt-tools .pt-symbol,.sheet[data-large-ui] .pt-badge{display:none}
  .sheet[data-large-ui] .gx-pair.pt-quick{grid-template-columns:minmax(0,1fr)}
  .sheet[data-large-ui] .pt-part-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .sheet[data-large-ui] .pt-tools button{flex:1 1 auto;white-space:normal;line-height:1.1}
  .sheet[data-large-ui] header .brand{min-width:0}
  .sheet[data-large-ui] header h1{letter-spacing:0}
  @media(max-width:420px){
    .sheet[data-large-ui] header .puppy-painter{display:none}
    .sheet[data-large-ui] :is(header,.pt-tabs,.pt-tools){padding-inline:6px}
    .sheet[data-large-ui] .pt-power{padding-inline:5px}
    .sheet[data-large-ui] .pt-tools{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
    .sheet[data-large-ui] .pt-tools button{padding-inline:0;align-self:stretch}
  }
  .sheet #gx-mixNote:empty,.sheet #gx-notice:empty{display:none}
  .sheet main>details .inside .pt-reset{margin-top:0;text-align:right}
  .sheet .pt-tabs button:hover,.sheet .pt-tools button:not(:disabled):hover{background:var(--pt-s)}
  @media(max-width:365px){.sheet header h1{font-size:17px}.sheet .pt-tools,.sheet .pt-tabs{padding-inline:7px}.sheet .pt-tools button{font-size:12px}.sheet .pt-tools .pt-symbol{display:none}.sheet main{padding:10px}.sheet main>details>.inside{padding-inline:9px}.sheet .pt-quick button{font-size:12px}.sheet .settings select{font-size:14px}}
  @media(max-height:520px){.sheet header{padding-block:1px}.sheet .puppy-painter{height:36px;width:46px}.sheet .pt-tabs{padding-block:1px}}
  `;
  root.append(style);
  if(!api.enabled){
    main.replaceChildren(node('div','<p>字体与美化已暂停，个人设置已保留。</p><button class="primary">重新启用嘎嘎字体</button>','pt-block'));
    main.querySelector('button').onclick=()=>api.toggle(true);
    return;
  }
  sheet.classList.add('pt-active');
  const paths={
    undo:'M9 5 3 11l6 6M4 11h10a6 6 0 0 1 6 6v2',
    redo:'M15 5l6 6-6 6m5-6H10a6 6 0 0 0-6 6v2',
    previous:'M3 5v6h6M4 10a8.5 8.5 0 1 1 1 7M12 7v5l3 2',
    focus:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    parts:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    mix:'M2 5h13M8 2v3M5 8q2 5 7 7M12 5Q11 13 3 17M12 21l5-13 5 13m-8-4h6',
    gallery:'M4 4v16M9 4v16M14 5l4-1 4 15-4 1z',
    imports:'M12 15V3m-5 5 5-5 5 5M3 14v6h18v-6',
    compare:'M3 19 8 5l5 14m-8-5h6m4-3q6-3 6 2v6m0-5c-9-1-7 8 0 4',
    type:'M3 5h12m-6 0v14m-4 0h8m6-14v14m-2-12 2-2 2 2m-4 10 2 2 2-2',
    eye:'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    scroll:'M5 4h14M5 9h14M5 14h7m5-1v8l-3-3m3 3 3-3',
    color:'M12 3C6 3 2 7 2 12c0 6 5 9 9 9 5 0-1-6 5-6 8 0 7-12-4-12ZM7 12h.7M10 8h.7M15 8h.7',
    quotes:'M4 6h6v7l-4 5H4l3-6H4zM14 6h6v7l-4 5h-2l3-6h-3z',
    wrap:'M8 4H4v16h4M16 4h4v16h-4M9 12h6',
    paint:'M4 4h16v16H4zM8 8v8m4-9v10m4-12v14',
    user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 6 0 0 1 16 0',
    star:'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9m9-1v6m-3-3h6',
    tune:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    backup:'M5 9v12h14V9M3 3h18v6H3zM9 13h6',
    health:'M2 12h5l3-8 4 16 3-8h5',up:'m6 15 6-6 6 6'
  };
  const icon=k=>`<svg class="pt-symbol" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
  const tools=node('div','','pt-tools');
  for(const [key,title] of [['undo','撤销'],['redo','重做'],['previous','上次搭配'],['focus','阅读模式']])
    tools.insertAdjacentHTML('beforeend',button(key,icon(key)+title));
  const nav=node('nav','','pt-tabs'),feedback=node('div','','pt-note');
  feedback.setAttribute('role','status');feedback.id='pt-feedback';
  head.after(nav,feedback);
  main.after(tools);
  const gallery=section('gallery','字体库与分组',`
    <div class="pt-line"><input id="pt-search" placeholder="搜索字体" aria-label="搜索字体"><select id="pt-filter" aria-label="字体分类"></select></div>
    <input id="pt-sample" placeholder="山月照归人 Aa 123" maxlength="100" aria-label="自定义试读">
    <div class="pt-line">${button('all','全选结果')}${button('none','取消全选')}<small id="pt-selected"></small></div>
    <div class="pt-line" id="pt-manage">${button('star','收藏')}${button('unstar','取消收藏')}${button('group','加入分组')}${button('ungroup','移出分组')}</div>
    <div class="pt-line" id="pt-bulk-actions"><button type="button" id="pt-exit-bulk" hidden>退出批选</button>${button('delete','批量删除')}</div>
    ${button('delete-group','删除当前分组')}<small id="pt-lib-msg" role="status"></small>
    <div id="pt-cards"></div><div class="pt-line">${button('prev','上一页')}<small id="pt-pages"></small>${button('next','下一页')}</div>`);
  const names=section('names','名字替换',`
    <small>单独设置聊天正文里的称呼和样式。昵称留空时显示原名，不改角色卡或聊天记录。</small>
    <div id="pt-names-list"></div><small>昵称保存在本机预设和备份里，分享码只包含样式。</small>`);
  const words=section('words','关键词美化',`${row('启用关键词美化','keywords')}
    <div id="pt-random-area" hidden>
      <div class="pt-shuffle">${row('自动随机美化','randomWords')}${button('shuffle','换一批')}</div>
      <small id="pt-random-note"></small>
      <div class="pt-paper" id="pt-random-card" hidden>
        <small>本批试读</small>
        <p><span id="pt-proof-rain"><span data-hit>雨声</span></span>渐轻，<span id="pt-proof-moon"><span data-hit>月光</span></span>落在窗边。他<span id="pt-proof-voice"><span data-hit>轻声</span></span>说了句「<span id="pt-proof-night"><span data-hit>晚安</span></span>」。</p>
        <style></style>
      </div>
      <button type="button" id="pt-manual-toggle" aria-expanded="false" aria-controls="pt-kit">展开手动选词</button>
    </div>
    <div class="pt-kit" id="pt-kit">
    <div class="pt-legend"><small id="pt-hits" role="status"></small><button type="button" id="pt-clear-query" hidden>清除筛选</button></div>
    <div class="pt-browse"><select id="pt-category" aria-label="主题分类"></select><input id="pt-query" type="search" maxlength="48" aria-label="搜索词组或关键词" placeholder="搜词组或关键词"></div>
    <div class="pt-browse"><select id="pt-kind" aria-label="内置词组"></select><select id="pt-look" aria-label="样式搭配"></select></div>
    <div id="pt-kit-preview"></div><div class="pt-wordlist" id="pt-wordlist"></div>
    <button class="primary" id="pt-adopt">将这组词加入规则</button></div>
    <small>也可自行添加，用逗号或换行分隔。长词优先，同词按顺序匹配。名字请到「名字替换」里设置。</small>
    <div id="pt-rules"></div>${button('add','＋ 新建规则')}`);
  const readerInset=(id,label)=>`<div id="pt-${id}-row">
    <label for="pt-${id}">${label} <output id="pt-${id}-val" for="pt-${id}"></output></label>
    <input type="range" id="pt-${id}" min="0" max="64" step="1"></div>`;
  const focus=section('reader','专属阅读模式',`
    ${row('开启阅读模式','reading')}
    <small>临时调整阅读区，关闭后恢复原有搭配。</small>
    <div class="pt-block"><label for="pt-size">正文字号 <output id="pt-size-val" for="pt-size"></output></label>
    <input type="range" id="pt-size" min="12" max="36" step="0.1">${range('行高','line',1.2,3,.05)}
    ${range('段间距','para',0,2.5,.05)}
    ${row('左右分别调整','splitInset')}${readerInset('inset','左右留白')}
    ${readerInset('insetLeft','左侧留白')}${readerInset('insetRight','右侧留白')}
    ${row('柔化字色','soft')}${row('弱化时间、楼层及 Token','dim')}${row('暂停装饰、渐变和关键词','simple')}</div>`);
  const guard=node('div',`${row('智能对比度保护','guard')}<select id="pt-level" aria-label="保护强度"><option value="3">轻度</option><option value="4.5">标准</option><option value="7">强力</option></select>${row('同时保护手动字色','manual')}<small>按阅读底色调整文字明暗，保留对比度足够的颜色。</small>`,'pt-block');
  root.getElementById('gaga-font-auto-now').after(guard);
  guard.after(node('div',`${row('保留状态栏原配色','keepCardColors')}
    <small>正文改色时，常见状态栏、折叠卡片和表格保留自己的文字颜色。</small>`,'pt-block'));
  for(const [id,label] of [
    ['gaga-font-read-bodySize','正文字号'],['gaga-font-read-uiSize','界面字号'],['pt-size','阅读模式正文字号'],
    ['gx-inset','正文左右边距'],['gx-insetLeft','正文左边距'],['gx-insetRight','正文右边距'],
    ['pt-inset','左右留白'],['pt-insetLeft','左侧留白'],['pt-insetRight','右侧留白']
  ]){
    const slider=id.startsWith('pt-')?focus.querySelector('#'+id):root.getElementById(id);
    const wrapper=node('div','','pt-size-step');
    slider.before(wrapper);
    for(const dir of [-1,1]){
      const key=node('button',dir<0?'−':'＋');
      key.type='button';
      key.setAttribute('aria-label',label+(dir<0?'减小':'增加')+' '+slider.step+' 像素');
      key.onclick=()=>{
        if(dir<0)slider.stepDown();else slider.stepUp();
        slider.dispatchEvent(new Event('change',{bubbles:true}));
      };
      wrapper.append(key);
    }
    wrapper.firstChild.after(slider);
  }
  const backup=section('backup','备份与恢复',`
    <small>轻量备份保存设置、字体列表和网络链接。完整备份另含导入的本地字体，请妥善保管。</small>
    <div class="pt-line">${button('json','导出 JSON')}${button('zip','导出 ZIP')}</div>
    <div class="pt-block"><label>导入方式<select id="pt-mode"><option value="merge">合并 · 保留当前搭配</option><option value="replace">覆盖 · 先创建还原点</option></select></label>
    <small>仅导入可信备份，网络字体会访问对应网址。合并会将对方的当前搭配另存为预设，冲突的角色绑定沿用本机设置。</small>
    <input id="pt-file" type="file" accept=".json,.zip" hidden>${button('restore','选择备份并导入')}${button('rollback','恢复覆盖前的备份')}</div>
    <small role="status" id="pt-backup-msg"></small>`);
  const sections=[...main.querySelectorAll(':scope > details')];
  const [presets,type,color,quotes,roles,effects,mix,automatic,compare,appearance,imports,warm]=sections;
  const more=features(root,api,{section,node});
  const wrap=section('wrap','包裹文字改色',`
    <small>勾选符号或直接选色。圆括号、方括号和花括号同时识别全角和半角。</small>
    <div class="pt-block" id="pt-wrap-list"></div>
    ${row('连同两侧符号一起改色','wrapSigns')}`);
  const wrapRows=wrapTypes.map(([label,chars],i)=>{
    const line=node('div',`<label class="pt-check"><input type="checkbox" id="pt-wrap-on-${i}">${label}
      <span class="pt-example">${chars[0]}<span>译文</span>${chars[1]}</span></label>
      <input type="color" id="pt-wrap-color-${i}" aria-label="${label}内文字颜色">`,'pt-wrap-row');
    wrap.querySelector('#pt-wrap-list').append(line);
    const check=line.querySelector('[type=checkbox]'),picker=line.querySelector('[type=color]');
    const sample=line.querySelector('.pt-example');
    function previewColor(enabled,color,signs){
      sample.style.color=enabled&&signs?color:'';
      sample.firstElementChild.style.color=enabled?color:'';
    }
    function save(enabled){
      const next=api.options().wrapColors.slice();
      next[i]={enabled,color:picker.value};
      api.set('wrapColors',next,true);
    }
    check.onchange=()=>save(check.checked);
    picker.oninput=()=>previewColor(true,picker.value,api.options().wrapSigns);
    picker.onchange=()=>save(true);
    return (item,signs)=>{
      check.checked=item.enabled;picker.value=item.color;
      previewColor(item.enabled,item.color,signs);
    };
  });
  const parts=section('parts','分区字体',`
    <div class="pt-part-grid"></div>
    <label><span id="pt-part-title"></span><select id="pt-part-font"></select></label>
    <div id="pt-part-sample"></div>
    <small role="status" id="pt-part-note"></small>
    <small>引用字体与「美化」同步。英文、韩文和数字可在「语言混排」中单独配字。</small>`);
  const partGrid=parts.querySelector('.pt-part-grid'),partSelect=parts.querySelector('select');
  const partButtons=new Map();
  let selectedPart='partBody',optionSource;
  const inheritPart=k=>['partInput','partName','partMeta'].includes(k)?'跟随界面':
    ['partBody','partUI','partReason'].includes(k)?'跟随全局':'跟随正文';
  for(const [key,label] of Object.entries(api.partLabels)){
    const el=node('button',label+'<small></small>');
    el.type='button';el.dataset.part=key;el.onclick=()=>{selectedPart=key;drawParts();};
    partButtons.set(key,el);partGrid.append(el);
  }
  function drawParts(){
    if(!parts.open||parts.hidden)return;
    const source=root.getElementById('gaga-font-quote-face');
    if(optionSource!==source.firstChild){
      optionSource=source.firstChild;
      partSelect.replaceChildren(...Array.from(source.children,c=>c.cloneNode(true)));
    }
    for(const [k,el] of partButtons){
      const info=api.partInfo(k);
      el.setAttribute('aria-pressed',String(k===selectedPart));el.toggleAttribute('data-set',!!info.id);
      el.querySelector('small').textContent=info.name||inheritPart(k);
      el.title=api.partLabels[k]+' · '+(info.name||inheritPart(k));
    }
    const info=api.partInfo(selectedPart);
    $('part-title').textContent=api.partLabels[selectedPart]+'字体';
    partSelect.options[0].textContent=inheritPart(selectedPart);
    partSelect.value=info.id;
    const sample=$('part-sample');
    sample.textContent=({quote:'“晚安，Good night · 잘 자요”',partName:'小满 · 星野',partMeta:'#12 · 21:36 · 268 t',partStatus:'晴天 · 亲密度 88',partInput:'想和你说点什么…'})[selectedPart]||'月光落在窗台上 · Aa';
    sample.style.fontStyle=selectedPart==='partItalic'?'italic':'normal';
    sample.style.setProperty('font-weight',selectedPart==='partBold'?'700':'400','important');
    if(info.family)sample.style.setProperty('font-family',info.family,'important');
    else sample.style.removeProperty('font-family');
    $('part-note').textContent=info.message||'';
  }
  parts.ontoggle=drawParts;
  partSelect.onchange=()=>api.choosePart(selectedPart,partSelect.value);
  const proof=main.querySelector('.proof');
  const glyphs=proof.querySelector('.glyphs');
  const fold=node('button',icon('up'));
  fold.type='button';fold.setAttribute('aria-expanded','true');fold.setAttribute('aria-label','收起字样预览');
  proof.querySelector('.proof-top').append(fold);
  fold.onclick=()=>{
    const collapsed=proof.toggleAttribute('data-folded');
    glyphs.hidden=proof.querySelector(':scope > p').hidden=collapsed;
    fold.setAttribute('aria-expanded',String(!collapsed));
    fold.setAttribute('aria-label',collapsed?'展开字样预览':'收起字样预览');
  };
  proof.insertAdjacentHTML('afterbegin',`<svg class="pt-landscape" viewBox="0 0 160 70" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
    <circle cx="112" cy="23" r="13" fill="#dfaa59" opacity=".55"/>
    <path fill="currentColor" opacity=".09" d="M2 65Q24 64 56 39L67 44 86 32 116 48 160 16V66Z"/>
    <path fill="currentColor" opacity=".12" d="M37 66 82 47Q90 43 101 51L131 30 160 45V66Z"/>
    <path d="M72 24q4 0 6 3 2-5 6-5m-23 9q3 0 5 2 1-3 5-3" stroke="currentColor" fill="none" stroke-linecap="round" opacity=".5"/>
  </svg>`);
  const mixGrid=node('div','','pt-mix-grid');
  const mixFields=['zh','en','ko','num'].map(k=>root.getElementById('gx-'+k));
  mixGrid.append(...mixFields.map(el=>el.parentElement));
  const mixed=node('div',`<small>引用试读</small><div class="reading-sample sample-body"><q class="sample-quote">晚安，Good night. 잘 자요 23:00</q></div>`,'example pt-mix-proof');
  mix.querySelector('.inside').prepend(mixGrid,mixed,node('small','英文、韩文和数字优先使用这里的字体。中文优先使用引用或分区字体。'));
  const priority=section('priority','正则字体优先',`${row('保留正则组件的字体','regexFirst')}
    <small>状态栏等组件可沿用自己的字体，未指定字体的文字仍跟随正文。</small>`);
  const group=(title,...items)=>[node('div',title,'pt-group'),...items];
  const groups=[
    ['字体',[...group('字体搭配',parts,mix),...group('字体管理',gallery,imports,compare)]],
    ['排版',[...group('文字排版',type),...group('阅读辅助',focus,more.focus,more.scroll)]],
    ['美化',[...group('颜色与渐变',color,roles,more.colors,effects),...group('引用与标记',quotes,wrap,words,names)]],
    ['预设',group('个人搭配',presets,automatic)],
    ['设置',[...group('面板与性能',appearance,more.low,warm),...group('兼容与修复',priority,more.compat,more.diagnostics),...group('数据管理',backup)]]
  ];
  const headings=new Map([
    [parts,['parts']],[mix,['mix','语言混排']],[gallery,['gallery']],[imports,['imports','导入字体 · 文件、链接或 ZIP']],[compare,['compare']],
    [type,['type']],[focus,['focus']],[more.focus,['eye']],[more.scroll,['scroll']],
    [color,['color']],[roles,['user']],[more.colors,['paint']],[effects,['star']],
    [quotes,['quotes']],[wrap,['wrap']],[words,['star']],[names,['user']],
    [presets,['gallery']],[automatic,['previous']],[backup,['backup']],
    [appearance,['color']],[more.low,['health']],[warm,['imports']],[priority,['type']],[more.compat,['tune']],[more.diagnostics,['health']]
  ]);
  for(const [item,[symbol,title]] of headings){
    const summary=item.querySelector('summary');
    if(title)summary.textContent=title;
    const label=node('span');
    label.textContent=summary.textContent;
    summary.replaceChildren(label);
    summary.insertAdjacentHTML('afterbegin',icon(symbol));
  }
  const partBadge=node('span','','pt-badge'),mixBadge=node('span','','pt-badge');
  parts.querySelector('summary').append(partBadge);
  mix.querySelector('summary').append(mixBadge);
  function drawMix(){
    const n=mixFields.filter(el=>el.value).length;
    const count=api.partCount();
    mixBadge.textContent=n?n+' 项':'中文 / En / 한 / 123';
    partBadge.textContent=count?count+' / 12':'12 个区域';
    if(parts.open&&!parts.hidden)drawParts();
  }
  drawMix();
  const quick=root.getElementById('gx-compareNow').parentElement;
  quick.classList.add('pt-quick');
  quick.insertAdjacentHTML('beforeend',button('bulk','批量删除'));
  const controls=[...main.children].filter(e=>e!==proof&&e.tagName!=='DETAILS');
  for(const [,nodes] of groups)main.append(...nodes);
  const positions=[];
  let selectedTab=-1;
  function tab(i){
    if(selectedTab>=0)positions[selectedTab]=main.scrollTop;
    const same=selectedTab===i;
    selectedTab=i;
    groups.forEach(([,nodes],k)=>{for(const n of nodes)n.hidden=k!==i;nav.children[k].setAttribute('aria-current',String(k===i));});
    controls.forEach(el=>{if(!el.dataset.ptWas)el.dataset.ptWas=el.style.display||'default';el.style.display=i===0?'':'none';});
    proof.hidden=i>2;
    if(i!==0){gallery.open=false;compare.open=false;api.hideGallery();}
    preview();
    if(i===3&&positions[i]===undefined)presets.open=true;
    main.scrollTop=same?0:positions[i]||0;more.monitor();drawMix();
  }
  groups.forEach(([name],i)=>{const el=node('button',name);el.type='button';el.onclick=()=>tab(i);nav.append(el);});
  root.getElementById('gx-compareNow').addEventListener('click',()=>{compare.open=true;});
  for(const [key,el] of Object.entries({parts,type,focus,color,wrap,quotes,names,words,roles,effects,mix,appearance})){
    const reset=node('button','恢复本项默认','pt-reset');reset.type='button';reset.onclick=()=>api.reset(key);
    el.querySelector('.inside').append(reset);
  }
  const fontReset=node('button','恢复字体与字重','pt-reset');
  fontReset.onclick=()=>api.reset('font');gallery.querySelector('.inside').append(fontReset);
  $('focus').onclick=()=>api.set('reading',!api.options().reading,true);
  for(const id of ['undo','redo','previous'])$(id).onclick=()=>api.history(id);
  let manualOpen=false;
  $('manual-toggle').onclick=()=>{manualOpen=!manualOpen;drawRandom();kitDraw();};
  $('shuffle').onclick=()=>{api.shuffle();api.tell('已换一批，手动规则和名字样式保持不变。');};
  for(const id of ['regexFirst','keepCardColors','wrapSigns','reading','guard','keywords','randomWords','level','manual','size','line','para','inset','splitInset','insetLeft','insetRight','soft','dim','simple']){
    const el=$(id);
    const change=save=>{
      const value=el.type==='checkbox'?el.checked:Number(el.value);
      api.set(id,value,save);
    };
    if(el.type==='range')el.oninput=()=>change(false);
    el.onchange=()=>change(true);
  }
  function drawRandom(){
    const v=api.options(),on=v.keywords&&v.randomWords;
    const paused=v.reading&&v.simple;
    $('random-area').hidden=!v.keywords;
    $('shuffle').hidden=!on;
    $('shuffle').disabled=paused;
    $('manual-toggle').hidden=!on;
    $('manual-toggle').textContent=manualOpen?'收起手动选词':'展开手动选词';
    $('manual-toggle').setAttribute('aria-expanded',String(manualOpen));
    $('kit').hidden=on&&!manualOpen;
    $('random-note').textContent=on?(paused?'阅读模式正在暂停关键词美化。':'自动匹配全部内置词。同词同样式，点「换一批」才更换。手动规则优先。'):'开启后自动匹配内置词，无需选词或添加规则。';
    const card=$('random-card');
    card.hidden=!on||paused;
    if(!on||paused||!api.visible()||!words.open||words.hidden)return;
    const bg=api.samplePaper();
    card.style.backgroundColor=bg;
    card.style.color=contrastInk(bg);
    card.querySelector('style').textContent=Array.from(card.querySelectorAll('[data-hit]'),el=>
      api.automaticSample(el.textContent,el.parentElement.id.slice('pt-proof-'.length))).join('');
  }
  function draw(){
    more.draw();
    drawMix();
    const v=api.options();
    wrapRows.forEach((render,i)=>render(v.wrapColors[i],v.wrapSigns));
    for(const [key,value] of Object.entries(v)){
      const el=$(key);if(!el||key==='rules')continue;
      if(el.type==='checkbox')el.checked=value;
      else el.value=String(value);
      if($(key+'-val'))$(key+'-val').textContent=value+({size:' px',line:' 倍',para:' em',inset:' px',insetLeft:' px',insetRight:' px'}[key]||'');
    }
    $('inset-row').hidden=v.splitInset;
    $('insetLeft-row').hidden=$('insetRight-row').hidden=!v.splitInset;
    $('focus').setAttribute('aria-pressed',String(v.reading));
    $('level').disabled=$('manual').disabled=!v.guard;
    drawRandom();
    if(!$('kit').hidden&&words.open)kitDraw();
  }

  const look=i=>makeLook(i,api.samplePaper(),api.pairColor);
  const roll=i=>(i+1+Math.floor(Math.random()*(looks.length-1)))%looks.length;
  function choice(select,items){
    select.replaceChildren(...items.map(([label],i)=>new Option(label,String(i))));
  }
  choice($('look'),looks);
  const categories=[...new Set(packs.map(p=>p[3]))];
  const catalog=packs.map(([name,words,,category],i)=>({i,name,category,terms:words.split('，')}));
  $('category').append(new Option('全部分类',''),...categories.map(c=>new Option(c,c)));
  function filterPacks(){
    const category=$('category').value,query=$('query').value.trim();
    const kind=$('kind'),previous=kind.value;
    const found=catalog.filter(p=>(!category||p.category===category)&&
      (!query||p.name.includes(query)||p.terms.some(w=>w.includes(query))));
    const options=[];
    for(const c of categories){
      const items=found.filter(p=>p.category===c);
      if(!items.length)continue;
      const group=document.createElement('optgroup');group.label=c;
      group.append(...items.map(p=>new Option(p.name,String(p.i))));
      options.push(group);
    }
    kind.replaceChildren(...options);
    const keep=found.some(p=>String(p.i)===previous);
    if(keep)kind.value=previous;
    else if(found.length)$('look').value=String(packs[Number(kind.value)][4]);
    $('clear-query').hidden=!category&&!query;
    $('hits').textContent=!found.length?'没有匹配的词组，请换个词或清除筛选':
      !query&&!category?'内置词库 · '+categories.length+' 类 · '+found.length+' 组':'找到 '+found.length+' 组';
    kind.parentElement.hidden=$('kit-preview').hidden=$('wordlist').hidden=$('adopt').hidden=!found.length;
    kitDraw();
  }
  const samples=new Map();
  const visible=el=>api.visible() && el.isConnected && !el.closest('[hidden],details:not([open])');
  function paper(id,box,shuffle,accept,cancel){
    const n=node('div','<div class="pt-line"><small class="pt-palette"></small><button type="button">随机搭配</button></div><p></p>','pt-paper');
    n.id='pt-proof-'+id;
    const caption=n.querySelector('small'),text=n.querySelector('p'),style=node('style');
    n.querySelector('button').onclick=shuffle;
    const actions=node('div','<button type="button">取消</button><button type="button" class="primary">应用搭配</button>','pt-line');
    actions.firstChild.onclick=cancel;actions.lastChild.onclick=accept;actions.hidden=true;
    const hint=node('small');n.append(actions,hint,style);box.append(n);
    let using='',epoch=0,latest;
    function release(){
      if(using)api.freeProof(id);
      using='';epoch++;
    }
    function render(rule,parts,title,draft=false){
      if(!visible(n)){release();return;}
      latest=rule;
      const bg=api.samplePaper();
      n.style.backgroundColor=bg||'';
      n.style.color=bg?contrastInk(bg):'';
      caption.replaceChildren();
      for(const c of [rule.from,rule.to]){
        const dot=node('i');dot.style.background=c;caption.append(dot);
      }
      caption.append(title);
      text.replaceChildren(...parts.map((part,i)=>{
        if(i%2===0)return part;
        const hit=node('span');hit.dataset.hit='';hit.textContent=part;return hit;
      }));
      actions.hidden=!draft;
      if(using!==rule.font){
        release();using=rule.font;
        hint.textContent='';
        if(using){
          const serial=epoch;
          hint.textContent='试读字体加载中…';
          api.proofFont(id,using).then(()=>{
            if(serial!==epoch||!visible(n))return;
            const css=api.previewCss(id,latest);
            style.textContent=css;
            hint.textContent=css.includes('font-family:')?'':'未能载入所选字体，暂用全局字体。';
          });
        }
      }
      style.textContent=api.previewCss(id,rule);
    }
    return {render,release};
  }
  function contrastInk(bg){
    return parseInt(bg.slice(1,3),16)*.299+parseInt(bg.slice(3,5),16)*.587+parseInt(bg.slice(5,7),16)*.114>140?'#27362f':'#f0ece3';
  }
  const kit=paper('kit',$('kit-preview'),()=>{
    $('look').value=String(roll(Number($('look').value)));kitDraw();
  });
  function kitDraw(){
    if(!visible($('kit-preview')))return;
    const index=Number($('kind').value),j=Number($('look').value);
    const [,terms,phrase]=packs[index];
    const query=$('query').value.trim();
    const list=$('wordlist');list.replaceChildren();
    catalog[index].terms.forEach((term,i)=>{
      if(i)list.append(' · ');
      if(query&&term.includes(query)){
        const mark=node('mark');mark.textContent=term;list.append(mark);
      }else list.append(term);
    });
    $('adopt').textContent=api.options().rules.some(r=>r.words===terms)?'将搭配应用到已有词组':'将这组词加入规则';
    kit.render({...api.makeRule(),...look(j)},phrase.split(/[{}]/),'试读 · '+looks[j][0]);
  }
  $('kind').onchange=()=>{$('look').value=String(packs[Number($('kind').value)][4]);kitDraw();};
  $('category').onchange=$('query').oninput=filterPacks;
  $('clear-query').onclick=()=>{$('category').value='';$('query').value='';filterPacks();};
  $('look').onchange=kitDraw;
  filterPacks();
  function preview(){
    drawRandom();
    kitDraw();
    for(const item of samples.values())item.draw();
  }
  for(const section of [words,names])section.addEventListener('toggle',preview);
  function rules(open=-1){
    for(const item of samples.values())item.release();
    samples.clear();
    const options=api.options(),list=options.rules;
    const el=$('rules'),people=$('names-list');
    el.replaceChildren();people.replaceChildren();
    function editor(r,i){
      const speaker=r.speaker;
      const id=speaker||'r'+i;
      const d=node('details','<summary></summary><div class="inside"></div>','pt-rule');
      const box=d.lastElementChild,title=d.firstElementChild;
      (speaker?people:el).append(d);
      const controls={};
      let draft=null,lookId=0;
      const save=()=>api.set(speaker?'names':'rules',speaker?options.names:list,true);
      const proof=paper(id,box,()=>{
        for(let n=0;n<looks.length;n++){lookId=roll(lookId);if(look(lookId).from!==r.from)break;}
        draft=look(lookId);drawSample();
      },()=>{
        if(!draft)return;
        Object.assign(r,draft);
        for(const k of Object.keys(draft)){
          if(k==='tint')controls[k].checked=r[k];else controls[k].value=r[k];
        }
        draft=null;save();drawSample();
      },()=>{draft=null;drawSample();});
      function drawSample(){
        const actual=api.speakerNames();
        const person=speaker==='char'?'角色 · Char':'我 · User';
        const orig=actual[speaker]||'';
        const nickname=speaker?(controls.nickname?.value??r.nickname).trim():'';
        const value=controls.words?.value??r.words;
        const label=speaker?person+(orig?' · '+orig:'')+(nickname?' → '+nickname:''):(value.trim().slice(0,32)||'新规则');
        title.textContent=(r.enabled?'':'已停用 · ')+label;
        if(!d.open||!visible(d)){proof.release();return;}
        const current={...r,...draft};
        if(!draft){
          for(const k of ['from','to','fill','line'])if(controls[k])current[k]=controls[k].value;
          if(controls.size?.value)current.size=Math.max(60,Math.min(200,Number(controls.size.value)||100));
        }
        let parts;
        if(speaker){
          parts=['“',nickname||orig||(speaker==='char'?'角色名':'我的名字'),'，明天见。”'];
        }else{
          const hits=value.split(/[,，、\n]+/).map(s=>s.trim().replace(/\{\{(char|user)\}\}/gi,(_,k)=>actual[k.toLowerCase()]||k)).filter(Boolean);
          const pack=packs.find(p=>p[1]===value);
          parts=pack?pack[2].split(/[{}]/):hits.length>1?['关于',hits[0],'，也关于',hits[1],'。']:['纸页上写着「',hits[0]||'关键词','」。'];
        }
        proof.render(current,parts,draft?'待应用 · '+looks[lookId][0]:'效果预览',!!draft);
      }
      samples.set(id,{draw:drawSample,release:proof.release});
      d.addEventListener('toggle',drawSample);
      function control(k,label,type,choices,container=box){
        const wrap=node('label');wrap.textContent=label;
        const input=node(type==='textarea'||type==='select'?type:'input');
        if(input.tagName==='INPUT')input.type=type;
        if(type==='textarea'){input.maxLength=600;input.rows=2;input.placeholder='喜欢，心动，想念';}
        if(k==='nickname'){input.maxLength=64;input.placeholder='留空使用原名';}
        if(type==='checkbox'){wrap.className='pt-check';input.checked=r[k];wrap.prepend(input);}
        else{
          if(type==='select')input.append(...choices.map(([v,l])=>new Option(l,v)));
          if(type==='number'){input.min=60;input.max=200;}
          input.value=String(r[k]);wrap.append(input);
        }
        controls[k]=input;input.dataset.ptField=k;
        if(['textarea','text','number','color'].includes(type))input.oninput=()=>{
          if(type==='color')draft=null;
          drawSample();
        };
        input.onchange=()=>{
          if(['from','to','fill','line','mode','tint','style'].includes(k))draft=null;
          r[k]=type==='checkbox'?input.checked:type==='number'?Math.min(200,Math.max(60,Number(input.value)||100)):input.value;
          if(type==='number')input.value=r[k];
          if(k==='nickname')r[k]=input.value=r[k].trim();
          save();drawSample();
        };
        container.append(wrap);
      }
      control('enabled',speaker?'启用名字替换与美化':'启用此规则','checkbox');
      if(speaker){
        control('nickname','显示昵称（选填）','text');
      }else{
        control('words','关键词','textarea');
        control('scope','生效范围','select',[['all','全部'],['user','仅我'],['char','仅角色']]);
      }
      control('font','字体','select',[['','跟随正文'],...api.entries().map(e=>[e.id,e.name])]);
      const pair=node('div','','pt-line');box.append(pair);
      control('size','字号 %','number',null,pair);
      control('weight','字重','select',[['','跟随正文'],...['300','400','500','600','700','800'].map(s=>[s,s])],pair);
      control('mode','字色','select',[['solid','单色'],['gradient','双色渐变'],['keep','保留字色']]);
      const colors=node('div','','pt-line');box.append(colors);
      for(const [key,name] of [['from','起始色'],['to','结束色'],['fill','底色'],['line','装饰色']])control(key,name,'color',null,colors);
      control('tint','淡色底纹','checkbox');
      control('style','装饰','select',Array.from(root.getElementById('gaga-font-decor-style').options,o=>[o.value,o.value==='none'?'无装饰':o.textContent]));
      if(!speaker){
        const remove=node('button','移除此规则');remove.onclick=()=>{list.splice(i,1);save();rules();};
        box.append(remove);
      }
      d.open=!speaker&&i===open;
      drawSample();
    }
    for(const k of ['char','user'])editor(options.names[k]);
    list.forEach((r,i)=>{
      if(i===open)return editor(r,i);
      // Defer font lists, controls and previews until the rule is opened.
      const stub=node('details','<summary></summary>','pt-rule');
      stub.firstChild.textContent=(r.enabled?'':'已停用 · ')+(r.words.trim().slice(0,32)||'新规则');
      stub.ontoggle=()=>{
        if(!stub.open||!stub.isConnected)return;
        editor(r,i);
        const full=el.lastElementChild;
        full.open=true;stub.replaceWith(full);
        full.firstElementChild.focus({preventScroll:true});
      };
      el.append(stub);
    });
    kitDraw();
  }
  function addRule(preset){
    const list=api.options().rules;
    const r=api.makeRule();
    if(preset){
      if(!$('kind').value)return;
      Object.assign(r,look(Number($('look').value)),{words:packs[Number($('kind').value)][1]});
      const old=list.findIndex(item=>item.words===r.words);
      if(old!==-1){
        Object.assign(list[old],look(Number($('look').value)));
        api.set('rules',list,true);rules(old);
        $('rules').children[old].scrollIntoView({block:'start'});
        api.tell('已更新搭配，原有字体和字号已保留。');return;
      }
    }
    if(list.length>=maxRules)return api.tell('最多保存 '+maxRules+' 条关键词规则');
    list.push(r);api.set('rules',list,true);rules(list.length-1);
    const d=$('rules').lastElementChild;
    if(!preset)d.querySelector('textarea').focus({preventScroll:true});
    d.scrollIntoView({block:'start'});
    if(!api.options().keywords)api.tell('规则已保存，开启「关键词美化」后会应用到聊天。');
  }
  $('add').onclick=()=>addRule(false);
  $('adopt').onclick=()=>addRule(true);
  draw();rules();tab(0);
  return {draw,rules,tab,preview,drawParts,drawMix,monitor:more.monitor,dispose:more.dispose};


}
