const { chromium }=require('playwright-core');
const assert=require('node:assert/strict');
const { pathToFileURL }=require('node:url');
const { resolve }=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:920}});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve('approval-template-demo.html')).href);
  const editor=page.locator('.tc-tab-editor');
  await editor.waitFor();
  assert.equal(await page.locator('.system-tabs').evaluate(e=>getComputedStyle(e).paddingBottom),'0px');
  const centered=await editor.locator('form').evaluate(e=>Math.abs((e.getBoundingClientRect().left+e.getBoundingClientRect().right)-(e.closest('.tc-tab-editor').getBoundingClientRect().left+e.closest('.tc-tab-editor').getBoundingClientRect().right)));
  assert(centered<2);
  const bounds=await editor.boundingBox(), footer=await editor.locator('footer').boundingBox();
  assert.equal(bounds.width,footer.width);
  assert.equal(bounds.y+bounds.height,footer.y+footer.height);
  assert.equal(await editor.locator('header button').count(),0);
  await page.getByRole('tab',{name:'表单设计'}).click();
  assert.equal(await editor.locator('.tc-editor-reference').evaluate(e=>e.getBoundingClientRect().width),await editor.getByRole('tabpanel').evaluate(e=>e.getBoundingClientRect().width));
  await page.getByText('手动设计表单',{exact:true}).click();
  const empty=editor.locator('.ant-empty:visible');
  assert.equal(await empty.count(),2);
  assert(await empty.first().locator('img').evaluate(e=>e.complete&&e.naturalWidth>0));
  await page.getByRole('button',{name:'数字',exact:true}).click();
  await page.getByRole('textbox',{name:'字段标题'}).fill('申请数量');
  await page.getByRole('button',{name:'申请数量',exact:true}).waitFor();
  await page.setViewportSize({width:600,height:740});
  assert.equal(await editor.locator('.tc-designer').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);
  assert.deepEqual(errors,[]);
  console.log('PASS approval template layout and designer interactions');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
