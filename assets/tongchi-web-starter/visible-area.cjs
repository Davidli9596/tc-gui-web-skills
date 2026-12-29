// Check the painted viewport, not just layout dimensions. Never click or edit content.
async function visibleArea(locator,label){
 await locator.evaluate(async (el,label)=>{
  const tick=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  const root=el.closest('.ant-drawer,.ant-modal-root,.ant-popover')||el;
  await tick();
  const motions=root.getAnimations({subtree:true}).filter(a=>a.playState==='running'&&a.effect.getComputedTiming().endTime<=600);
  if(motions.length)await Promise.allSettled(motions.map(a=>a.finished));
  if(el.matches('.ant-modal-body,.ant-drawer-body')){
   // Some Ant motion classes are applied after the first layout.
   let last='', stable=0;
   for(let i=0;i<24&&stable<3;i++){
    await tick();
    const r=el.getBoundingClientRect(),key=[r.top,r.bottom,r.left,r.right].join();
    stable=key===last&&Math.abs(r.height-el.offsetHeight)<1?stable+1:0;
    last=key;
   }
   if(stable<3)throw Error('可视区 浮层动画未稳定');
  }
  const fail=(reason)=>{throw Error('可视区 '+label+' '+reason)};
  const box=e=>e.getBoundingClientRect();
  const scrollable=e=>e.clientHeight&&e.scrollHeight>e.clientHeight+1&&/auto|scroll/.test(getComputedStyle(e).overflowY);
  const nodes=[el,...el.querySelectorAll('.ant-table-body,.ant-table-content,.ant-table,.ant-table-wrapper,[data-tc-scroll]')];
  const scrollers=nodes.filter(scrollable);
  const original=scrollers.map(e=>[e,e.scrollLeft,e.scrollTop]);
  const move=(e,left,top)=>e.scrollTo({left,top,behavior:'instant'});
  function inspect(e,stage){
   if(!e.isConnected||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))fail(stage+' 不可见');
   const rect=box(e),sy=rect.height/e.offsetHeight,sx=rect.width/e.offsetWidth;
   const top=rect.top+e.clientTop*sy,bottom=top+e.clientHeight*sy,left=rect.left+e.clientLeft*sx;
   if(e.clientHeight<2||e.clientWidth<2||top < -1||bottom>innerHeight+1)fail(stage+' 超出视口');
   for(let p=e.parentElement;p;p=p.parentElement){
    const css=getComputedStyle(p),r=box(p);
    if(css.overflowY!=='visible'&&(top<r.top+p.clientTop-1.5||bottom>r.top+p.clientTop+p.clientHeight+1.5))
     fail(stage+' 父级裁切 '+p.className);
   }
   const ys=[top+2,bottom-3];
   for(let y=top+12;y<bottom-4;y+=24)ys.push(y);
   for(const y of ys){
    let hits=0;
    for(const f of [.12,.31,.5,.69,.88]){
     const x=left+e.clientWidth*sx*f;
     const hit=document.elementFromPoint(x,y);
     if(hit&&e.contains(hit))hits++;
    }
    if(hits<4)fail(stage+' 遮挡或裁切 y='+Math.round(y)+' 命中='+hits+'/5 '+document.elementFromPoint(left+e.clientWidth/2,y)?.className);
   }
  }
  // Test-only hit targets for opaque positioned layers that let clicks pass through.
  const layers=[];
  for(const node of document.querySelectorAll('body *')){
   if(el.contains(node)||node.contains(el))continue;
   const style=getComputedStyle(node);
   if(style.pointerEvents!=='none'||!['absolute','fixed','sticky'].includes(style.position)||
      !style.backgroundColor.startsWith('rgb(')||!node.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
   const r=box(node),area=box(el);
   if(r.width<1||r.height<1||r.right<area.left||r.left>area.right||r.top>area.bottom||r.bottom<area.top)continue;
   layers.push([node,node.style.pointerEvents,node.style.getPropertyPriority('pointer-events')]);
  }
  try{
   for(const [node] of layers)node.style.setProperty('pointer-events','auto','important');
   inspect(el,'初始');
   for(const [e,x] of original){
    for(const ratio of [0,.5,1]){
     const target=Math.round((e.scrollHeight-e.clientHeight)*ratio);
     move(e,x,target);await tick();
     if(Math.abs(e.scrollTop-target)>1)fail('滚动位置异常 '+ratio);
     inspect(el,'滚动 '+ratio);
     if(e!==el)inspect(e,'内层滚动 '+ratio);
    }
   }
  }finally{
   for(const [node,value,priority] of layers)node.style.setProperty('pointer-events',value,priority);
   for(const [e,x,y] of original)move(e,x,y);
   if(original.length)await tick();
  }
 },label);
}
async function overlays(page){
 const bodies=page.locator('.ant-drawer-body:visible,.ant-modal-body:visible');
 if(await bodies.count())await visibleArea(bodies.last(),'浮层正文');
}
async function watch(page){
 // Run before user actions in business cases, including dynamically mounted overlays.
 let failure;
 await page.addLocatorHandler(page.locator('.ant-drawer-body:visible,.ant-modal-body:visible').last(),async()=>{
  if(await page.locator('.ant-select-dropdown:visible,.ant-picker-dropdown:visible,.ant-popover:visible,.ant-dropdown:visible').count())return;
  try{await overlays(page)}catch(error){failure??=error}
 },{noWaitAfter:true});
 return ()=>{if(failure)throw failure};
}
module.exports={visibleArea,overlays,watch};
