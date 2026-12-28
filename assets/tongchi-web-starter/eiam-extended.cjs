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
 await visit('roles');await click(v,'角色配置');await click(v,'新增角色');await d.getByLabel('角色名称').fill('跨部门查询');
 await option(d,1,'查看用户');await d.locator('.ant-modal-title').click();await save();await click(v,'返回授权');
 const row=v.locator('tr[data-row-key="陆晨"]');await click(row,'授权');await option(d,0,'跨部门查询');await d.locator('.ant-modal-title').click();await save();
 await visit('reports');await v.locator('tr[data-row-key="陆晨"]').getByText('查看用户').waitFor();console.log('PASS custom role + report');
 await visit('login-log');await click(v,'模拟登录');await option(d,0,'林晓');await option(d,1,'手机号');await click(d,'登录');
 await p.reload();await click(v,'模拟登录');await d.getByText('手机号',{exact:true}).first().waitFor();await option(d,1,'钉钉');await d.getByRole('switch').waitFor({state:'hidden'});await click(d,'取消');
 await download('登录日志','工号 姓名 所属部门 职位 登录方式 设备型号 设备指纹 系统型号 浏览器版本 IP地址 登录地址 登录状态 登录时间 上次登录成功时间 原因 会话到期',1);
 await p.reload();await p.locator('.frame-download').click();await drawer.getByText(/登录日志_/).waitFor();await drawer.getByPlaceholder('请输入文件名称').fill('不存在');await drawer.getByText('暂无下载记录').waitFor();await drawer.getByPlaceholder('请输入文件名称').clear();await option(drawer,0,'EIAM 身份权限');await drawer.getByText(/登录日志_/).waitFor();
 await p.evaluate(async()=>{const db=await new Promise(resolve=>{const req=indexedDB.open('tc-downloads:eiam:演示管理员');req.onsuccess=()=>resolve(req.result)});const tx=db.transaction('files','readwrite'),s=tx.objectStore('files'),all=s.getAll();all.onsuccess=()=>{const j=all.result[0];if(j.expiresAt-j.completedAt.getTime()!==2592000000&&Math.abs(j.expiresAt-j.completedAt.getTime()-2592000000)>5)throw Error('expiry');s.put({...j,expiresAt:1})};await new Promise(resolve=>tx.oncomplete=resolve)});
 await p.reload();await p.locator('.frame-download').click();await drawer.getByText('暂无下载记录').waitFor();console.log('PASS name, source, expiry, reload');
 await visit('menus');await click(v,'新增');await d.getByLabel('菜单名称').fill('用户管理');await d.getByLabel('路由地址').fill('/other');await d.getByLabel('菜单说明').fill('a'.repeat(50));assert.equal((await d.getByLabel('菜单说明').inputValue()).length,30);await click(d,'保存');await d.getByText(/目录\/菜单名称已存在/).waitFor();console.log('PASS duplicate + 30');await click(d,'取消');
 await visit('init');await click(v,'新增');await v.getByLabel('需求编码').fill('9123');await v.getByLabel('需求名称').fill('跨系统验证');await v.getByLabel('产品版本号').fill('1.0');await v.getByLabel('所属系统').press('Enter');await v.getByLabel('所属系统').press('Enter');await click(v,'下一步');await click(v,'新增权限点');
 const step=v.locator('div').filter({hasText:'可操作角色'});await v.getByLabel('权限点编码').fill('read:1');await v.getByLabel('权限点名称').fill('查询');await v.getByLabel('关联接口').fill('/read');
 await v.getByLabel('关联菜单').click();await p.locator('.ant-select-item-option[title="用户管理"]:visible').click();await v.getByLabel('关联菜单').press('Escape');await click(v,'上一步');
 await v.getByLabel('所属系统').press('Enter');for(let i=0;i<8;i++)await v.getByLabel('所属系统').press('ArrowDown');await v.getByLabel('所属系统').press('Enter');await d.locator('.ant-btn-primary').click();await d.waitFor({state:'hidden'});await click(v,'下一步');assert.equal(await v.locator('.ant-select-selection-item[title="用户管理"]').count(),0);assert.equal(await v.locator('.ant-select-selection-item[title="系统管理员"]').count(),0);await v.getByLabel('关联菜单').click();assert.equal(await p.locator('.ant-select-item-option[title="用户管理"]:visible').count(),0);console.log('PASS switch clear');
 assert.deepEqual(errors,[]);
 }catch(e){console.log(e.message);console.log((await p.locator('body').innerText()).slice(-340));throw e}finally{await b.close()}
})();
