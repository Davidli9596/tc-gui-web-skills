const {visibleArea}=require('./visible-area.cjs');
const assert=require('node:assert/strict');
async function header(page){
 for(const name of ['待办','消息']){
  const trigger=page.locator('.frame-top button[aria-label="'+name+'"]:visible');
  if(!await trigger.count()){
   assert(!await page.locator('.frame-top:visible').count(),'缺少顶部入口 '+name);
   continue;
  }
  await trigger.first().hover();
  const panel=page.locator('.frame-header-preview:visible');
  await panel.waitFor();
  await panel.evaluate(async el=>{await Promise.allSettled(el.closest('.ant-popover').getAnimations().map(a=>a.finished))});
  await preview(panel);
  await page.mouse.move(1,1);
  await panel.waitFor({state:'hidden'});
 }
}
async function preview(panel){
 const gaps=await panel.evaluate(el=>{
  const bottom=el.querySelector('footer').getBoundingClientRect().top;
  return ['.frame-preview-items','.frame-preview-filters'].map(s=>bottom-el.querySelector(s).getBoundingClientRect().bottom);
 });
 assert(gaps.every(n=>Math.abs(n)<=1),'预览内容未充满 '+gaps);
 for(const sel of ['.frame-preview-filters','.frame-preview-items'])await visibleArea(panel.locator(sel),sel);
}
async function content(page,view,spec={}){
 const workspace=page.locator('.frame-view:visible');
 if(await workspace.count()){
  const gaps=await workspace.evaluate(e=>{
   const a=e.getBoundingClientRect(),b=e.closest('.frame-content').getBoundingClientRect();
   return [a.top-b.top,b.bottom-a.bottom,a.left-b.left,b.right-a.right];
  });
  assert(gaps.every(x=>Math.abs(x-12)<1),'工作区四边 '+gaps);
 }
 const lists=view.locator('.frame-workbench-list:visible');
 if(await view.locator('.frame-workbench:visible').count()||await lists.count()||spec.type==='workbench'){
  assert.equal(await lists.count(),2,'工作台缺少摘要');
  for(const list of await lists.all()){
   const total=await list.getAttribute('data-summary-total');
   const active=await list.locator('[aria-pressed=true]').innerText();
   const count=active.match(/[(（](\d+)[)）]/);
   if(count)assert.equal(+total,+count[1],'摘要与分类计数不一致');
   assert(total!==null&&Number.isInteger(+total),'摘要缺少分类总数');
   assert.equal(await list.locator('article:visible').count(),Math.min(5,+total),'摘要数量');
  }
 }
 const standard=(spec.type||'list')==='list'&&!!spec.headers?.length;
 const regions=view.locator('.plan-result:visible,.frame-task-results:visible');
 if(standard)assert(await regions.count(),'缺少独立结果区');
 for(const region of await regions.all()){
  const issues=await region.evaluate((r,standard)=>{
   const failures=[],near=(a,b,msg)=>{if(!Number.isFinite(a)||Math.abs(a-b)>1.5)failures.push(msg+' '+a+' vs '+b)};
   const box=e=>e.getBoundingClientRect(), result=box(r), frame=r.closest('.frame-view')||document.documentElement;
   const task=r.matches('.frame-task-results');
   const query=r.parentElement.querySelector(':scope > .query,:scope > .plan-query,:scope > .frame-task-filters');
   const root=box(frame);
   if(standard||task||query){
    if(!query)failures.push('查询与结果未分区');
    else{
     const q=box(query);
     near(result.top-q.bottom,8,'分区间距');
     near(q.left,result.left,'左对齐');near(q.right,result.right,'右对齐');
     if(!r.closest('.tc-catalog,.product-main')&&!r.hasAttribute('data-tc-workspace-region')&&!r.parentElement.closest('[data-tc-workspace-region]')){
      near(q.left,root.left,'二次左边距');near(q.right,root.right,'二次右边距');
      if(!frame.querySelector('.ant-tabs-nav')||task)near(q.top,root.top,'二次上边距');
     }
    }
    near(result.bottom,root.bottom,'结果未充满');
   }
   for(const btn of r.querySelectorAll('button,a')){
    if(!btn.offsetWidth||btn.closest('table,.ant-pagination'))continue;
    const label=btn.innerText.replace(/\s/g,'');
    if(!/导入|导出/.test(label)||/模板|历史|记录/.test(label))continue;
    const icon=btn.querySelector('svg[data-icon="'+(label.includes('导入')?'download':'upload')+'"]');
    const labelNode=[...btn.querySelectorAll('span')].find(n=>n.innerText.trim()&&!n.querySelector('svg'));
    if(!icon||!labelNode||icon.getBoundingClientRect().right>labelNode.getBoundingClientRect().left||!icon.getBoundingClientRect().width||!icon.checkVisibility({opacityProperty:true,visibilityProperty:true}))failures.push('导入导出图标');
    if(!btn.matches('.ant-btn-default')||btn.matches('.ant-btn-primary'))failures.push('导入导出次按钮');
   }
   const pager=r.querySelector(':scope > .ant-pagination,:scope > .pagination:not([hidden])')||Array.from(r.querySelectorAll('.ant-pagination')).at(-1),meta=r.querySelector('[data-page-total]');
   if(task&&!meta)failures.push('任务分页未接入');
   if(meta){
    const many=+meta.dataset.pageTotal>+meta.dataset.pageSize;
    if(many!==!!pager?.offsetHeight)failures.push('分页显隐');
   }
   if(pager?.offsetHeight&&pager.parentElement===r)near(box(pager).bottom,result.bottom,'分页未吸底');
   const slot=Array.from(r.querySelectorAll(':scope > .shipment-table,:scope > .frame-task-table,:scope > .inspection-table,:scope > .plan-table,:scope > .tc-table-region,:scope > .ant-table-wrapper')).at(-1);
   if(slot){
    const external=pager?.offsetHeight&&!slot.contains(pager)&&(slot.compareDocumentPosition(pager)&Node.DOCUMENT_POSITION_FOLLOWING);
    const end=external?box(pager).top:result.bottom-parseFloat(getComputedStyle(r).paddingBottom);
    near(box(slot).bottom,end,'表体未充满');
    const scroll=slot.querySelector('.ant-table-body');
    if(scroll&&scroll.scrollHeight>scroll.clientHeight+1&&box(scroll).bottom<end-20)failures.push('表体滚动区截短');
   }else if(standard||task)failures.push('缺少表体容器');
   return failures;
  },standard);
  assert(!issues.length,issues.join(', '));
  const slots=region.locator(':scope > :is(.shipment-table,.frame-task-table,.inspection-table,.plan-table,.tc-table-region,.ant-table-wrapper):visible');
  for(const slot of await slots.all())await visibleArea(slot,'表格');
 }
}
async function workbench(page){
 const v=page.locator('.frame-view:visible');
 const lists=v.locator('.frame-workbench-list:visible');
 if(!await lists.count())return;
 await content(page,v);
 const messages=lists.nth(1);
 const messageIds=await messages.locator('article').evaluateAll(rows=>rows.map(r=>r.dataset.recordId));
 await messages.getByRole('button',{name:/查看更多/}).click();
 await v.locator('.frame-message-center').waitFor();
 const actual=await v.locator('.frame-message-scroll article').evaluateAll(rows=>rows.map(r=>r.dataset.recordId));
 assert.deepEqual(actual.slice(0,5),messageIds,'消息摘要与列表不一致');
 await page.getByRole('button',{name:'工作台入口',exact:true}).click();
 await lists.first().waitFor();
 const list=lists.first(),ids=await list.locator('article').evaluateAll(rows=>rows.map(r=>r.dataset.recordId));
 await list.getByRole('button',{name:/查看更多/}).click();
 await v.locator('.frame-task-content').waitFor();
 await content(page,v);
 const keys=await v.locator('.frame-task-table tr[data-row-key]').evaluateAll(rows=>rows.map(r=>r.dataset.rowKey));
 assert.deepEqual(keys.slice(0,5),ids,'任务摘要与列表不一致');
}
module.exports={header,preview,content,workbench};
