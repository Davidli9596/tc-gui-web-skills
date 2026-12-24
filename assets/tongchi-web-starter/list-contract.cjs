const assert=require('node:assert/strict');
async function checkList(page,view,{requireScroll=false}={}){
 const group=view.locator('.plan-result .tc-list-actions').first();
 await group.waitFor({state:'attached',timeout:4000});
 const actions=group.locator('button:visible,a:visible,[role=button]:visible');
 const labels=await actions.evaluateAll(nodes=>nodes.map(n=>n.innerText.replace(/\s/g,'')));
 for(const [i,label] of labels.entries()){
  const icon=/^(新增|新建)/.test(label)?'plus':/导入/.test(label)&&!/(记录|模板|历史)/.test(label)?'download':/导出/.test(label)&&!/(记录|历史)/.test(label)?'upload':null;
  if(!icon)continue;
  const btn=actions.nth(i);
  assert(await btn.evaluate((el,name)=>{
   const svg=el.querySelector('svg[data-icon="'+name+'"]');
   if(!svg||!svg.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;
   const text=[...el.querySelectorAll('span')].find(s=>s.innerText.trim()&&!s.querySelector('svg'));
   return text&&svg.getBoundingClientRect().right<=text.getBoundingClientRect().left&&svg.getBoundingClientRect().width>0;
  },icon),'工具栏图标 '+label);
  if(icon==='download'&&await btn.isEnabled()){
   await btn.click();
   const drawer=page.locator('.shipment-import-drawer:visible .ant-drawer-body');
   await drawer.waitFor({timeout:3000}).catch(()=>assert.fail('导入必须打开共享抽屉'));
   assert.equal(await page.locator('.ant-modal:visible').count(),0,'导入禁止弹窗');
   for(const sel of ['.shipment-import-template button','.shipment-import-upload > input[type=file]','.shipment-import-filters','.shipment-import-records .ant-table'])
    assert.equal(await drawer.locator(sel).count(),1,'导入 '+sel);
   assert.equal(await drawer.evaluate(el=>getComputedStyle(el).padding),'20px','导入正文');
   if(requireScroll){
    const file=drawer.locator('.shipment-import-upload > input[type=file]');
    const [download]=await Promise.all([page.waitForEvent('download'),drawer.locator('.shipment-import-template button').click()]);
    assert.match(download.suggestedFilename(),/xlsx$/);
    await file.setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('bad')});
    await drawer.locator('.shipment-import-error').waitFor();
    await file.setInputFiles({name:'example.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:require('fs').readFileSync(await download.path())});
    await drawer.locator('.shipment-import-records tr[data-row-key]').filter({hasText:'example.xlsx'}).waitFor();
   }
   await page.locator('.shipment-import-drawer:visible .ant-drawer-close').click();
   await drawer.waitFor({state:'hidden'});
  }
 }
 const table=view.locator('.plan-result .ant-table-wrapper:visible').first();
 const original=await table.evaluate(root=>{
  const b=root.querySelector('.ant-table-body,.ant-table-content');
  if(!b||b.scrollWidth>b.clientWidth||!root.querySelector('tr[data-row-key]'))return null;
  const prior=root.style.maxWidth;
  root.style.maxWidth='min(100%, 600px)';
  return prior;
 });
 let result;
 try{
 await page.waitForTimeout(180);
 result=await table.evaluate(async(root,strict)=>{
  const box=n=>n.getBoundingClientRect();
  const rows=[...root.querySelectorAll('tbody tr[data-row-key]')];
  const headers=[...root.querySelectorAll('thead tr:last-child>th,thead tr:last-child>td')].filter(n=>!n.classList.contains('ant-table-cell-scrollbar'));
  const idx=headers.findIndex(n=>n.textContent.trim()==='操作'||n.classList.contains('tc-table-actions'));
  let gaps=0;
  if(idx>=0)for(const row of rows){
   const links=[...row.cells[idx].querySelectorAll('button,a,[role=button]')].filter(n=>n.getClientRects().length);
   const bounds=links.map(n=>{const r=document.createRange();r.selectNodeContents(n.querySelector('span:not(.ant-btn-icon)')||n);return box(r)});
   for(let i=1;i<bounds.length;i++){
    const gap=bounds[i].left-bounds[i-1].right;
    if(Math.abs(gap-12)>.75||Math.abs(bounds[i].top-bounds[i-1].top)>1)throw Error('操作间距 '+gap);
    gaps++;
   }
  }
  const body=root.querySelector('.ant-table-body,.ant-table-content'),head=root.querySelector('.ant-table-header,.ant-table-content');
  const max=body?body.scrollWidth-body.clientWidth:0;
  if(strict&&(!gaps||!max||!rows.length||!headers.some(n=>/fix-(start|left)/.test(n.className))))throw Error('缺少固定列、操作或溢出测试数据');
  if(!max||!rows.length)return {gaps,max};
  if(!head)throw Error('缺少独立表头');
  const old=body.scrollLeft,initial=headers.map(n=>box(n).left);
  const settle=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,80))));
  try{
   for(const x of [0,Math.round(max/2),max,0]){
    body.scrollLeft=x;await settle();
    if(Math.abs(head.scrollLeft-x)>1||Math.abs(body.scrollLeft-x)>1)throw Error('滚动不同步 '+x);
    headers.forEach((h,i)=>{
     const d=rows[0].cells[i];
     if(!d||Math.abs(box(h).left-box(d).left)>1||Math.abs(box(h).width-box(d).width)>1)throw Error('表头错位 '+i);
     if(![h,d].some(n=>/cell-fix(-| |$)/.test(n.className)||getComputedStyle(n).position==='sticky'))return;
     for(const n of [h,d]){
      const s=getComputedStyle(n),b=box(n);
      if(s.position!=='sticky'||Math.abs(initial[i]-b.left)>1||!(Number(s.zIndex)>0)||s.backgroundColor.startsWith('rgba('))throw Error('固定列层级 '+i);
      const y=b.top+b.height/2;
      if(y>0&&y<innerHeight&&y<box(body).bottom&&!n.contains(document.elementFromPoint(b.left+b.width/2,y)))throw Error('固定列遮挡 '+i);
     }
    });
   }
  }finally{body.scrollLeft=old;await settle()}
  return {gaps,max,positions:4};
 },requireScroll);
 }finally{
  if(original!==null){
   await table.evaluate((root,w)=>root.style.maxWidth=w,original);
   await page.waitForTimeout(180);
  }
 }
 console.log('PASS list',labels,result);
}
module.exports={checkList};
