/**
 * node checks/batch.cjs suite.html /path/to/_site/simulator [chromium|firefox|webkit]
 * Real controls, synthetic sources, offline. Downloads only live for this run.
 */
'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const path = require('node:path');
const playwright = require('playwright');
const demo = require('./meter.json');
const origin = 'http://127.0.0.1';
const alternatives = ['selfavg', 'echo', 'random', 'least', 'const', 'negate'];
const arms = ['recall', 'off', ...alternatives];
const measures = ['coherence', 'prediction'];

async function isolate(context, suite, lab, errors) {
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  // Match network requests only. The bundled workers and downloads use blob URLs.
  await context.route(/^https?:/, route => {
    const request = route.request();
    const u = new URL(request.url());
    if (request.method() === 'GET' && u.origin === origin && !u.search) {
      if (u.pathname === '/suite.html') return route.fulfill({ path: suite });
      if (/^\/lab\/(index\.html|batch\.js|assets\/[\w.-]+\.(css|js))$/.test(u.pathname)) {
        return route.fulfill({ path: path.join(lab, u.pathname.slice(5)) });
      }
    }
    // Resolve the existing Lab stylesheet import locally, without loading fonts.
    if (u.origin === 'https://fonts.googleapis.com' && u.pathname === '/css2' &&
        request.resourceType() === 'stylesheet' && request.frame().url() === origin + '/lab/index.html') {
      return route.fulfill({ contentType: 'text/css', body: '' });
    }
    errors.push('Blocked request ' + u.origin + u.pathname);
    return route.abort();
  });
}

async function download(page, button, suffix) {
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()]);
  assert(file.suggestedFilename().startsWith('research-batch-'), 'Expected a batch export');
  assert(file.suggestedFilename().endsWith(suffix), 'Expected ' + suffix + ' download');
  const stream = await file.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function openBatch(scope) {
  await scope.locator('#open-batch').click();
  const host = scope.locator('#batch-host');
  await host.locator('#loadManifest:enabled').waitFor();
  return id => host.locator('#' + id);
}

async function finish(ui) {
  await ui('results:visible').or(ui('error:visible')).first().waitFor({ timeout: 120000 });
  assert.equal(await ui('error').textContent(), '', 'Batch reported an error');
  await ui('chart').locator('svg').waitFor();
}

// The demo prompt, alternatives and probability streams must stay in memory.
// Reject raw Meter field names even if a future export nests them in metadata.
function checkPrivacy(obj) {
  if (!obj || typeof obj !== 'object') return;
  for (const [key, value] of Object.entries(obj)) {
    assert(!/^(token(s|Text|Id)?|text|prompt|top|top_?logprobs|logp|logprobs?|probs?|probabilit(y|ies)|latent|stimulusSchedule|schedule|frames?|ms|runs)$/i.test(key),
      'Manifest contains private source fields');
    if (key === 'stimulus') assert.equal(typeof value, 'string', 'Expected only a stimulus mode');
    checkPrivacy(value);
  }
}

async function checkControls(ui, manifest) {
  const { controls, controlAudit, seeds, summary } = manifest;
  assert.deepEqual(Object.keys(controls).sort(), [...arms].sort(), 'Expected all eight arms');
  const panel = ui('control-results');
  await panel.waitFor();
  const label = 'Input-tracking error (identity forecast)';
  assert.equal(await ui('primary').locator('option[value="prediction"]').textContent(), label);
  assert((await ui('controlGuide').textContent()).includes(label));
  assert((await ui('metricRows').locator('button[value="prediction"]').textContent()).includes(label));
  assert.match(await panel.locator('thead').textContent(), /Input tracking/);
  assert.doesNotMatch(await panel.textContent(), /external|prediction error/i);
  assert(manifest.prediction.startsWith(label));
  assert.equal(await ui('resultTitle').innerText(), seeds.length + ' seeds included · 0 excluded');
  const rows = await panel.locator('tr[data-control]:visible').evaluateAll(elements => elements.map(row => ({
    key: row.dataset.control,
    mean: row.querySelector('.control-mean').textContent.trim(),
    negative: row.querySelector('.control-negative').textContent.trim(),
    prediction: row.querySelector('.control-error').textContent.trim(),
    intervals: Array.from(row.querySelectorAll('.control-ci'), el => el.textContent.trim()),
  })));
  assert.deepEqual(rows.map(r => r.key).sort(), [...arms].sort(), 'Displayed arms');
  for (const row of rows) {
    const arm = controls[row.key];
    for (const metric of measures) {
      const s = arm[metric];
      assert.equal(s.n, seeds.length);
      assert(Number.isFinite(s.mean));
      assert(Number.isInteger(s.negative) && s.negative >= 0 && s.negative <= s.n);
      assert.equal(s.ci.length, 2);
      assert(s.ci.every(Number.isFinite) && s.ci[0] <= s.ci[1], 'Invalid interval');
      if (row.key === 'recall') {
        assert.equal(s.mean, 0, 'Recall ON minus itself');
        assert.equal(s.negative, 0);
        assert.deepEqual(s.ci, [0, 0]);
      }
      if (row.key === 'off') assert.deepEqual(s, summary[metric], 'OFF must match the main comparison');
    }
    assert.equal(row.mean, arm.coherence.mean.toFixed(6), row.key + ' displayed coherence');
    assert.equal(row.negative, String(arm.coherence.negative), row.key + ' displayed negative seeds');
    assert.equal(row.prediction, arm.prediction.mean.toFixed(6), row.key + ' displayed tracking error');
    assert.deepEqual(row.intervals, measures.map(metric =>
      '[' + arm[metric].ci.map(value => value !== 0 && Math.abs(value) < 1e-6
        ? value.toExponential(3) : value.toFixed(6)).join(', ') + ']'), row.key + ' displayed intervals');
  }
  if (manifest.source.type === 'demo') {
    const steps = demo.pairedStepsPerSeed * demo.nSeeds;
    assert.equal(controlAudit.active, steps);
    assert.equal(controlAudit.matched, alternatives.length * steps);
  }
  assert(Number.isFinite(controlAudit.maxNormError) &&
    controlAudit.maxNormError >= 0 && controlAudit.maxNormError <= 1e-14, 'Control norm mismatch');
}

function checkExports(manifest, csv) {
  assert.equal(manifest.schemaVersion, 'research-batch/v1');
  assert.equal(manifest.rowsSha256, createHash('sha256').update(csv).digest('hex'), 'CSV checksum');
  assert.equal(manifest.source.steps, 160);
  assert.equal(manifest.plan.primary, demo.metric);
  assert.equal(manifest.plan.intervention, 'recall');
  assert.equal(manifest.bootstrap.resamples, demo.resamples);
  assert.equal(manifest.bootstrap.seed, demo.bootstrapSeed);
  assert.deepEqual(manifest.excluded, []);
  const { seeds, plan, controls, controlAudit } = manifest;
  const isDemo = manifest.source.type === 'demo';
  if (isDemo) {
    assert.equal(manifest.source.kind, 'meter');
    assert.equal(plan.k, demo.recallOffAfterStep);
    assert.deepEqual([plan.a, plan.b], demo.window);
    assert.deepEqual(seeds, Array.from({ length: demo.nSeeds }, (_, i) => i + demo.observerSeeds[0]));
  }
  checkPrivacy(manifest);
  const text = csv.toString('utf8');
  const sentinel = /Artificial example for local playback| (amber|indigo|jade|coral|violet)\b|-2\.99573227355/i;
  assert(!sentinel.test(text) && !sentinel.test(JSON.stringify(manifest)), 'Raw demo data exported');
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const fields = header.split(',');
  const metrics = ['coherence','confidence','update','drift','entropy','events','distance','prediction'];
  const details = ['coherence','prediction','deltaCoherence','deltaPrediction','hash'];
  const columns = ['seed','status','verified','baselineHash','interventionHash','baselineEvents',
    'interventionEvents', ...metrics.flatMap(k => ['baseline_' + k,'intervention_' + k,'delta_' + k]),
    'deltaEvents','pairedSteps','reason','matched','active','maxNormError',
    ...alternatives.flatMap(arm => details.map(k => arm + '_' + k))];
  assert.deepEqual(fields.slice().sort(), columns.sort(), 'Unexpected CSV columns');
  assert.equal(lines.length, seeds.length);
  const deltas = Object.fromEntries(arms.map(key => [key, { coherence: [], prediction: [] }]));
  const audit = { matched: 0, active: 0, maxNormError: 0 };
  for (const [i, line] of lines.entries()) {
    const cells = line.split(',');
    assert.equal(cells.length, fields.length);
    const value = key => cells[fields.indexOf(key)];
    assert.equal(value('seed'), String(seeds[i]));
    for (const key of fields) {
      if (key.endsWith('Hash') || key.endsWith('_hash')) assert(/^[0-9a-f]{8}$/.test(value(key)));
      else if (key === 'status') assert.equal(value(key), 'included');
      else if (key === 'verified') assert.equal(value(key), 'false');
      else if (key === 'reason') assert.equal(value(key), '');
      else if (key === 'pairedSteps') assert.equal(value(key), String(plan.b - plan.a + 1));
      else assert(value(key) !== '' && Number.isFinite(Number(value(key))), 'CSV numeric column ' + key);
    }
    if (isDemo) {
      assert(Number(value('delta_coherence')) < 0, 'Nonnegative CSV delta for seed ' + seeds[i]);
      assert.equal(Number(value('active')), demo.pairedStepsPerSeed);
      assert.equal(Number(value('matched')), alternatives.length * demo.pairedStepsPerSeed);
    }
    audit.active += Number(value('active'));
    audit.matched += Number(value('matched'));
    audit.maxNormError = Math.max(audit.maxNormError, Number(value('maxNormError')));
    for (const metric of measures) {
      const baseline = Number(value('baseline_' + metric));
      const suffix = metric === 'coherence' ? 'deltaCoherence' : 'deltaPrediction';
      for (const arm of arms) {
        const delta = arm === 'recall' ? 0 :
          Number(value(arm === 'off' ? 'delta_' + metric : arm + '_' + suffix));
        const level = arm === 'recall' ? baseline :
          Number(value((arm === 'off' ? 'intervention' : arm) + '_' + metric));
        assert(Math.abs(delta - (level - baseline)) <= 1e-12, arm + ' CSV delta vs ON at seed ' + seeds[i]);
        deltas[arm][metric].push(delta);
      }
    }
  }
  assert.deepEqual(audit, controlAudit, 'CSV control audit');
  for (const arm of arms) for (const metric of measures) {
    const values = deltas[arm][metric];
    const s = controls[arm][metric];
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    assert(Math.abs(mean - s.mean) <= 1e-12, arm + ' CSV mean ' + metric);
    assert.equal(values.filter(value => value < 0).length, s.negative, arm + ' CSV negative ' + metric);
    if (isDemo && arm === 'off' && metric === 'coherence') {
      assert.equal(mean.toFixed(6), demo.meanDelta6, 'CSV mean coherence delta');
    }
  }
}

async function recall(context, prior) {
  const page = await context.newPage();
  await page.goto(origin + '/suite.html#recall');
  const ui = await openBatch(page.frameLocator('#recall'));
  if (prior) {
    await ui('manifestFile').setInputFiles({
      name: 'demo.json', mimeType: 'application/json', buffer: prior.bytes,
    });
  } else {
    await ui('demo').click();
    assert(await ui('run').isDisabled(), 'Choose a primary metric before running');
    await ui('primary').selectOption(demo.metric);
  }
  await ui('run:enabled').waitFor();
  const fields = {
    primary: demo.metric, intervention: 'recall', seedType: 'range',
    start: demo.observerSeeds[0], end: demo.observerSeeds[1],
    k: demo.recallOffAfterStep, a: demo.window[0], b: demo.window[1],
    bootstrapSeed: demo.bootstrapSeed,
  };
  for (const [key, value] of Object.entries(fields)) {
    assert.equal(await ui(key).inputValue(), String(value), 'Demo ' + key);
  }
  await ui('run').click();
  await finish(ui);
  assert.equal(await ui('mean').textContent(), demo.meanDelta6, 'Displayed demo mean');
  assert.equal(await ui('n').textContent(), String(demo.nSeeds), 'Displayed demo size');
  assert.equal(await ui('negative').textContent(), String(demo.negative), 'Displayed negative seeds');
  if (prior) assert.equal(await ui('matched').textContent(), 'Results match the manifest.');
  const bytes = await download(page, ui('json'), '.json');
  const manifest = JSON.parse(bytes);
  assert.equal(manifest.source.type, 'demo');
  const summary = manifest.summary.coherence;
  assert.equal(summary.mean.toFixed(6), demo.meanDelta6, 'Demo mean coherence delta');
  assert.equal(summary.n, demo.nSeeds);
  assert.equal(summary.negative, demo.negative);
  const csv = await download(page, ui('csv'), '.csv');
  checkExports(manifest, csv);
  await checkControls(ui, manifest);
  if (prior) {
    assert.deepEqual(manifest.summary, prior.manifest.summary, 'Manifest summary changed');
    assert.deepEqual(manifest.controls, prior.manifest.controls, 'Control summaries changed');
    assert.deepEqual(manifest.controlAudit, prior.manifest.controlAudit, 'Control audit changed');
    assert(csv.equals(prior.csv), 'Per-seed CSV changed on rerun');
  }
  console.log('Recall', prior ? 'rerun' : 'demo', summary.n, 'seeds, mean',
    summary.mean.toFixed(6), summary.negative, 'negative');
  await page.close();
  return { bytes, manifest, csv };
}

async function runLab(context, fallback) {
  const page = await context.newPage();
  if (fallback) await page.addInitScript(() => {
    Object.defineProperty(window, 'Worker', { value: undefined });
  });
  await page.goto(origin + '/lab/index.html');
  assert.equal(await page.locator('#status-tick').textContent(), '0');
  const hash = await page.locator('#status-hash').textContent();
  const ui = await openBatch(page);
  await ui('current[aria-pressed=true]').waitFor();
  assert.equal(await ui('length').inputValue(), '160');
  assert.equal(await ui('b').inputValue(), '159');
  await ui('end').fill('2');
  // Commit the edit before Playwright selects the metric. Otherwise WebKit
  // can scroll on blur between pointer down and pointer up on the run button.
  await ui('end').blur();
  await ui('primary').selectOption('coherence');
  await ui('run:enabled').waitFor();
  if (fallback) {
    // Cancel synchronously to avoid racing a short run on a fast CPU.
    await ui('run').evaluate(button => {
      button.click();
      button.getRootNode().querySelector('#cancel').click();
    });
    await ui('resume:enabled').waitFor();
    assert.equal(await ui('stage').textContent(), 'Batch cancelled');
    assert(await ui('results').isHidden(), 'Cancelled work must not produce a report');
    await ui('resume').click();
  } else {
    await ui('run').click();
  }
  await finish(ui);
  const data = JSON.parse(await download(page, ui('json'), '.json'));
  assert.equal(data.source.type, 'lab');
  assert.equal(data.source.kind, 'v2');
  assert.equal(data.source.steps, 160);
  assert.deepEqual(data.seeds, [0, 1, 2]);
  assert.deepEqual(data.excluded, []);
  assert.equal(data.summary.coherence.n, 3);
  checkExports(data, await download(page, ui('csv'), '.csv'));
  await checkControls(ui, data);
  assert.equal(data.execution, fallback ? 'main thread' : 'workers');
  assert((await ui('status').textContent()).includes(data.execution), 'Missing execution status');
  assert.equal(await page.locator('#status-tick').textContent(), '0');
  assert.equal(await page.locator('#status-hash').textContent(), hash, 'Batch changed the live Lab state');
  // Reopening an unchanged Lab retains results. Advancing it must replace
  // the previous snapshot and its analysis window.
  await page.locator('#leave-batch').click();
  await openBatch(page);
  await ui('results:visible').waitFor();
  await page.locator('#leave-batch').click();
  for (let i=0;i<3;i++) await page.locator('#step-button').click();
  await openBatch(page);
  await ui('results').waitFor({state:'hidden'});
  assert.equal(await ui('b').inputValue(), '2');
  console.log('Lab', data.execution, '3 seeds, 160 steps', fallback ? 'cancelled and resumed' : '');
  await page.close();
  return data;
}

async function main() {
  const [suite, lab, name = 'chromium'] = process.argv.slice(2);
  assert(suite && lab, 'Supply suite.html and the built Lab folder');
  assert(['chromium', 'firefox', 'webkit'].includes(name), 'Unsupported browser');
  assert.equal(demo.nSeeds, 256);
  assert.equal(demo.negative, 256);
  assert.equal(demo.meanDelta6, '-0.045182');
  const engine = playwright[name];
  const executablePath = process.env[name.toUpperCase() + '_PATH'] || engine.executablePath();
  const browser = await engine.launch({ headless: true, executablePath });
  try {
    console.log(name, browser.version());
    const context = await browser.newContext({
      viewport: { width: 1360, height: 900 }, acceptDownloads: true, serviceWorkers: 'block',
    });
    context.setDefaultTimeout(15000);
    const errors = [];
    await isolate(context, path.resolve(suite), path.resolve(lab), errors);
    const original = await recall(context);
    await recall(context, original);
    const native = await runLab(context, false);
    const fallback = await runLab(context, true);
    assert.deepEqual(fallback.summary, native.summary, 'Fallback summary changed');
    assert.deepEqual(fallback.controls, native.controls, 'Fallback controls changed');
    assert.deepEqual(fallback.controlAudit, native.controlAudit, 'Fallback audit changed');
    assert.equal(fallback.rowsSha256, native.rowsSha256, 'Fallback CSV changed');
    await context.close();
    assert.deepEqual(errors, [], 'Unexpected browser errors or requests');
    console.log('Batch integration passed');
  } finally {
    await browser.close();
  }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { isolate, origin };
