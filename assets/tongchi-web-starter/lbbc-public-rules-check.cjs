const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  page.setDefaultTimeout(6500);
  const errors=[];page.on('pageerror',error=>errors.push(error));
  await page.goto(pathToFileURL(resolve(__dirname,'lbbc-demo.html')).href);
  const view=page.locator('.frame-view:visible');
  const button=(name,scope=view)=>scope.getByRole('button',{name,exact:true});
  const rows=view.locator('tbody tr[data-row-key]');
  await rows.first().waitFor();
  await require('./list-contract.cjs').checkList(page,view);
  async function bounds(){
   const metrics=await view.evaluate(el=>{
    const rect=selector=>el.querySelector(selector)?.getBoundingClientRect();
    return {
     workspace:getComputedStyle(el.closest('.frame-content')).padding,
     gap:rect('.lbbc-goods-results').top-rect('.plan-query').bottom,
     tableBottom:rect('.lbbc-goods-table').bottom,
     footerTop:rect('.lbbc-goods-pagination')?.top??rect('.lbbc-goods-results').bottom,
     footerBottom:rect('.lbbc-goods-pagination')?.bottom??rect('.lbbc-goods-results').bottom,
     viewBottom:el.getBoundingClientRect().bottom,
     toolOrder:[...el.querySelectorAll('.table-tools [aria-label]')].map(item=>item.getAttribute('aria-label')),
    };
   });
   assert.equal(metrics.workspace,'12px');
   assert.equal(metrics.gap,8);
   assert(Math.abs(metrics.tableBottom-metrics.footerTop)<1);
   assert(Math.abs(metrics.footerBottom-metrics.viewBottom)<1);
   for(const name of ['搜索当前结果','全屏','行密度','列设置'])assert(metrics.toolOrder.includes(name),name);
  }
  await rows.first().waitFor();
  await bounds();
  const search=view.getByPlaceholder('请输入编码或名称');
  await search.fill('验收不存在');
  await button('查询').click();
  assert.equal(await rows.count(),0);
  await bounds();
  await button('重置').click();
  assert.equal(await rows.count(),4);
  const add=button('新建电商商品');
  await add.click();
  const modal=page.getByRole('dialog',{name:'新建电商商品',exact:true});
  await modal.waitFor();
  await page.waitForFunction(()=>!document.querySelector('.ant-modal-zoom-appear-active'));
  assert.equal(await modal.locator('.ant-modal-body').evaluate(el=>getComputedStyle(el).padding),'20px');
  assert.equal(await modal.locator('.ant-modal-container').evaluate(el=>getComputedStyle(el).padding),'0px');
  assert.equal(await page.locator('.tc-form-dialog .ant-modal-mask').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0.5)');
  await page.waitForFunction(()=>{
   const footer=document.querySelector('.tc-form-dialog .ant-modal-footer');
   const [first,second]=footer.querySelectorAll('button');
   return Math.abs(second.getBoundingClientRect().left-first.getBoundingClientRect().right-8)<1;
  },undefined,{timeout:6500});
  await page.locator('.tc-form-dialog .ant-modal-wrap').click({position:{x:3,y:3}});
  assert(await modal.isVisible());
  await button('保存',modal).click();
  await modal.getByText('请输入商品名称',{exact:true}).waitFor();
  await modal.getByRole('textbox',{name:'商品名称',exact:true}).fill('未保存验收');
  await button('取消',modal).click();
  const confirm=page.getByRole('dialog',{name:'操作确认',exact:true});
  await button('取消',confirm).click();
  assert.equal(await modal.getByRole('textbox',{name:'商品名称',exact:true}).inputValue(),'未保存验收');
  await button('取消',modal).click();
  await button('不保存',confirm).click();
  await modal.waitFor({state:'hidden'});
  assert.equal(await rows.count(),4);
  await add.and(page.locator(':focus')).waitFor();
  const detailTrigger=button('查看').first();
  await detailTrigger.click();
  const drawer=page.locator('.ant-drawer:visible');
  await drawer.getByText('SP-10001',{exact:true}).waitFor();
  const details=await drawer.evaluate(el=>{
   const header=el.querySelector('.ant-drawer-header');
   const body=el.querySelector('.ant-drawer-body');
   const title=header.querySelector('.ant-drawer-title').getBoundingClientRect();
   const close=header.querySelector('.ant-drawer-close').getBoundingClientRect();
   return {header:header.getBoundingClientRect().height,padding:getComputedStyle(body).padding,
    gap:body.getBoundingClientRect().top-header.getBoundingClientRect().bottom,closeRight:close.left>title.left,
    footer:!!el.querySelector('.ant-drawer-footer'),height:el.querySelector('.ant-drawer-content-wrapper').getBoundingClientRect().height,viewport:innerHeight};
  });
  assert.deepEqual(details,{header:48,padding:'20px',gap:12,closeRight:true,footer:false,height:960,viewport:960});
  assert.equal(await drawer.getByText('移除',{exact:true}).count(),0);
  await drawer.locator('.ant-drawer-close').click();
  await page.locator('.ant-drawer-content-wrapper').waitFor({state:'hidden'});
  await detailTrigger.and(page.locator(':focus')).waitFor();
  await page.locator('.frame-global-menu').getByText('商品类目',{exact:true}).click();
  await view.locator('[data-tc-content-tree]').getByRole('textbox',{name:'搜索类目编码或名称'}).fill('10011');
  await view.locator('[data-tc-content-tree]').getByText('蔬菜水果',{exact:true}).click();
  await view.locator('.catalog-info').getByText('10011',{exact:true}).waitFor();
  await page.setViewportSize({width:540,height:620});
  await button('编辑',view.locator('.catalog-info')).click();
  const small=page.getByRole('dialog',{name:'编辑类目',exact:true});
  await small.waitFor();
  await page.waitForFunction(()=>!document.querySelector('.ant-modal-zoom-appear-active'));
  const rect=await small.boundingBox();
  assert(rect.x>=7&&rect.x+rect.width<=533,JSON.stringify(rect));
  assert(rect.y>=19&&rect.y+rect.height<=601,JSON.stringify(rect));
  await page.keyboard.press('Escape');
  await small.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('PASS desktop/540px, content/table/pagination, category tree, modal body/mask/footer/dirty and read-only drawer sizing/close');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
