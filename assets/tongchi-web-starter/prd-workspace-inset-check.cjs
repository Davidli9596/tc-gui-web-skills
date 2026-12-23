const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {assertWorkspaceInsets}=require('./workspace-inset.cjs');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  page.setDefaultTimeout(6500);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const entry=pathToFileURL(resolve(__dirname,'approval.html')).href;
  const view=page.locator('.frame-view:visible');
  const button=(name,scope=view)=>scope.getByRole('button',{name,exact:true});
  const menu=name=>page.locator('.frame-global-menu').getByText(name,{exact:true}).click();
  const row=name=>view.getByRole('row').filter({has:page.getByRole('cell',{name,exact:true})});
  async function measure(label,selector,width){
   const edges=await assertWorkspaceInsets(view,selector);
   console.log('PASS '+label+' '+width+'px '+edges.map(x=>Math.round(x)).join('/')+'px');
  }
  async function closeTab(title){await page.getByRole('button',{name:'关闭页签 '+title,exact:true}).click();}
  for(const width of [1440,1024,800]){
   await page.setViewportSize({width,height:960});
   await page.goto(entry);
   const expand=page.getByRole('button',{name:'展开全局导航',exact:true});
   if(await expand.isVisible())await expand.click();
   for(const [module,record] of [['流程模板','财务集成审批模板'],['流程管理','销售出库审批流']]){
    await menu(module);
    await measure(module+'列表','.plan-query,.plan-result',width);
    await button('变更记录').click();
    await measure(module+'变更记录','.plan-query,.plan-result',width);
    await closeTab(module+'-变更记录');
    for(const action of ['新增','编辑']){
     if(action==='新增'){
      await button('新增').click();
      if(module==='流程管理')await page.getByRole('dialog',{name:'新增流程',exact:true}).getByRole('button',{name:'确定',exact:true}).click();
     }else await button('编辑',row(record)).click();
     await view.locator('.tc-tab-editor').waitFor();
     for(const tab of ['基础信息','表单设计','添加流程','拓展设置']){
      await view.getByRole('tab',{name:tab,exact:true}).click();
      await measure(module+action+'·'+tab,'.tc-tab-editor',width);
     }
     // The independently specified full-width fixed footer is measured separately.
     const footer=await view.locator('.tc-tab-editor > footer').evaluate(el=>{
      const w=el.closest('.frame-content').getBoundingClientRect(),f=el.getBoundingClientRect();
      return [f.left-w.left,w.right-f.right,w.bottom-f.bottom];
     });
     assert(footer.every(n=>Math.abs(n)<1),JSON.stringify(footer));
     await button('取消').click();
    }
    await button('详情',row(record)).click();
    await view.locator('.prd-editor').waitFor();
    for(const tab of ['基础信息','表单设计','添加流程','拓展设置']){
     await view.getByRole('tab',{name:tab,exact:true}).click();
     await measure(module+'详情·'+tab,'.prd-editor',width);
    }
    await closeTab(module+'-详情');
   }
   await menu('流程实例');
   await measure('流程实例列表','.plan-query,.plan-result',width);
   await button('详情',row('采购入库单')).click();
   for(const tab of ['基本信息','审批记录','流程预估','流程图','流程日志']){
    await view.getByRole('tab',{name:tab,exact:true}).click();
    await measure('流程实例·'+tab,'.prd-editor',width);
   }
   await closeTab('流程实例-详情');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
