const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve('selectors.html')).href);
  const modal=page.locator('.selector-modal:visible');
  for(const [name,fields] of [
   ['品牌',['序号','品牌LOGO','品牌编码','品牌名称','供应商名称']],
   ['供应商',['序号','供应商编码','供应商名称','状态','采购商','采购员','合作方式']],
   ['用户',['序号','工号','姓名','性别','用户类别','所属公司','所属类别']],
   ['商品',['序号','成品spu编码','商品名称','成品sku编码','规格值','条码','供应商','生命周期','商品供价(元)','建议零售价(元)']],
   ['覆盖门店',['门店名称','分类','经营状态']],
   ['检查项',['检查项分类','检查项标题','检查项内容','分值','适用门店','可选不适用','不合格整改','整改期限','违约处理','违约金收取规则','违约处理金额','回收门店分类奖励','退出规模店','回收规模店奖励','不合格分类降为','连带处理区域','区域违约处理金额','回收区域分类奖励']],
  ]){
   await page.getByRole('button',{name:'打开选择'+name,exact:true}).click();
   assert.deepEqual((await modal.getByRole('columnheader').allTextContents()).filter(Boolean),fields,name);
   if(name==='检查项'){
    assert.equal(await modal.locator('.ant-table-tbody tr[data-row-key]').count(),7);
    assert.equal(await modal.locator('.selector-pagination').count(),0);
   }
   if(name==='品牌'){
    const logos=modal.locator('.selector-brand-logo');
    assert.equal(await logos.count(),7);
    assert(await logos.evaluateAll(async images=>{
     await Promise.all(images.map(image=>image.decode()));
     return images.every(image=>image.naturalWidth>0);
    }));
    await modal.locator('.ant-table-tbody tr[data-row-key] .ant-checkbox-wrapper').first().click();
    await modal.getByRole('button',{name:'清空',exact:true}).click();
    const bubble=page.locator('.ant-popconfirm:visible');
    await bubble.waitFor();
    assert.equal((await bubble.boundingBox()).width,200);
    await bubble.getByRole('button',{name:'确认',exact:true}).click();
   }
   if(name==='商品'){
    for(const width of [1440,1050,800]){
     await page.setViewportSize({width,height:1000});
     const sizes=await modal.locator('.tc-query-grid .ant-form-item-control-input-content').evaluateAll(slots=>slots.map(slot=>{
      const control=slot.firstElementChild;
      return [slot.getBoundingClientRect().width,control.getBoundingClientRect().width];
     }));
     assert.equal(sizes.length,5);
     assert(sizes.every(([slot,control])=>slot>32&&Math.abs(slot-control)<1&&Math.abs(slot-sizes[0][0])<1),JSON.stringify(sizes));
    }
    await page.setViewportSize({width:1440,height:1000});
   }
   if(name==='覆盖门店'){
    await modal.getByText('按门店标签',{exact:true}).click();
    assert.deepEqual((await modal.getByRole('columnheader').allTextContents()).filter(Boolean),['门店名称','所属区域','经营状态']);
   }
   await modal.getByRole('button',{name:'取消',exact:true}).click();
   await modal.waitFor({state:'hidden'});
  }
  for(const variant of ['','（仅三级）']){
   await page.getByRole('button',{name:'打开选择类目'+variant,exact:true}).click();
   const branch=modal.locator('.ant-tree-treenode').filter({hasText:'(01) 香烟'});
   assert.equal(await branch.locator('.ant-tree-checkbox-disabled').count(),variant?1:0);
   const leaf=modal.locator('.ant-tree-treenode').filter({hasText:'(010301) 一次性电子烟'});
   await leaf.locator('.ant-tree-checkbox').click();
   await modal.getByRole('button',{name:'确定',exact:true}).click();
   await modal.waitFor({state:'hidden'});
  }
  for(const [button,text] of [['打开选择部门','0201 建店部'],['打开选择职位','106 区域承揽商'],['打开关联权限点','eiam:gen:001'],['打开选择区域','左江山塔陈片']]){
   await page.getByRole('button',{name:button,exact:true}).click();
   await modal.getByText(text,{exact:true}).waitFor();
   await modal.getByRole('button',{name:'取消',exact:true}).click();
   await modal.waitFor({state:'hidden'});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS mapped selector fields, store modes, category constraints and selected value commit');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
