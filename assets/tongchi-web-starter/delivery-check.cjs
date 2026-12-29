const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const plan=require('./business-plan.json');
const version=require('./starter-version.json').version;
const app=require('./business-entries.json')[plan.app];
const preview=process.argv.includes('--preview');
assert.equal(plan.mode,preview?'preview':'delivery','缺少正式需求依据，预览不可交付');
assert.equal(version,plan.version);
assert.equal(require('./package.json').version,version);
assert.equal(plan.system,app.system);
assert.equal(plan.owner.trim(),app.name);
assert.equal(plan.name,app.name);
assert(plan.cases.length&&new Set(plan.cases).size===plan.cases.length);
assert(plan.pages.length&&plan.roles.length&&plan.reuse.length&&plan.source.trim());
if(!preview){
 assert(plan.sources&&Object.keys(plan.sources).length,'缺少需求来源');
 for(const [id,url] of Object.entries(plan.sources)){
  assert(url.trim()&&plan.requirements?.some(r=>r.source===id),'遗漏需求来源 '+id);
 }
 for(const role of plan.roles)assert(plan.requirements.some(r=>r.role===role),'缺少角色用例 '+role);
 assert(plan.reviewed===true&&plan.requirements?.length===plan.cases.length,'需完整核对原始需求');
 assert.deepEqual(plan.requirements.map(r=>r.id),plan.cases);
 for(const r of plan.requirements)for(const key of ['source','role','permission','entry','expected'])assert(r[key]?.trim(),key);
}
const run=require(path.resolve(plan.runner));
async function check(browser,root){
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 page.setDefaultTimeout(5000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.resolve(root,'index.html')).href;
 const snapshots=[];
 if(app.extra?.includes('workbench.html')){
  await page.goto(pathToFileURL(path.resolve(root,'workbench.html')).href);
  await page.locator('.frame-workbench-list:visible').first().waitFor();
  const surfaces=require('./surface-check.cjs');
  await surfaces.header(page);
  await surfaces.workbench(page);
 }
 let checkedWorkbench=false;
 for(const spec of [null,...plan.pages]){
  await page.goto(spec?url+'?route='+encodeURIComponent(spec.route):url);
  const frame=page.locator('.eos-frame');
  await frame.waitFor();
  assert.equal(await frame.getAttribute('data-tc-system'),plan.system,'错误业务');
  assert.equal(await page.locator('.frame-current-system').innerText(),plan.name);
  assert.equal(await page.evaluate(()=>window.tcStarterVersion),version);
  const v=page.locator('.frame-view:visible');
  const route=spec?plan.system+':'+spec.route:plan.route;
  assert.equal(await v.getAttribute('data-tc-route'),route,'错误首屏');
  const texts=sel=>page.locator(sel).evaluateAll(nodes=>nodes.map(n=>n.innerText.trim()));
  assert.deepEqual(await texts('.frame-global-menu .ant-menu-title-content:visible'),spec?.menus||plan.menus);
  assert.deepEqual(await texts('.system-tab:visible'),spec?.tabs||(spec?[plan.menus[plan.pages.indexOf(spec)+1]]:plan.tabs));
  const config=spec||plan.pages.find(x=>plan.system+':'+x.route===route);
  const data=await v.locator('iframe').count()?v.frameLocator('iframe'):v;
  if(config.headers.length)await data.locator("thead th").first().waitFor();
  else if(config.contentSelector)await data.locator(config.contentSelector).first().waitFor();
  const surfaces=require('./surface-check.cjs');
  if(!spec)await surfaces.header(page);
  await surfaces.content(page,data,config);
  if(!checkedWorkbench&&await v.locator('.frame-workbench-list:visible').count()){
   const probe=await page.context().newPage();
   try{
    probe.setDefaultTimeout(5000);
    await probe.goto(page.url());
    await probe.locator('.frame-workbench-list:visible').first().waitFor();
    await surfaces.workbench(probe);
    checkedWorkbench=true;
   }finally{await probe.close()}
  }
  await require("./page-contract.cjs")(page,data,config,plan.system==='eiam'&&config.route==='menus'?require('./eiam-page.cjs'):null);
  if(config.sample)await data.getByText(config.sample,{exact:true}).first().waitFor();
  const read=sel=>data.locator(sel).evaluateAll(nodes=>nodes.map(n=>n.innerText.trim()).filter(Boolean));
  if(config.type&&config.type!=='list'){
   snapshots.push({route,content:await read(config.contentSelector)});
   assert(snapshots.at(-1).content.length);
   continue;
  }
  const headers=await read('thead th:visible');
  const actions=await read('.tc-list-actions button:visible');
  assert.deepEqual(headers,config.headers);
  assert.deepEqual(actions,config.actions);
  snapshots.push({route,headers,actions,content:await read('tbody tr[data-row-key]:visible')});
 }
 await page.goto(url);await page.locator('.frame-view:visible').waitFor();
 const foreign=plan.system==='tms'?'eiam:users':'tms:shipments';
 for(const route of [foreign,foreign.split(':')[1]]){
  if(plan.pages.some(x=>x.route===route))continue;
  await page.goto(url+'?route='+encodeURIComponent(route));
  await page.locator('.frame-view:visible').waitFor();
  assert.equal(await page.locator('.eos-frame').getAttribute('data-tc-system'),plan.system);
  assert.equal(await page.locator('.frame-view:visible').getAttribute('data-tc-route'),plan.route);
 }
 await page.goto(url);await page.locator('.frame-view:visible').waitFor();
 const assertOverlays=await require('./visible-area.cjs').watch(page);
 const passed=await run(page,plan);
 assertOverlays();
 await require('./visible-area.cjs').overlays(page);
 assert.deepEqual(passed,plan.cases,'需求覆盖不完整');
 assert.deepEqual(errors,[]);await page.close();
 console.log('PASS',root,plan.system,version,passed);
 return snapshots;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const original=await check(browser,'.');
  for(const folder of process.argv.slice(2).filter(x=>x!=='--preview'))assert.deepEqual(await check(browser,folder),original,'产物不一致');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
