const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const target=process.argv[2]||pathToFileURL(resolve(__dirname,'approval.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:960},reducedMotion:'reduce'});
  page.setDefaultTimeout(9000);await page.goto(target);
  const view=page.locator('.frame-view:visible'),drawer=page.locator('.ant-drawer-content-wrapper:visible'),flow=view.getByRole('region',{name:'流程编排'});
  const btn=(name,scope=view)=>scope.getByRole('button',{name,exact:true});
  const row=name=>view.getByRole('row').filter({has:page.getByRole('cell',{name,exact:true})});
  const tab=name=>view.getByRole('tab',{name,exact:true}).click();
  const timeout=page.getByRole('dialog',{name:'节点超时设置',exact:true});
  async function select(scope,label,value){
   await scope.getByRole('combobox',{name:label,exact:true}).click();
   await page.locator('.ant-select-dropdown:visible').getByText(value,{exact:true}).last().click();
  }
  async function closeDrawer(){await drawer.locator('.ant-drawer-close').click();await drawer.waitFor({state:'hidden'});}
  async function openNode(name){await flow.getByRole('article',{name,exact:true}).getByText(name,{exact:true}).click();await drawer.waitFor();}
  async function addNode(type,name){
   await btn('添加节点',flow).last().click();
   await page.getByRole('menuitem',{name:type.endsWith('分支')?type:type+'节点',exact:true}).click();
   await drawer.getByLabel('节点配置名称',{exact:true}).fill(name);
  }
  const selected=async(scope,name)=>scope.getByRole('combobox',{name,exact:true}).locator('..').innerText();
  const draft='引用菜单身份验收';
  async function saveAndReopen(){
   await btn('保存').click();await row(draft).waitFor();await page.reload();await btn('编辑',row(draft)).click();await tab('添加流程');
  }
  await btn('编辑',row('标准采购审批模板')).click();await view.getByRole('textbox',{name:'模板名称'}).fill(draft);await tab('添加流程');
  await addNode('填写','单据切换权限');await drawer.getByRole('textbox',{name:'默认填写人'}).fill('Admin');await select(drawer,'采购金额权限','隐藏');
  await btn('请设置',drawer).click();await select(timeout,'超时触发时间','根据表单内字段');await select(timeout,'表单日期字段','入库日期');
  await btn('添加动作',timeout).click();await select(timeout,'消息模板','审批超时提醒');await btn('确定',timeout).click();await timeout.waitFor({state:'hidden'});await closeDrawer();
  await addNode('条件分支','单据金额分流');await btn('分支 1',drawer).click();await drawer.getByRole('textbox',{name:'分支名称'}).filter({visible:true}).first().fill('金额条件');await btn('添加条件',drawer).click();await select(drawer,'应用字段','采购金额');await drawer.getByRole('textbox',{name:'条件值'}).fill('100');await select(drawer,'默认分支','分支 2');await btn('分支 2',drawer).click();await drawer.getByRole('textbox',{name:'分支名称'}).filter({visible:true}).last().fill('默认路径');await closeDrawer();
  await saveAndReopen();await openNode('单据切换权限');assert.match(await selected(drawer,'采购金额权限'),/隐藏/);await btn('已设置',drawer).click();assert.match(await selected(timeout,'表单日期字段'),/入库日期/);await btn('取消',timeout).click();await closeDrawer();await openNode('单据金额分流');await btn('金额条件',drawer).click();assert.match(await selected(drawer,'应用字段'),/采购金额/);await closeDrawer();console.log('PASS 同一引用单据权限、超时日期和分支条件保存刷新回填');
  await tab('表单设计');await btn('PIM 商品中台').click();await btn('调价申请单').click();await tab('添加流程');await openNode('单据切换权限');assert.match(await selected(drawer,'调价金额权限'),/只读/);await drawer.getByText('表单权限中有失效字段',{exact:true}).waitFor();await btn('已设置',drawer).click();assert.match(await selected(timeout,'表单日期字段'),/字段已失效/);await btn('确定',timeout).click();await timeout.getByText('请选择有效的表单日期字段',{exact:true}).waitFor();await btn('取消',timeout).click();await closeDrawer();await openNode('单据金额分流');await btn('金额条件',drawer).click();assert.match(await selected(drawer,'应用字段'),/字段已失效/);await closeDrawer();console.log('PASS 跨系统单据切换后权限、日期及分支引用均隔离');
  await saveAndReopen();await btn('保存并启用').click();await page.getByText('单据切换权限：表单权限引用的字段已失效',{exact:true}).waitFor();
  await openNode('单据切换权限');await btn('清除失效字段',drawer).click();await closeDrawer();await btn('保存并启用').click();await page.getByText('单据切换权限：请选择有效的表单日期字段',{exact:true}).waitFor();
  await openNode('单据切换权限');await btn('已设置',drawer).click();await select(timeout,'表单日期字段','生效日期');await btn('确定',timeout).click();await timeout.waitFor({state:'hidden'});await closeDrawer();await btn('保存并启用').click();await page.getByText('单据金额分流：分支条件的字段、判断符或值不完整',{exact:true}).waitFor();
  await openNode('单据金额分流');await btn('金额条件',drawer).click();await btn('预览分支走向',drawer).click();const preview=page.getByRole('dialog',{name:'预览分支走向'});await btn('计算走向',preview).click();await preview.getByText(/计算异常/).waitFor();await btn('关闭',preview).last().click();await select(drawer,'应用字段','调价金额');await drawer.getByRole('textbox',{name:'条件值'}).fill('100');await closeDrawer();
  await btn('保存并启用').click();await row(draft).getByText('已启用',{exact:true}).waitFor();console.log('PASS 刷新后逐项阻断旧引用，明确重新配置后启用成功');
  // Simulate a saved configuration from a previous version whose source was not encoded.
  await page.evaluate(name=>{
   const key=Object.keys(localStorage).find(key=>key.endsWith(':templates'));
   const rows=JSON.parse(localStorage.getItem(key));const record=rows.find(item=>item.name===name);
   const filling=record.nodes.find(node=>node.name==='单据切换权限');filling.permissions={'reference:amount':'隐藏'};
   localStorage.setItem(key,JSON.stringify(rows));
  },draft);
  await page.reload();await btn('编辑',row(draft)).click();await tab('添加流程');await openNode('单据切换权限');assert.match(await selected(drawer,'调价金额权限'),/只读/);await drawer.getByText('表单权限中有失效字段',{exact:true}).waitFor();await closeDrawer();await btn('保存并启用').click();await page.getByText('单据切换权限：表单权限引用的字段已失效',{exact:true}).waitFor();console.log('PASS 旧版本无来源标识引用保留失效并阻止启用');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
