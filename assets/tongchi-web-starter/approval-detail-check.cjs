const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    page.setDefaultTimeout(6000);
    async function checkStamp(drawer,status,stampFile) {
      const stamp=drawer.getByRole('img',{name:status,exact:true});
      assert.equal(await stamp.getAttribute('src'),'workflow-status/'+stampFile+'.svg');
      await stamp.evaluate(image=>image.decode());
    }
    async function checkReadOnly(drawer,status,stampFile) {
      await checkStamp(drawer,status,stampFile);
      assert.equal(await drawer.locator('textarea').count(),0);
      assert.equal(await drawer.getByRole('textbox',{name:'审批意见'}).count(),0);
      for(const name of ['驳回','通过'])assert.equal(await drawer.getByRole('button',{name,exact:true}).count(),0);
      assert.equal(await drawer.locator('.ant-drawer-footer').count(),0);
    }
    for(const [button,expected] of [['驳回','已驳回'],['通过','已通过']]){
      await page.goto(pathToFileURL(resolve('approval-template-demo.html')).href);
      await page.locator('.frame-global').getByText('流程管理',{exact:true}).click();
      const pending=page.getByRole('row').filter({hasText:'FL-250217-001'});
      await pending.getByRole('button',{name:'无审批权限查看',exact:true}).click();
      const drawer=page.getByRole('dialog');
      await drawer.waitFor();
      await checkReadOnly(drawer,'审批中','in-review');
      await drawer.locator('.ant-drawer-close').click();
      await drawer.waitFor({state:'hidden'});
      await pending.getByRole('button',{name:'查看详情',exact:true}).click();
      assert.equal(await drawer.locator('.ant-drawer-body').evaluate(body=>getComputedStyle(body).padding),'20px');
      const metrics=await drawer.evaluate(el=>{
       const header=el.querySelector('.ant-drawer-header'),body=el.querySelector('.ant-drawer-body'),footer=el.querySelector('.ant-drawer-footer');
       const buttons=[...footer.querySelectorAll('button')].map(button=>button.getBoundingClientRect());
       return {header:header.getBoundingClientRect().height,gap:body.getBoundingClientRect().top-header.getBoundingClientRect().bottom,
         padding:getComputedStyle(body).padding,buttonGap:buttons[1].left-buttons[0].right,
         right:footer.getBoundingClientRect().right-buttons[1].right};
      });
      assert.deepEqual(metrics,{header:48,gap:12,padding:'20px',buttonGap:8,right:20});

      const stamp=drawer.getByRole('img',{name:'审批中',exact:true});
      await stamp.evaluate(image=>image.decode());
      const warning=await drawer.locator('.ant-alert-warning').boundingBox();
      const details=await drawer.locator('.ant-descriptions').boundingBox();
      assert(warning.y<details.y);
      const colors=await drawer.locator('.ant-drawer-footer button').evaluateAll(buttons=>buttons.map(button=>getComputedStyle(button).backgroundColor));
      assert.deepEqual(colors,['rgb(255, 77, 79)','rgb(49, 204, 41)']);
      await drawer.getByRole('button',{name:button,exact:true}).click();
      await drawer.getByText('请输入审批意见',{exact:true}).waitFor();
      await drawer.getByRole('textbox',{name:'审批意见'}).fill('已核对申请资料');
      await drawer.getByRole('button',{name:button,exact:true}).click();
      await drawer.getByRole('img',{name:expected,exact:true}).waitFor();
      const stampFile=expected==='已通过'?'approved':'rejected';
      await checkReadOnly(drawer,expected,stampFile);
      await drawer.locator('.ant-drawer-close').click();
      await drawer.waitFor({state:'hidden'});
      await pending.getByRole('button',{name:'查看详情',exact:true}).click();
      await drawer.waitFor();
      await checkReadOnly(drawer,expected,stampFile);
    }
    await page.goto(pathToFileURL(resolve('approval-template-demo.html')).href);
    await page.locator('.frame-global').getByText('流程管理',{exact:true}).click();
    for(const [status,file] of [
      ['草稿','draft'],['审批中','in-review'],['待执行','pending-execution'],
      ['已通过','approved'],['已驳回','rejected'],['已撤回','recalled'],
      ['已撤销','withdrawn'],['已作废','voided'],
    ]){
      for(const entry of ['查看详情','无审批权限查看']){
        const row=page.getByRole('row').filter({has:page.getByRole('cell',{name:status,exact:true})});
        await row.getByRole('button',{name:entry,exact:true}).click();
        const drawer=page.getByRole('dialog');
        await drawer.waitFor();
        if(status==='审批中'&&entry==='查看详情'){
          await checkStamp(drawer,status,file);
          await drawer.getByRole('textbox',{name:'审批意见'}).waitFor();
          for(const name of ['驳回','通过']){
            assert(await drawer.locator('.ant-drawer-footer').getByRole('button',{name,exact:true}).isEnabled());
          }
        }else{
          await checkReadOnly(drawer,status,file);
        }
        await drawer.locator('.ant-drawer-close').click();
        await drawer.waitFor({state:'hidden'});
      }
    }
    console.log('PASS approval drawer stamp, warning, spacing, review actions and all 16 status and permission combinations');
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
