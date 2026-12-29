const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {visibleArea,overlays,watch}=require('./visible-area.cjs');
const {preview}=require('./surface-check.cjs');
const url=name=>require('node:url').pathToFileURL(require('node:path').resolve(__dirname,name+'.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:1440,height:960}});p.setDefaultTimeout(7000);
 async function exercise(locator,label,run){
  await locator.waitFor();await run();
  const parent=locator.locator('..');
  const old=await parent.evaluate(e=>e.style.clipPath);
  try{
   await parent.evaluate(e=>e.style.clipPath='inset(0 0 115px 0)');
   await assert.rejects(run,/可视区/);
  }finally{await parent.evaluate((e,value)=>e.style.clipPath=value,old)}
  await locator.evaluate(e=>{
   const r=e.getBoundingClientRect(),cover=document.createElement('div');
   cover.id='tc-negative-cover';cover.style.cssText='position:fixed;z-index:2147483647;background:white;height:44px;left:'+r.left+'px;width:'+r.width+'px;top:'+(r.top+r.height/2-22)+'px';
   document.body.append(cover);
  });
  try{
   await assert.rejects(run,/可视区/);
   await p.locator('#tc-negative-cover').evaluate(e=>e.style.pointerEvents='none');
   await assert.rejects(run,/可视区/);
  }finally{await p.locator('#tc-negative-cover').evaluate(e=>e.remove())}
  await run();console.log('PASS',label,'正常、父级裁切、遮挡、恢复');
 }
 await p.goto(url('workbench'));
 for(const name of ['待办','消息']){
  await p.locator('.frame-top button[aria-label="'+name+'"]').hover();
  const panel=p.locator('.frame-header-preview:visible');
  await exercise(panel.locator('.frame-preview-items'),name,()=>preview(panel));
  await p.mouse.move(1,1);await panel.waitFor({state:'hidden'});
 }
 await p.goto(url('crm-demo'));
 const table=p.locator('.inspection-table:visible').first();
 await exercise(table,'表格',()=>visibleArea(table,'表格'));
 for(const [trigger,body] of [['[data-tc-detail-trigger]','.ant-drawer-body'],['[data-tc-action=create]','.ant-modal-body']]){
  await p.locator(trigger).first().click();
  const loc=p.locator(body+':visible').last();
  await exercise(loc,body,()=>overlays(p));
  await p.keyboard.press('Escape');await loc.waitFor({state:'hidden'});
 }
 const finish=await watch(p);
 await p.locator('[data-tc-action=create]').first().click();
 await p.locator('.ant-modal-body').waitFor();
 await p.locator('.ant-modal-body').evaluate(e=>e.style.clipPath='inset(0 0 115px 0)');
 await p.locator('.ant-modal-close').click();
 assert.throws(finish,/可视区/);
 console.log('PASS 自动浮层验收阻断');
 await p.setContent('<div id="box" style="height:240px;overflow:auto"><div style="height:1200px"></div></div>');
 const box=p.locator('#box');
 await box.evaluate(e=>{e.scrollTop=60;e.onscroll=()=>e.style.clipPath=e.scrollTop>300?'inset(0 0 115px 0)':'none'});
 await assert.rejects(visibleArea(box,'滚动后裁切'),/可视区.*滚动 0.5/);
 assert.equal(await box.evaluate(e=>e.scrollTop),60);
 console.log('PASS 仅滚动后裁切及原位置恢复');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
