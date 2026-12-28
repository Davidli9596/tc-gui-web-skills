const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
async function model(){
 const {sessionExpiry,syncPositions,rescanRoleAlerts}=await import('data:text/javascript;base64,'+Buffer.from(readFileSync(require('node:path').join(__dirname,'eiam-lifecycle.js'),'utf8').replace("import {permissionByRole} from './eiam-report';",readFileSync(require('node:path').join(__dirname,'eiam-report.js'),'utf8'))).toString('base64'));
 const t=Date.parse('2026-12-01T10:00:00+08:00');
 assert.equal(new Date(sessionExpiry(t,false)).toISOString(),'2026-12-02T18:00:00.000Z');
 assert.equal(new Date(sessionExpiry(t,true)).toISOString(),'2026-12-08T18:00:00.000Z');
 const start=syncPositions({positionRoles:[]},{林晓:['采购专员']},t);
 const inactive=syncPositions(start,{林晓:[]},t);
 assert.equal(syncPositions(inactive,{},t+29*86400000).positionRoles.length,1);
 assert.equal(syncPositions(inactive,{},t+30*86400000).positionRoles.length,0);
 const rule={id:'rule-1',pair:['甲','乙'],note:'规则'};
 const alerts=rescanRoleAlerts({grants:{林晓:['甲','乙','丙']},alerts:[]},[rule],'first');
 const changed=rescanRoleAlerts(alerts,[{...rule,pair:['甲','丙']}],'next');
 assert.equal(changed.alerts.length,1);
 assert.equal(changed.alerts[0].time,'next');
 const closed=rescanRoleAlerts(changed,[{...rule,pair:['甲','丁']}],'last');
 assert.equal(closed.alerts[0].status,'已处理');
}
module.exports=async function(page){
 await model();
 const root=page.url().split('?')[0];
 const v=page.locator('.frame-view:visible'),d=page.locator('.ant-modal:visible');
 const button=(scope,name)=>scope.getByRole('button',{name,exact:true}).first();
 async function choose(i,title){
  const s=d.locator('.ant-select').nth(i);
  await s.click();
  const id=await s.getByRole('combobox').getAttribute('aria-controls');
  await page.locator('.ant-select-dropdown:has([id="'+id+'"]) .ant-select-item-option[title="'+title+'"]').click();
 }
 async function login(expected){
  await page.goto(root+'?route=login-log');
  await button(v,'模拟登录').click();await choose(0,'林晓');
  await d.getByRole('switch').click();
  await button(d,'登录').click();
  await v.locator('tbody tr[data-row-key]').first().getByText(expected,{exact:true}).waitFor();
 }
 await login('成功');
 await page.goto(root+'?route=accounts');
 await v.getByText('有效',{exact:true}).waitFor();
 await button(v,'调整账号状态').click();
 await choose(0,'林晓');await choose(1,'冻结');await button(d,'保存').click();
 await v.getByText('冻结',{exact:true}).first().waitFor();
 assert.equal(await v.getByText('有效',{exact:true}).count(),0);
 await login('失败');
 await v.locator('tbody tr[data-row-key]').first().getByText('账号冻结',{exact:true}).waitFor();
 await page.goto(root+'?route=position-sync');
 await button(v,'同步职位').click();await choose(0,'林晓');
 const tag=d.locator('.ant-select').nth(1).getByRole('combobox');
 await tag.fill('采购专员');await tag.press('Enter');
 await d.locator('.ant-modal-title').click();
 await button(d,'保存').click();
 await v.getByText('信息中心_采购专员',{exact:true}).waitFor();
 await page.goto(root+'?route=roles');
 await v.getByText(/信息中心_采购专员（职位）/).waitFor();
 await page.goto(root+'?route=accounts');
 await button(v,'调整账号状态').click();await choose(0,'林晓');await choose(1,'正常');await button(d,'保存').click();
 await d.waitFor({state:'hidden'});
 await login('成功');
 await page.goto(root+'?route=accounts');
 await button(v,'模拟 MIS 离职同步').click();await choose(0,'林晓');await button(d,'保存').click();
 await v.getByText('MIS',{exact:true}).waitFor();
 await button(v,'调整账号状态').click();await choose(0,'林晓');await choose(1,'正常');await button(d,'保存').click();
 await page.getByText('注销账号不可恢复',{exact:true}).waitFor();
 await login('失败');
 await v.locator('tbody tr[data-row-key]').first().getByText('账号注销',{exact:true}).waitFor();
 await page.goto(root+'?route=roles');
 const row=v.locator('tbody tr[data-row-key="林晓"]');
 await row.waitFor();assert.equal(await row.getByText(/信息中心_采购专员（职位）/).count(),0);

};
if(require.main===module)model().then(()=>console.log('PASS 会话失效、职位角色保留、告警变更')).catch(error=>{console.error(error);process.exitCode=1});
