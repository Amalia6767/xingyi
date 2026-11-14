/* Xingyi’s Book: HTML at rest, curved WebGL paper only during a turn.
   Renderer attribution and license are in vendor/paper-flipbook-LICENSE.txt. */
'use strict';
window.BookMotion=(()=>{
 const $=s=>document.querySelector(s), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let epoch=0, running=null, GL=null, state={spread:true,pw:584,cur:1,leaves:[]}, lastPose=null, savedCover=null;
 const resourceCache=new Map();
 const paintProps=('display position box-sizing width height min-width max-width min-height max-height top right bottom left inset margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left border-top border-right border-bottom border-left border-radius background-color background-image background-size background-position background-repeat background-clip color opacity font-family font-size font-style font-weight font-stretch -webkit-font-smoothing -moz-osx-font-smoothing font-kerning font-feature-settings font-variation-settings text-rendering line-height letter-spacing word-spacing white-space text-align text-transform text-decoration text-underline-offset text-indent text-shadow text-wrap overflow-wrap word-break vertical-align writing-mode direction align-items align-content align-self justify-content justify-items justify-self flex-direction flex-wrap flex-grow flex-shrink flex-basis gap row-gap column-gap grid-template-columns grid-template-rows grid-column grid-row grid-auto-flow grid-auto-rows order overflow overflow-x overflow-y object-fit object-position box-shadow filter fill stroke stroke-width z-index').split(' ');
 function snapshot(el,W=584,H=760,keepIds=false){
  if(!el)return null;
  const clone=el.cloneNode(true), originals=[el,...el.querySelectorAll('*')], copies=[clone,...clone.querySelectorAll('*')];
  originals.forEach((node,i)=>{const copy=copies[i],cs=getComputedStyle(node);if(!copy.style)return;
   if(!keepIds)copy.removeAttribute('id');copy.removeAttribute('autofocus');copy.removeAttribute('aria-live');copy.removeAttribute('aria-controls');for(const attr of [...copy.attributes])if(attr.name.startsWith('data-'))copy.removeAttribute(attr.name);if(copy.matches('a,button,input,select,textarea'))copy.setAttribute('tabindex','-1');
   paintProps.forEach(p=>{const v=cs.getPropertyValue(p);if(v)copy.style.setProperty(p,v,'important');});
   copy.style.setProperty('animation','none','important');copy.style.setProperty('transition','none','important');
   if(node instanceof HTMLImageElement)copy.src=node.currentSrc||node.src;
   if(node instanceof HTMLVideoElement){const img=document.createElement('img');img.style.cssText=copy.style.cssText;img.src=node.poster||'';copy.replaceWith(img);}
  });
  Object.assign(clone.style,{position:'relative',left:'0px',top:'0px',right:'auto',bottom:'auto',width:W+'px',height:H+'px',minHeight:H+'px',maxHeight:H+'px',margin:'0',transform:'none',visibility:'visible',overflow:'hidden',backgroundColor:'#fffefa'});
  clone.setAttribute('aria-hidden','true');clone.setAttribute('inert','');return clone;
 }
 function dataURL(url){
  if(!url||url.startsWith('data:'))return Promise.resolve(url);
  const abs=new URL(url,location.href).href;
  if(!resourceCache.has(abs))resourceCache.set(abs,fetch(abs).then(r=>{if(!r.ok)throw Error('Asset unavailable');return r.blob();}).then(blob=>new Promise((ok,fail)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=fail;f.readAsDataURL(blob);})).catch(()=>''));
  return resourceCache.get(abs);
 }
 let fontsPromise;
 async function fonts(){
  return fontsPromise||=(async()=>{await document.fonts.ready;const defs=await Promise.all(['sans','serif'].map(async(f,i)=>{const url=await dataURL('assets/fonts/'+f+'.woff2');return url?`@font-face{font-family:'Book ${i?'Serif':'Sans'}';src:url('${url}') format('woff2');font-weight:${i?500:400}}`:'';}));return defs.join('');})();
 }
 const rasterCache=new WeakMap();
 function raster(sheet,W,H){let sizes=rasterCache.get(sheet);if(!sizes){sizes=new Map();rasterCache.set(sheet,sizes);}const key=W+"x"+H;if(!sizes.has(key))sizes.set(key,rasterOnce(sheet,W,H));return sizes.get(key);}
 async function rasterOnce(sheet,W,H){
  const clone=sheet.cloneNode(true);
  await Promise.all([...clone.querySelectorAll('img')].map(async img=>{img.src=await dataURL(img.src);img.removeAttribute('srcset');img.setAttribute('loading','eager');}));
  await Promise.all([clone,...clone.querySelectorAll('*')].map(async el=>{if(!el.style)return;const bg=el.style.backgroundImage;if(!bg||!bg.includes('url('))return;const urls=[...bg.matchAll(/url\(["']?(.*?)["']?\)/g)];let value=bg;for(const m of urls){const encoded=await dataURL(m[1]);value=value.replace(m[0],encoded?`url("${encoded}")`:'none');}el.style.backgroundImage=value;}));
  const css=await fonts(),html=new XMLSerializer().serializeToString(clone);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:584px;height:760px;transform:scale(${W/584});transform-origin:0 0;"><style>${css}</style>${html}</div></foreignObject></svg>`;
  const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await image.decode();
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;canvas.getContext('2d').drawImage(image,0,0,W,H);return canvas;
 }
 function clean(){
  if(running?.turn)GL?.end(running.turn);GL?.suspend(true,'rest');
  running?.hold?.remove();running?.bed?.remove();running?.cover?.remove();running=null;
  const book=$('#book');book?.classList.remove('paper-in-motion','gl3d','cover-transition-active');if(book)book.dataset.motionState='idle';
  book?.style.removeProperty('--book-x');
  document.querySelectorAll('.paper-motion-hold,.paper-motion-bed,.cover-motion-shell').forEach(el=>el.remove());$('.opening')?.classList.remove('cover-transition-active');
 }
 function cancel(){epoch++;clean();}
 function before({act,chapter,mode,preview=false}){
  cancel();const opening=$('.opening'),oldAct=opening.dataset.act;
  if(preview||!oldAct||reduced.matches||innerWidth<=700||document.hidden)return null;
  const previous={act:oldAct,chapter:Number(opening.dataset.motionChapter||0),mode:opening.dataset.mode};
  if(oldAct===act&&oldAct!=='chapter'&&mode===previous.mode)return null;
  const id=epoch,dir=oldAct==='cover'?1:act==='cover'?-1:oldAct===act?(chapter>=previous.chapter?1:-1):({cover:0,intro:1,index:2,chapter:3}[act]>({cover:0,intro:1,index:2,chapter:3}[oldAct])?1:-1);
  if(oldAct==='cover'||act==='cover'){
   const board=$('.portrait-cover'),rect=board.getBoundingClientRect();
   if(oldAct==='cover')savedCover=snapshot(board,584,760,true);
   const book=$('#book');
   return {id,dir,kind:oldAct==='cover'?'open':'close',cover:(savedCover||snapshot(board,584,760,true)).cloneNode(true),rect,
    spreadRect:book.getBoundingClientRect(),left:oldAct==='cover'?null:snapshot($('#left-page')),right:oldAct==='cover'?null:snapshot($('#right-page')),shadow:getComputedStyle(book).boxShadow};
  }
  const book=$('#book');book.classList.remove('turning','preview-change');
  return {id,dir,kind:'paper',left:snapshot($('#left-page')),right:snapshot($('#right-page'))};
 }
 function holdOld(token){
  const hold=document.createElement('div');hold.className='paper-motion-hold';hold.setAttribute('aria-hidden','true');hold.inert=true;
  const left=token.left.cloneNode(true),right=token.right.cloneNode(true);left.style.flex='0 0 584px';right.style.flex='0 0 584px';hold.append(left,right);$('#book').append(hold);return hold;
 }
 function restingPages(token,nextLeft,nextRight){
  const bed=document.createElement('div');bed.className='paper-motion-bed';bed.setAttribute('aria-hidden','true');bed.inert=true;
  const left=(token.dir>0?token.left:nextLeft).cloneNode(true),right=(token.dir>0?nextRight:token.right).cloneNode(true);
  left.style.flex=right.style.flex='0 0 584px';bed.append(left,right);$('#book').append(bed);return bed;
 }
 async function turnPaper(token){
  const book=$('#book');const nextLeft=snapshot($('#left-page')),nextRight=snapshot($('#right-page'));
  const leaf=(front,back)=>({_front:front,_back:back});
  state={spread:true,pw:584,cur:token.dir>0?1:2,leaves:token.dir>0?[leaf(token.left,token.left),leaf(token.right,nextLeft),leaf(nextRight,nextRight)]:[leaf(nextLeft,nextLeft),leaf(nextRight,token.left),leaf(token.right,token.right)]};
  const hold=holdOld(token);running={hold,turn:null};book.dataset.motionState='preparing';
  try{
   GL||=window.XingyiPaperGL;if(!GL)throw Error('Renderer unavailable');
   if(!GL.ok&&!GL.init(book,()=>state))throw Error('WebGL2 unavailable');
   GL.suspend(true,'rest');GL.resize();
   await Promise.race([GL.prefetch([0,1,2]),new Promise((_,reject)=>setTimeout(()=>reject(Error('Texture timeout')),1800))]);
   if(token.id!==epoch)return;
   if(![0,1,2].every(i=>GL.has(i)))throw Error('Textures not ready');
   const T=GL.begin(null,1,token.dir,.68);if(!T)throw Error('Turn unavailable');running.turn=T;
   running.bed=restingPages(token,nextLeft,nextRight);
   book.classList.add('paper-in-motion');GL.suspend(false,'rest');GL.poseClick(T,0);
   book.dataset.motionState='turning';hold.remove();
   const t0=performance.now();lastPose={progress:0,dir:token.dir};
   await new Promise(resolve=>{function step(now){if(token.id!==epoch){resolve();return;}const elapsed=(now-t0)/1000;const done=GL.poseClick(T,elapsed);lastPose.progress=T.p;if(done){resolve();return;}requestAnimationFrame(step);}requestAnimationFrame(step);});
   if(token.id!==epoch)return;
   clean();book.dataset.motionEngine='webgl2';
  }catch(error){
   if(token.id!==epoch)return;clean();book.dataset.motionEngine='reduced';book.dataset.motionState='idle';
   book.classList.add('paper-motion-fallback');setTimeout(()=>book.classList.remove('paper-motion-fallback'),240);
   console.info('Paper motion: HTML fallback.',error.message);
  }
 }
 function uniqueSVGIds(root,id){
  const ids=[...root.querySelectorAll('[id]')].map(el=>[el,el.id,el.id+'-motion-'+id]);
  ids.forEach(([el,old,name])=>el.id=name);
  [root,...root.querySelectorAll('*')].forEach(el=>{for(const attr of [...el.attributes]){let value=attr.value;ids.forEach(([,old,name])=>{value=value.split('#'+old).join('#'+name);});if(value!==attr.value)el.setAttribute(attr.name,value);}});
 }
 async function turnCover(token){
  if(token.id!==epoch)return;
  const book=$('#book'),open=token.kind==='open';
  const left=open?snapshot($('#left-page')):token.left,right=open?snapshot($('#right-page')):token.right;
  const shell=document.createElement('div');shell.className='cover-motion-shell';shell.setAttribute('aria-hidden','true');shell.inert=true;
  const bed=document.createElement('div');bed.className='cover-motion-right';bed.append(right);
  const leaf=document.createElement('div');leaf.className='cover-motion-bound';
  const front=document.createElement('div');front.className='cover-motion-front';
  const face=token.cover;face.style.zoom='1';face.style.boxShadow='none';face.style.transform='none';uniqueSVGIds(face,token.id);front.append(face);
  const back=document.createElement('div');back.className='cover-motion-back';back.append(left);
  leaf.append(front,back);shell.append(bed,leaf);book.append(shell);
  running={cover:shell};book.classList.add('cover-transition-active');$('.opening').classList.add('cover-transition-active');book.dataset.motionState='cover-turning';
  const pose=p=>{const openness=open?p:1-p;book.style.setProperty('--book-x',(-271+292*openness)+'px');leaf.style.transform=`rotateY(${-180*openness}deg)`;leaf.style.setProperty('--hinge-shade',String(.10*Math.sin(Math.PI*p)));};
  pose(0);const start=performance.now();
  await new Promise(resolve=>{function step(now){if(token.id!==epoch){resolve();return;}const t=Math.min(1,(now-start)/820);pose((1-Math.cos(Math.PI*t))/2);if(t===1)resolve();else requestAnimationFrame(step);}requestAnimationFrame(step);});
  if(token.id===epoch){clean();book.dataset.motionState='idle';}
 }
 function after(token,{act,chapter,preview=false}){
  $('.opening').dataset.motionChapter=String(chapter);
  if(preview){$('#book').classList.add('preview-change');return;}
  if(!token)return;
  if(token.id!==epoch)return;token.kind==='paper'?turnPaper(token):turnCover(token);
 }
 function navigate(dir){const button=$(dir>0?'#next':'#previous');if(button&&!button.disabled&&$('.opening').dataset.act!=='cover')button.click();}
 document.addEventListener('keydown',ev=>{if(ev.defaultPrevented||ev.altKey||ev.ctrlKey||ev.metaKey||document.querySelector('dialog[open]')||ev.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  if(!['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(ev.key))return;const r=$('.opening')?.getBoundingClientRect();if(!r||r.bottom<100||r.top>innerHeight/2)return;ev.preventDefault();navigate(['ArrowRight','PageDown'].includes(ev.key)?1:-1);
 });
 let pointer=null;
 document.addEventListener('pointerdown',ev=>{if(running&&ev.target.closest('#book'))cancel();const book=ev.target.closest('#book');if(!book||ev.button!==0||ev.target.closest('a,button,input,video,select,textarea')||reduced.matches)return;const r=book.getBoundingClientRect(),x=ev.clientX-r.left;
  if(x>28&&x<r.width-28)return;pointer={x:ev.clientX,y:ev.clientY,dir:x>r.width/2?1:-1,id:ev.pointerId};
 });
 document.addEventListener('pointerup',ev=>{if(!pointer||pointer.id!==ev.pointerId)return;const p=pointer;pointer=null;const dx=ev.clientX-p.x,dy=ev.clientY-p.y;if(Math.abs(dy)>80)return;if(Math.abs(dx)<12||dx*p.dir < -35)navigate(p.dir);});
 document.addEventListener('pointercancel',()=>{pointer=null;});
 document.addEventListener('pointermove',ev=>{const book=$('#book');if(!book||reduced.matches||running||ev.pointerType==='touch')return;const r=book.getBoundingClientRect(),x=ev.clientX-r.left,y=ev.clientY-r.top;const corner=x>r.width-46&&x<r.width&&y>r.height-62&&y<r.height;book.classList.toggle('paper-corner-ready',corner);});
 window.addEventListener('resize',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});reduced.addEventListener('change',cancel);
 return {before,after,cancel,raster,get busy(){return !!running;},get pose(){return lastPose;}};
})();
