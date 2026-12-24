const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {buildSync}=require('esbuild');
const target=process.argv[2]||pathToFileURL(resolve(__dirname,'approval.html')).href;
const types=['单行文字','多行文字','数字','链接','日期','起止时间','单项选择','下拉选择','多项选择','附件上传'];
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});page.setDefaultTimeout(9000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(target);
  const compiled=buildSync({entryPoints:[resolve(__dirname,'form-field-validation.js')],bundle:true,format:'iife',globalName:'FieldRules',write:false}).outputFiles[0].text;
  await page.addScriptTag({content:compiled});
  const compressed=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');canvas.width=2000;canvas.height=2000;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#3878ff';ctx.fillRect(0,0,2000,2000);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    const original=new File([blob],'test.png',{type:'image/png'});
    const next=await FieldRules.compressFieldImage(original,{compressImages:true});const bitmap=await createImageBitmap(next);
    const result={before:original.size,after:next.size,width:bitmap.width,name:next.name,type:next.type,off:(await FieldRules.compressFieldImage(original,{}))===original};bitmap.close();return result;
  });
  assert(compressed.after<compressed.before&&compressed.width===1600&&compressed.name==='test.png'&&compressed.type==='image/png'&&compressed.off);console.log('PASS 浏览器图片压缩 '+JSON.stringify(compressed));
  const view=page.locator('.frame-view:visible'),properties=view.locator('.tc-designer-properties');
  const btn=(name,scope=view)=>scope.getByRole('button',{name,exact:true});
  const checkbox=name=>properties.getByRole('checkbox',{name,exact:true});
  const spin=(label,value)=>properties.getByRole('spinbutton',{name:label,exact:true}).fill(String(value));
  const modal=page.getByRole('dialog',{name:'试填预览'});
  const verify=async(error)=>{await btn('验证填写',modal).click(); await modal.getByText(error||'试填校验通过',{exact:true}).waitFor();if(error)assert.equal(await modal.getByText('试填校验通过',{exact:true}).count(),0);};
  const close=async()=>{await btn('关闭',modal.locator('.ant-modal-footer')).click();await modal.waitFor({state:'hidden'});};
  const select=async(label,value,scope=properties)=>{await scope.getByRole('combobox',{name:label,exact:true}).click();await page.locator('.ant-select-dropdown:visible').getByText(value,{exact:true}).last().click();};
  await btn('新增').click();await view.getByRole('tab',{name:'表单设计',exact:true}).click();await view.getByRole('radio',{name:'手动设计表单'}).click();
  for(const type of types){
   await btn(type,view.locator('.tc-designer-palette')).click();
   await properties.getByRole('textbox',{name:'字段标题'}).fill('验证'+type);
   await properties.getByRole('textbox',{name:'字段说明'}).fill('字段说明 '+type);
   await properties.getByRole('textbox',{name:'占位提示'}).fill('提示 '+type);
   await checkbox('必填').check();await checkbox('在表单中隐藏').check();assert.equal(await view.locator('.tc-designer-field-description').innerText(),'字段说明 '+type);assert.equal(await view.locator('.tc-designer-preview').count(),0);await checkbox('在表单中隐藏').uncheck();
   if(type==='单行文字'||type==='多行文字'){
     if(type==='单行文字')await checkbox('不允许重复值').check();
     await checkbox('限制字数').check();await spin('最小值',2);await spin('最大值',3);
   }
   if(type==='数字'){
     await checkbox('限制数值范围').check();await spin('最小值',-2);await spin('最大值',2);await spin('最多小数位',2);await spin('最少小数位',1);await checkbox('显示千位分隔符').check();await checkbox('显示金额').check();await select('数字样式','金额');
   }
   if(type==='链接')await checkbox('不允许重复值').check();
   if(type==='日期'||type==='起止时间')await select('日期格式','年-月-日');
   if(['单项选择','下拉选择','多项选择'].includes(type)){
     assert.equal(await properties.locator('.tc-designer-option').count(),3);await btn('添加新选项',properties).click();assert.equal(await properties.locator('.tc-designer-option').count(),4);await properties.getByRole('button',{name:'删除选项 4'}).click();await checkbox('彩色选项').check();await properties.getByLabel('选项颜色 1').fill('#ff0000');await checkbox('添加其他').check();
     if(type!=='下拉选择')await properties.getByRole('radio',{name:'竖向排布'}).check();
     if(type==='多项选择'){await checkbox('限制选项').check();await spin('最小值',2);await spin('最大值',2);await properties.getByRole('radio',{name:'下拉',exact:true}).check();await properties.getByRole('radio',{name:'平铺',exact:true}).check();}
   }
   if(type==='附件上传'){await properties.getByText('上传文件最大体积（MB）',{exact:true}).locator('..').getByRole('spinbutton').fill('1');await checkbox('自动压缩图片').check();await checkbox('限制文件个数').check();await spin('最多文件数',2);await checkbox('限制文件类型').check();await properties.getByRole('textbox',{name:'文件类型'}).fill('.pdf,.png');}
   await btn('试填预览').click();await modal.waitFor();await verify('请填写此字段');
   const label='验证'+type;
   if(type==='单行文字'||type==='多行文字'||type==='链接'){
     const input=modal.getByRole('textbox',{name:label});
     for(const [value,error] of type==='链接'?[['bad','请输入有效链接'],['https://example.com',null]]:[['a','字数超出允许范围'],['中😀',null],['abc',null],['abcd','字数超出允许范围']]){await input.fill(value);await verify(error);}
   }
   if(type==='数字'){
     const input=modal.getByRole('spinbutton',{name:label});
     for(const [value,error] of [['-2',null],['-2.01','数值超出允许范围'],['2',null],['2.01','数值超出允许范围'],['1.234','最多允许2位小数'],['1.23',null]]){await input.fill(value);await verify(error);}
     await input.fill('1');await input.blur();assert.match(await input.inputValue(),/¥\s*1\.0/);
   }
   if(type==='日期'||type==='起止时间'){
     const inputs=modal.locator('.ant-picker input');await inputs.first().fill('2028-02-29');await inputs.first().press('Enter');
     if(type==='起止时间'){await inputs.last().fill('2028-03-01');await inputs.last().press('Enter');}
     await verify(null);
   }
   if(type==='单项选择'){await modal.getByRole('radio',{name:'选项一'}).check();await verify(null);await modal.getByRole('radio',{name:'其他'}).check();await modal.getByRole('textbox',{name:label+'其他内容'}).fill('其他答案');await verify(null);}
   if(type==='下拉选择'){await select(label,'选项一',modal);await verify(null);await select(label,'其他',modal);await modal.getByRole('textbox',{name:label+'其他内容'}).fill('其他答案');await verify(null);}
   if(type==='多项选择'){await modal.getByRole('checkbox',{name:'选项一'}).check();await verify('所选数量超出允许范围');await modal.getByRole('checkbox',{name:'选项二'}).check();await verify(null);await modal.getByRole('checkbox',{name:'选项三'}).check();await verify('所选数量超出允许范围');}
   if(type==='附件上传'){
     const input=modal.locator('input[type=file]');const upload=async(name,size)=>{await input.setInputFiles({name,mimeType:'application/pdf',buffer:Buffer.alloc(size)});await modal.getByText(name,{exact:true}).waitFor();};
     await upload('too-big.pdf',1024*1024+1);await verify('附件体积超过上限');await modal.getByRole('button',{name:/删除|Remove/}).first().click();
     await upload('wrong.exe',10);await verify('附件类型不在允许范围内');await modal.getByRole('button',{name:/删除|Remove/}).first().click();
     await upload('limit.pdf',1024*1024);await verify(null);await upload('second.pdf',10);await verify(null);await upload('third.pdf',10);await verify('附件数量超过上限');
   }
   await close();
   if(type==='数字'){
     await spin('最多小数位',20);await btn('试填预览').click();await modal.waitFor();const exact=modal.getByRole('spinbutton',{name:'验证数字'});await exact.fill('0.12345678901234567890');await verify(null);assert.match(await exact.inputValue(),/0\.1234567890123456789/);await exact.fill('0.123456789012345678901');await verify('最多允许20位小数');await close();await spin('最多小数位',2);
   }
   // The real default-value editor must feed the actual trial form.
   if(['单行文字','多行文字','链接'].includes(type))await properties.getByRole('textbox',{name:'默认内容'}).fill(type==='链接'?'https://example.com':'abc');
   if(type==='数字')await properties.getByRole('spinbutton',{name:'默认内容'}).fill('1.23');
   if(type==='日期'||type==='起止时间'){
     const dates=properties.locator('.ant-picker input');await dates.first().fill('2028-02-29');await dates.first().press('Enter');
     if(type==='起止时间'){await dates.last().fill('2028-03-01');await dates.last().press('Enter');}
   }
   if(['单项选择','下拉选择','多项选择'].includes(type)){
     await select('默认内容','选项一');
     if(type==='多项选择') {await page.locator('.ant-select-dropdown:visible').getByText('选项二',{exact:true}).click();await properties.getByRole('combobox',{name:'默认内容'}).press('Escape');}
   }
   if(type==='附件上传'){
     await properties.locator('input[type=file]').setInputFiles({name:'default.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(10)});await properties.getByText('default.pdf',{exact:true}).waitFor();
   }
   await btn('试填预览').click();await modal.waitFor();await verify(null);await close();
   const capture=()=>properties.evaluate(el=>({inputs:[...el.querySelectorAll('input:not([type=file]),textarea')].map(input=>({label:input.getAttribute('aria-label')||input.type,value:input.type==='checkbox'||input.type==='radio'?input.checked:input.value})),choices:[...el.querySelectorAll('.ant-select-selection-item')].map(item=>item.textContent),files:[...el.querySelectorAll('.ant-upload-list-item-name')].map(item=>item.textContent)}));
   const before=await capture();const fieldId=await view.locator('[data-field-id]').getAttribute('data-field-id');
   await view.getByRole('tab',{name:'基础信息',exact:true}).click();await view.getByRole('textbox',{name:'模板名称'}).fill('逐字段属性回填');await btn('保存').click();await view.getByRole('row').filter({hasText:'逐字段属性回填'}).waitFor();await page.reload();await btn('编辑',view.getByRole('row').filter({hasText:'逐字段属性回填'})).click();await view.getByRole('tab',{name:'表单设计',exact:true}).click();await view.locator('[data-field-id="'+fieldId+'"] .tc-designer-field-title').click();assert.equal(await view.locator('[data-field-id]').getAttribute('data-field-id'),fieldId);assert.deepEqual(await capture(),before,type+' 全属性保存回填');console.log('PASS 全属性保存、刷新、重开 '+type);
   await view.getByRole('button',{name:'删除字段',exact:true}).click();assert.equal(await view.locator('[data-field-id]').count(),0);console.log('PASS 浏览器 '+type+' 属性、空必填与应用边界');
  }
  // Save one draft containing all ten types and confirm every configured title/description returns.
  for(const type of types){await btn(type,view.locator('.tc-designer-palette')).click();await properties.getByRole('textbox',{name:'字段标题'}).fill('保存'+type);await properties.getByRole('textbox',{name:'字段说明'}).fill('回填'+type);}
  await view.getByRole('tab',{name:'基础信息',exact:true}).click();await view.getByRole('textbox',{name:'模板名称'}).fill('十种字段回填验收');await btn('保存').click();
  const row=view.getByRole('row').filter({hasText:'十种字段回填验收'});await btn('编辑',row).click();await view.getByRole('tab',{name:'表单设计',exact:true}).click();
  for(const type of types){await view.locator('.tc-designer-canvas').getByRole('button',{name:'保存'+type,exact:true}).click();assert.equal(await properties.getByRole('textbox',{name:'字段说明'}).inputValue(),'回填'+type);}
  await view.locator('.tc-designer-canvas').getByRole('button',{name:'保存数字',exact:true}).click();await spin('最多小数位',2);await properties.getByRole('spinbutton',{name:'默认内容'}).fill('1.234');
  await view.getByRole('tab',{name:'基础信息',exact:true}).click();await select('流程分类','采购类',view);await select('业务模块','商品管理',view);await btn('保存并启用').click();await page.getByText('保存数字：最多允许2位小数',{exact:true}).waitFor();assert(await view.getByRole('tab',{name:'表单设计',exact:true}).getAttribute('aria-selected')==='true');
  assert.deepEqual(errors,[]);console.log('PASS 10种字段真实设计器、试填与保存回填、非法默认精度定位表单设计');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
