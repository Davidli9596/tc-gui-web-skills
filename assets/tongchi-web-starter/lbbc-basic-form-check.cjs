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
  const sizes=[{width:1440,height:960},{width:540,height:620}];
  async function measure(title,expectedRows,initialName){
   const dialog=page.getByRole('dialog',{name:title,exact:true});
   const footer=dialog.locator('.ant-modal-footer');
   await dialog.waitFor();
   if(initialName){
    const value=await dialog.locator('input#name').inputValue();
    assert.equal(value,initialName,title+' edit prefill');
   }
   assert.deepEqual(await footer.getByRole('button').allTextContents(),['取消','保存']);
   for(const size of sizes){
    await page.setViewportSize(size);
    const context=title+' '+size.width+'×'+size.height;
    await footer.getByRole('button',{name:'取消',exact:true}).click({trial:true});
    await page.waitForFunction(()=>{
     const footer=document.querySelector('.tc-form-dialog .ant-modal-footer');
     if(!footer)return false;
     const [left,right]=footer.querySelectorAll('button');
     return Math.abs(right.getBoundingClientRect().left-left.getBoundingClientRect().right-8)<0.05&&Math.abs(footer.getBoundingClientRect().width-footer.offsetWidth)<0.5;
    });
    const layout=await dialog.evaluate(el=>{
     const form=el.querySelector('.lbbc-basic-form'),body=el.querySelector('.ant-modal-body');
     const footer=el.querySelector('.ant-modal-footer'),container=el.querySelector('.ant-modal-container');
     const f=form.getBoundingClientRect(),b=body.getBoundingClientRect(),foot=footer.getBoundingClientRect(),outer=container.getBoundingClientRect();
     const buttons=[...footer.querySelectorAll('button')].map(button=>button.getBoundingClientRect());
     const rows=[...form.querySelectorAll('.ant-form-item-row')].map(row=>{
      const label=row.querySelector('.ant-form-item-label'),control=row.querySelector('.ant-form-item-control');
      const l=label.getBoundingClientRect(),c=control.getBoundingClientRect();
      const style=getComputedStyle(label);
      return l.right<=c.left+1&&Math.abs(l.top-c.top)<1&&c.width>30&&(style.textAlign==='right'||style.textAlign==='end'&&style.direction==='ltr');
     });
     return {center:(f.left+f.right-b.left-b.right)/2,rows,
      padding:getComputedStyle(body).padding,footerBottom:foot.bottom-outer.bottom,
      groupRight:foot.right-buttons.at(-1).right,
      gap:buttons[1].left-buttons[0].right,
      canScroll:body.scrollHeight>body.clientHeight};
    });
    assert.equal(layout.rows.length,expectedRows,context);
    assert(layout.rows.every(Boolean),context+' horizontal rows');
    assert(Math.abs(layout.center)<1,context+' center');
    assert.equal(layout.padding,'20px',context);
    assert(Math.abs(layout.footerBottom)<1,context+' fixed footer');
    assert(Math.abs(layout.groupRight-20)<1,context+' right alignment '+JSON.stringify(layout));
    assert(Math.abs(layout.gap-8)<1,context+' button spacing');
    const before=await footer.boundingBox();
    const scroll=await dialog.locator('.ant-modal-body').evaluate(body=>{body.scrollTop=body.scrollHeight;return body.scrollTop;});
    if(layout.canScroll)assert(scroll>0,context+' independent scroll');
    const after=await footer.boundingBox();
    assert(Object.keys(before).every(key=>Math.abs(before[key]-after[key])<1),context+' scrolling leaves footer fixed');
    console.log('PASS '+context+' '+expectedRows+' fields');
   }
   await footer.getByRole('button',{name:'取消',exact:true}).click();
   await dialog.waitFor({state:'hidden'});
   await page.setViewportSize(sizes[0]);
  }
  await view.getByRole('button',{name:'新建电商商品',exact:true}).click();
  await measure('新建电商商品',8);
  await view.getByRole('button',{name:'编辑',exact:true}).first().click();
  await measure('编辑商品',8,'有机西红柿');
  await view.getByRole('button',{name:'查看',exact:true}).first().click();
  const drawer=page.locator('.ant-drawer-content-wrapper:visible');
  await drawer.getByText('SP-10001',{exact:true}).waitFor();
  assert.equal(await drawer.locator('.ant-drawer-footer').count(),0,'read-only drawer must lack footer');
  const dims=await drawer.evaluate(el=>{
   const header=el.querySelector('.ant-drawer-header'),body=el.querySelector('.ant-drawer-body');
   return {header:header.offsetHeight,body:getComputedStyle(body).padding,height:el.offsetHeight,viewport:innerHeight};
  });
  assert.deepEqual(dims,{header:48,body:'20px',height:960,viewport:960});
  await drawer.locator('.ant-drawer-close').click();
  await drawer.waitFor({state:'hidden'});
  await page.locator('.frame-global-menu').getByText('商品类目',{exact:true}).click();
  assert.equal(await view.getByRole('button',{name:/新增|新建/}).count(),0);
  await view.locator('.catalog-info').getByRole('button',{name:'编辑',exact:true}).click();
  await measure('编辑类目',13,'生鲜食品');
  assert.deepEqual(errors,[]);
  console.log('PASS all existing product forms and read-only drawer');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
