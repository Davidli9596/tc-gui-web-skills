const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1536,height:960}});
  page.setDefaultTimeout(10000);
  const visit=file=>page.goto(pathToFileURL(resolve(__dirname,file)).href);
  const drawer=page.locator('.ant-drawer:visible').last();
  const open=()=>page.locator('.frame-download').click();
  const empty=async()=>{await open();await drawer.getByText('暂无下载记录').waitFor();assert.equal(await drawer.locator('.download-record-card').count(),0)};
  await visit('lbbc-demo.html');
  await page.getByRole('button',{name:'数据导出',exact:true}).click();
  await drawer.getByRole('button',{name:'下载',exact:true}).waitFor();
  await page.reload();await open();await drawer.getByText(/^商品列表_.*\.csv$/).waitFor();
  await visit('eiam.html');await empty();
  await page.locator('.ant-drawer-close:visible').click();
  await page.locator('.frame-global-menu').getByText('数据字典',{exact:true}).click();
  await page.locator('.frame-view:visible').getByRole('button',{name:'导出',exact:true}).click();
  await drawer.getByRole('button',{name:'下载',exact:true}).waitFor();
  await page.evaluate(()=>sessionStorage.setItem('tc:eiam:role','只读人员'));
  await page.reload();await empty();
  await page.evaluate(()=>sessionStorage.removeItem('tc:eiam:role'));
  await page.reload();await open();await drawer.getByText(/^数据字典_.*\.xlsx$/).waitFor();
  assert.equal(await drawer.locator('.download-record-card').count(),1);
  console.log('PASS shared download isolation and persistence');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
