const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:960},acceptDownloads:true});
  page.setDefaultTimeout(6500);
  const errors=[];
  const downloads=[];
  page.on('pageerror',error=>errors.push(error));
  page.on('download',file=>downloads.push(file));
  await page.clock.setFixedTime(new Date(2026,11,15,12));
  await page.goto(pathToFileURL(resolve(__dirname,'approval.html')).href);
  await page.locator('.frame-user-name').filter({hasText:'Admin'}).waitFor();
  const button=(name,scope=page)=>scope.getByRole('button',{name,exact:true});
  const tab=(name,scope=page)=>scope.getByRole('tab',{name,exact:true});
  const active=()=>page.locator('.frame-view:visible');
  const menu=name=>page.locator('.frame-global').getByText(name,{exact:true}).click();
  const row=name=>active().getByRole('row').filter({has:page.getByRole('cell',{name,exact:true})});
  const open=async name=>button('详情',row(name)).click();
  async function toolbar(expected){
   await active().locator('.tc-list-actions').waitFor({state:'attached'});
   const names=await active().locator('.tc-list-actions button').allTextContents();
   assert.deepEqual(names,expected);
   assert.equal(await active().getByRole('button',{name:/导出|导入/}).count(),0);
  }
  async function pick(label,value){
   await active().getByRole('combobox',{name:label,exact:true}).click();
   await page.getByText(value,{exact:true}).filter({visible:true}).last().click();
  }
  async function fillsWorkspace(){
   const bounds=await active().locator('.prd-results').evaluate(result=>{
    const view=result.closest('.frame-view');
    return [result.getBoundingClientRect().bottom,view.getBoundingClientRect().bottom];
   });
   assert(Math.abs(bounds[0]-bounds[1])<2,'Results must fill workspace');
   const layout=await active().locator('.prd-results').evaluate(results=>{
    const table=results.querySelector(':scope > .tc-table-region');
    const footer=results.querySelector(':scope > .tc-list-pagination');
    return [table.getBoundingClientRect().bottom,footer?.getBoundingClientRect().top||0,footer?.getBoundingClientRect().bottom||0,results.getBoundingClientRect().bottom];
   });
   if(layout[2]>0){assert(Math.abs(layout[0]-layout[1])<2,'Table content must fill up to the pagination footer');assert(Math.abs(layout[2]-layout[3])<2,'Pagination must stay at the result bottom');}else assert(Math.abs(layout[0]-layout[3])<2,'One-page and empty result content must fill to bottom');
  }
  await fillsWorkspace();
  await button('变更记录',active()).click();
  const historyTab=page.locator('[data-system-tab]').filter({hasText:'流程模板-变更记录'});
  await historyTab.waitFor();
  assert.equal(await active().getByRole('tablist').count(),0);
  await fillsWorkspace();
  await page.getByRole('button',{name:'关闭页签 流程模板-变更记录',exact:true}).click();
  assert.equal(await historyTab.count(),0);
  await button('新增',active()).waitFor();
  await menu('流程模板');
  await toolbar(['新增','变更记录']);
  await button('新增',active()).click();
  await active().getByRole('heading',{name:'流程模板-新增'}).waitFor();
  const editor=active().locator('.tc-tab-editor');
  async function checkEditorLayout(){
   const layout=await editor.evaluate(el=>{
    const body=el.querySelector('.tc-tab-editor-body');
    const form=body.querySelector('.prd-entry-form');
    const footer=el.querySelector('footer');
    const frame=el.closest('.frame-content').getBoundingClientRect();
    const formBounds=form.getBoundingClientRect(),bodyBounds=body.getBoundingClientRect(),foot=footer.getBoundingClientRect();
    return {center:(formBounds.left+formBounds.right-bodyBounds.left-bodyBounds.right)/2,
     footer:[foot.left-frame.left,foot.right-frame.right,foot.bottom-frame.bottom],
     padding:getComputedStyle(footer).paddingBlock,
     rows:[...form.querySelectorAll('.ant-form-item-row')].map(row=>{
      const label=row.querySelector('.ant-form-item-label').getBoundingClientRect();
      const input=row.querySelector('.ant-form-item-control').getBoundingClientRect();
      return [label.right<=input.left+1,Math.abs(label.top-input.top)<1];
     })};
   });
   assert(Math.abs(layout.center)<1,JSON.stringify(layout));
   assert(layout.footer.every(delta=>Math.abs(delta)<1),JSON.stringify(layout));
   assert.equal(layout.padding,'8px');
   assert.deepEqual(layout.rows,[[true,true],[true,true],[true,true]]);
  }
  await checkEditorLayout();
  await page.setViewportSize({width:800,height:420});
  await page.waitForFunction(()=>{const sidebar=document.querySelector('.frame-global');return sidebar&&sidebar.getBoundingClientRect().width<=64;});
  await checkEditorLayout();
  const before=await editor.locator('footer').boundingBox();
  await tab('添加流程',editor).click();
  const scrolled=await editor.locator('.tc-tab-editor-body').evaluate(body=>{body.scrollTop=body.scrollHeight;return body.scrollTop;});
  assert(scrolled>0);
  const after=await editor.locator('footer').boundingBox();
  assert.deepEqual(after,before);
  await tab('基础信息',editor).click();
  await page.setViewportSize({width:1500,height:960});

  assert.equal(await page.getByRole('dialog').count(),0);
  await active().getByRole('textbox',{name:'模板名称'}).fill('验收草稿');
  await tab('表单设计',active()).click();
  assert.equal(await active().getByRole('radio',{name:'引用系统单据'}).isChecked(),true);
  await active().getByRole('radio',{name:'手动设计表单'}).check();
  await button('单行文字',active()).click();
  await active().locator('#designer-title').fill('验收字段');
  await button('保存',active()).click();
  await row('验收草稿').waitFor();
  await button('编辑',row('验收草稿')).click();
  await tab('表单设计',active()).click();
  await active().getByText('验收字段',{exact:true}).waitFor();
  await button('取消',active()).click();
  await button('变更记录',active()).click();
  await active().getByRole('cell',{name:'验收草稿',exact:true}).waitFor();

  await menu('流程管理');
  await toolbar(['新增','变更记录']);
  await fillsWorkspace();
  await button('变更记录',active()).click();
  const flowHistory=page.locator('[data-system-tab]').filter({hasText:'流程管理-变更记录'});
  await flowHistory.waitFor();
  await button('变更记录',active()).count().then(count=>assert.equal(count,0));
  await fillsWorkspace();
  await page.getByRole('button',{name:'关闭页签 流程管理-变更记录',exact:true}).click();
  assert.equal(await flowHistory.count(),0);
  await button('新增',active()).click();
  let dialog=page.getByRole('dialog',{name:'新增流程'});
  assert.equal(await dialog.getByRole('radio',{name:/空白创建/}).isChecked(),true);
  await button('确定',dialog).click();
  await active().getByRole('heading',{name:'流程管理-新增'}).waitFor();
  assert.equal(await active().getByRole('textbox',{name:'流程名称'}).inputValue(),'');
  await button('保存并启用',active()).click();
  await page.getByText('请输入流程名称',{exact:true}).filter({visible:true}).waitFor();
  await button('取消',active()).click();

  await button('新增',active()).click();
  dialog=page.getByRole('dialog',{name:'新增流程'});
  await dialog.getByRole('radio',{name:/选用流程模板/}).check();
  await button('确定',dialog).click();
  await dialog.getByText('请选择流程模板',{exact:true}).waitFor();
  await dialog.getByRole('combobox',{name:'选择流程模板'}).click();
  assert.equal(await page.getByText('历史采购模板',{exact:true}).filter({visible:true}).count(),0);
  await page.getByText('财务集成审批模板',{exact:true}).filter({visible:true}).last().click();
  await button('确定',dialog).click();
  await active().getByRole('heading',{name:'流程管理-新增'}).waitFor();
  assert.equal(await active().getByRole('textbox',{name:'流程名称'}).inputValue(),'财务集成审批模板');
  await active().getByText('销售类',{exact:true}).waitFor();
  await tab('表单设计',active()).click();
  for(const field of ['出库单号','计划出库日期','财务核对说明']) await active().getByText(field,{exact:true}).waitFor();
  await tab('添加流程',active()).click();
  assert.deepEqual(await active().locator('.eos-node > strong').allTextContents(),['销售主管审批','仓储发货确认']);
  await tab('拓展设置',active()).click();
  assert.equal(await active().getByRole('checkbox',{name:'通知发起人',exact:true}).first().isChecked(),true);
  assert.equal(await active().getByRole('spinbutton',{name:'超时时长'}).inputValue(),'24');
  await tab('基础信息',active()).click();
  await active().getByRole('textbox',{name:'流程名称'}).fill('验收复制流程');
  await button('保存并启用',active()).click();
  await row('验收复制流程').getByText('已启用',{exact:true}).waitFor();
  await open('验收复制流程');
  await button('编辑审批配置',active()).waitFor();
  await button('返回列表',active()).click();
  await menu('流程模板');
  await open('财务集成审批模板');
  await active().getByText('财务集成审批模板',{exact:true}).first().waitFor();
  assert.equal(await active().getByText('验收复制流程',{exact:true}).count(),0);

  await menu('流程实例');
  await toolbar([]);
  await open('采购入库单');
  for(const name of ['基本信息','审批记录','流程预估','流程图','流程日志'])await tab(name,active()).click();
  assert.equal(await active().getByRole('button',{name:/^(通过|驳回|导出|新增)$/}).count(),0);
  const panel=active().getByRole('tabpanel',{name:'流程日志'});
  assert.equal(await panel.locator('tbody tr[data-row-key]').count(),3);
  await panel.getByPlaceholder('开始时间').click();
  await page.getByTitle('2026-12-01',{exact:true}).filter({visible:true}).first().click();
  await page.getByTitle('2026-12-01',{exact:true}).filter({visible:true}).first().click();
  await button('查询',panel).click();
  assert.equal(await panel.locator('tbody tr[data-row-key]').count(),1);
  const result=panel.locator('tbody tr[data-row-key]').first();
  await result.getByText('2026-12-01 09:00:00',{exact:true}).waitFor();
  await result.getByText('2026-12-02 10:00:00',{exact:true}).waitFor();
  await button('重置',panel).click();
  assert.equal(await panel.locator('tbody tr[data-row-key]').count(),3);
  for(const [title,cell] of [['接收时间',0],['操作时间',1]]){
   const header=panel.getByRole('columnheader',{name:new RegExp(title)});
   await header.click();
   assert.equal(await header.getAttribute('aria-sort'),'ascending');
   const values=await panel.locator('tbody tr[data-row-key]').evaluateAll((rows,cell)=>rows.map(row=>row.cells[cell].textContent).filter(value=>value!=='—'),cell);
   assert.deepEqual(values,[...values].sort());
  }
  await tab('审批记录',active()).click();
  assert.equal(await active().locator('.prd-record-card').count(),3);
  assert.equal(await active().locator('.prd-record-duration').count(),3);
  console.log('PASS 日志接收/操作时间排序、审批记录状态和处理耗时');
  assert.deepEqual(downloads,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS Admin, template draft/reopen, both creation paths, template validation/copy, release, 5 instance tabs, receive-date filter/reset, no export');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
