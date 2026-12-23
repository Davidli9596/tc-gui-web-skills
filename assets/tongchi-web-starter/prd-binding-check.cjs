const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  page.setDefaultTimeout(7000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(resolve(__dirname,'approval.html')).href);
  const view=page.locator('.frame-view:visible');
  await page.locator('.frame-global').getByText('流程管理',{exact:true}).click();
  await view.getByRole('button',{name:'新增',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'新增流程',exact:true});
  await dialog.getByRole('radio',{name:/选用流程模板/}).check();
  await dialog.getByRole('combobox',{name:'选择流程模板'}).click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option-content').getByText('标准采购审批模板',{exact:true}).click();
  await dialog.getByRole('button',{name:'确定',exact:true}).click();
  await view.getByRole('textbox',{name:'流程名称',exact:true}).fill('重复绑定验收');
  await view.getByRole('button',{name:'保存并启用',exact:true}).click();
  await page.getByText('该系统菜单已绑定已启用流程',{exact:true}).waitFor();
  assert.equal(await view.getByRole('tab',{name:'表单设计',exact:true}).getAttribute('aria-selected'),'true');
  await view.getByRole('tab',{name:'基础信息'}).click();
  assert.equal(await view.getByRole('textbox',{name:'流程名称',exact:true}).inputValue(),'重复绑定验收');
  assert.deepEqual(errors,[]);
  console.log('PASS 系统单据重复绑定阻止启用、定位表单设计并保留已填写配置');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
