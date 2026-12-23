const assert = require('node:assert/strict');

/** Measure the actual content and panels, never just the outer workspace. */
async function assertDesignerLayout(view, mode) {
  const selector=mode==='reference'?'.tc-editor-reference':'.tc-designer';
  const panel=view.locator(`${selector}:visible`);
  await panel.waitFor();
  assert.equal(await panel.count(),1,'Only the active form-source panel should be visible');
  const metrics=await panel.evaluate(element=>{
    const box=node=>node.getBoundingClientRect();
    const pane=element.closest('.ant-tabs-content-active')||element.closest('[data-tc-designer-available]')||element.closest('.tc-tab-editor-body');
    const body=element.closest('.tc-tab-editor-body');
    if(!pane||!body)return null;
    const rect=box(element),parent=box(pane);
    const sections=[...element.children].filter(node=>node.matches('section,aside')).map(node=>({top:box(node).top,bottom:box(node).bottom}));
    const canvas=element.querySelector('.tc-designer-canvas');
    const paper=element.querySelector('.tc-designer-paper');
    const canvasStyle=canvas&&getComputedStyle(canvas);
    return {
      gap:parent.bottom-rect.bottom,
      width:rect.width,height:rect.height,
      sections, panelTop:rect.top,panelBottom:rect.bottom,
      stacked:sections.length>1&&sections[1].top>sections[0].top+2,
      paperGap:canvas&&paper?box(canvas).bottom-box(paper).bottom-parseFloat(canvasStyle.paddingBottom)-parseFloat(canvasStyle.borderBottomWidth):null,
      paperWidth:paper?box(paper).width:null,
      bodyHeight:body.clientHeight,bodyScrollHeight:body.scrollHeight,
      bodyOverflow:getComputedStyle(body).overflowY,
      footerBottom:box(body.closest('.tc-tab-editor').querySelector('footer')).bottom,
      workspaceBottom:box(body.closest('.frame-content')).bottom,
    };
  });
  assert(metrics,'Form designer must be inside the real shared TabEditor body or a bounded design pane');
  const n=mode==='reference'?2:3;
  assert.equal(metrics.sections.length,n,`Expected ${n} actual form-design panels`);
  assert(metrics.width>0&&metrics.height>0);
  assert(Math.abs(metrics.gap)<2,`Form designer must fill the available height. ${JSON.stringify(metrics)}`);
  if(!metrics.stacked){
    assert(metrics.sections.every(section=> Math.abs(section.top-metrics.panelTop)<2&&Math.abs(section.bottom-metrics.panelBottom)<2),'All columns must fill the available panel height');
  }else{
    assert(metrics.sections.at(-1).bottom<=metrics.panelBottom+2,'Stacked panels must remain in the content region');
  }
  if(mode==='manual'){
    assert(metrics.paperWidth>0&&Math.abs(metrics.paperGap)<2,`White form canvas must fill its padded viewport. ${JSON.stringify(metrics)}`);
  }
  if(metrics.bodyScrollHeight>metrics.bodyHeight+2){
    assert(['auto','scroll'].includes(metrics.bodyOverflow),'Overflow must remain scrollable inside the editor body');
  }
  assert(Math.abs(metrics.footerBottom-metrics.workspaceBottom)<2,'Editor footer must remain anchored to the workspace bottom');
  return metrics;
}

/** Applies only to pages exposing the two shared form-source modes. No save is performed. */
async function verifyDesignerModes(page,view,{tab='表单设计'}={}){
  const designTab=view.getByRole('tab',{name:tab,exact:true});
  if(await designTab.count())await designTab.click();
  const reference=view.getByRole('radio',{name:/引用系统单据/});
  const manual=view.getByRole('radio',{name:/手动设计表单/});
  async function select(target){
    if(await target.isChecked())return;
    await target.click();
    const confirmation=page.getByRole('dialog',{name:'切换表单来源',exact:true});
    if(await confirmation.isVisible())await confirmation.getByRole('button',{name:'确认切换',exact:true}).click();
  }
  await reference.waitFor();
  for(const viewport of [{width:1440,height:960},{width:1024,height:900},{width:800,height:620}]){
    await page.setViewportSize(viewport);
    await select(reference);await assertDesignerLayout(view,'reference');
    await select(manual);await assertDesignerLayout(view,'manual');
  }
  console.log('PASS: reference panes, designer columns and white canvas fill the actual editor area at 1440/1024/800 px');
}

module.exports={assertDesignerLayout,verifyDesignerModes};
