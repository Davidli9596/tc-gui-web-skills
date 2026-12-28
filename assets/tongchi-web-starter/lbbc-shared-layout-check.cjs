const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const fs=require('node:fs/promises');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce',acceptDownloads:true});
  page.setDefaultTimeout(6500);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const entry=pathToFileURL(resolve(__dirname,'lbbc-demo.html')).href;
  await page.goto(entry);
  const view=page.locator('.frame-view:visible');
  const results=view.locator('.lbbc-goods-results');
  const rows=results.locator('tr[data-row-key]');
  const pager=results.locator('.tc-list-pagination');
  const size=()=>results.evaluate(el=>({header:el.querySelector('th').getBoundingClientRect().height,row:el.querySelector('tr[data-row-key]').getBoundingClientRect().height,image:el.querySelector('.product-thumb').getBoundingClientRect().height}));
  await rows.first().waitFor();
  assert.equal(await page.evaluate(()=>window.tcStarterVersion),require('./starter-version.json').version);
  assert.deepEqual(await size(),{header:48,row:64,image:52});
  const density=results.getByRole('button',{name:'行密度',exact:true});
  for(const [label,row,image] of [['标准',48,44],['舒适',56,48],['宽松',64,52]]){
   await density.click();
   await page.locator('.ant-dropdown:visible').getByText(label,{exact:true}).click();
   assert.deepEqual(await size(),{header:48,row,image},label);
  }
  assert.equal(await pager.count(),0);
  async function geometry(visible){
   const r=await results.evaluate(el=>{
    const table=el.querySelector('.tc-table-region').getBoundingClientRect();
    const body=el.querySelector('.ant-table').getBoundingClientRect();
    const pager=el.querySelector(':scope > .tc-list-pagination')?.getBoundingClientRect();
    const placeholder=el.querySelector('.ant-table-placeholder')?.getBoundingClientRect();
    const empty=el.querySelector('.ant-empty')?.getBoundingClientRect();
    return {bottom:el.getBoundingClientRect().bottom,bodyBottom:body.bottom,tableBottom:table.bottom,
     pagerTop:pager?.top,pagerBottom:pager?.bottom,placeholderBottom:placeholder?.bottom,
     emptyCenter:empty&&(empty.top+empty.bottom)/2,placeholderCenter:placeholder&&(placeholder.top+placeholder.bottom)/2};
   });
   assert(Math.abs(r.bodyBottom-r.tableBottom)<2,JSON.stringify(r));
   if(visible)assert(Math.abs(r.tableBottom-r.pagerTop)<2&&Math.abs(r.pagerBottom-r.bottom)<2,JSON.stringify(r));
   else {assert.equal(await pager.count(),0);assert(Math.abs(r.tableBottom-r.bottom)<2,JSON.stringify(r));}
   if(r.placeholderBottom)assert(Math.abs(r.placeholderBottom-r.tableBottom)<2&&Math.abs(r.emptyCenter-r.placeholderCenter)<3,JSON.stringify(r));
  }
  await geometry(false);
  await view.getByPlaceholder('请输入编码或名称').fill('不存在的商品');
  await view.getByRole('button',{name:'查询',exact:true}).click();
  assert.equal(await rows.count(),0);
  await geometry(false);
  await view.getByRole('button',{name:'重置',exact:true}).click();
  assert.equal(await rows.count(),4);
  console.log('PASS 默认图文64/52、密度48/44及56/48、表头48、少量及空态充满并居中');
  await page.goto(entry+'?pagination-fixture=1');
  await pager.waitFor();
  assert.equal(await rows.count(),50);
  await geometry(true);
  const before=await pager.boundingBox();
  const scroll=await results.locator('.ant-table').evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop});
  assert(scroll>0);
  const hScroll=await results.locator('.ant-table-content').evaluate(el=>{el.scrollLeft=el.scrollWidth;return el.scrollLeft});
  assert(hScroll>0);
  assert.deepEqual(await pager.boundingBox(),before);
  await pager.locator('.ant-pagination-item-2').click();
  assert.equal(await rows.count(),1);
  await geometry(true);
  const query=view.getByPlaceholder('请输入编码或名称');
  for(const [name,count] of [['验收同组',50],['验收独立记录',1],['无匹配验收',0]]){
   await query.fill(name);await view.getByRole('button',{name:'查询',exact:true}).click();
   await pager.waitFor({state:'hidden'});
   assert.equal(await rows.count(),count);await geometry(false);
  }
  await view.getByRole('button',{name:'重置',exact:true}).click();await pager.waitFor();
  await geometry(true);
  console.log('PASS 51/50/1/0条、横纵真实滚动、分页底部固定及可点击、查询复位');
  await page.goto(entry);
  // Confirm the original business actions and all configured menu entries remain accessible.
  await rows.first().waitFor();
  assert.deepEqual(await results.locator('.tc-list-actions button').allTextContents(),['新建电商商品','数据导出']);
  const tabsBefore=await page.locator('.system-tab:visible').count();
  await results.getByRole('button',{name:'新建电商商品',exact:true}).click();
  const add=page.getByRole('dialog',{name:'新建电商商品',exact:true});
  await add.waitFor();
  assert.equal(await page.locator('.ant-modal-container:visible').count(),1);
  assert.equal(await page.locator('.ant-drawer-content-wrapper:visible').count(),0);
  assert.equal(await page.locator('.system-tab:visible').count(),tabsBefore);
  await add.getByRole('button',{name:'取消',exact:true}).click();
  await add.waitFor({state:'hidden'});
  const detailAction=rows.first().getByRole('button',{name:'查看',exact:true});
  await detailAction.click();
  const drawer=page.locator('.ant-drawer:visible');
  await drawer.getByText('SP-10001',{exact:true}).waitFor();
  const dims=await drawer.evaluate(el=>{
   const hdr=el.querySelector('.ant-drawer-header'),body=el.querySelector('.ant-drawer-body');
   return {head:hdr.getBoundingClientRect().height,gap:body.getBoundingClientRect().top-hdr.getBoundingClientRect().bottom,padding:getComputedStyle(body).padding};
  });
  assert.deepEqual(dims,{head:48,gap:12,padding:'20px'});
  assert.equal(await drawer.locator('.ant-drawer-footer').count(),0);
  await drawer.locator('.ant-drawer-close').click();
  await page.locator('.ant-drawer-content-wrapper:visible').waitFor({state:'hidden'});
  assert(await detailAction.evaluate(el=>el===document.activeElement));
  await results.getByRole('button',{name:'数据导出',exact:true}).click();
  const exports=page.getByRole('dialog',{name:'导出记录',exact:true});
  await exports.waitFor(); const filename=exports.getByText(/^商品列表_\d{8}_\d{6}\.csv$/);
  await filename.waitFor();
  const displayedName=await filename.innerText();
  const downloadAction=exports.getByRole('button',{name:'下载',exact:true});
  await downloadAction.waitFor();
  const pendingDownload=page.waitForEvent('download');
  await downloadAction.click();
  const download=await pendingDownload;
  assert.equal(download.suggestedFilename(),displayedName);
  const csv=await fs.readFile(await download.path(),'utf8');
  assert(csv.includes('SP-10001')&&csv.includes('SP-10004'));
  await exports.locator('.ant-drawer-close').click();await exports.waitFor({state:'hidden'});
  console.log('PASS 商品只读详情默认共享抽屉、框架导出记录及实际CSV下载');
  for(const name of ['商品类目','商品标签','售后模板','货品池','饭卡商品池','搜索同义词','运费设置','可配送区域设置']){
   const sidebar=page.locator('.frame-global-menu');
   const item=sidebar.getByText(name,{exact:true});
   if(!await item.isVisible()){await sidebar.getByText('设置',{exact:true}).click();}
   await item.click();
   if(name==='商品类目'){await view.locator('.catalog-info').waitFor();continue;}
   const table=view.locator('.module-results .ant-table');
   await table.locator('tr[data-row-key]').first().waitFor();
   assert.equal((await table.locator('th').first().boundingBox()).height,48,name);
   assert.equal((await table.locator('tr[data-row-key]').first().boundingBox()).height,48,name);
   assert.equal(await view.locator('.tc-list-pagination').count(),0,name);
   console.log('PASS '+name+' 普通文本48px、单页无分页、旧菜单入口可达');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
