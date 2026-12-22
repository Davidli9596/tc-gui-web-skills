const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(resolve(__dirname,'workbench.html')).href);
  await page.locator('.frame-workbench-list:visible').first().waitFor();
  assert.deepEqual(await page.locator('.frame-workbench-list:visible').evaluateAll(lists=>lists.map(list=>list.querySelectorAll('article').length)),[3,3]);
  const lists=page.locator('.frame-workbench-list:visible');
  async function openWorkbench(){
   await page.setViewportSize({width:1440,height:960});
   await page.getByRole('button',{name:'工作台入口',exact:true}).click();
   await lists.first().waitFor();
   assert.equal(await lists.count(),2);
  }
  async function checkBounds(context){
   const problems=await lists.evaluateAll(elements=>elements.flatMap(list=>{
    const result=[];
    const category=list.querySelector('.frame-workbench-categories');
    const categoryBox=category.getBoundingClientRect();
    const moduleBox=list.getBoundingClientRect();
    const bounded=(inner,outer)=>inner.top>=outer.top-1&&inner.bottom<=outer.bottom+1&&inner.left>=outer.left-1&&inner.right<=outer.right+1;
    for(const button of category.querySelectorAll('button')){
     if(!bounded(button.getBoundingClientRect(),categoryBox))result.push('分类按钮超出分类区');
    }
    if(category.scrollWidth>category.clientWidth+1)result.push('分类区横向溢出');
    let previous=categoryBox.bottom;
    for(const row of list.querySelectorAll('article')){
     const box=row.getBoundingClientRect();
     if(box.top<previous-1)result.push('分类与首行或相邻记录重叠');
     if(!bounded(box,moduleBox))result.push('卡片超出模块');
     const title=row.querySelector('div').getBoundingClientRect();
     const meta=row.querySelector('small').getBoundingClientRect();
     if(title.bottom>meta.top+1)result.push('标题和信息重叠');
     for(const rect of [title,meta])if(!bounded(rect,box))result.push('内容超出卡片');
     for(const text of row.querySelectorAll('strong,small')){
      if(text.scrollWidth>text.clientWidth+1||text.scrollHeight>text.clientHeight+1)result.push('文字被裁切或溢出');
     }
     if(row.scrollWidth>row.clientWidth+1)result.push('内容横向溢出');
     previous=box.bottom;
    }
    const below=document.querySelector('.frame-subsystems').getBoundingClientRect();
    if(moduleBox.bottom>below.top+1)result.push('与子系统模块重叠');
    return result;
   }));
   assert.deepEqual(problems,[],context);
  }
  for(const width of [1440,1024,800,540]){
   await page.setViewportSize({width:1440,height:960});
   await page.reload();
   await openWorkbench();
   await page.setViewportSize({width,height:960});
   for(const list of await lists.all()){
    const categories=list.locator('.frame-workbench-categories button');
    for(const button of await categories.all()){
     const count=Number((await button.innerText()).match(/\((\d+)\)/)[1]);
     await button.click();
     assert.equal(await button.getAttribute('aria-pressed'),'true');
     assert.equal(await list.locator('article').count(),Math.min(count,3));
     await checkBounds(width+'px '+await button.innerText());
    }
    await categories.first().click();
   }
   // Isolated layout stress fixture: same real row and category structure, longer content and more categories.
   await lists.evaluateAll(elements=>elements.forEach(list=>{
    const category=list.querySelector('.frame-workbench-categories');
    for(const label of ['门店管理','商品相关','仓储相关','系统工具','投诉相关','意见建议']){
     const button=category.querySelector('button').cloneNode(true);
     button.textContent=label+' (99)';
     category.append(button);
    }
    for(const row of list.querySelectorAll('article')){
     row.querySelector('strong').textContent='审批任务：超长标题用于工作台布局验收'.repeat(6);
     row.querySelector('small').textContent='发起人：超长人员姓名用于布局验收'.repeat(5)+' 发起时间：2026-12-22 09:19:09';
    }
   }));
   await checkBounds(width+'px 多分类、长标题及长人员信息');
  }
  await page.setViewportSize({width:1440,height:960});
  await page.reload();
  await openWorkbench();
  await lists.first().getByRole('button',{name:/^已处理/}).click();
  await lists.first().getByRole('button',{name:/查看更多/}).click();
  await page.getByRole('tab',{name:'已处理',exact:true}).waitFor();
  assert.equal(await page.getByRole('tab',{name:'已处理',exact:true}).getAttribute('aria-selected'),'true');
  await openWorkbench();
  await lists.last().getByRole('button',{name:/^全部/}).click();
  await lists.last().getByRole('button',{name:/查看更多/}).click();
  await page.locator('.frame-message-scroll article').nth(9).waitFor();
  assert.equal(await page.locator('.frame-message-scroll article').count(),10);
  await openWorkbench();
  await lists.last().getByRole('button',{name:/^未读/}).click();
  await lists.last().getByRole('button',{name:/查看更多/}).click();
  await page.locator('.frame-message-tree').getByRole('button',{name:'未读',exact:true}).waitFor();
  assert.equal(await page.locator('.frame-message-tree').getByRole('button',{name:'未读',exact:true}).getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);
  console.log('PASS 工作台常规与多分类长文本、4种视口、各分类切换和查看更多跳转');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
