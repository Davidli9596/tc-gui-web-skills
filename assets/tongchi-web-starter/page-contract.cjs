const assert=require('node:assert/strict');
module.exports=async function(page,v,spec){
 const norm=s=>s.replace(/\s/g,'');
 const read=q=>v.locator(q).evaluateAll(nodes=>nodes.map(n=>n.innerText.trim()).filter(Boolean));
 const eq=(list,expected)=>assert.deepEqual(list.map(norm),expected.map(norm),spec.route+' '+JSON.stringify(list));
 eq(await read('thead th:visible'),spec.headers);
 eq(await read('.tc-list-actions button:visible'),spec.actions);
 eq(await read('.plan-query label:visible'),spec.queries);
 const start=page.viewportSize();
 if(spec.queries.length){
  for(const width of [1100,1920,2400]){
   await page.setViewportSize({width,height:start.height});
   const {w,rects}=await v.locator('.plan-query:visible').evaluate(e=>({w:e.clientWidth,rects:Array.from(e.querySelectorAll('.ant-form-item:not(.ant-form-item-hidden)')).filter(x=>x.offsetWidth).map(x=>x.getBoundingClientRect().toJSON())}));
   const n=Math.max(1,Math.min(5,Math.floor((w-12)/362)));
   assert.equal(rects.length,spec.queries.length);
   rects.forEach((r,i)=>{
    assert(r.width>=349.9&&Math.abs(r.width-(w-24-12*(n-1))/n)<1,'查询项宽度 '+r.width+' / '+w);
    assert(Math.abs(r.left-rects[i%n].left)<1);
    if(i%n)assert(Math.abs(r.left-rects[i-1].right-12)<1&&Math.abs(r.top-rects[i-1].top)<1);
    if(i>=n)assert(r.top>rects[i-n].top);
   });
  }
  await page.setViewportSize(start);
 }
 const rows=await v.locator('tbody tr[data-row-key]:visible').evaluateAll(nodes=>nodes.map(tr=>[...tr.cells].map(cell=>{
  const actions=[...cell.querySelectorAll('a,button')].filter(x=>x.offsetWidth&&x.innerText.trim());
  const bounds=actions.map(a=>{const range=document.createRange();range.selectNodeContents(a);return range.getBoundingClientRect()});
  return {value:cell.innerText.trim(),ignored:!!cell.querySelector('input,svg,img,button,[role=checkbox]'),links:actions.map(a=>a.innerText.trim()),gaps:bounds.slice(1).map((a,i)=>a.left-bounds[i].right),action:cell.classList.contains('tc-table-actions')||tr.closest('table').querySelectorAll('thead th')[cell.cellIndex]?.innerText.trim()==='操作'};
 })));
 for(const row of rows)for(const c of row){
  if(!c.action){assert(c.value||c.ignored,spec.route+' 空值未显示 -');continue}
  for(const link of c.links)assert(spec.rowActions.map(norm).includes(norm(link)),spec.route+' 额外操作 '+link);
  for(const gap of c.gaps)assert(Math.abs(gap-12)<.6,spec.route+' 操作间距 '+gap);
 }
 if(spec.layout==='system-tree'){
  const left=await v.locator('aside').boundingBox(),right=await v.locator('section.plan-result').boundingBox();
  assert(left.x+left.width<=right.x);
  await v.getByPlaceholder('请输入系统名称').waitFor();
  await v.getByPlaceholder('请输入菜单编码或名称').waitFor();
  assert(await v.locator('.ant-table-row-level-1').count());
  for(const [kind,actions] of [['目录',['编辑','删除']],['菜单',['关联权限','编辑','删除']],['权限集',['关联权限']]]){
   const row=rows.find(r=>r.some(c=>c.value===kind));assert(row,kind);eq(row.find(c=>c.action).links,actions);
  }
 }
 console.log('PASS 页面',spec.route,rows.length);
}
