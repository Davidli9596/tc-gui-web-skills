const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),gate=require('./surface-check.cjs');
const url=name=>require('node:url').pathToFileURL(require('node:path').resolve(__dirname,name+'.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:1440,height:1080}});p.setDefaultTimeout(4000);
 const view=p.locator('.frame-view:visible');
 async function block(css,pattern,fn=()=>gate.content(p,view)){
  const style=await p.addStyleTag({content:css});
  try{await assert.rejects(fn,pattern);console.log('BLOCKED',pattern.source)}
  finally{await style.evaluate(x=>x.remove())}
 }
 await p.goto(url('workbench'));await p.locator('.frame-workbench-list').first().waitFor();
 await gate.header(p);await gate.workbench(p);
 await p.goto(url('workbench'));await p.locator('.frame-workbench-list').first().waitFor();
 for(const name of ['待办','消息']){
  await p.locator('.frame-top button[aria-label="'+name+'"]').hover();
  const panel=p.locator('.frame-header-preview:visible');await panel.waitFor();
  await block('.frame-preview-items{max-height:200px!important}',/预览内容未充满/,()=>gate.preview(panel));
  await p.mouse.move(1,1);await panel.waitFor({state:'hidden'});
 }
 await block('.frame-workbench-list article:nth-of-type(n+4){display:none!important}',/摘要数量/);
 await p.getByRole('button',{name:/查看更多/}).first().click();
 await p.locator('.frame-task-table:visible').waitFor();
 await gate.content(p,view);
 await block('.frame-task-table{flex:none!important;height:180px!important}',/表体未充满/);
 await block('.frame-task-results{flex:none!important;height:300px!important}',/结果未充满/);
 await p.goto(url('eiam')+'?route=users');await p.locator('.plan-result tbody tr[data-row-key]').first().waitFor();
 const check=()=>gate.content(p,view,{headers:['工号']});
 await check();
 await block('.frame-content{padding:24px!important}',/工作区四边/,check);
 await block('.plan-result .ant-pagination{transform:translateY(-24px)}',/分页未吸底/,check);
 await block('.plan-result .ant-pagination{display:none!important}',/分页显隐/,check);
 await block('.plan-result{margin-top:-8px!important}',/分区间距/,check);
 await block('.inspection-plans{padding:12px!important}',/二次左边距/,check);
 await p.goto(url('eiam')+'?route=dict');await p.locator('.plan-result tbody tr[data-row-key]').first().waitFor();
 await gate.content(p,view);
 const exp=view.locator('[data-tc-action=export]').first();await exp.waitFor();
 await block('[data-tc-action=export] svg{display:none!important}',/导入导出图标/);
 await exp.evaluate(e=>e.classList.add('ant-btn-primary'));
 await assert.rejects(gate.content(p,view),/次按钮/);
 console.log('PASS surface negative');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
