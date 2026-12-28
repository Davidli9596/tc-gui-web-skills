const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),X=require('./vendor/xlsx.full.min.js');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1536,height:950}}),errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.setDefaultTimeout(12000);
 const root=require('node:url').pathToFileURL(require('path').resolve(process.argv[2]||'index.html')).href;
 const v=p.locator('.frame-view:visible'),d=p.locator('.ant-modal:visible'),drawer=p.locator('.ant-drawer:visible').last();
 const visit=async key=>{await p.goto(root+'?route='+key);await v.waitFor()};
 const click=(s,n)=>s.getByRole('button',{name:n,exact:true}).first().click();
 const save=async()=>{await click(d,'保存');await d.waitFor({state:'hidden'})};
 const option=async (s,i,title)=>{await s.locator('.ant-select').nth(i).click();const id=await s.locator('.ant-select').nth(i).locator('[role=combobox]').getAttribute('aria-controls');await p.locator('.ant-select-dropdown:has([id="'+id+'"]) .ant-select-item-option[title="'+title+'"]:visible').first().click()};
 try{
 p.setDefaultTimeout(45000);
 await visit('rules');
 for(const n of [60000,60001]){
 await p.evaluate(n=>localStorage.setItem('tc:eiam:access',JSON.stringify({rules:Array.from({length:n},(_,i)=>({id:i+1,pair:['A','B'],note:String(i+1)})),grants:{},alerts:[],logs:[]})),n);
 await p.reload();await v.locator('tbody tr[data-row-key]').first().waitFor();await click(v,'导出');
 if(n>60000){
 await d.getByText(/前6万条/).waitFor();await click(d,'取消');await d.waitFor({state:'hidden'});assert.equal(await drawer.count(),0);
 await click(v,'导出');await click(d,'导出');
 }
 const card=drawer.locator('.download-record-card').first();
 await card.getByText(/文件大小/).waitFor();
 const [file]=await Promise.all([p.waitForEvent('download'),click(card,'下载')]);
 const book=X.read(fs.readFileSync(await file.path())),sheet=book.Sheets[book.SheetNames[0]];
 assert.equal(sheet['!ref'],'A1:G60001');assert.equal(sheet.C60001.v,'60000');
 console.log('PASS',n,file.suggestedFilename(),sheet['!ref']);
 await drawer.locator('.ant-drawer-close').click();
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
