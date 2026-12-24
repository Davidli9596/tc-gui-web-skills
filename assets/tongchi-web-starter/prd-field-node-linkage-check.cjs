const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const target=process.argv[2]||pathToFileURL(resolve(__dirname,'approval.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:960},reducedMotion:'reduce'});page.setDefaultTimeout(9000);await page.goto(target);
  const view=page.locator('.frame-view:visible'),drawer=page.locator('.ant-drawer-content-wrapper:visible'),flow=view.getByRole('region',{name:'流程编排'}),props=view.locator('.tc-designer-properties');
  const btn=(name,scope=view)=>scope.getByRole('button',{name,exact:true});const tab=name=>view.getByRole('tab',{name,exact:true}).click();const row=name=>view.getByRole('row').filter({has:page.getByRole('cell',{name,exact:true})});
  async function select(scope,label,value){await scope.getByRole('combobox',{name:label,exact:true}).click();await page.locator('.ant-select-dropdown:visible').getByText(value,{exact:true}).last().click();}
  async function closeDrawer(){await drawer.locator('.ant-drawer-close').click();await drawer.waitFor({state:'hidden'});}
  async function openNode(name){await flow.getByRole('article',{name,exact:true}).getByText(name,{exact:true}).click();await drawer.waitFor();}
  async function addNode(type,name,person){await btn('添加节点',flow).last().click();await page.getByRole('menuitem',{name:type.endsWith('分支')?type:type+'节点',exact:true}).click();await drawer.getByLabel('节点配置名称',{exact:true}).fill(name);if(person)await drawer.getByRole('textbox',{name:/^默认(处理|填写)人$/}).fill(person);}
  const field=name=>view.locator('.tc-designer-canvas').locator('[data-field-id]').filter({has:page.getByRole('button',{name,exact:true})});
  const permission=async(name,value)=>assert.match(await drawer.getByRole('combobox',{name:name+'权限',exact:true}).locator('..').innerText(),new RegExp(value));
  const draft='节点引用稳定性验收';await btn('编辑',row('财务集成审批模板')).click();await view.getByRole('textbox',{name:'模板名称'}).fill(draft);
  await tab('添加流程');await addNode('填写','补录节点','仓储文员');
  await select(drawer,'出库单号权限','可编辑');await select(drawer,'计划出库日期权限','只读');await select(drawer,'财务核对说明权限','隐藏');await closeDrawer();
  await addNode('条件分支','测试分流');await btn('分支 1',drawer).click();await drawer.getByRole('textbox',{name:'分支名称'}).filter({visible:true}).first().fill('命中');await btn('添加条件',drawer).click();await select(drawer,'应用字段','财务核对说明');await drawer.getByRole('textbox',{name:'条件值'}).fill('加急');await select(drawer,'默认分支','分支 2');await btn('分支 2',drawer).click();await drawer.getByRole('textbox',{name:'分支名称'}).filter({visible:true}).last().fill('默认');await closeDrawer();
  await tab('表单设计');const original=await field('财务核对说明').getAttribute('data-field-id');await btn('财务核对说明',field('财务核对说明')).click();await props.getByRole('textbox',{name:'字段标题'}).fill('财务说明改名');assert.equal(await field('财务说明改名').getAttribute('data-field-id'),original);
  await btn('保存').click();await row(draft).waitFor();await page.reload();await btn('编辑',row(draft)).click();await tab('添加流程');await openNode('补录节点');await permission('出库单号','可编辑');await permission('计划出库日期','只读');await permission('财务说明改名','隐藏');await closeDrawer();await openNode('测试分流');await btn('命中',drawer).click();assert.match(await drawer.getByRole('combobox',{name:'应用字段'}).locator('..').innerText(),/财务说明改名/);await closeDrawer();console.log('PASS 三种节点权限与条件字段改名、保存刷新重开回填');
  await tab('表单设计');await btn('复制字段',field('财务说明改名')).click();await props.getByRole('textbox',{name:'字段标题'}).fill('字段副本');assert.notEqual(await field('字段副本').getAttribute('data-field-id'),original);await tab('添加流程');await openNode('补录节点');await permission('字段副本','只读');await permission('财务说明改名','隐藏');await closeDrawer();console.log('PASS 复制字段身份独立，默认只读');
  await tab('表单设计');await btn('删除字段',field('字段副本')).click();await btn('删除字段',field('财务说明改名')).click();await tab('添加流程');await openNode('补录节点');await drawer.getByText('表单权限中有失效字段',{exact:true}).waitFor();await closeDrawer();await btn('保存并启用').click();await page.getByText('补录节点：表单权限引用的字段已失效',{exact:true}).waitFor();console.log('PASS 删除字段后原权限启用阻断');
  await btn('保存').click();await row(draft).waitFor();await page.reload();await btn('编辑',row(draft)).click();await tab('表单设计');await btn('单行文字',view.locator('.tc-designer-palette')).click();await props.getByRole('textbox',{name:'字段标题'}).fill('财务说明改名');const replacement=await field('财务说明改名').getAttribute('data-field-id');await tab('添加流程');await openNode('补录节点');const actual=await drawer.getByRole('combobox',{name:'财务说明改名权限'}).locator('..').innerText();await closeDrawer();await openNode('测试分流');await btn('命中',drawer).click();const branch=await drawer.getByRole('combobox',{name:'应用字段'}).locator('..').innerText();await closeDrawer();console.log('RECHECK 原ID='+original+' 新ID='+replacement+' 新字段权限='+actual+' 条件选择='+branch);
  assert.notEqual(replacement,original,'同名新增字段不应复用已删除字段 ID');assert.match(actual,/只读/);assert.match(branch,/字段已失效/);assert(!branch.includes('财务说明改名'));await btn('保存并启用').click();await page.getByText('补录节点：表单权限引用的字段已失效',{exact:true}).waitFor();
  await openNode('补录节点');await btn('清除失效字段',drawer).click();await closeDrawer();await btn('保存并启用').click();await page.getByText('测试分流：分支条件的字段、判断符或值不完整',{exact:true}).waitFor();console.log('PASS 新字段独立，清除失效权限后分支仍阻断');
  await openNode('补录节点');await select(drawer,'财务说明改名权限','可编辑');await closeDrawer();await openNode('测试分流');await btn('命中',drawer).click();await select(drawer,'应用字段','财务说明改名');await drawer.getByRole('textbox',{name:'条件值'}).fill('加急');await closeDrawer();await btn('保存并启用').click();await row(draft).getByText('已启用',{exact:true}).waitFor();console.log('PASS 明确重设同名字段权限和条件后启用成功');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
