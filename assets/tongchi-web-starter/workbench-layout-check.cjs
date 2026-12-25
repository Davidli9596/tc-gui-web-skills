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
  assert.deepEqual(await page.locator('.frame-workbench-list:visible').evaluateAll(lists=>lists.map(list=>list.querySelectorAll('article').length)),[5,5]);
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
     assert.equal(await list.locator('article').count(),Math.min(count,5));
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
  // Verify the displayed content, not just the route and record count.
  async function summaryRows(list){
   return list.locator('article').evaluateAll(rows=>rows.map(row=>({
    id:row.dataset.recordId,title:row.querySelector('strong').textContent,
    tags:[...row.querySelectorAll('.ant-tag')].map(tag=>tag.textContent),
    metadata:row.querySelector('small').textContent
   })));
  }
  for(const side of [0,1]){
   await openWorkbench();
   const labels=await lists.nth(side).locator('.frame-workbench-categories button').allTextContents();
   for(const item of labels){
    await openWorkbench();
    const list=lists.nth(side);
    const [,category,totalText]=item.match(/^(.*?) \((\d+)\)$/);
    const total=Number(totalText);
    await list.getByRole('button',{name:item,exact:true}).click();
    const summary=await summaryRows(list);
    assert.equal(summary.length,Math.min(5,total),category);
    await list.getByRole('button',{name:/查看更多/}).click();
    if(side===0){
     const tab=page.getByRole('tab',{name:category,exact:true});
     await tab.waitFor();
     assert.equal(await tab.getAttribute('aria-selected'),'true');
     const rows=page.locator('.frame-task-content:visible .ant-table-tbody tr[data-row-key]');
     await rows.first().waitFor();
     assert.equal(await rows.count(),total,category);
     const actual=await rows.evaluateAll(rows=>rows.map(row=>{
      const cells=[...row.querySelectorAll('td')].map(cell=>cell.textContent);
      return {id:row.dataset.rowKey,title:cells[1],tags:[cells[3].split(' ')[0]],metadata:'发起人：'+cells[5]+'　发起时间：'+cells[6]};
     }));
     assert.deepEqual(actual.slice(0,5),summary,category+' task metadata');
    }else{
     const center=page.locator('.frame-message-center:visible');
     const articles=center.locator('.frame-message-scroll article');
     await articles.first().waitFor();
     assert.equal(await articles.count(),total,category);
     const tree=center.locator('.frame-message-tree');
     if(['全部','未读'].includes(category)) assert.equal(await tree.getByRole('button',{name:category,exact:true}).getAttribute('aria-pressed'),'true');
     else assert.equal(await tree.locator('.ant-tree-node-selected').textContent(),category);
     assert.deepEqual((await summaryRows(center)).slice(0,5),summary,category+' message metadata');
     if(category==='全部'){
      for(const item of summary){
       await articles.filter({hasText:item.title}).locator('.frame-notice-open').click();
       const detail=page.locator('.frame-message-detail:visible');
       await detail.waitFor();
       assert.equal(await detail.locator('h2').textContent(),item.title);
       const metadata=await detail.locator('.frame-message-meta').evaluate(node=>({
        tags:[...node.querySelectorAll('.ant-tag')].map(tag=>tag.textContent),
        text:[...node.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join('')
       }));
       assert.deepEqual(metadata,{tags:item.tags,text:item.metadata});
       await detail.getByRole('button',{name:/消息列表/}).click();
      }
      // Restore the initial unread fixture for subsequent category counts.
      await page.reload();
     }
    }
    console.log('PASS '+(side?'消息':'任务')+' '+category+' '+summary.length+'/'+total+' 条：标识、标题、标签、人员及完整时间一致');
   }
  }
  await openWorkbench();
  const messageList=lists.last();
  await messageList.getByRole('button',{name:/^未读/}).click();
  const unreadBefore=Number((await messageList.getByRole('button',{name:/^未读/}).textContent()).match(/\((\d+)\)/)[1]);
  await messageList.getByRole('button',{name:/查看更多/}).click();
  const unreadRows=page.locator('.frame-message-center:visible .frame-message-scroll article');
  await unreadRows.first().locator('.frame-notice-open').click();
  await page.locator('.frame-message-detail:visible').getByRole('button',{name:/消息列表/}).click();
  assert.equal(await unreadRows.count(),unreadBefore-1);
  await openWorkbench();
  assert.equal(await messageList.getByRole('button',{name:/^未读/}).textContent(),'未读 ('+(unreadBefore-1)+')');
  await messageList.getByRole('button',{name:/^未读/}).click();
  await messageList.getByRole('button',{name:/查看更多/}).click();
  await page.locator('.frame-message-center:visible').getByRole('button',{name:'全部标记已读'}).click();
  assert.equal(await unreadRows.count(),0);
  await openWorkbench();
  assert.equal(await messageList.getByRole('button',{name:/^未读/}).textContent(),'未读 (0)');
  assert.equal(await messageList.locator('article').count(),0);
  await page.getByRole('button',{name:'消息',exact:true}).hover();
  const preview=page.locator('.frame-header-preview:visible');
  await preview.waitFor();
  const unread=preview.getByRole('button',{name:/^未读/});
  assert.equal((await unread.textContent()).trim(),'未读0');
  await unread.click();
  assert.equal(await preview.locator('article').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS 工作台常规与多分类长文本、4种视口、各分类切换、查看更多数据一致性及已读同步');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
