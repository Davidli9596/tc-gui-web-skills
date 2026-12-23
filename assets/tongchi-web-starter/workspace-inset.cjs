const assert = require('node:assert/strict');

// Measure the visible business panels, including both sides of a tree/list layout.
async function measureWorkspaceInsets(view, selector) {
  return view.evaluate((element, selector) => {
    const workspace = element.closest('.frame-content')?.getBoundingClientRect();
    const panels = [...element.querySelectorAll(selector)].filter(panel => {
      const style = getComputedStyle(panel);
      const rect = panel.getBoundingClientRect();
      return panel.getClientRects().length && style.visibility === 'visible' && rect.width > 0 && rect.height > 0;
    }).map(panel => panel.getBoundingClientRect());
    if (!workspace || !panels.length) return null;
    return [
      Math.min(...panels.map(panel => panel.top)) - workspace.top,
      Math.min(...panels.map(panel => panel.left)) - workspace.left,
      workspace.right - Math.max(...panels.map(panel => panel.right)),
      workspace.bottom - Math.max(...panels.map(panel => panel.bottom)),
    ];
  }, selector);
}

async function assertWorkspaceInsets(view, selector) {
  const edges = await measureWorkspaceInsets(view, selector);
  assert(edges?.every(edge => Math.abs(edge - 12) < 1),
    `Expected visible business panels to have 12 px on all workspace edges (top, left, right, bottom). Measured ${JSON.stringify(edges)} for ${selector}`);
  return edges;
}

module.exports = {assertWorkspaceInsets, measureWorkspaceInsets};
