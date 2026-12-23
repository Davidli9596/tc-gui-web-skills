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
  const entry=pathToFileURL(resolve(__dirname,'lbbc-demo.html')).href;
  const menus=['商品列表','商品类目','商品标签','售后模板','货品池','饭卡商品池','搜索同义词','运费设置','可配送区域设置'];
  for(const width of [1440,1024,800]){
   await page.setViewportSize({width,height:960});
   await page.goto(entry);
   const expand=page.getByRole('button',{name:'展开全局导航',exact:true});
   if(await expand.isVisible())await expand.click();
   for(const name of menus){
    const sidebar=page.locator('.frame-global-menu');
    const item=sidebar.getByText(name,{exact:true});
    if(!await item.isVisible())await sidebar.getByText('设置',{exact:true}).click();
    await item.click();
    const view=page.locator('.frame-view:visible');
    await view.locator('.work-content').waitFor();
    const edges=await assertWorkspaceInsets(view,'.lbbc-category-pane,.catalog-info,.plan-query,.query-panel,.plan-result,.work-content > .ant-tabs,.work-content > .hint');
    assert.equal(await view.locator('.work-content').evaluate(el=>getComputedStyle(el).padding),'0px');
    console.log('PASS '+name+' '+width+'px '+edges.map(n=>Math.round(n)).join('/')+'px');
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
