const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   const records=Array.from({length:51},(_,index)=>({
    id:'fixture-'+index,name:index===50?'验收独立记录':'验收同组 '+String(index+1).padStart(2,'0'),
    category:'采购类',module:'商品管理',source:'manual',fields:[],nodes:[],extra:{},state:'草稿',
    creator:'Admin',updater:'Admin',created:'2026-12-01 09:00:00',updated:'2026-12-01 09:00:00'
   }));
   localStorage.setItem('tc-prd-6949-alpha47:templates',JSON.stringify(records));
  });
  await page.goto(pathToFileURL(resolve(__dirname,'approval.html')).href);
  const list=page.locator('.frame-view:visible .prd-results');
  const table=list.locator('.tc-table-region');
  const pager=list.locator('.tc-list-pagination');
  const rows=table.locator('tr[data-row-key]');
  await pager.waitFor();
  const measure=()=>list.evaluate(el=>{
   const body=el.querySelector(':scope > .tc-table-region').getBoundingClientRect();
   const pagination=el.querySelector(':scope > .tc-list-pagination')?.getBoundingClientRect();
   return {bottom:el.getBoundingClientRect().bottom,bodyBottom:body.bottom,pagerTop:pagination?.top,pagerBottom:pagination?.bottom};
  });
  async function geometry(visible){
   const box=await measure();
   if(visible){
    assert(Math.abs(box.bodyBottom-box.pagerTop)<2&&Math.abs(box.pagerBottom-box.bottom)<2,JSON.stringify(box));
   }else{
    assert.equal(await pager.count(),0);
    assert(Math.abs(box.bodyBottom-box.bottom)<2,JSON.stringify(box));
   }
  }
  assert.equal(await rows.count(),50);
  assert.equal((await rows.first().boundingBox()).height,48);
  await geometry(true);
  const before=await pager.boundingBox();
  const scrolled=await table.locator('.ant-table').evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop;});
  assert(scrolled>0,'Actual vertical scrolling required');
  assert.deepEqual(await pager.boundingBox(),before);
  await pager.locator('.ant-pagination-item-2').click();
  assert.equal(await rows.count(),1);
  assert.equal(await rows.first().locator('td').first().innerText(),'1');
  await geometry(true);
  const form=page.locator('.frame-view:visible .tc-query-grid');
  for(const [keyword,count] of [['验收同组',50],['验收独立记录',1],['zz无匹配记录',0]]){
   await form.getByPlaceholder('请输入模板名称').fill(keyword);
   await form.getByRole('button',{name:'查询',exact:true}).click();
   await pager.waitFor({state:'hidden'});
   assert.equal(await rows.count(),count);
   await geometry(false);
  }
  await form.getByRole('button',{name:'重置',exact:true}).click();
  await pager.waitFor();
  await geometry(true);
  assert.equal(await rows.count(),50);
  assert.deepEqual(errors,[]);
  console.log('PASS 隔离数据51/50/1/0条、翻页、查询复位、48px行高、滚动时分页吸底及空态高度');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
