const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const check=require('./page-contract.cjs');
const plan=require('./eiam-preview.json');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:1440,height:960}});
  const v=p.locator('.frame-view:visible');
  for(const [route,name,mutation] of [
   ['users','单列',()=>document.querySelector('.tc-query-grid').style.setProperty('grid-template-columns','1fr','important')],
   ['users','额外字段',()=>document.querySelector('thead th').innerText='账号'],
   ['init','空白更新人',()=>document.querySelector('tbody tr[data-row-key]').cells[8].innerHTML=''],
   ['init','操作间距',()=>document.querySelector('td.tc-table-actions .ant-space').style.setProperty('column-gap','0','important')],
   ['menus','平铺',()=>document.querySelector('.tc-catalog').style.display='block']
  ]){
   await p.goto(pathToFileURL(require('path').resolve(__dirname,'eiam.html')).href+'?route='+route);
   await v.locator('tbody tr[data-row-key]').first().waitFor();
   const spec=plan.pages.find(x=>x.route===route);
   await check(p,v,spec,route==='menus'?require('./eiam-page.cjs'):null);
   await p.evaluate(mutation);
   await assert.rejects(check(p,v,spec,route==='menus'?require('./eiam-page.cjs'):null),{name:'AssertionError'});
   console.log('BLOCKED',name);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
