const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(6500);
  await page.goto(pathToFileURL(resolve(__dirname,'approval.html')).href);
  const view=page.locator('.frame-view:visible');
  const button=(name,scope=view)=>scope.getByRole('button',{name,exact:true});
  const row=name=>view.getByRole('row').filter({has:page.getByRole('cell',{name,exact:true})});
  const dialog=name=>page.getByRole('dialog',{name,exact:true});
  const menu=name=>page.locator('.frame-global').getByText(name,{exact:true}).click();
  const tab=name=>view.getByRole('tab',{name,exact:true});
  await button('新增').click();await tab('表单设计').click();
  assert(await view.getByRole('radio',{name:'引用系统单据'}).isChecked());
  await button('PIM 商品中台').click();
  const documents=['最大商品数申请单','新品引入申请单','商品关键信息变更申请','商品封存申请','商品淘汰申请','老品新开申请','调价申请单','第三方参考价设置单','社会商品维护单','供价反馈单'];
  for(const document of documents)assert(await button(document).isVisible(),document);
  await button('最大商品数申请单').click();
  await view.getByRole('radio',{name:'手动设计表单'}).click();
  await dialog('切换表单来源').waitFor();
  await button('取消',dialog('切换表单来源')).click();
  assert(await view.getByRole('radio',{name:'引用系统单据'}).isChecked());
  assert.equal(await button('最大商品数申请单').getAttribute('aria-pressed'),'true');
  await view.getByRole('radio',{name:'手动设计表单'}).click();
  await button('确认切换',dialog('切换表单来源')).click();
  assert(await view.getByRole('radio',{name:'手动设计表单'}).isChecked());
  for(const type of ['单行文字','多行文字','数字','链接','日期','起止时间','单项选择','下拉选择','多项选择','附件上传'])await button(type).click();
  await view.getByRole('radio',{name:'引用系统单据'}).click();
  await dialog('切换表单来源').waitFor();
  await button('确认切换',dialog('切换表单来源')).click();
  await view.getByRole('radio',{name:'手动设计表单'}).click();
  assert.equal(await page.getByRole('dialog').count(),0);
  await button('取消').click();await button('不保存',dialog('操作确认')).click();
  console.log('PASS 默认引用、PIM十种接入单据、切换取消与确认、十种字段添加与清空');
  await row('标准采购审批模板').waitFor();
  await button('更多',row('标准采购审批模板')).click();
  await page.getByRole('menuitem',{name:'选用',exact:true}).click();
  const create=dialog('新增流程');await create.waitFor();
  assert(await create.getByRole('radio',{name:/选用流程模板/}).isChecked());
  assert((await create.innerText()).includes('标准采购审批模板'));
  await button('确定',create).click();assert.equal(await view.getByRole('textbox',{name:'流程名称'}).inputValue(),'标准采购审批模板');
  await button('取消').click();
  console.log('PASS 模板快捷选用预选当前模板、确认回填和返回');
  async function lifecycle(name,kind){
   let record=row(name);await record.waitFor();
   const initialRevision=await record.getByRole('cell',{name:'V1',exact:true}).count();
   assert.equal(initialRevision,1);
   if(kind==='模板'){await button('更多',record).click();await page.getByRole('menuitem',{name:'停用',exact:true}).click();}
   else await button('停用',record).click();
   await button('取消',dialog('停用'+kind)).click();
   assert(await record.getByText('已启用',{exact:true}).isVisible());
   if(kind==='模板'){await button('更多',record).click();await page.getByRole('menuitem',{name:'停用',exact:true}).click();}
   else await button('停用',record).click();
   await button('停用',dialog('停用'+kind)).click();
   await record.getByText('已停用',{exact:true}).waitFor();
   assert(await record.getByText('V1',{exact:true}).isVisible());
   await button('更多',record).click();await page.getByRole('menuitem',{name:'启用',exact:true}).click();
   await button('启用',dialog('启用'+kind)).click();
   await record.getByText('已启用',{exact:true}).waitFor();assert(await record.getByText('V2',{exact:true}).isVisible());
   await button('变更记录').click();await view.getByRole('cell',{name:'停用',exact:true}).waitFor();await view.getByRole('cell',{name:'启用',exact:true}).waitFor();
   console.log('PASS '+kind+' 停用取消、停用 V1、启用 V2、变更记录');
  }
  await lifecycle('标准采购审批模板','模板');
  await menu('流程管理');
  await lifecycle('商品采购入库审批流','流程');
  await menu('流程模板');
  const draft=row('费用模板草稿');await button('删除',draft).click();await button('取消',dialog('删除模板')).click();assert(await draft.isVisible());
  await button('删除',draft).click();await button('删除',dialog('删除模板')).click();await draft.waitFor({state:'hidden'});
  console.log('PASS 草稿删除取消和确认');
  await menu('流程实例');assert.equal(await view.locator('.tc-list-actions button').count(),0);
  for(const record of await view.locator('tr[data-row-key]').all())assert.deepEqual(await record.getByRole('button').allTextContents(),['详情']);
  await row('采购入库单').getByRole('button',{name:'详情',exact:true}).click();
  await tab('流程日志').click();
  await page.getByRole('button',{name:'关闭页签 流程实例-详情',exact:true}).click();
  await row('采购入库单').waitFor();console.log('PASS 实例无额外操作、关闭详情返回原列表');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
