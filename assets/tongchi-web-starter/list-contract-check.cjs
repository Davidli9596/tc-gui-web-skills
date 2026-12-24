const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {checkList}=require('./list-contract.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const page=await browser.newPage({viewport:{width:830,height:960}});
 page.setDefaultTimeout(5000);
 const entry=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('crm-demo.html')).href;
 const view=page.locator('.frame-view:not([hidden])').first();
 async function run(css){
  await page.goto(entry);
  await view.locator('tr[data-row-key]').first().waitFor();
  if(css)await page.addStyleTag({content:css});
  await checkList(page,view,{requireScroll:true});
 }
 await run();
 for(const [css,error] of [
 ['.tc-list-actions svg{display:none!important}',/工具栏图标/],
 ['.shipment-import-drawer{display:none!important}',/导入必须/],
 ['.ant-table-header th.ant-table-cell-fix-start{position:static!important}',/固定列|表头错位/],
 ['.ant-table-body td.ant-table-cell-fix-start{z-index:0!important}',/固定列层级/],
 ['.ant-table-header{transform:translateX(6px)}',/表头错位/],
 ['body .ant-table-wrapper td.tc-table-actions .ant-space-horizontal{column-gap:0!important}',/操作间距/]
 ]){await assert.rejects(run(css),error);console.log('BLOCKED',error.source)}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
