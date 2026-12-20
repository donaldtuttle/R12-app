// node screens.cjs suite.html /path/to/_site/simulator /path/to/output [chromium|firefox|webkit]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const pw = require('playwright');

const [, , suiteArg, labArg, outputArg, engineName = 'chromium'] = process.argv;
assert(suiteArg && labArg && outputArg, 'Expected suite.html, built Lab folder, and screenshot folder');
assert(['chromium', 'firefox', 'webkit'].includes(engineName), 'Unsupported browser');
const suite = path.resolve(suiteArg);
const lab = path.resolve(labArg);
const output = path.resolve(outputArg);
const origin = 'http://127.0.0.1';
const views = ['lab', 'simulator', 'blackbox', 'meter', 'recall'];
const sizes = [{width:390, height:844}, {width:1440, height:950}];

async function intercept(route) {
  const req = route.request();
  const u = new URL(req.url());
  if (req.method() === 'GET' && u.origin === origin && !u.search) {
    if (u.pathname === '/suite.html') return route.fulfill({path: suite});
    if (/^\/lab\/(index\.html|assets\/[\w.-]+\.(css|js))$/.test(u.pathname)) {
      return route.fulfill({path:path.join(lab, u.pathname.slice(5))});
    }
  }
  // The existing Lab stylesheet requests a font. Keep the build offline.
  if (u.origin === 'https://fonts.googleapis.com' && u.pathname === '/css2' &&
      req.resourceType() === 'stylesheet' && req.frame().url() === origin + '/lab/index.html') {
    return route.fulfill({contentType:'text/css', body:''});
  }
  return null;
}

async function capture(context, view, viewport) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(origin + (view === 'lab' ? '/lab/index.html' : '/suite.html#' + view));
  const scope = view === 'lab' ? page : page.frameLocator('#' + view);
  if (view === 'lab') {
    await scope.locator('#field-canvas').waitFor();
    assert.equal(await scope.locator('#status-tick').textContent(), '0');
    assert.match(await scope.locator('#status-hash').textContent(), /^[\da-f]{8}$/);
  } else if (view === 'simulator') {
    await scope.locator('#scene').waitFor();
    assert.equal(await scope.locator('#hash').textContent(), '841715be');
  } else if (view === 'blackbox') {
    await scope.getByRole('button', {name:'R¹² demo', exact:true}).click();
    await scope.locator('#root').getByText('EXACT REPLAY',{exact:true}).waitFor();
    await scope.locator('figure[data-plot="chart"]').first().waitFor();
  } else if (view === 'meter') {
    await scope.locator('#plot').waitFor();
    assert.equal(await scope.locator('#seek').inputValue(), '118');
  } else {
    await scope.locator('#stats tr').first().waitFor();
    assert.match(await scope.locator('#source').textContent(), /synthetic/i);
  }
  await page.mouse.move(0, 0);
  const dims = await scope.locator('body').evaluate(async body => {
    const doc = body.ownerDocument;
    await doc.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return [doc.documentElement.clientWidth, doc.documentElement.scrollWidth];
  });
  assert.deepEqual(errors, [], view + ' runtime errors');
  const name = view + '-' + viewport.width + 'x' + viewport.height + '.png';
  const buffer = await page.screenshot({
    path: path.join(output, name), fullPage: false, scale: 'css', animations: 'disabled', caret: 'hide',
  });
  assert.equal(buffer.readUInt32BE(16), viewport.width);
  assert.equal(buffer.readUInt32BE(20), viewport.height);
  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  console.log(name, 'viewport/content width', dims.join('/'), hash);
  await page.close();
}

async function main() {
  const engine = pw[engineName];
  const executablePath = process.env[engineName.toUpperCase() + '_PATH'] || engine.executablePath();
  const browser = await engine.launch({headless:true, executablePath});
  fs.mkdirSync(output, {recursive:true});
  try {
    console.log(engineName, browser.version());
    for (const viewport of sizes) {
      const context = await browser.newContext({
        viewport, deviceScaleFactor:1, locale:'en-US', timezoneId:'UTC',
        colorScheme:'dark', reducedMotion:'reduce', serviceWorkers:'block',
      });
      const blocked = [];
      context.setDefaultTimeout(10000);
      await context.route('**/*', async route => {
        const result = await intercept(route);
        if (result === null) {
          blocked.push(new URL(route.request().url()).pathname);
          await route.abort();
        }
      });
      for (const view of views) await capture(context, view, viewport);
      assert.deepEqual(blocked, [], 'Unexpected resource request');
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(e=>{console.error(e);process.exitCode=1});
