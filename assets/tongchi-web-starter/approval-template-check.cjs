const { chromium }=require('playwright-core');
const assert=require('node:assert/strict');
const {assertDesignerLayout}=require('./form-designer-layout.cjs');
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
  const footer=editor.locator('footer');
  assert.deepEqual(await footer.evaluate(element=>{
    const {paddingTop,paddingBottom}=getComputedStyle(element);
    return [paddingTop,paddingBottom];
  }),['8px','8px']);
  async function checkFooter() {
    const bounds=await page.locator('.frame-workspace').boundingBox();
    const bar=await footer.boundingBox();
    assert(Math.abs(bar.x-bounds.x)<1);
    assert(Math.abs(bar.width-bounds.width)<1);
    assert(Math.abs(bar.y+bar.height-bounds.y-bounds.height)<1);
  }
  await checkFooter();
  const titleStyle=await editor.locator('header').evaluate(element=>{
    const {backgroundColor,paddingLeft,paddingRight}=getComputedStyle(element);
    return [backgroundColor,paddingLeft,paddingRight];
  });
  assert.deepEqual(titleStyle,['rgba(0, 0, 0, 0)','0px','0px']);
  assert.equal(await editor.locator('header button').count(),0);
  await page.getByRole('tab',{name:'表单设计'}).click();
  assert.equal(await editor.locator('.tc-editor-reference').evaluate(e=>e.getBoundingClientRect().width),await editor.getByRole('tabpanel').evaluate(e=>e.getBoundingClientRect().width));
  const reference=editor.locator('.tc-editor-reference');
  await assertDesignerLayout(page.locator('.frame-view:visible'),'reference');
  await editor.getByRole('button',{name:'调价申请单',exact:true}).click();
  assert.equal(await editor.getByRole('button',{name:'调价申请单',exact:true}).getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>{
    const rows=[...document.querySelectorAll('.tc-editor-reference [aria-pressed=true]')];
    return rows.length===2&&rows.every(row=>getComputedStyle(row).backgroundColor==='rgb(237, 244, 255)');
  });
  const selectedStyles=await reference.locator('[aria-pressed=true]').evaluateAll(rows=>rows.map(row=>{
    const {backgroundColor,color}=getComputedStyle(row);
    return [backgroundColor,color];
  }));
  assert.deepEqual(selectedStyles,Array(2).fill(['rgb(237, 244, 255)','rgb(51, 112, 255)']));
  assert.equal(await editor.getByRole('alert').count(),0);
  const [referenceBounds,referenceFooter]=await Promise.all([reference.boundingBox(),footer.boundingBox()]);
  assert(Math.abs(referenceFooter.y-referenceBounds.y-referenceBounds.height-20)<1);
  await page.getByText('手动设计表单',{exact:true}).click();
  const empty=editor.locator('.ant-empty:visible');
  assert.equal(await empty.count(),2);
  assert.deepEqual(await empty.locator('img').evaluateAll(images=>images.map(image=>image.getBoundingClientRect().width)),[144,104]);
  await page.setViewportSize({width:1440,height:1300});
  await assertDesignerLayout(page.locator('.frame-view:visible'),'manual');
  const collapsed=editor.locator('.tc-designer');
  await collapsed.evaluate(element=>element.style.flex='0 0 auto');
  await assert.rejects(()=>assertDesignerLayout(page.locator('.frame-view:visible'),'manual'),/fill the available height/);
  await collapsed.evaluate(element=>element.style.removeProperty('flex'));
  await assertDesignerLayout(page.locator('.frame-view:visible'),'manual');
  const designer=await editor.locator('.tc-designer').boundingBox();
  const bottom=await footer.boundingBox();
  assert(Math.abs(bottom.y-designer.y-designer.height-20)<1,JSON.stringify({designer,bottom}));
  const paper=await editor.locator('.tc-designer-paper').boundingBox();
  const centerColumn=await editor.locator('.tc-designer-canvas').boundingBox();
  assert(Math.abs(centerColumn.y+centerColumn.height-paper.y-paper.height-13)<1);
  assert.deepEqual(await editor.locator('.tc-designer h3').evaluateAll(headings=>headings.map(heading=>{
    const {fontSize,fontWeight}=getComputedStyle(heading);
    return [fontSize,fontWeight];
  })),Array(3).fill(['14px','700']));
  await page.setViewportSize({width:1440,height:920});
  assert(await empty.first().locator('img').evaluate(e=>e.complete&&e.naturalWidth>0));
  await page.getByRole('button',{name:'数字',exact:true}).click();
  await page.getByRole('textbox',{name:'字段标题'}).fill('申请数量');
  await page.getByRole('textbox',{name:'字段说明'}).fill('请输入申请数量\n单位为件');
  const canvas=page.getByRole('region',{name:'表单画布'});
  await assertDesignerLayout(page.locator('.frame-view:visible'),'manual');
  await canvas.getByRole('button',{name:'申请数量',exact:true}).waitFor();
  assert.equal(await canvas.locator('.ant-input-number').count(),1);
  const description=canvas.locator('.tc-designer-field-description');
  assert.equal(await description.textContent(),'请输入申请数量\n单位为件');
  assert.equal(await description.evaluate(element=>getComputedStyle(element).color),'rgba(0, 0, 0, 0.6)');
  await page.getByRole('checkbox',{name:'必填'}).check();
  assert.equal(await canvas.locator('.tc-designer-required').count(),1);
  await page.getByRole('button',{name:'单项选择',exact:true}).dragTo(canvas,{targetPosition:{x:32,y:40}});
  assert.equal(await canvas.locator('.tc-designer-field').count(),2);
  await page.getByRole('textbox',{name:'选项 1',exact:true}).fill('高');
  await page.getByRole('textbox',{name:'选项 2',exact:true}).fill('低');
  await page.getByRole('button',{name:'添加新选项'}).click();
  await page.getByText('竖向排布',{exact:true}).click();
  assert.equal(await canvas.locator('.tc-designer-vertical').count(),1);
  await page.getByRole('button',{name:'删除选项 4'}).click();
  await page.getByRole('button',{name:'删除选项 3'}).click();
  assert.deepEqual(await canvas.locator('.ant-radio-wrapper').allTextContents(),['高','低']);
  const choice=canvas.locator('.tc-designer-field').filter({has:page.getByRole('button',{name:'单项选择',exact:true})});
  await choice.getByRole('button',{name:'复制字段'}).click();
  assert.equal(await canvas.locator('.tc-designer-field').count(),3);
  await canvas.locator('.tc-designer-field[data-selected=true]').getByRole('button',{name:'删除字段'}).click();
  assert.equal(await canvas.locator('.tc-designer-field').count(),2);
  await canvas.getByRole('button',{name:/申请数量/}).click();
  assert.equal(await page.getByRole('textbox',{name:'字段标题'}).inputValue(),'申请数量');
  const first=canvas.locator('.tc-designer-field').first();
  const second=canvas.locator('.tc-designer-field').nth(1);
  const firstId=await first.getAttribute('data-field-id');
  const secondId=await second.getAttribute('data-field-id');
  await second.locator('[title="拖动排序"]').dragTo(first,{targetPosition:{x:20,y:4}});
  assert.equal(await first.getAttribute('data-field-id'),secondId);
  assert.equal(await second.getAttribute('data-field-id'),firstId);
  for(const [type,property,absent] of [
   ['单行文字','限制字数','限制数值范围'],['多行文字','限制字数','不允许重复值'],
   ['数字','限制数值范围','限制字数'],['链接','不允许重复值','限制字数'],
   ['日期','显示格式','限制字数'],['起止时间','显示格式','显示千位分隔符'],
   ['单项选择','添加新选项','限制选项'],['下拉选择','添加新选项','竖向排布'],
   ['多项选择','限制选项','限制文件类型'],['附件上传','限制文件类型','添加新选项'],
  ]){
   await editor.locator('.tc-designer-palette').getByRole('button',{name:type,exact:true}).click();
   const properties=editor.locator('.tc-designer-properties');
   await properties.getByText(property,{exact:true}).waitFor();
   assert.equal(await properties.getByText(absent,{exact:true}).count(),0,type);
  }
  await editor.getByRole('checkbox',{name:'限制文件类型'}).check();
  await editor.getByRole('textbox',{name:'文件类型'}).fill('.pdf');
  assert.equal(await editor.getByRole('textbox',{name:'文件类型'}).inputValue(),'.pdf');
  await canvas.getByRole('button',{name:/申请数量/}).click();
  await editor.getByRole('checkbox',{name:'限制数值范围'}).check();
  await editor.getByRole('spinbutton',{name:'最大值'}).fill('10');
  await page.getByRole('button',{name:'试填预览',exact:true}).click();
  const preview=page.getByRole('dialog',{name:'试填预览'});
  await preview.getByRole('button',{name:'验证填写'}).click();
  await preview.getByText('请填写此字段',{exact:true}).waitFor();
  await preview.getByRole('spinbutton',{name:'申请数量'}).fill('30');
  await preview.getByRole('button',{name:'验证填写'}).click();
  await preview.getByText('数值超出允许范围',{exact:true}).waitFor();
  await preview.getByRole('spinbutton',{name:'申请数量'}).fill('3');
  await preview.getByRole('button',{name:'验证填写'}).click();
  await preview.getByText('试填校验通过').waitFor();
  await preview.getByRole('button',{name:'关闭',exact:true}).last().click();
  await preview.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'保存草稿',exact:true}).click();
  await page.reload();
  await first.waitFor();
  assert.equal(await first.getAttribute('data-field-id'),secondId);
  assert.equal(await canvas.locator('.tc-designer-field').count(),12);
  await editor.locator('.tc-designer-palette').getByRole('button',{name:'链接',exact:true}).click();
  await page.getByRole('button',{name:'关闭页签 流程模板-编辑'}).click();
  const confirm=page.getByRole('dialog',{name:'操作确认'});
  await confirm.getByRole('button',{name:'取消',exact:true}).click();
  assert.equal(await canvas.locator('.tc-designer-field').count(),13);
  await page.setViewportSize({width:600,height:740});
  assert.equal(await editor.locator('.tc-designer').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);
  await checkFooter();
  const scrollTop=await editor.locator('.tc-tab-editor-body').evaluate(element=>{
    element.scrollTop=element.scrollHeight;
    return element.scrollTop;
  });
  assert(scrollTop>0,'The editor body must scroll independently');
  await checkFooter();
  assert.deepEqual(errors,[]);
  console.log('PASS approval template layout and designer interactions');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
