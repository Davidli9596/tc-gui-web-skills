const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const [entry = 'skill-check.html', ...options] = process.argv.slice(2);
const componentClasses = options.filter(option => !option.startsWith('--'));
const requiredComponents = componentClasses.length ? componentClasses : ['ant-table', 'ant-btn'];

async function assertComponent(locator, component) {
  await locator.waitFor({ state: 'visible', timeout: 5000 });
  assert(await locator.evaluate((element, name) => window.tcComponentMounted?.(element, name) === true, component),
    `Expected the installed shared component: ${component}`);
}

async function verify() {
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  for (const dependency of ['react', 'react-dom', 'antd', '@ant-design/icons']) {
    assert(manifest.dependencies?.[dependency], `Missing project dependency: ${dependency}`);
  }
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1024 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(/^https?:\/\//.test(entry) ? entry : pathToFileURL(resolve(entry)).href);
    for (const selector of ['.eos-frame', '.frame-top', '.frame-global', '.frame-view:not([hidden])']) {
      await page.locator(selector).first().waitFor({ state: 'visible', timeout: 5000 });
    }
    await page.getByRole('button', { name: '菜单导航' }).waitFor({ timeout: 5000 });
    await page.getByRole('navigation', { name: '系统页签' }).waitFor({ timeout: 5000 });
    await assertComponent(page.locator('.eos-frame').first(), 'eos-frame');
    const activeView = page.locator('.frame-view:not([hidden])').first();
    const view = await activeView.locator('iframe').count() ? activeView.frameLocator('iframe') : activeView;
    assert.equal(await view.locator('select:visible').count(), 0, 'Visible native select must use Ant Design Select');
    for (const component of requiredComponents) {
      assert(/^ant-[a-z-]+$/.test(component), `Expected an Ant Design component class, got ${component}`);
      await assertComponent(view.locator('.' + component + ':visible').first(), component);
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
    if (options.includes('--detail') || await detailTrigger.count()) {
      await detailTrigger.click();
      const drawer = page.locator('.ant-drawer:visible').last();
      await assertComponent(drawer, 'ant-drawer');
      assert.equal(await drawer.locator('.ant-drawer-footer').count(), 0, 'Read-only detail should have no footer');
      assert.equal(await drawer.locator('.ant-drawer-body').getByRole('button', { name: /^(编辑|保存|提交|关闭)$/ }).count(), 0,
        'Read-only detail should have no business or close button in its body');
      const close = drawer.locator('.ant-drawer-header .ant-drawer-close');
      await close.click();
      await drawer.waitFor({ state: 'hidden' });
    }
    assert.deepEqual(errors, []);
    console.log('PASS: rendered Tongchi framework and React-rendered Ant Design controls in the deliverable');
  } finally {
    await browser.close();
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
