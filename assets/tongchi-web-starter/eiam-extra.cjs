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
 async function download(title,headers,n){
  await click(v,'导出');
  await drawer.getByText(/有效期 30 天/).waitFor();
  const first=drawer.locator('.download-record-card').first();
  await first.getByText(/文件大小/).waitFor();
  const [file]=await Promise.all([p.waitForEvent('download'),click(first,'下载')]);
  assert.match(file.suggestedFilename(),new RegExp('^'+title+'_\\d{8}_\\d{6}\\.xlsx$'));
  const book=X.read(fs.readFileSync(await file.path())),a=X.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{header:1});
  assert.deepEqual(a[0],headers.split(' '));assert.equal(a.length,n+1);
  await drawer.locator('.ant-drawer-close').click();await d.waitFor({state:'hidden'});
  console.log('PASS',title,n,a[0].length);return a.slice(1)
 }
 try{
 await visit('teams');await click(v,'新增');await d.getByLabel('用户组名称').fill('测试甲组');await save();
 await click(v.locator('tr').filter({hasText:'测试甲组'}),'编辑');await d.getByLabel('用户组名称').fill('测试乙组');await save();
 await visit('groups');await v.getByText('测试乙组').waitFor();console.log('PASS groups');
 await visit('points');await click(v,'新增');
 for(const [label,text] of [['权限点编码','scope:test'],['权限点名称','关联测试'],['关联接口','/test']])await d.getByLabel(label).fill(text);
 await option(d,0,'操作');await save();
 await visit('menus');await click(v.locator('tr[data-row-key="eiam:users"]'),'关联权限');
 await d.getByText(/查看用户/).click();await d.getByText(/关联测试/).click();await d.locator('.ant-transfer-actions button:not([disabled]),.ant-transfer-operation button:not([disabled])').first().click();await save();
 await visit('points');const r=v.locator('tr').filter({hasText:'关联测试'});await r.getByText(/用户管理000001/).waitFor();assert(await r.getByRole('button',{name:'删除'}).isDisabled());console.log('PASS points');
 await visit('profile');await v.getByRole('switch').click();await p.reload();await v.waitFor();assert.equal(await v.getByRole('switch').getAttribute('aria-checked'),'true');console.log('PASS profile');
 await visit('dict');
 const headers='字典编码 字典名称 字典类型 所属系统 字典描述 字典项值 字典项名称 排序权重值 字典项状态 创建人 创建时间 更新人 更新时间';
 await p.evaluate(()=>{const a={code:'test',kind:'枚举型',system:'EIAM 身份权限(00)',note:'状态',creator:'甲',time:'2026-12-01 09:30:00',updater:'乙',updated:'2026-12-01 10:30:00',items:[{value:'a',name:'有效',weight:3,enabled:true},{value:'b',name:'无效',weight:2,enabled:false}]};localStorage.setItem('tc:eiam:51:dict',JSON.stringify([{...a,id:1,name:'字典甲'},{...a,id:2,name:'字典乙',code:'two'}]))});await p.reload();
 const all=await download('数据字典',headers,4);
 assert.deepEqual(all[0],['test','字典甲','枚举型','EIAM 身份权限(00)','状态','a','有效',3,'正常','甲','2026-12-01 09:30:00','乙','2026-12-01 10:30:00']);
 await v.getByPlaceholder('请输入字典名称').fill('乙');await click(v,'查询');assert.deepEqual(await download('数据字典',headers,2),all.slice(2));
 await click(v,'重置');await v.locator('tbody tr[data-row-key]').first().getByRole('checkbox').check();assert.deepEqual(await download('数据字典',headers,2),all.slice(0,2));
 await visit('rules');await option(v,0,'权限点互斥');await click(v,'新增');await option(d,0,'审批采购单');await option(d,1,'创建采购单');await d.getByLabel('互斥说明').fill('权限分离');await click(d,'保存');await click(d,'稍后处理');
 await download('互斥管理','序号 互斥权限点 互斥说明 创建人 创建时间 更新人 更新时间',1);
 await visit('alerts');await click(v,'处理');await option(d,0,'林晓');await option(d,1,'审批采购单');await save();await v.getByText('已处理').waitFor();
 await visit('logs');await v.getByText('移除冲突角色').waitFor();console.log('PASS resolve');
 await require('./eiam-isolation-check.cjs')(p);assert.deepEqual(errors,[]);console.log('PASS isolation');
 }catch(e){console.log((await p.locator('body').innerText()).slice(-350));throw e}finally{await b.close()}
})();
