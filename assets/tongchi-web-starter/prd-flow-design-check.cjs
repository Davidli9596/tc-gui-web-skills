const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:960}});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error));
  await page.goto(pathToFileURL(resolve(__dirname,'approval.html')).href);
  const view=()=>page.locator('.frame-view:visible');
  const button=(name,scope=view())=>scope.getByRole('button',{name,exact:true});
  const flow=()=>view().getByRole('region',{name:'流程编排'});
  const drawer=()=>page.locator('.ant-drawer:visible');
  const dialog=name=>page.getByRole('dialog',{name,exact:true});
  const names=()=>flow().locator('.eos-node > strong');
  const node=name=>flow().getByRole('article',{name,exact:true});
  const choose=async(scope,label,value)=>{
   await scope.getByRole('combobox',{name:label,exact:true}).click();
   await page.locator('.ant-select-dropdown:visible').getByText(value,{exact:true}).last().click();
  };
  const closeDrawer=async()=>{
   await drawer().locator('.ant-drawer-close').click();
   await drawer().waitFor({state:'hidden'});
  };
  async function add(type,name,assignee){
   await button('添加节点',flow()).last().click();
   await page.getByRole('menuitem',{name:type.endsWith('分支')?type:type+'节点',exact:true}).click();
   await drawer().getByLabel('节点配置名称',{exact:true}).fill(name);
   if(assignee)await drawer().getByRole('textbox',{name:/^默认(处理|填写|抄送)人$/}).fill(assignee);
   await closeDrawer();
  }
  async function settings(name){
   await node(name).getByText(name,{exact:true}).click();
   await drawer().getByLabel('节点配置名称',{exact:true}).waitFor();
  }
  async function remove(name){
   await button('删除节点',node(name)).click();
   await page.getByRole('button',{name:'删除',exact:true}).filter({visible:true}).last().click();
   await node(name).waitFor({state:'detached'});
  }
  const row=name=>view().getByRole('row').filter({has:page.getByRole('cell',{name,exact:true})});
  const selectFlowTab=()=>view().getByRole('tab',{name:'添加流程',exact:true}).click();

  await button('编辑',row('财务集成审批模板')).click();
  await view().getByRole('textbox',{name:'模板名称',exact:true}).fill('编排全量验收模板');
  await selectFlowTab();
  await button('全屏',flow()).click();
  assert.equal(await flow().evaluate(el=>getComputedStyle(el).position),'fixed');
  await button('退出全屏',flow()).click();
  await button('复制节点',node('销售主管审批')).click();
  assert.equal(await names().count(),3);
  await button('撤销',flow()).click();
  assert.equal(await names().count(),2);
  await button('恢复',flow()).click();
  assert.equal(await names().count(),3);
  await remove('销售主管审批 副本');
  await settings('仓储发货确认');
  await button('上移',drawer()).click();
  await closeDrawer();
  assert.equal(await names().first().innerText(),'仓储发货确认');
  await button('撤销',flow()).click();

  await settings('仓储发货确认');
  await drawer().getByRole('checkbox',{name:'流程回退',exact:true}).check();
  await choose(drawer(),'回退目标','销售主管审批');
  await closeDrawer();
  await remove('销售主管审批');
  await button('保存并启用').click();
  await page.getByText('仓储发货确认：回退目标失效，请重新选择',{exact:true}).waitFor();
  await button('撤销',flow()).click();

  await add('填写','仓储补录','仓储文员');
  await settings('仓储补录');
  await choose(drawer(),'出库单号权限','可编辑');
  await choose(drawer(),'财务核对说明权限','隐藏');
  assert.equal(await drawer().getByRole('checkbox',{name:'流程回退',exact:true}).count(),0);
  await button('请设置',drawer()).click();
  const timeout=dialog('节点超时设置');
  await choose(timeout,'超时触发时间','根据表单内字段');
  await choose(timeout,'表单日期字段','计划出库日期');
  await button('添加动作',timeout).click();
  await button('确定',timeout).click();
  await timeout.locator('.ant-alert').getByText('请选择消息模板',{exact:true}).waitFor();
  await choose(timeout,'消息模板','审批超时提醒');
  await button('预览消息模板',timeout).click();
  await dialog('审批超时提醒').getByText('审批节点已超时，请打开任务中心查看处理进度。',{exact:true}).waitFor();
  await button('关闭',dialog('审批超时提醒')).last().click();
  await button('确定',timeout).click();
  await timeout.waitFor({state:'hidden'});
  await closeDrawer();

  await settings('仓储发货确认');
  await button('请设置',drawer()).click();
  await choose(timeout,'超时动作类型','自动转办');
  await button('添加动作',timeout).click();
  await button('确定',timeout).click();
  await timeout.getByText('请选择转办对象',{exact:true}).waitFor();
  await timeout.getByRole('textbox',{name:'转办对象',exact:true}).fill('仓储主管');
  await choose(timeout,'超时动作类型','自动跳过');
  await button('添加动作',timeout).click();
  await button('确定',timeout).click();
  await timeout.getByText('超时流转动作互斥，请保留一项',{exact:true}).waitFor();
  await button('删除动作',timeout).last().click();
  await button('确定',timeout).click();
  await timeout.waitFor({state:'hidden'});
  await closeDrawer();

  await add('条件分支','单号分流');
  await settings('单号分流');
  await drawer().getByRole('button',{name:'分支 1',exact:true}).click();
  await drawer().getByRole('textbox',{name:'分支名称',exact:true}).filter({visible:true}).first().fill('指定单号');
  await button('添加条件',drawer()).click();
  await choose(drawer(),'应用字段','出库单号');
  await drawer().getByRole('textbox',{name:'条件值',exact:true}).fill('A-001');
  await button('添加条件',drawer()).click();
  await choose(drawer().locator('.prd-condition-list > .ant-space').last(),'应用字段','财务核对说明');
  await choose(drawer(),'条件关系','或');
  await drawer().getByRole('textbox',{name:'条件值',exact:true}).last().fill('加急');
  await choose(drawer(),'默认分支','分支 2');
  await drawer().getByRole('button',{name:'分支 2',exact:true}).click();
  await drawer().getByRole('textbox',{name:'分支名称',exact:true}).filter({visible:true}).last().fill('默认路径');
  await button('预览分支走向',drawer()).click();
  const preview=dialog('预览分支走向');
  await button('计算走向',preview).click();
  await preview.getByText(/计算异常/).waitFor();
  await preview.getByRole('textbox',{name:'出库单号',exact:true}).fill('A-002');
  await preview.getByRole('textbox',{name:'财务核对说明',exact:true}).fill('加急');
  await button('计算走向',preview).click();
  await preview.getByText('指定单号 → 进入下一节点',{exact:true}).waitFor();
  await preview.getByRole('textbox',{name:'财务核对说明',exact:true}).fill('普通');
  await button('计算走向',preview).click();
  await preview.getByText('默认路径 → 进入下一节点',{exact:true}).waitFor();
  await button('关闭',preview).last().click();
  await closeDrawer();

  await settings('单号分流');
  await drawer().getByRole('combobox',{name:'默认分支',exact:true}).locator('..').locator('..').hover();
  await drawer().locator('.ant-select-allow-clear').locator('.ant-select-clear').click();
  await closeDrawer();
  await button('保存并启用').click();
  await page.getByText('单号分流：请选择默认分支',{exact:true}).waitFor();
  await button('撤销',flow()).click();

  await add('并行分支','并行核对');
  await add('抄送','知会仓储','仓储总监');
  await add('抄送','知会财务','财务总监');
  await settings('并行核对');
  await drawer().getByRole('button',{name:'分支 1',exact:true}).click();
  await drawer().getByRole('textbox',{name:'分支名称',exact:true}).filter({visible:true}).first().fill('仓储线');
  await drawer().getByRole('button',{name:'分支 2',exact:true}).click();
  await drawer().getByRole('textbox',{name:'分支名称',exact:true}).filter({visible:true}).last().fill('财务线');
  await closeDrawer();
  await button('保存并启用').click();
  await page.getByText('并行核对：并行分支应分别指向不同路径',{exact:true}).waitFor();
  await settings('并行核对');
  await drawer().getByRole('button',{name:'财务线',exact:true}).click();
  const destinations=drawer().getByRole('combobox',{name:'分支去向',exact:true}).filter({visible:true});
  await destinations.last().click();
  await page.locator('.ant-select-dropdown:visible').getByText('知会财务',{exact:true}).click();
  await choose(drawer(),'汇合节点','流程结束');
  await closeDrawer();

  await button('保存并启用').click();
  await row('编排全量验收模板').getByText('已启用',{exact:true}).waitFor();
  await button('编辑',row('编排全量验收模板')).click();
  await selectFlowTab();
  await settings('仓储补录');
  await drawer().getByText('可编辑',{exact:true}).waitFor();
  await drawer().getByText('隐藏',{exact:true}).waitFor();
  await button('已设置',drawer()).click();
  await timeout.getByText('计划出库日期',{exact:true}).waitFor();
  await timeout.getByText('审批超时提醒',{exact:true}).waitFor();
  await button('取消',timeout).click();
  await closeDrawer();
  await settings('仓储发货确认');
  await drawer().getByText('销售主管审批',{exact:true}).waitFor();
  await closeDrawer();
  await settings('单号分流');
  await drawer().getByText('默认路径',{exact:true}).first().waitFor();
  await closeDrawer();
  await settings('并行核对');
  await drawer().getByText('流程结束',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS full screen, node edits, undo/redo, stale rollback, timeout validation, branch hit/default/error, parallel join, field permissions, activation and reopen');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
