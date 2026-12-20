/**
 * Run: node golden.cjs suite.html /path/to/_site/simulator [chromium firefox webkit]
 * Pass - for the Lab directory to exercise the suite's bundled v2 source only.
 * No network access is needed. Browser requests are fulfilled from local files.
 * The checked-in hash fixture is read only. Never update it to silence a failure.
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require('playwright');

const seed = '0x51e1d';
const cases = {
  v1: { schema: 'qoft-simulator-session/v1', frames: 96, end: '841715be' },
  v2: { schema: 'state-dynamics-session/v2', frames: 116, end: '3ff3c984' },
};
const origin = 'http://127.0.0.1';
const names = ['chromium', 'firefox', 'webkit'];

function checkHashes(label, expected, actual) {
  assert(Array.isArray(actual), label + ': missing hash array');
  for (let i = 0; i < Math.max(expected.length, actual.length); i++) {
    if (actual[i] !== expected[i]) {
      const where = i === 0 ? 'initial state' : 'step ' + (i - 1);
      throw Error(label + ': first differing hash at ' + where + ' (hashes[' + i +
        ']), expected ' + (expected[i] ?? '<end>') + ', got ' + (actual[i] ?? '<end>'));
    }
  }
}

function checkSession(id, data, golden) {
  const c = cases[id];
  checkHashes(id, golden[id].hashes, data.hashes);
  assert.equal(data.schemaVersion, c.schema, id + ': wrong session format');
  assert.equal(data.seedInput, seed, id + ': wrong seed');
  assert.equal(data.frameCount, c.frames, id + ': wrong frame count');
  assert.equal(data.frames.length, c.frames);
  assert.equal(data.hashes.length, c.frames + 1, id + ': include the initial state');
  assert.equal(data.hashes.at(-1), c.end, id + ': terminal hash mismatch');
  assert.equal(id === 'v1' ? data.psiHash : data.stateHash, c.end, id + ': snapshot hash');
  assert.equal(data.stimulusSchedule.length, c.frames);
  assert(data.stimulusSchedule.every(s => s === 'periodic'), id + ': expected periodic input');
}

async function download(page, button) {
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const stream = await file.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

// This fallback only checks the copy shipped inside the suite. A complete CI
// run supplies a Lab build and exercises its real step and export buttons.
async function bundledV2(page, html) {
  const json = html.match(/<script type="application\/json" id="views">(.*?)<\/script>/s);
  assert(json, 'Missing suite views');
  const bb = JSON.parse(json[1]).blackbox.html;
  const start = bb.indexOf("const SDV2 = (() => {");
  const stop = bb.indexOf('function demo() {', start);
  assert(start >= 0 && stop > start, 'Cannot locate the embedded v2 session module');
  const script = bb.slice(start, stop) + 'return createSession;})();';
  await page.goto('about:blank');
  await page.addScriptTag({ content: script });
  const serialized = await page.evaluate(({ seed, frames }) => {
    const session = SDV2({ seed, config: { stimulus: 'periodic' } });
    session.stepMany(frames);
    return JSON.stringify(session.exportData());
  }, { seed, frames: cases.v2.frames });
  return Buffer.from(serialized);
}

async function run(name, suiteFile, labDir, golden) {
  const engine = playwright[name];
  const executablePath = process.env[name.toUpperCase() + '_PATH'] || engine.executablePath();
  const browser = await engine.launch({ executablePath, headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1360, height: 900 }, acceptDownloads: true, serviceWorkers: 'block',
    });
    context.setDefaultTimeout(15000);
    const errors = [];
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    await context.route('**/*', route => {
      const req = route.request();
      const u = new URL(req.url());
      if (u.origin === origin && req.method() === 'GET' && !u.search) {
        if (u.pathname === '/suite.html') return route.fulfill({ path: suiteFile });
        if (labDir && /^\/lab\/(index\.html|assets\/[\w.-]+\.(css|js))$/.test(u.pathname)) {
          return route.fulfill({ path: path.join(labDir, u.pathname.slice(5)) });
        }
      }
      // The Lab stylesheet imports a web font. Keep this numerical check offline.
      if (u.origin === 'https://fonts.googleapis.com' && u.pathname === '/css2' &&
          req.resourceType() === 'stylesheet' && req.frame().url() === origin + '/lab/index.html') {
        return route.fulfill({ contentType: 'text/css', body: '' });
      }
      errors.push('Unexpected request ' + u.origin + u.pathname);
      return route.abort();
    });

    const page = await context.newPage();
    await page.goto(origin + '/suite.html');
    const sim = page.frameLocator('#simulator');
    const bb = page.frameLocator('#blackbox');
    const v1Bytes = await download(page, sim.locator('#export'));
    const v1 = JSON.parse(v1Bytes);
    checkSession('v1', v1, golden);
    await sim.locator('#inspectBB').click();
    const button = label => bb.getByRole('button', { name: label, exact: true });
    await button('Generate Report').click();
    const report = JSON.parse(await download(page, bb.getByRole('dialog').getByRole('button', { name: 'JSON', exact: true })));
    assert(Buffer.from(report.originalBase64, 'base64').equals(v1Bytes), 'v1 handoff changed the original');
    verifyReplay(name, 'v1', report.report.replay, 'pass');
    await bb.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

    const lab = await context.newPage();
    let v2Bytes;
    if (labDir) {
      await lab.goto(origin + '/lab/index.html');
      await lab.locator('#step-button').evaluate((el, count) => {
        for (let i = 0; i < count; i++) el.click();
      }, cases.v2.frames);
      v2Bytes = await download(lab, lab.locator('#export-button'));
    } else {
      console.log(name + ': suite-only v2 source, Lab export is not tested');
      v2Bytes = await bundledV2(lab, fs.readFileSync(suiteFile, 'utf8'));
    }
    const v2 = JSON.parse(v2Bytes);
    checkSession('v2', v2, golden);
    await bb.locator('#sdmode').click();
    await bb.locator('#sdfile').setInputFiles({
      name: 'golden-v2.json', mimeType: 'application/json', buffer: v2Bytes,
    });
    await bb.locator('#sdanalysis:visible, #sderror:visible').first().waitFor();
    if (await bb.locator('#sderror').isVisible()) throw Error(await bb.locator('#sderror').innerText());
    const analysis = JSON.parse(await download(page, bb.locator('#sdanalysis')));
    assert.equal(analysis.sourceSchema, cases.v2.schema);
    assert.equal(analysis.frameCount, cases.v2.frames);
    verifyReplay(name, 'v2', analysis, 'passed');
    assert((await download(page, bb.locator('#sdoriginal'))).equals(v2Bytes), 'v2 import changed the original');
    assert.deepEqual(errors, [], 'Browser errors or requests outside the local fixtures');
    console.log(name + ' ' + browser.version() + ': verified both original exports');
  } finally {
    await browser.close();
  }
}

function verifyReplay(name, id, replay, field) {
  assert.equal(replay.classification, 'EXACT REPLAY', id + ': classification');
  assert.equal(replay.maxAbsError, 0, id + ': replay error');
  assert.equal(replay.checks.length, 14, id + ': expected 14 session checks');
  for (const c of replay.checks) assert.equal(c[field], true, id + ': ' + c.id);
  const { frames, end } = cases[id];
  console.log(name + ' ' + id + ': ' + frames + ' frames, ' + (frames + 1) +
    ' hashes, final ' + end + ', EXACT REPLAY, maximum error 0, 14/14 session checks');
}

async function main() {
  const [suite = 'suite.html', lab = '-', ...wanted] = process.argv.slice(2);
  const golden = JSON.parse(fs.readFileSync(path.join(__dirname, 'golden.json'), 'utf8'));
  for (const [id, c] of Object.entries(cases)) {
    const g = golden[id];
    assert.equal(g.schema, c.schema);
    assert.equal(g.seed, seed);
    assert.equal(g.stimulus, 'periodic');
    assert.equal(g.frames, c.frames);
    assert.equal(g.hashes.length, c.frames + 1);
    assert(g.hashes.every(x => /^[0-9a-f]{8}$/.test(x)));
    assert.equal(g.hashes.at(-1), c.end);
  }
  for (const name of wanted.length ? wanted : names) {
    assert(names.includes(name), 'Unknown browser ' + name);
    await run(name, path.resolve(suite), lab === '-' ? null : path.resolve(lab), golden);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
