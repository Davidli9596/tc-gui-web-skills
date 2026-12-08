const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const [entry = 'skill-check.html', ...componentClasses] = process.argv.slice(2);
const requiredComponents = componentClasses.length ? componentClasses : ['ant-table', 'ant-btn'];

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
    const activeView = page.locator('.frame-view:not([hidden])').first();
    for (const component of requiredComponents) {
      assert(/^ant-[a-z-]+$/.test(component), `Expected an Ant Design component class, got ${component}`);
      const selector = '.' + component;
      const view = await activeView.locator('iframe').count() ? activeView.frameLocator('iframe') : activeView;
      const rendered = view.locator(selector).first();
      await rendered.waitFor({ state: 'visible', timeout: 5000 });
      assert(await rendered.evaluate(el => Object.keys(el).some(key => key.startsWith('__reactFiber$'))),
        `${component} is styled markup without a React component`);
    }
    assert.deepEqual(errors, []);
    console.log('PASS: rendered Tongchi framework and React-rendered Ant Design controls in the deliverable');
  } finally {
    await browser.close();
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
