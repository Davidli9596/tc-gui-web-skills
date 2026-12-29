const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const { assertWorkspaceInsets } = require('./workspace-inset.cjs');
const { verifyDesignerModes } = require('./form-designer-layout.cjs');

const [entry = 'index.html', ...options] = process.argv.slice(2);
const expected = name => options.find(option => option.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const componentClasses = options.filter(option => !option.startsWith('--'));
const planFile=resolve(__dirname,'business-plan.json');
if(require('node:fs').existsSync(planFile)){
  const plan=JSON.parse(readFileSync(planFile));
  const url=/^(?:https?|file):/.test(entry)?new URL(entry):pathToFileURL(resolve(entry));
  const route=url.searchParams.get('route')||plan.route.slice(plan.system.length+1);
  const page=plan.pages.find(spec=>spec.route===route);
  assert(page,'未知业务路由');
  for(const [key,value] of Object.entries({system:plan.system,route:plan.system+':'+route,menus:(page.menus||plan.menus).join(','),'skill-version':plan.version})){
    if(expected(key)===undefined)options.push('--'+key+'='+value);
    assert.equal(expected(key),value,'验收参数与需求不一致 '+key);
  }
}
const requiredComponents = componentClasses.length ? componentClasses : ['ant-table', 'ant-btn'];

async function assertComponent(locator, component) {
  await locator.waitFor({ state: 'visible', timeout: 5000 });
  assert(await locator.evaluate((element, name) => window.tcComponentMounted?.(element, name) === true, component),
    `Expected the installed shared component: ${component}`);
}

async function assertQueryActions(query) {
  const queryButton=query.getByRole('button', { name:'查询', exact:true });
  const resetButton=query.getByRole('button', { name:'重置', exact:true });
  await assertComponent(queryButton,'ant-btn');
  await assertComponent(resetButton,'ant-btn');
  const measureButton=button=>button.evaluate(el=>{
    const style=getComputedStyle(el), {left,right,top,height}=el.getBoundingClientRect();
    return {left,right,top,height,background:style.backgroundColor,color:style.color,
      border:style.borderTopColor,borderWidth:parseFloat(style.borderTopWidth),borderStyle:style.borderTopStyle};
  });
  const [submit,reset]=await Promise.all([measureButton(queryButton),measureButton(resetButton)]);
  assert.equal(submit.background,'rgb(22, 119, 255)','Query must actually render a solid blue background');
  assert.equal(submit.color,'rgb(255, 255, 255)','Query must render white text');
  assert.equal(reset.background,'rgb(255, 255, 255)','Reset must actually render a white background');
  assert.equal(reset.color,'rgb(31, 31, 31)','Reset must render dark text');
  assert(reset.border==='rgb(217, 217, 217)' && reset.borderWidth===1 && reset.borderStyle==='solid',
    'Reset must render a visible 1 px gray border');
  assert(Math.abs(submit.height-32)<1 && Math.abs(reset.height-32)<1 &&
    Math.abs(reset.left-submit.right-8)<1 && Math.abs(reset.top-submit.top)<1,
    'Query and Reset must align at 32 px height with an 8 px gap');
}

async function assertTableInset(view) {
  const table = view.locator('.plan-result .ant-table-wrapper').first();
  await table.waitFor();
  const edges = await table.evaluate(wrapper => {
    const bounds = wrapper.closest('.plan-result').getBoundingClientRect();
    const viewport = wrapper.querySelector('.ant-table-container') ?? wrapper;
    const header = viewport.querySelector('.ant-table-header') ?? viewport;
    const body = viewport.querySelector('.ant-table-body') ?? viewport;
    return [viewport, header, body].map(node => {
      const rect = node.getBoundingClientRect();
      return [rect.left - bounds.left, bounds.right - rect.right];
    });
  });
  assert(edges.every(pair => pair.every(distance => Math.abs(distance - 12) < 1)),
    `Expected table viewport, header and body to be 12 px from both result edges. Measured ${JSON.stringify(edges)}`);
}

async function assertStandardList(view) {
  const query = view.getByRole('region', { name: '查询区', exact: true });
  const toolbar = view.locator('.plan-result .plan-toolbar');
  await toolbar.waitFor({state:'visible'});
  assert.equal(await view.getByRole('heading').count(), 0, 'A list must start with business content and omit page or toolbar titles');
  assert.equal(await toolbar.getByRole('heading').count(), 0, 'Toolbar must contain actions and table tools');
  const groups = await toolbar.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const left = element.querySelector('.tc-list-actions');
    const right = element.querySelector('.table-tools');
    if (!left || !right) return null;
    return [left.getBoundingClientRect().left - bounds.left, bounds.right - right.getBoundingClientRect().right];
  });
  assert(groups?.every(edge => Math.abs(edge - 12) < 1), 'Toolbar action and table-tool groups must align to their 12 px edges');
  assert.equal(await query.getByRole('button', { name: /新增|导入|导出/ }).count(), 0, 'Move business actions to the result toolbar');
  assert.equal(await query.locator('.ant-btn .anticon').count(), 0, 'Query actions should use text labels');
  for (const name of ['搜索当前结果', '全屏', '行密度', '列设置']) {
    await toolbar.getByLabel(name, { exact: true }).waitFor();
  }
  const search = await toolbar.getByLabel('搜索当前结果').boundingBox();
  const full = await toolbar.getByLabel('全屏', { exact: true }).boundingBox();
  const density = await toolbar.getByLabel('行密度', { exact: true }).boundingBox();
  const settings = await toolbar.getByLabel('列设置', { exact: true }).boundingBox();
  assert(search.x < full.x && full.x < density.x && density.x < settings.x, 'Incorrect toolbar order');
  const metrics = await query.evaluate(el => {
    const result = el.nextElementSibling;
    const content = el.closest('.frame-content');
    const items = [...el.querySelectorAll('.ant-form-item')].filter(item =>
      item.getClientRects().length && item.querySelector('.ant-form-item-label'));
    const fields = items.map(item => {
      const label = item.querySelector('.ant-form-item-label');
      const slot = item.querySelector('.ant-form-item-control-input-content');
      const control = slot?.querySelector(':is(.ant-input, .ant-input-affix-wrapper, .ant-select, .ant-picker, .ant-input-number, .ant-input-number-affix-wrapper, .ant-input-number-group-wrapper)');
      if (!control?.getClientRects().length) return { name: label.textContent.trim() };
      const slotRect = slot.getBoundingClientRect();
      const bounds = control.getBoundingClientRect();
      return { name: label.textContent.trim(), width: bounds.width, slotWidth: slotRect.width,
        height: bounds.height, inset: bounds.left - slotRect.left, top: bounds.top };
    });
    const widths = fields.map(field => field.slotWidth);
    const area = el.getBoundingClientRect();
    const outer = content?.getBoundingClientRect();
    return {
      fields,
      queryWidth:el.clientWidth,
      paddingTop: parseFloat(getComputedStyle(el).paddingTop),
      firstFieldTop: Math.min(...fields.map(field => field.top)) - area.top,
      gap: result.getBoundingClientRect().top - area.bottom,
      contentEdges: outer && [area.left - outer.left, outer.right - area.right, area.top - outer.top],
      spread: widths.length ? Math.max(...widths) - Math.min(...widths) : null
    };
  });
  assert(Math.abs(metrics.gap - 8) < 1, 'Expected 8 px between query and results');
  if (metrics.contentEdges && expected('workspace-content')===undefined && !(await view.locator('[data-tc-workspace-region]:visible').count())) {
    assert(metrics.contentEdges.every(edge=>Math.abs(edge-12)<1), 'Expected 12 px of workspace padding around the query area');
  }
  assert(metrics.fields.length, 'Populate at least one labelled query field');
  const expectedColumns=1+[736,1098,1460,1822].filter(width=>metrics.queryWidth>=width).length;
  const firstTop=metrics.fields[0].top;
  const firstRowFields=metrics.fields.filter(field=>Math.abs(field.top-firstTop)<1).length;
  assert.equal(firstRowFields,Math.min(metrics.fields.length,expectedColumns),
    `Query fields must use the responsive grid at ${metrics.queryWidth} px`);

  for (const { name, width, slotWidth, height, inset } of metrics.fields) {
    assert(width > 32 && Math.abs(width - slotWidth) < 1 && Math.abs(inset) < 1,
      `Query control "${name}" must fill its value slot`);
    assert(Math.abs(height - 32) < 1, `Query control "${name}" must be 32 px high`);
  }
  assert(Math.abs(metrics.paddingTop - 12) < 1 && Math.abs(metrics.firstFieldTop - 12) < 1,
    'Expected 12 px from the query panel top to the first control');
  await assertQueryActions(query);
  assert(metrics.spread === null || metrics.spread < 1, 'Query value areas must have equal widths');
  const table = view.locator('.plan-result .ant-table').first();
  assert.equal((await table.locator('.ant-table-thead th').first().boundingBox()).height, 48);
  const firstRow = table.locator('.ant-table-tbody tr[data-row-key]').first();
  assert(await firstRow.count(), 'Populate at least one ordinary row to verify default density');
  const imageTable=await table.evaluate(element=>Boolean(element.closest('.tc-image-rows')));
  const defaultHeight=imageTable?64:48;
  assert.equal((await firstRow.boundingBox()).height,defaultHeight,
    `Expected a ${defaultHeight} px default data row`);
  if(imageTable){
    const thumbnail=firstRow.locator('.tc-table-thumbnail').first();
    await thumbnail.waitFor();
    const size=await thumbnail.boundingBox();
    assert.equal(size.width,52,'Default image row thumbnail width');
    assert.equal(size.height,52,'Default image row thumbnail height');
  }
  assert.equal(await table.locator('.tc-table-actions .anticon').count(), 0, 'Use text-only row actions');
}

async function assertEditLayout(page, view) {
  await view.getByRole('button', { name: '编辑', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: /编辑/ }).last();
  const form = dialog.locator('.ant-form-horizontal').first();
  await assertComponent(form, 'ant-form');
  await require('./visible-area.cjs').overlays(page);
  const pairs = await form.locator('.ant-form-item').evaluateAll(items => items.flatMap(item => {
    const label = item.querySelector('.ant-form-item-label');
    const field = item.querySelector('.ant-form-item-control');
    if (!label?.getClientRects().length || !field?.getClientRects().length) return [];
    const l = label.getBoundingClientRect(), f = field.getBoundingClientRect();
    return [l.right <= f.left + 1 && l.top < f.bottom && f.top < l.bottom];
  }));
  assert(pairs.length && pairs.every(Boolean), 'Editor labels must be to the left of their controls');
  await dialog.getByRole('button', { name: '取消', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function verify() {
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  for (const dependency of ['react', 'react-dom', 'antd', '@ant-design/icons']) {
    assert(manifest.dependencies?.[dependency], `Missing project dependency: ${dependency}`);
  }
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1024 } });
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(/^(?:https?|file):\/\//.test(entry) ? entry : pathToFileURL(resolve(entry)).href);
    for (const selector of ['.eos-frame', '.frame-top', '.frame-global', '.frame-view:not([hidden])']) {
      await page.locator(selector).first().waitFor({ state: 'visible', timeout: 5000 });
    }
    await page.getByRole('button', { name: '菜单导航' }).waitFor({ timeout: 5000 });
    await page.getByRole('navigation', { name: '系统页签' }).waitFor({ timeout: 5000 });
    await assertComponent(page.locator('.eos-frame').first(), 'eos-frame');
    const loadedVersion=await page.evaluate(()=>window.tcStarterVersion);
    const requiredVersion=expected('skill-version')||require('./starter-version.json').version;
    assert.equal(loadedVersion,requiredVersion,
      `Expected the delivered page to load Tongchi ${requiredVersion}; actual bundle: ${loadedVersion||'unversioned'}`);

    const activeView = page.locator('.frame-view:not([hidden])').first();
    const workspaceEdges=await activeView.evaluate(element=>{
      const content=element.closest('.frame-content').getBoundingClientRect();
      const view=element.getBoundingClientRect();
      return [view.top-content.top, view.left-content.left, content.right-view.right, content.bottom-view.bottom];
    });
    assert(workspaceEdges.every(edge=>Math.abs(edge-12)<1), `Expected 12 px on all workspace edges, measured ${workspaceEdges}`);
    const panelSelector=expected('workspace-content');
    if(panelSelector!==undefined){
      assert(panelSelector.trim(),'--workspace-content requires selectors for visible business panels');
      await assertWorkspaceInsets(activeView,panelSelector);
    }else if(await activeView.locator('[data-tc-workspace-region]:visible').count()){
      await assertWorkspaceInsets(activeView,'[data-tc-workspace-region]');
    }else if(options.includes('--standard-list')&&!(await activeView.locator('iframe').count())){
      await assertWorkspaceInsets(activeView,'.plan-query,.plan-result');
    }

    const menuIcons=await page.locator('.frame-global-menu .ant-menu-root > li').evaluateAll(items=>items.map(item=>{
      const icon=item.querySelector(':scope > .ant-menu-submenu-title svg, :scope > .ant-menu-item-icon svg');
      return icon?.innerHTML || '';
    }));
    assert(menuIcons.every(Boolean) && new Set(menuIcons).size===menuIcons.length, 'Top-level sidebar menus require distinct semantic icons');
    const logo=page.locator('.frame-brand-button img');
    await logo.waitFor();
    assert(await logo.evaluate(async image => {
      try { await image.decode(); return image.naturalWidth > 0; } catch { return false; }
    }), 'Framework logo must render in the delivered page');
    if (expected('system')) assert.equal(await page.locator('.eos-frame').getAttribute('data-tc-system'), expected('system'));
    if (expected('route')) assert.equal(await activeView.getAttribute('data-tc-route'), expected('route'), 'The requested business page must be active');
    if (expected('menus')) {
      const entries = await page.getByRole('complementary', { name: '全局侧栏' }).locator('.ant-menu-title-content:visible').allTextContents();
      assert.deepEqual(entries.map(entry => entry.trim()), expected('menus').split(','), 'The sidebar must match the requested modules');
    }
    const view = await activeView.locator('iframe').count() ? activeView.frameLocator('iframe') : activeView;
    assert.equal(await view.locator('select:visible').count(), 0, 'Visible native select must use Ant Design Select');
    for (const component of requiredComponents) {
      assert(/^ant-[a-z-]+$/.test(component), `Expected an Ant Design component class, got ${component}`);
      await assertComponent(view.locator('.' + component + ':visible').first(), component);
    }
    const mountedVersion=await view.locator('.'+requiredComponents[0]+':visible').first().evaluate(
      element=>element.ownerDocument.defaultView.tcStarterVersion);
    assert.equal(mountedVersion,requiredVersion,'The actual business view must load the same Tongchi runtime as its shell');
    if (options.includes('--standard-list') || options.includes('--table-inset')) await assertTableInset(view);
    if (options.includes('--standard-list')) { await assertStandardList(view); await require('./list-contract.cjs').checkList(page,view); }
    const expectedActions=expected('actions');
    if(expectedActions!==undefined){
      const actionGroup=view.locator('.plan-result .tc-list-actions');
      await actionGroup.waitFor({state:'attached'});
      const controls=actionGroup.locator('button:visible,a:visible,[role=button]:visible');
      const actual=await controls.evaluateAll(elements=>elements.map(element=>
        (element.getAttribute('aria-label')||element.innerText).trim().replace(/\s+/g,' ')));
      const wanted=expectedActions.split(',').map(name=>name.trim()).filter(Boolean);
      assert.deepEqual(actual,wanted,'Visible list business actions must match the PRD for this role and state');
    }
    if (options.includes('--query-actions')) await assertQueryActions(view.getByRole('region', {name:'查询区', exact:true}));
    if(options.includes('--selection')){
      const checkboxes=view.locator('.ant-table-tbody tr[data-row-key] .ant-checkbox-input');
      const count=view.locator('[data-tc-selection-count]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();
      assert.equal(await count.innerText(), '已选 2 条');
      assert.equal(await count.locator('.anticon-info-circle').count(),1,'Selection count requires the shared information icon');
      await checkboxes.nth(0).uncheck();
      await checkboxes.nth(1).uncheck();
      assert.equal(await count.isVisible(),false,'Hide selection count at zero');
    }
    const select = view.locator('.ant-select:visible').first();
    if (options.includes('--select') || await select.count()) {
      await assertComponent(select, 'ant-select');
      await select.getByRole('combobox').click();
      const pageOrFrame = await activeView.locator('iframe').count() ? activeView.frameLocator('iframe') : page;
      await pageOrFrame.locator('.ant-select-dropdown:visible').first().waitFor();
      await page.keyboard.press('Escape');
    }
    const detailTrigger = view.locator('[data-tc-detail-trigger]:visible').first();
    if (options.includes('--detail') || options.includes('--detail-style') || await detailTrigger.count()) {
      await detailTrigger.click();
      const drawer = page.locator('.ant-drawer:visible').last();
      await assertComponent(drawer, 'ant-drawer');
      await require('./visible-area.cjs').overlays(page);
      assert.equal(await drawer.locator('.ant-drawer-footer').count(), 0, 'Read-only detail should have no footer');
      assert.equal(await drawer.locator('.ant-drawer-body').getByRole('button', { name: /^(编辑|保存|提交|关闭)$/ }).count(), 0,
        'Read-only detail should have no business or close button in its body');
      if (options.includes('--detail-style')) {
        const metrics = await drawer.locator('.ant-drawer-body').evaluate(body => {
          const key = body.querySelector('dt, .ant-descriptions-item-label');
          const value = body.querySelector('dd, .ant-descriptions-item-content');
          const style = el => el ? getComputedStyle(el) : {};
          return [style(body).padding, style(key).color, style(key).fontWeight, style(value).color, style(value).fontWeight];
        });
        assert.deepEqual(metrics, ['20px', 'rgba(0, 0, 0, 0.6)', '400', 'rgb(0, 0, 0)', '400']);
      }
      const title = await drawer.locator('.ant-drawer-title').innerText();
      await drawer.locator('.ant-drawer-header .ant-drawer-close').click();
      await page.getByRole('dialog', { name: title, exact: true }).waitFor({ state: 'hidden' });
    }
    if (options.includes('--edit')) await assertEditLayout(page, view);
    if(expected('create-surface')){
      const surface=expected('create-surface');
      assert(['modal','drawer','tab'].includes(surface),'Expected --create-surface=modal, drawer, or tab');
      const tabs=page.locator('.system-tab:visible');
      const before=await tabs.count();
      await view.locator('.tc-list-actions').getByRole('button',{name:expected('create-label')||'新增',exact:true}).click();
      const surfaces={modal:'.ant-modal-container:visible',drawer:'.ant-drawer-content-wrapper:visible'};
      const selector=surface==='tab'?'.frame-view:visible':surfaces[surface];
      await page.locator(selector).last().waitFor();
      if(surface!=='tab')await require('./visible-area.cjs').overlays(page);
      if(surface==='tab')await page.waitForFunction(count=>document.querySelectorAll('.system-tab').length===count+1,before);
      assert.equal(await tabs.count(),before+(surface==='tab'?1:0),'One create action must open exactly its declared surface');
      for(const kind of ['modal','drawer']){
        assert.equal(await page.locator(surfaces[kind]).count(),surface===kind?1:0);
      }
    }
    if(options.includes('--form-designer')){
      if(expected('designer-confirm')){
        const modal=page.locator('.ant-modal-container:visible').last();
        await modal.getByRole('button',{name:expected('designer-confirm'),exact:true}).click();
      }
      const editor=page.locator('.frame-view:not([hidden])').first();
      await verifyDesignerModes(page,editor,{tab:expected('designer-tab')||'表单设计'});
    }
    assert.deepEqual(errors, []);
    console.log('PASS: rendered Tongchi framework and React-rendered Ant Design controls in the deliverable');
  } finally {
    await browser.close();
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
