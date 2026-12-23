const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:960},reducedMotion:'reduce'});
  await page.clock.setFixedTime(new Date(2026,10,26,10));
  page.setDefaultTimeout(7000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(resolve(__dirname,'approval.html')).href);
  const view=page.locator('.frame-view:visible');
  const query=()=>view.locator('.plan-query:visible');
  const rows=()=>view.locator('.prd-results tbody tr[data-row-key]');
  const button=(name,scope=view)=>scope.getByRole('button',{name,exact:true});
  const field=label=>query().locator('.ant-form-item').filter({has:page.locator('label').filter({hasText:new RegExp('^'+label+'$')})});
  async function text(label,term){await field(label).locator('input').first().fill(term);}
  async function choose(label,value){await field(label).getByRole('combobox').click();await page.locator('.ant-select-dropdown:visible .ant-select-item-option-content').getByText(value,{exact:true}).click();}
  async function date(day){await query().getByPlaceholder('开始时间').click();await page.getByTitle(day,{exact:true}).filter({visible:true}).first().click();await page.getByTitle(day,{exact:true}).filter({visible:true}).first().click();}
  async function check(change,count){await change();await button('查询',query()).click();assert.equal(await rows().count(),count);await button('重置',query()).click();}
  await check(()=>text('模板名称','标准'),1);
  await check(()=>choose('流程分类','采购类'),2);
  await check(()=>choose('业务模块','商品管理'),3);
  await check(()=>choose('模板状态','草稿'),1);
  await check(()=>text('创建人','Admin'),4);
  await check(()=>date('2026-11-25'),0);
  assert.equal(await rows().count(),4);
  console.log('PASS 流程模板六项查询、无结果及逐项重置');
  await button('新增').click();await view.getByRole('textbox',{name:'模板名称'}).fill('独立历史验收');await button('保存').click();
  const draft=view.getByRole('row').filter({has:page.getByRole('cell',{name:'独立历史验收',exact:true})});
  await button('编辑',draft).click();await view.getByRole('textbox',{name:'模板名称'}).fill('独立历史验收修改');await button('保存').click();
  await button('变更记录').click();
  await check(()=>text('模板名称','独立历史验收'),2);
  await check(()=>text('操作人','Admin'),2);
  await check(()=>choose('变更类型','编辑'),1);
  await check(()=>text('变更前后','独立历史验收修改'),1);
  await check(()=>date('2026-11-25'),0);
  console.log('PASS 模板变更记录五个查询项、保存的变更前后、空结果与重置');
  const menu=name=>page.locator('.frame-global').getByText(name,{exact:true}).click();
  await menu('流程管理');
  await check(()=>text('流程名称','销售出库'),1);
  await check(()=>choose('流程分类','采购类'),1);
  await check(()=>choose('业务模块','商品管理'),3);
  await check(()=>choose('流程状态','已停用'),1);
  await check(()=>text('创建人','Admin'),3);
  await check(()=>date('2026-11-25'),0);
  console.log('PASS 流程管理六项查询与重置');
  await button('新增').click();
  await button('确定',page.getByRole('dialog',{name:'新增流程',exact:true})).click();
  await view.getByRole('textbox',{name:'流程名称'}).fill('独立流程历史');await button('保存').click();
  const flowDraft=view.getByRole('row').filter({has:page.getByRole('cell',{name:'独立流程历史',exact:true})});
  await button('编辑',flowDraft).click();await view.getByRole('textbox',{name:'流程名称'}).fill('独立流程历史修改');await button('保存').click();
  await button('变更记录').click();
  await check(()=>text('流程名称','独立流程历史'),2);
  await check(()=>text('操作人','Admin'),2);
  await check(()=>choose('变更类型','编辑'),1);
  await check(()=>text('变更前后','独立流程历史修改'),1);
  await check(()=>date('2026-11-25'),0);
  await field('变更类型').getByRole('combobox').click();
  const types=await page.locator('.ant-select-dropdown:visible .ant-select-item-option-content').allTextContents();assert.deepEqual(types,['新建','编辑']);
  await page.keyboard.press('Escape');
  console.log('PASS 流程变更记录五项查询、变更类型选项与 PRD 一致');
  await menu('流程实例');
  await check(()=>choose('流程名称','商品采购入库审批流'),4);
  await check(()=>choose('所属系统','WMS 仓储管理（06）'),4);
  await check(()=>text('单据名称','生鲜采购'),1);
  await check(()=>choose('单据状态','草稿'),1);
  await check(()=>text('发起人','3258'),4);
  await check(()=>text('发起人','325'),0);
  await check(()=>date('2026-11-30'),1);
  assert.equal(await rows().count(),8);
  for(const record of await rows().all())assert.deepEqual(await record.getByRole('button').allTextContents(),['详情']);
  console.log('PASS 流程实例六项查询、工号精确匹配、无结果及只读操作');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
