const assert=require('node:assert/strict');
module.exports=async page=>{
 const v=page.locator('.frame-view:visible');
 const button=(name,scope=v)=>scope.getByRole('button',{name,exact:true}).first();
 const open=async label=>{await page.locator('.frame-global-menu').getByText(label,{exact:true}).click();await v.locator('tr[data-row-key]').first().waitFor()};
 const ok=[];
 const sample=async text=>v.locator('tr[data-row-key]').filter({hasText:text}).first().waitFor();
 const rows=v.locator('tbody tr[data-row-key]');
 const start=page.url().split('?')[0];
 for(const [role,visible] of [['子系统产品',true],['只读人员',false],['发版负责人',false]]){
  await page.evaluate(value=>sessionStorage.setItem('tc:eiam:role',value),role);
  await page.goto(start+'?route=init');
  await sample('初始化配置示例');
  assert.equal(await v.getByRole('button',{name:'新增',exact:true}).count(),Number(visible));
  assert.equal(await v.getByRole('button',{name:'编辑',exact:true}).count(),Number(visible));
  assert.equal(await v.getByRole('button',{name:'详情',exact:true}).count(),1);
 }
 await page.evaluate(()=>sessionStorage.removeItem('tc:eiam:role'));
 await page.goto(start);
 const dialog=page.locator('.ant-modal:visible');
 await sample('林晓');assert.equal(await rows.count(),50);
 const footer=await v.locator('.plan-pagination').boundingBox(),panel=await v.locator('.plan-result').boundingBox();
 assert(Math.abs(footer.y+footer.height-panel.y-panel.height)<2);
 await v.getByPlaceholder('请输入姓名').fill('林晓');await button('查询').click();await sample('林晓');assert.equal(await rows.count(),1);
 await button('详情').click();const drawer=page.locator('.ant-drawer-body:visible');
 await drawer.getByText('林晓',{exact:true}).waitFor();assert.equal(await drawer.evaluate(n=>getComputedStyle(n).padding),'20px');
 await page.locator('.ant-drawer-close').click();await drawer.waitFor({state:'hidden'});
 await button('重置').click();await sample('陆晨');ok.push('5893 用户查询与详情');
 await open('用户组成员管理');assert.equal(await v.locator('aside').evaluate(n=>getComputedStyle(n).padding),'12px');ok.push('6399 分页及成员区布局');
 await open('初始化配置');
 assert.equal(await rows.first().locator('td').nth(8).innerText(),'-');
 await button('新增').click();
 await v.getByLabel('需求编码').fill('xyz');await button('下一步').click();await v.getByText('请输入最多10位数字').waitFor();
 await button('取消').click();await button('取消',dialog).click();await dialog.waitFor({state:'hidden'});
 assert.equal(await v.getByLabel('需求编码').inputValue(),'xyz');
 await v.getByLabel('需求编码').fill('7931');await v.getByLabel('需求名称').fill('回归配置');await v.getByLabel('产品版本号').fill('1.2');
 await v.locator('.ant-select').first().click();await page.locator('.ant-select-item-option:visible').first().click();
 await button('保存').click();await sample('回归配置');await page.reload();await open('初始化配置');await sample('回归配置');
 await button('编辑').click();
 await button('导入 JSON').click();
 const source={
  code:'7931',name:'回归配置',version:'1.2',system:'EIAM 身份权限(00)',menus:[{label:'审计查询',kind:'菜单',weight:10,state:'正常',route:'audit',path:'/audit'}],
  points:[{code:'user:view',label:'查看用户',kind:'查看',api:'/users',menus:['用户管理'],roles:['系统管理员']},{code:'broken'}]
 };
 await dialog.locator('input[type=file]').setInputFiles({name:'mixed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});
 await dialog.getByLabel('JSON 内容').waitFor();
 await dialog.locator('.ant-btn-primary').click();
 await dialog.getByText(/权限点第 2 行/).waitFor();
 await dialog.getByText(/已带入 1 个菜单、1 个权限点/).waitFor();
 await dialog.locator('.ant-modal-close').click();
 await dialog.waitFor({state:'hidden'});
 assert.equal(await v.getByLabel('需求编码').inputValue(),'7931');await button('下一步').click();
 await button('保存并执行').click();await v.getByText('完成初始化配置，可执行发布').waitFor();
 await button('关闭').click();await sample('待发布');
 for(const role of ['子系统产品','只读人员','发版负责人']){
  await page.evaluate(value=>sessionStorage.setItem('tc:eiam:role',value),role);
  await page.goto(start+'?route=init');await sample('待发布');
  assert.equal(await v.getByRole('button',{name:'发布',exact:true}).count(),Number(role==='发版负责人'));
 }
 await button('发布').click();await dialog.locator('.ant-btn-primary').click();await sample('已发布');
 const viewRow=()=>rows.filter({hasText:'回归配置'});
 await viewRow().getByRole('button',{name:'详情',exact:true}).click();
 const audit=v.getByRole('region',{name:'操作及角色权限日志'});
 await audit.getByText(/发版负责人.*新增.*菜单管理.*审计查询/).waitFor();
 await audit.getByText(/角色权限.*系统管理员.*新增权限.*user:view/).waitFor();
 await button('关闭').click();
 await button('撤销发布').click();await dialog.locator('.ant-btn-primary').click();await viewRow().getByText('草稿').waitFor();
 await viewRow().getByRole('button',{name:'详情',exact:true}).click();
 await audit.getByText(/发版负责人.*删除.*菜单管理.*审计查询/).waitFor();
 await audit.getByText(/发版负责人.*撤销发布.*初始化配置/).waitFor();
 await audit.getByText(/角色权限.*系统管理员.*移除权限.*user:view/).waitFor();
 await page.evaluate(()=>sessionStorage.removeItem('tc:eiam:role'));
 await page.goto(start);
 ok.push('6792 新增保护、校验、保存、执行与发布');
 await open('用户组成员管理');await button('新增').click();
 assert(await dialog.getByRole('checkbox',{name:/陆晨/}).isDisabled());
 await dialog.getByText(/周宁/).first().click();
 await dialog.locator('.ant-select').click();await page.locator('.ant-select-item-option:visible').filter({hasText:'运营中心'}).click();
 assert.equal(await dialog.locator('.ant-tag').innerText(),'周宁');
 await button('保存',dialog).click();await sample('周宁');
 await button('组织管理员').click();await sample('林晓');assert.equal(await rows.count(),1);await button('业务管理员').click();await sample('周宁');
 ok.push('6445 成员去重与分组隔离');
 await open('数据字典');await button('详情').click();
 assert(await dialog.getByRole('switch').first().isDisabled());await dialog.locator('.ant-modal-close').click();await dialog.waitFor({state:'hidden'});
 await button('编辑').click();await dialog.getByRole('switch').first().click();await button('保存',dialog).click();await dialog.waitFor({state:'hidden'});
 await page.reload();await open('数据字典');await button('详情').click();assert.equal(await dialog.getByRole('switch').first().getAttribute('aria-checked'),'false');
 await dialog.locator('.ant-modal-close').click();await dialog.waitFor({state:'hidden'});ok.push('6548 字典只读详情及编辑停用');
 await page.locator('.frame-brand-button').click();await page.locator('[data-tc-route="eos:workbench"]:visible').waitFor();
 assert.equal(await page.locator('.system-tab:visible').count(),1);
 assert(await page.locator('.frame-subsystem-card').filter({hasText:'TMS'}).isDisabled());
 await page.locator('.frame-subsystem-card').filter({hasText:'EIAM'}).click();await page.locator('[data-tc-system=eiam]').waitFor();ok.push('工作台返回');
 await require('./eiam-access-check.cjs')(page);
 ok.push('角色授权拦截、互斥扫描处置、操作日志和勾选 XLSX 导出');
 await require('./eiam-lifecycle-check.cjs')(page);
 ok.push('登录日志、账号冻结、职位同步和时间规则');
 ok.push('6548 系统切换、菜单树筛选、权限关联回填与清空');
 await require('./eiam-isolation-check.cjs')(page);
 ok.push('6548 EIAM 与 TMS 菜单权限双向隔离及刷新回填');
 const root=require('node:url').fileURLToPath(page.url().split('?')[0].split('#')[0]);
 for(const suite of ["eiam-operations.cjs", "eiam-extended.cjs", "eiam-reverse.cjs", "eiam-extra.cjs", "eiam-boundary.cjs"]){
  require('node:child_process').execFileSync(process.execPath,[require.resolve('./'+suite),root],{stdio:'inherit',timeout:180000});
  ok.push(suite);
 }
 return ok;
};
