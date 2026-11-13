'use strict';

const categories={all:'全部实践',software:'软件与工具',hardware:'硬件与感知',spatial:'空间与世界',research:'研究、写作与书',experience:'职业实践'};
const artTitles={wodue:'我Due!', 'reading-garden':'Reading is\na Garden', 'pillow-reader':'Pillow\nReader',coursemap:'CourseMap\nAI',minimind:'MiniMind',ucca:'Listening to\nthe audience.', 'open-agenda':'Open\nAgenda', 'tech-babel':'TECH\nBABEL','palace-of-art':'艺术殿堂',narkissos:'Shadow of\nNarkissos','born-purple':'Born in\nPurple',tada:'Tada /\nMaze AI','humanities-essay':'Humanities\n& technology.'};
const stages=[
  {years:'2019—2021',title:'从艺术、策展与公共叙事出发',text:'最初关注艺术如何被理解、被讲述、被人与空间相遇。',ids:['palace-of-art','narkissos','born-purple','metamuse-roblox']},
  {years:'2022',title:'把文化问题带入数字空间',text:'虚拟展览、WebGIS、观众评论与数字人文，让研究、展览和技术开始交叉。',ids:['virtual-exhibition','metamuse-map','ucca','tech-babel','humanities-essay']},
  {years:'2023—2024',title:'在真实项目中学习系统与协作',text:'进入数字展陈与跨专业项目现场，理解概念如何在限制、对象与团队之间变成方案。',ids:['guangxi','singapore-army','open-agenda']},
  {years:'2025—NOW',title:'让判断成为工具，让技术贴近生活',text:'从独立产品到 AI 工作流、空间系统与可感知硬件，持续把问题做到可以被使用和验证。',ids:['aha','wodue','reading-garden','4d-curator','curator-skills','lumipal','enginart']}
];
const themes={
  curation:{title:'组织文化',lead:'如何让资料、作品、叙事与判断不再彼此散落，而成为可以进入、修改和共享的文化系统？',ids:['4d-curator','curator-skills','metamuse-map','virtual-exhibition','born-purple','open-agenda'],verb:'从材料到系统'},
  world:{title:'建构世界',lead:'如何让抽象的艺术与历史问题拥有空间、角色、路径与可以被身体感知的体验？',ids:['virtual-exhibition','metamuse-roblox','rujuan','tech-babel','narkissos','4d-curator'],verb:'从叙事到体验'},
  tools:{title:'让思考行动',lead:'如何把灵感、阅读、日程、选择和专业经验，做成真正能陪人继续推进的工具？',ids:['aha','wodue','reading-garden','coursemap','curator-skills','minimind'],verb:'从想法到行动'},
  care:{title:'感知与陪伴',lead:'当技术靠近日常身体、环境与情绪时，怎样保持温度、克制和真实的反馈？',ids:['lumipal','pillow-reader','enginart','reading-garden'],verb:'从信号到感受'},
  research:{title:'阅读、数据与证据',lead:'如何在丰富的材料中建立可检验的理解，同时保留人文问题的复杂性？',ids:['ucca','metamuse-map','open-agenda','palace-of-art','humanities-essay','4d-curator'],verb:'从资料到理解'}
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
let content,projects=[],activeCategory='all',query='',sort='recent',selected=[],collectionIds=[],collectionTitle='我的作品选集',lastFocus=null;
try{const value=JSON.parse(localStorage.getItem('xingyi-selection')||'[]');if(Array.isArray(value))selected=value.filter(x=>typeof x==='string');}catch{}
const byId=id=>projects.find(p=>p.id===id);
const unique=ids=>[...new Set(ids)].filter(id=>byId(id));
const safeLink=url=>/^(https?:\/\/|mailto:|assets\/)/.test(url)?url:'#';

function notify(text){const toast=$('#toast');toast.textContent=text;toast.classList.add('visible');clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.classList.remove('visible'),2600);}
function cover(p,small=false){return projectCover(p,small);}
function projectLink(p,label){return `<a class="project-chip" href="#/project/${esc(p.id)}"><span>${esc(p.year)}</span><b>${esc(label||p.title)}</b><i>↗</i></a>`;}

function renderTrajectory(){
  $('#trajectory').innerHTML=stages.map((stage,i)=>{
    const list=stage.ids.map(byId).filter(Boolean);
    return `<article class="trajectory-chapter ${i===stages.length-1?'is-now':''}"><button class="chapter-toggle" aria-expanded="${i===0?'true':'false'}"><span class="chapter-number">0${i+1}</span><span class="chapter-years">${stage.years}</span><span class="chapter-title">${stage.title}</span><span class="chapter-arrow">${i===0?'−':'+'}</span></button><div class="chapter-body" ${i===0?'':'hidden'}><p>${stage.text}</p><div class="chapter-projects">${list.map(p=>projectLink(p)).join('')}</div></div></article>`;
  }).join('');
  $('#trajectory').addEventListener('click',e=>{const button=e.target.closest('.chapter-toggle');if(!button)return;const item=button.closest('.trajectory-chapter'),body=item.querySelector('.chapter-body'),open=button.getAttribute('aria-expanded')==='true';button.setAttribute('aria-expanded',String(!open));button.querySelector('.chapter-arrow').textContent=open?'+':'−';body.hidden=open;});
}
function renderTheme(key){
  const theme=themes[key];if(!theme)return;
  const list=theme.ids.map(byId).filter(Boolean);
  $('#theme-reader').innerHTML=`<p class="theme-verb">${esc(theme.verb)}</p><h3>${esc(theme.title)}</h3><p class="theme-lead">${esc(theme.lead)}</p><div class="theme-path">${list.map((p,i)=>`<a href="#/project/${esc(p.id)}"><span>${String(i+1).padStart(2,'0')}</span><b>${esc(p.title)}</b><i>${esc(p.kind==='research'?'阅读':'进入')} ↗</i></a>`).join('')}</div>`;
}
function renderNow(){
  const ids=['4d-curator','lumipal','aha','wodue','reading-garden','enginart'];
  $('#now-grid').innerHTML=ids.map((id,i)=>{const p=byId(id);if(!p)return '';return `<article class="now-card now-${i+1}"><a href="#/project/${esc(p.id)}"><div class="now-image">${cover(p)}<span>↗</span></div><div class="now-meta"><small>${esc(p.status)}</small><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></div></a></article>`;}).join('');
}
function renderCards(){
  let list=projects.filter(p=>(activeCategory==='all'||p.kind===activeCategory)&&(!query||[p.title,p.summary,p.role,...p.tags].join(' ').toLowerCase().includes(query.toLowerCase())));
  list.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title,'zh-CN'):sort==='early'?a.year-b.year:b.year-a.year);
  $('#result-count').textContent=`正在阅读 ${list.length} / ${projects.length} 条实践记录`;
  $('#empty').hidden=list.length>0;
  $('#project-grid').innerHTML=list.map(p=>`<article class="project-card project-${esc(p.kind)}" data-id="${esc(p.id)}"><a class="project-cover" href="#/project/${esc(p.id)}" aria-label="阅读项目介绍：${esc(p.title)}">${cover(p)}</a><button class="select-project" data-select="${esc(p.id)}" aria-pressed="${selected.includes(p.id)}" aria-label="${selected.includes(p.id)?'从选集移除':'加入选集'} ${esc(p.title)}">${selected.includes(p.id)?'✓':'+'}</button></article>`).join('');
}
function renderJournal(){
  const writing=projects.filter(p=>['research'].includes(p.kind)||['palace-of-art','humanities-essay'].includes(p.id)).sort((a,b)=>b.year-a.year);
  $('#journal-list').innerHTML=writing.map(p=>`<a class="journal-row" href="#/project/${esc(p.id)}"><time>${esc(p.year)}</time><div><p>${esc(p.status)} · ${esc(p.role)}</p><h3>${esc(p.title)}</h3><span>${esc(p.summary)}</span></div><i>↗</i></a>`).join('');
}
function saveSelection(){selected=unique(selected);try{localStorage.setItem('xingyi-selection',JSON.stringify(selected));}catch{}$('#selection-count').textContent=selected.length;document.querySelectorAll('[data-select]').forEach(b=>{const yes=selected.includes(b.dataset.select);b.setAttribute('aria-pressed',yes);b.textContent=yes?'✓':'+';b.setAttribute('aria-label',(yes?'从选集移除 ':'加入选集 ')+(byId(b.dataset.select)?.title||''));});}
function toggleSelect(id){if(!byId(id))return;if(selected.includes(id)){selected=selected.filter(x=>x!==id);notify('已从选集移除');}else{selected.push(id);notify('已加入选集');}saveSelection();}
function relatedProjects(p){return projects.filter(q=>q.id!==p.id&&q.tags.some(t=>p.tags.includes(t))).slice(0,4);}
function showProject(id){
  const p=byId(id);if(!p){notify('未找到这个项目');location.hash='archive';return;}
  const related=relatedProjects(p);
  $('#project-detail').innerHTML=renderProjectCase(p);
  $('#detail-select').onclick=()=>{toggleSelect(id);$('#detail-select').textContent=selected.includes(id)?'✓ 已加入选集':'＋ 加入选集';};
  $('#detail-share').onclick=()=>copy(location.href,'项目链接已复制');
  $('#project-dialog').showModal();$('#project-dialog').scrollTop=0;
}

function collectionUrl(ids=collectionIds,title=collectionTitle){return location.origin+location.pathname+'#/collection?'+new URLSearchParams({ids:ids.join(','),title}).toString();}
function showCollection(ids,title){collectionIds=unique(ids);collectionTitle=title||'我的作品选集';renderCollection();$('#collection-dialog').showModal();$('#collection-dialog').scrollTop=0;}
function renderCollection(){
  const list=collectionIds.map(byId);$('#collection-content').innerHTML=`<div class="collection-inner"><p class="section-label">XINGYI CHEN / EDITED READING</p><h2 id="collection-title">${esc(collectionTitle)}</h2><p>Xingyi · 策展、数字人文、AI 软件、空间与智能硬件<br>cxyamalia@gmail.com · github.com/Amalia6767</p>${list.length?list.map((p,i)=>`<div class="collection-row"><div><a href="#/project/${esc(p.id)}"><h3>${String(i+1).padStart(2,'0')} / ${esc(p.title)} ↗</h3></a><p>${esc(p.summary)}</p><p class="selection-marker">${esc(p.role)} · ${esc(p.status)}</p></div><div class="collection-edit"><button data-move="${i}" data-dir="-1" aria-label="上移 ${esc(p.title)}" ${i===0?'disabled':''}>↑</button><button data-move="${i}" data-dir="1" aria-label="下移 ${esc(p.title)}" ${i===list.length-1?'disabled':''}>↓</button><button data-remove="${esc(p.id)}" aria-label="移除 ${esc(p.title)}">移除</button></div></div>`).join(''):'<p class="collection-empty">还没有选择实践。回到完整索引，点击项目右上角的 ＋ 添加。</p>'}${list.length?`<div class="collection-actions"><button id="share-collection">复制分享链接 ↗</button><button id="download-collection">导出内容 Markdown ↓</button><button id="print-collection">打印 / 存为 PDF</button><button id="save-local-collection">设为我的选集</button></div><label class="section-label" for="share-link">SHARE THIS SELECTION</label><input id="share-link" class="share-link" readonly value="${esc(collectionUrl())}" aria-label="选集分享链接">`:''}<p><a class="under-link" href="#archive">继续浏览全部实践 ↗</a></p></div>`;
  if(list.length){$('#share-collection').onclick=()=>copy(collectionUrl(),'选集链接已复制');$('#download-collection').onclick=downloadCollection;$('#print-collection').onclick=()=>{document.body.classList.add('print-collection');window.print();};$('#save-local-collection').onclick=()=>{selected=[...collectionIds];saveSelection();notify('已保存为我的选集');};}
}
async function copy(text,success){try{await navigator.clipboard.writeText(text);notify(success);}catch{const input=$('#share-link');if(input){input.focus();input.select();notify('请复制已选中的链接');}else notify('请从浏览器地址栏复制链接');}}
function downloadCollection(){const list=collectionIds.map(byId);let md=`# ${collectionTitle}\n\nXingyi Xingyi Chen\n\n策展、数字人文、AI 软件、空间与智能硬件\n\ncxyamalia@gmail.com\n\n`;for(const p of list){md+=`## ${p.title}\n\n${p.summary}\n\n**本人贡献**：${p.role}\n\n**阶段**：${p.status}\n\n`;for(const b of p.body)md+=`### ${b.title}\n\n${b.text}\n\n`;md+=p.links.map(l=>`- [${l.label}](${new URL(l.url,location.href).href})`).join('\n')+'\n\n';}const blob=new Blob([md],{type:'text/markdown;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Xingyi-Chen-选集.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);notify('选集内容已导出');}
function closeDialogs(){document.querySelectorAll('dialog[open]').forEach(d=>{d.querySelectorAll('video').forEach(v=>v.pause());d.close();});}
function route(){closeDialogs();const hash=location.hash;if(hash.startsWith('#/project/')){lastFocus=document.activeElement;showProject(decodeURIComponent(hash.slice(10)));}else if(hash.startsWith('#/collection')){const q=new URLSearchParams(hash.split('?')[1]||'');showCollection((q.get('ids')||'').split(','),q.get('title'));}}
function closeRoute(){location.hash=window.caseReturnHash||'top';if(lastFocus?.isConnected)setTimeout(()=>lastFocus.focus(),30);}
window.addEventListener('hashchange',()=>content&&route());window.addEventListener('afterprint',()=>document.body.classList.remove('print-collection'));
document.querySelectorAll('dialog').forEach(d=>{d.querySelector('.dialog-close').onclick=closeRoute;d.addEventListener('cancel',e=>{e.preventDefault();closeRoute();});d.addEventListener('click',e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeRoute();});});
document.addEventListener('click',e=>{if(e.target.closest('a[href^="#/project/"]')&&!location.hash.startsWith('#/project/'))window.caseReturnHash=location.hash||'top';const s=e.target.closest('[data-select]');if(s){toggleSelect(s.dataset.select);return;}const pre=e.target.closest('[data-preset]');if(pre){const p=content.collections[pre.dataset.preset];if(p)location.hash='/collection?'+new URLSearchParams({ids:p.ids.join(','),title:p.title});return;}const rem=e.target.closest('[data-remove]');if(rem){collectionIds=collectionIds.filter(x=>x!==rem.dataset.remove);renderCollection();return;}const m=e.target.closest('[data-move]');if(m){const i=+m.dataset.move,j=i+(+m.dataset.dir);if(j>=0&&j<collectionIds.length){[collectionIds[i],collectionIds[j]]=[collectionIds[j],collectionIds[i]];renderCollection();}return;}const theme=e.target.closest('[data-theme]');if(theme){document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-selected',String(b===theme)));renderTheme(theme.dataset.theme);}});
$('#selection-open').onclick=()=>location.hash='/collection?'+new URLSearchParams({ids:selected.join(','),title:'我的作品选集'});
$('#search').addEventListener('input',e=>{query=e.target.value;renderCards();});$('#sort').addEventListener('change',e=>{sort=e.target.value;renderCards();});
fetch('content.json', {cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Unable to load project index');return r.json();}).then(data=>{content=data;projects=data.projects;selected=unique(selected);$('#project-total').textContent=projects.length;$('#filters').innerHTML=Object.entries(categories).map(([k,v])=>`<button data-category="${k}" aria-pressed="${k==='all'}">${v}</button>`).join('');$('#filters').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(!b)return;activeCategory=b.dataset.category;$('#filters').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderCards();});window.initBook(data);renderCards();renderJournal();saveSelection();route();}).catch(()=>{$('#left-page').innerHTML='<p>项目资料暂时未能载入，请刷新页面。</p>';$('#result-count').textContent='项目资料载入失败';});
