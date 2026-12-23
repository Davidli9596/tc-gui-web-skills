const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {verifyDesignerModes}=require('./form-designer-layout.cjs');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(7000);
  await page.goto(pathToFileURL(resolve(__dirname,'approval.html')).href);
  const view=page.locator('.frame-view:visible');
  const button=(name,scope=view)=>scope.getByRole('button',{name,exact:true});
  const row=name=>view.getByRole('row').filter({has:page.getByRole('cell',{name,exact:true})});
  const menu=name=>page.locator('.frame-global-menu').getByText(name,{exact:true}).click();
  for(const [module,record] of [['流程模板','财务集成审批模板'],['流程管理','销售出库审批流']]){
   await page.setViewportSize({width:1440,height:960});
   await menu(module);
   for(const action of ['新增','编辑']){
    if(action==='新增'){
     await button('新增').click();
     if(module==='流程管理')await button('确定',page.getByRole('dialog',{name:'新增流程',exact:true})).click();
    }else await button('编辑',row(record)).click();
    await view.locator('.tc-tab-editor').waitFor();
    await verifyDesignerModes(page,view);
    await button('取消').click();
    const confirm=page.getByRole('dialog',{name:'操作确认',exact:true});
    await button('不保存',confirm).click();
    console.log('PASS '+module+'-'+action+' 两种表单来源、三个视口；测试配置丢弃');
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
