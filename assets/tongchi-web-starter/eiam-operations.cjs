const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),X=require('./vendor/xlsx.full.min.js');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1536,height:950}}),errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.setDefaultTimeout(12000);
 const root=require('node:url').pathToFileURL(require('path').resolve(process.argv[2]||'index.html')).href;
 const v=p.locator('.frame-view:visible'),d=p.locator('.ant-modal:visible'),drawer=p.locator('.ant-drawer:visible').last();
 const visit=async key=>{await p.goto(root+'?route='+key);await v.waitFor()};
 const click=(s,n)=>s.getByRole('button',{name:n,exact:true}).first().click();
 const save=async()=>{await click(d,'保存');await d.waitFor({state:'hidden'})};
 const option=async (s,i,title)=>{await s.locator('.ant-select').nth(i).click();const id=await s.locator('.ant-select').nth(i).locator('[role=combobox]').getAttribute('aria-controls');await p.locator('.ant-select-dropdown:has([id="'+id+'"]) .ant-select-item-option[title="'+title+'"]:visible').first().click()};
 try{
 await visit('teams');
 for(const name of ['临时甲','临时乙','临时丙']){
 await click(v,'新增');await d.getByLabel('用户组名称').fill(name);await save();
 }
 await click(v,'新增');await d.getByLabel('用户组名称').fill('临时甲');await click(d,'保存');await d.getByText(/用户组名称已存在/).waitFor();await click(d,'取消');
 const selectRow=name=>v.locator('tr[data-row-key]').filter({hasText:name});
 await click(selectRow('临时甲'),'删除');await p.locator('.ant-popconfirm:visible .ant-btn-primary').click();await selectRow('临时甲').waitFor({state:'hidden'});
 for(const n of ['临时乙','临时丙'])await selectRow(n).getByRole('checkbox').check();
 await click(v,'批量删除');await d.locator('.ant-btn-primary').click();await selectRow('临时乙').waitFor({state:'hidden'});
 await p.reload();await v.waitFor();assert.equal(await selectRow('临时').count(),0);console.log('PASS team duplicate, delete, batch, reload');
 await visit('points');await click(selectRow('导出用户'),'编辑');assert(await d.getByLabel('权限点编码').isDisabled());await d.getByLabel('权限点名称').fill('导出人员');await save();
 await click(selectRow('导出人员'),'删除');await p.locator('.ant-popconfirm:visible .ant-btn-primary').click();await selectRow('导出人员').waitFor({state:'hidden'});
 await visit('menus');const user=selectRow('用户管理').last();
 await click(user,'关联权限');await d.getByText(/查看用户/).click();await d.getByText(/维护用户/).click();await d.locator('.ant-transfer-actions button:not([disabled]),.ant-transfer-operation button:not([disabled])').first().click();await save();
 await click(user,'关联权限');await click(d,'清空已选');await d.locator('.ant-transfer-section').last().getByText(/查看用户/).waitFor();await save();await visit('points');assert.equal(await selectRow('维护用户').count(),0);assert(await selectRow('查看用户').getByRole('button',{name:'删除'}).isDisabled());console.log('PASS edit, remove and last view');
 await p.evaluate(()=>sessionStorage.setItem('tc:eiam:role','只读人员'));
 for(const route of ['teams','points','rules','menus','systems','roles','login-log']){
 await visit(route);await v.locator('table').first().waitFor();
 assert.equal(await v.getByRole('button',{name:/新增|编辑|删除|关联权限|授权|导出/}).count(),0,route);
 }
 console.log('PASS read only');assert.deepEqual(errors,[]);
 }catch(e){console.log(e.message);throw e}finally{await b.close()}
})();
