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
 await p.goto(root);await p.locator('[data-tc-route="eiam:users"]:visible').waitFor();
 await visit('rules');await click(v,'新增');await option(d,0,'采购申请');await option(d,1,'采购审批');await d.getByLabel('互斥说明').fill('冲突复验');await click(d,'保存');await click(d,'前往处理');await v.getByText('待处理').waitFor();
 await visit('rules');await click(v,'编辑');await option(d,1,'用户查看');await save();
 await visit('alerts');await v.getByText('已处理').waitFor();
 await visit('rules');await click(v,'编辑');await option(d,1,'采购审批');await click(d,'保存');await click(d,'稍后处理');
 await visit('alerts');await v.getByText('待处理').waitFor();await click(v,'扫描');assert.equal(await v.locator('tbody tr[data-row-key]').count(),1);
 console.log('PASS rule change close, reopen, rescan');
 await visit('init');
 const rec={id:'a',name:'发布检查',version:'1.2',code:'8111',system:'EIAM 身份权限(00)',state:'已发布',points:[],menus:[],time:'2026-01-01 10:00:00'};
 await p.evaluate(r=>localStorage.setItem('tc:eiam:51:init',JSON.stringify([r])),rec);
 for(const role of ['子系统产品','只读人员','发版负责人']){
 await p.evaluate(role=>sessionStorage.setItem('tc:eiam:role',role),role);await p.reload();await v.getByText('发布检查',{exact:true}).waitFor();
 assert.equal(await v.getByRole('button',{name:'撤销发布',exact:true}).count(),Number(role==='发版负责人'));
 }
 console.log('PASS rollback role isolation');assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
