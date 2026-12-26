const assert=require('node:assert/strict');
module.exports=async page=>{
 const p=await page.context().browser().newPage({viewport:{width:1536,height:900}});
 try{
 const url=page.url().split('?')[0].split('#')[0];
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(6000);
 const v=p.locator('.frame-view:visible'),d=p.locator('.ant-modal:visible');
 const open=n=>p.locator('.frame-global-menu').getByText(n,{exact:true}).click();
 const button=(s,n)=>s.getByRole('button',{name:n,exact:true}).first().click();
 const close=async n=>{await button(d,n);await d.waitFor({state:'hidden'})};
 const select=n=>v.getByText(n,{exact:true}).click();
 async function verify(tms,saved,add=false){
  const name=tms?'运单列表':'用户管理',other=tms?'用户管理':'运单列表';
  await v.locator('tbody').getByText(name,{exact:true}).waitFor();
  assert(!(await v.locator('tbody').innerText()).includes(other));
  assert.equal(await p.locator('.frame-current-system').innerText(),'EIAM 身份权限');
  assert(!/运单列表/.test(await p.locator('.frame-global-menu').innerText()+await p.locator('.system-tab:visible').allInnerTexts()));
  await button(v.locator('tbody tr[data-row-key]').filter({hasText:name}).last(),'关联权限');
  const sections=d.locator('.ant-transfer-section'),point=tms?'查看运单':'查看用户';
  await sections.first().waitFor();
  assert(!(await d.innerText()).includes(tms?'用户':'运单'));
  await (saved?sections.last():sections.first()).getByText(point,{exact:false}).waitFor();
  if(add){
   await sections.first().getByText(point,{exact:false}).click();
   await d.locator('.ant-transfer-operation button:not([disabled]),.ant-transfer-actions button:not([disabled])').first().click();
  }
  await close(add?'保存':'取消');
 }
 await p.goto(url);await p.locator('[data-tc-route="eiam:users"]:visible').waitFor();
 await open('系统管理');await button(v,'新增');
 for(const [label,val] of [['系统标识','TMS'],['系统流水号','18'],['系统名称','运输管理']])await d.getByLabel(label).fill(val);
 await close('保存');await button(v,'新增');
 for(const [label,val] of [['系统标识','PIM'],['系统流水号','03'],['系统名称','商品中台']])await d.getByLabel(label).fill(val);
 await close('保存');await open('菜单管理');await verify(false,false);
 await select('TMS 运输管理 (18)');await button(v,'新增');
 await d.getByLabel('菜单名称').fill('运单列表');await d.getByLabel('路由地址').fill('/tms/shipments');
 await close('保存');await verify(true,false,true);await verify(true,true);
 await select('EIAM 身份权限 (99)');await verify(false,false,true);
 await select('PIM 商品中台 (03)');await button(v,'新增');
 await d.getByLabel('菜单名称').fill('隔离测试');await d.getByLabel('路由地址').fill('/users');
 await close('保存');
 await button(v.locator('tbody tr[data-row-key]').filter({hasText:'隔离测试'}).last(),'关联权限');
 await d.locator('.ant-transfer-section').first().waitFor();
 assert.equal(await d.locator('.ant-transfer-section li.ant-transfer-list-content-item, .ant-transfer-section .ant-transfer-list-content-item-text').count(),0);
 assert(!/用户|运单/.test(await d.innerText()));
 await close('取消');
 await p.reload();await p.locator('[data-tc-route="eiam:users"]:visible').waitFor();
 await open('菜单管理');await verify(false,true);await select('TMS 运输管理 (18)');await verify(true,true);
 assert.deepEqual(errors,[]);
 }finally{await p.close()}
};
