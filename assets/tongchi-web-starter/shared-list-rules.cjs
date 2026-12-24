const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {assertWorkspaceInsets}=require('./workspace-inset.cjs');

async function checkQuery(form) {
 await form.waitFor();
 const widths=await form.locator('.ant-form-item:visible .ant-form-item-control-input-content > *').evaluateAll(
  controls=>controls.map(control=>control.getBoundingClientRect().width)
 );
 assert(widths.length>=2 && Math.min(...widths)>100 && Math.max(...widths)-Math.min(...widths)<=1, `Unequal query controls: ${widths}`);
 const query=form.getByRole('button',{name:'查询',exact:true});
 const reset=form.getByRole('button',{name:'重置',exact:true});
 assert(await query.evaluate(button=>button.classList.contains('ant-btn-primary')));
 assert(await reset.evaluate(button=>button.classList.contains('ant-btn-default')));
 const left=await query.boundingBox(),right=await reset.boundingBox();
 assert.equal(Math.round(right.x-left.x-left.width),8);
 assert.equal(Math.round(right.y-left.y),0);
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>errors.push(error.message));
  const open=file=>page.goto(pathToFileURL(resolve(file)).href);
  // Exercise the standard list with many, few and no records.
  {
  await open('skill-check.html');
  const result=page.locator('.inspection-plans .plan-result');
  await result.locator('.tc-list-pagination').waitFor();
  const workspaceView=page.locator('.frame-view:visible');
  await assertWorkspaceInsets(workspaceView,'.plan-query,.plan-result');
  try{
   await workspaceView.locator('.inspection-plans').evaluate(el=>{el.style.padding='12px';el.style.boxSizing='border-box';});
   await assert.rejects(()=>assertWorkspaceInsets(workspaceView,'.plan-query,.plan-result'),/Expected visible business panels/);
  }finally{
   await workspaceView.locator('.inspection-plans').evaluate(el=>{el.style.removeProperty('padding');el.style.removeProperty('box-sizing');});
  }
  await assertWorkspaceInsets(workspaceView,'.plan-query,.plan-result');

  const pager=result.locator('.tc-list-pagination');
  const geometry=()=>result.evaluate(el=>{
   const table=el.querySelector('.inspection-table');
   const pager=el.querySelector('.tc-list-pagination');
   const bottom=el.getBoundingClientRect().bottom;
   const rect=table.getBoundingClientRect();
   return {bottom,tableBottom:rect.bottom,pagerTop:pager?.getBoundingClientRect().top,pagerBottom:pager?.getBoundingClientRect().bottom};
  });
  let box=await geometry();
  assert(Math.abs(box.tableBottom-box.pagerTop)<2&&Math.abs(box.pagerBottom-box.bottom)<2,JSON.stringify(box));
  const normalRow=result.locator('tr[data-row-key]').first();
  assert.equal((await normalRow.boundingBox()).height,48);
  const form=page.locator('.inspection-plans .tc-query-grid');
  for(const name of ['华东门店安全巡检','无匹配的名称']){
   await form.getByPlaceholder('请输入方案名称').fill(name);
   await form.getByRole('button',{name:'查询',exact:true}).click();
   await pager.waitFor({state:'hidden'});
   box=await geometry();
   assert(Math.abs(box.tableBottom-box.bottom)<2,JSON.stringify(box));
  }
  await form.getByRole('button',{name:'重置',exact:true}).click();
  await pager.waitFor();
  box=await geometry();
  assert(Math.abs(box.tableBottom-box.pagerTop)<2&&Math.abs(box.pagerBottom-box.bottom)<2,JSON.stringify(box));
  }
  for(const file of ['price-plans.html','price-adjustments.html','framework.html','tms-shipments.html']){
   await open(file);
   if(errors.length)throw Error(errors.join("\n"));
   if(file==='framework.html'){
    const toolbar=page.locator('.frame-task-results .tc-list-toolbar');
    const separator=await toolbar.evaluate(row=>{
     const tabs=document.querySelector('.frame-task-tabs').cloneNode(true);
     row.querySelector('.tc-list-actions').append(tabs);
     try{
      const nav=tabs.querySelector('.ant-tabs-nav');
      const {left,right}=row.getBoundingClientRect();
      const list=row.parentElement.getBoundingClientRect();
      return [left-list.left,list.right-right,getComputedStyle(row).borderBottomWidth,
       getComputedStyle(nav,'::before').borderBottomWidth];
     }finally{tabs.remove()}
    });
    assert.deepEqual(separator,[0,0,'1px','0px'],'The separator must span the complete toolbar');
   }

   const view=file==='tms-shipments.html'?page.frameLocator('iframe[title=运单工作区]'):page;
   const form=view.locator('.tc-query-grid:visible').first();
   for(const width of [1440,1050,800]){
    await page.setViewportSize({width,height:1000});
    await checkQuery(form);
   }
   await page.setViewportSize({width:1440,height:1000});
   if(file==='price-plans.html'){
    await page.locator('.plan-pagination').waitFor();
    const name=await page.locator('.ant-table-tbody tr[data-row-key] td').first().innerText();
    await form.getByPlaceholder('请输入方案名称').fill(name);
    await form.getByRole('button',{name:'查询',exact:true}).click();
    await page.locator('.plan-pagination').waitFor({state:'hidden'});
    await form.getByRole('button',{name:'重置',exact:true}).click();
    await page.locator('.plan-pagination').waitFor();
   }
  }
  const view=page.frameLocator('iframe[title=运单工作区]');
  const pager=view.locator('#pagination');
  const changeCapacity=size=>pager.evaluate((element,capacity)=>element.ownerDocument.defaultView.changeShipmentPage(1,capacity),size);
  await pager.waitFor();
  await changeCapacity(220);
  await pager.waitFor({state:'hidden'});
  assert.equal(await view.locator('.ant-table-tbody tr[data-row-key]').count(),220);
  await changeCapacity(219);
  await pager.waitFor();
  assert.equal(await view.locator('.ant-table-tbody tr[data-row-key]').count(),219);
  for(const width of [1440,800,600]){
   await page.setViewportSize({width,height:1000});
   const edges=await page.locator('.frame-view:not([hidden])').evaluate(element=>{
    const outer=element.parentElement.getBoundingClientRect();
    const inner=element.getBoundingClientRect();
    return [inner.top-outer.top,inner.left-outer.left,outer.right-inner.right,outer.bottom-inner.bottom];
   });
   assert.deepEqual(edges,[12,12,12,12],`Workspace edges at viewport width ${width}`);
  }
  await page.setViewportSize({width:1440,height:1000});
  await view.getByRole('button',{name:'导入',exact:true}).click();
  await checkQuery(page.locator('.shipment-import-filters .tc-query-grid'));
  assert.equal(await page.locator('.shipment-import-pages:visible').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS shared query widths at three viewport sizes, pagination boundaries, and import filters');
 } finally {
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
