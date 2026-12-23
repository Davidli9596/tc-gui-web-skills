const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const sizes=[{width:1500,height:960},{width:800,height:420}];
 const entry=pathToFileURL(resolve(__dirname,'approval.html')).href;
 try{
  for(const module of ['流程模板','流程管理']){
   for(const action of ['新增','编辑']){
    const page=await browser.newPage({viewport:sizes[0],reducedMotion:'reduce'});
    page.setDefaultTimeout(6500);
    const errors=[];
    page.on('pageerror',error=>errors.push(error));
    try{
     await page.goto(entry);
     const view=page.locator('.frame-view:visible');
     if(module==='流程管理')await page.locator('.frame-global').getByText(module,{exact:true}).click();
     if(action==='新增'){
      await view.getByRole('button',{name:'新增',exact:true}).click();
      if(module==='流程管理')await page.getByRole('dialog',{name:'新增流程',exact:true}).getByRole('button',{name:'确定',exact:true}).click();
     }else{
      const name=module==='流程模板'?'财务集成审批模板':'销售出库审批流';
      const row=view.getByRole('row').filter({has:page.getByRole('cell',{name,exact:true})});
      await row.getByRole('button',{name:'编辑',exact:true}).click();
     }
     const editor=view.locator('.tc-tab-editor');
     await editor.getByRole('heading',{name:module+'-'+action,exact:true}).waitFor();
     const footer=editor.locator(':scope > footer');
     assert.deepEqual(await footer.getByRole('button').allTextContents(),['取消','保存','保存并启用']);
     for(const size of sizes){
      const context=module+'-'+action+' '+size.width+'×'+size.height;
      await page.setViewportSize(size);
      await editor.getByRole('tab',{name:'基础信息',exact:true}).click();
      await editor.locator('.prd-entry-form:visible').waitFor();
      const metrics=await editor.evaluate(el=>{
       const body=el.querySelector('.tc-tab-editor-body');
       const form=body.querySelector('.prd-entry-form');
       const footer=el.querySelector('footer');
       const content=el.closest('.frame-content').getBoundingClientRect();
       const f=form.getBoundingClientRect(),b=body.getBoundingClientRect(),foot=footer.getBoundingClientRect();
       const buttons=[...footer.querySelectorAll('button')].map(button=>button.getBoundingClientRect());
       const rows=[...form.querySelectorAll('.ant-form-item-row')].map(row=>{
        const label=row.querySelector('.ant-form-item-label'),control=row.querySelector('.ant-form-item-control');
        const l=label.getBoundingClientRect(),c=control.getBoundingClientRect();
        return {left:l.right<=c.left+1,level:Math.abs(l.top-c.top)<1,align:getComputedStyle(label).textAlign==='end'&&getComputedStyle(label).direction==='ltr'?'right':getComputedStyle(label).textAlign};
       });
       return {center:(f.left+f.right-b.left-b.right)/2,
        bounds:[foot.left-content.left,foot.right-content.right,foot.bottom-content.bottom],
        centerButtons:(buttons[0].left+buttons.at(-1).right-foot.left-foot.right)/2,
        gaps:buttons.slice(1).map((button,i)=>button.left-buttons[i].right),
        padding:getComputedStyle(footer).paddingBlock,rows};
      });
      assert(Math.abs(metrics.center)<1,context+' form centering');
      assert(metrics.bounds.every(edge=>Math.abs(edge)<1),context+' footer edges');
      assert(Math.abs(metrics.centerButtons)<1,context+' footer button centering');
      assert(metrics.gaps.every(gap=>Math.abs(gap-8)<1),context+' footer button gap');
      assert.equal(metrics.padding,'8px',context);
      assert.deepEqual(metrics.rows,Array.from({length:3},()=>({left:true,level:true,align:'right'})),context);
      const before=await footer.boundingBox();
      await editor.getByRole('tab',{name:'添加流程',exact:true}).click();
      const scrollTop=await editor.locator('.tc-tab-editor-body').evaluate(body=>{
       body.scrollTop=body.scrollHeight;
       return body.scrollTop;
      });
      if(size.height===420)assert(scrollTop>0,context+' body scroll');
      assert.deepEqual(await footer.boundingBox(),before,context+' anchored footer');
      console.log('PASS '+context);
     }
     await footer.getByRole('button',{name:'取消',exact:true}).click();
     await view.getByRole('button',{name:'新增',exact:true}).waitFor();
     assert.deepEqual(errors,[]);
    }finally{await page.close();}
   }
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
