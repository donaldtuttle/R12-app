/**
 * node checks/inputs.cjs path/to/recall.html [chromium|firefox|webkit]
 * Only the supplied standalone app and synthetic inputs generated in memory.
 * No external requests. Playwright keeps downloads in its temporary context.
 */
'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const playwright = require('playwright');
const origin = 'http://127.0.0.1/recall.html';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const file = obj => Buffer.from(JSON.stringify(obj));
const sentinel = 'PRIVATE_FIXTURE_74D3';
const expected = { v1: [96, '841715be'], v2: [116, '3ff3c984'] };

async function generate(context, html) {
  // Use the exact native modules from the supplied app in a separate page.
  // Do not add instrumentation to the application page under test.
  const i = html.indexOf('const v1 = (() => {', html.indexOf('function createCore()'));
  const j = html.indexOf('  const modes = [', i);
  assert(i >= 0 && j > i, 'Native source boundary missing');
  const page = await context.newPage();
  await page.addScriptTag({ content: '(() => {\n' + html.slice(i, j) +
    '\nwindow.fixtureEngines = { v1, v2, meter }; })();' });
  const fixtures = await page.evaluate(expected => {
    const engines = window.fixtureEngines;
    const data = { meter: engines.meter.syntheticMeter() };
    for (const [kind, [n]] of Object.entries(expected)) {
      const session = engines[kind].createSession({ seed: '0x51e1d', config: { stimulus: 'periodic' } });
      session.stepMany(n);
      data[kind] = session.exportData();
    }
    return JSON.parse(JSON.stringify(data));
  }, expected);
  await page.close();
  for (const [kind, [n, hash]] of Object.entries(expected)) {
    assert.equal(fixtures[kind].hashes.length, n + 1);
    assert.equal(fixtures[kind].hashes.at(-1), hash, 'STOP: ' + kind + ' anchor mismatch');
  }
  assert.equal(fixtures.meter.runs[0].rows.length, 160);
  return fixtures;
}

async function open(context) {
  const page = await context.newPage();
  await page.goto(origin);
  await page.locator('#open-batch').click();
  const ui = id => page.locator('#batch-host #' + id);
  const ready = () => ui('loadManifest:enabled').waitFor();
  const text = id => ui(id).textContent();
  await ready();

  async function select(bytes, manifest = false) {
    await ui(manifest ? 'manifestFile' : 'sourceFile').setInputFiles({
      name: manifest ? 'manifest.json' : sentinel + '.json', mimeType: 'application/json', buffer: bytes,
    });
    await ready();
    return text('error');
  }
  async function source(bytes) {
    assert.equal(await select(bytes), '', 'Synthetic source rejected');
  }
  async function runIndex(index) {
    await ui('sourceRun').selectOption(String(index));
    await ready();
    assert.equal(await text('error'), '');
    assert.equal(await ui('sourceRun').inputValue(), String(index));
  }
  async function plan(seeds, k) {
    await ui('seedType').selectOption('list');
    await ui('list').fill(seeds);
    await ui('list').blur();
    await ui('k').fill(String(k));
    await ui('a').fill(String(k + 1));
    await ui('primary').selectOption('coherence');
  }
  async function download(id) {
    const [d] = await Promise.all([page.waitForEvent('download'), ui(id).click()]);
    assert.equal(d.suggestedFilename(), 'research-batch-coherence.' + id);
    const chunks = [];
    for await (const chunk of await d.createReadStream()) chunks.push(chunk);
    return Buffer.concat(chunks);
  }
  async function run() {
    await ui('run:enabled').click();
    await ready();
    assert.equal(await text('error'), '', 'Batch execution failed');
    await ui('results:visible').waitFor();
    const json = await download('json'), csv = await download('csv');
    const m = JSON.parse(json);
    assert.equal(m.schemaVersion, 'research-batch/v1');
    assert.equal(m.source.type, 'file');
    assert.equal(m.rowsSha256, sha(csv));
    for (const bytes of [json, csv]) {
      assert(!bytes.includes(sentinel), 'Export contains a private marker');
    }
    const [header, ...lines] = csv.toString().trimEnd().split(/\r?\n/);
    const fields = header.split(',');
    assert(!fields.some(k => /token|logp|prob|stimulus|latent|prompt|model/i.test(k)));
    const rows = lines.map(line => {
      const parts = line.split(',');
      assert.equal(parts.length, fields.length);
      return Object.fromEntries(fields.map((key, i) => [key, parts[i]]));
    });
    assert.deepEqual(rows.map(r => Number(r.seed)), m.seeds);
    // Count only requested seeds. A separate warning about an out-of-set
    // source hash must never shrink the displayed sample.
    const excluded = rows.filter(row => row.status === 'excluded').length;
    const n = rows.length - excluded;
    assert(await ui('resultTitle').isVisible());
    assert.equal(await ui('resultTitle').innerText(),
      n + (n === 1 ? ' seed' : ' seeds') + ' included · ' + excluded + ' excluded');
    if (m.controls) {
      assert(await ui('controlN').isVisible());
      assert.equal((await ui('controlN').innerText()).toLowerCase(),
        '8 arms · ' + n + (n === 1 ? ' seed' : ' seeds') + (excluded ? ' · ' + excluded + ' excluded' : ''));
    }
    return { json, csv, m, rows };
  }
  return { source, select, runIndex, plan, run, text, ui, close: () => page.close() };
}

function checkPrivacy(result, rows) {
  const forbidden = /^(token(s|Text|Id)?|prompt|model|top|logp|logprobs?|prob(s|abilities)?|latent|stimulusSchedule|schedule|frames?|ms|runs|rows|recordedRow|inputVectors?|fileName)$/i;
  function visit(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, v] of Object.entries(value)) {
      assert(!forbidden.test(key), 'Private field in manifest');
      if (key === 'stimulus') assert.equal(typeof v, 'string');
      visit(v);
    }
  }
  visit(result.m);
  const outputs = [JSON.stringify(result.m), result.csv.toString()];
  for (const s of outputs) {
    assert(!/Artificial example for local playback|\b(amber|indigo|jade|coral|violet)\b/i.test(s));
    for (const r of rows) {
      assert(!s.includes(JSON.stringify(r.stimulus)), 'Raw stimulus vector leaked');
      assert(!s.includes(JSON.stringify(r.latent)), 'Raw state vector leaked');
      assert(!s.includes(JSON.stringify(r.logp)), 'Token log probability leaked');
      assert(!s.includes(JSON.stringify(r.top)), 'Alternative distribution leaked');
    }
  }
}

async function meterFiles(context, synthetic) {
  const { runs: [run], ...session } = synthetic;
  session.model = sentinel;
  run.prompt = sentinel + ' prompt';
  const first = { ...run, rows: run.rows.slice(0, 80), n: 80 };
  const bytes = file({ ...session, runs: [first, run] });
  const changed = file({ ...session, runs: [first, { ...run, prompt: sentinel + ' changed' }] });
  let app = await open(context);
  await app.source(bytes);
  await app.runIndex(1);
  assert(await app.ui('forkChoice').evaluate(option => option.disabled && option.hidden), 'Meter input changes must be disabled');
  await app.plan('120202, 0, 1', 118);
  const saved = await app.run();
  assert.equal(saved.m.source.digest, sha(bytes), 'Digest must identify the exact selected bytes');
  assert.equal(saved.m.source.runIndex, 1);
  assert.equal(saved.m.source.steps, 160);
  assert.equal(saved.m.source.kind, 'meter');
  assert.equal(saved.m.verified, 0);
  assert.deepEqual(saved.m.excluded, []);
  assert.deepEqual(saved.m.seeds, [120202, 0, 1]);
  checkPrivacy(saved, run.rows);
  await app.close();

  app = await open(context);
  const reject = async () => assert.match(await app.select(saved.json, true), /matching original JSON/i);
  await reject(); // No private source on a fresh page.
  await app.source(changed);
  await app.runIndex(1);
  await reject(); // Same filename, inputs, config and metrics, different private bytes.
  await app.source(bytes);
  await reject(); // Same file, wrong selected run.
  await app.runIndex(1);
  assert.equal(await app.select(saved.json, true), '');
  assert.match(await app.text('status'), /Manifest loaded/);
  const replay = await app.run();
  assert.match(await app.text('matched'), /Results match the manifest/);
  assert.deepEqual(replay.csv, saved.csv);
  assert.deepEqual(replay.m.summary, saved.m.summary);
  assert.equal(replay.m.source.digest, sha(bytes));
  checkPrivacy(replay, run.rows);

  const { rows, ...meta } = run;
  const trace = {
    schema: 'blackbox.trace.v1', params: { meter: { session, run: meta } },
    ticks: rows.map((r, t) => ({
      t, latent: r.latent, rho: r.frame.rho, stable: r.frame.stable,
      detail: { token: r.token, logp: r.logp, P_Conf: r.frame.reflexConf, recordedRow: JSON.stringify(r) },
    })),
  };
  const traceBytes = file(trace);
  await app.source(traceBytes);
  await app.plan('120202, 0, 1', 118);
  const traced = await app.run();
  assert.deepEqual(traced.csv, saved.csv);
  assert.equal(traced.m.source.digest, sha(traceBytes));
  checkPrivacy(traced, rows);
  trace.ticks[10].detail.recordedRow = sentinel;
  const error = await app.select(file(trace));
  assert(error && !error.includes(sentinel), 'Malformed trace leaked parser details');
  await app.close();
  console.log('Private Meter file, source digest, run selection, replay, lossless trace and export privacy passed');
}

async function nativeFiles(context, kind, valid) {
  const app = await open(context);
  const bytes = file(valid);
  await app.source(bytes);
  await app.plan('0x51e1d, 9, 7', 11);
  const original = await app.run();
  assert.equal(original.m.source.kind, kind);
  assert.equal(original.m.source.digest, sha(bytes));
  assert.deepEqual(original.m.seeds, [50505052, 9, 7]);
  assert.equal(original.m.verified, 1);
  assert.deepEqual(original.m.excluded, []);
  assert.equal(original.rows[0].verified, 'true');
  assert.equal(original.rows[0].baselineHash, expected[kind][1], 'STOP: native anchor mismatch');

  const broken = structuredClone(valid);
  broken.hashes[18] = 'ffffffff';
  const bad = file(broken);
  await app.source(bad);
  assert.match(await app.text('sourceWarning'), /step 17.*50505052/);
  await app.plan('0x51e1d, 9, 7', 11);
  const result = await app.run();
  assert.equal(result.m.source.digest, sha(bad));
  assert.equal(result.m.verified, 0);
  assert.equal(result.m.summary.coherence.n, 2);
  assert.equal(result.m.excluded.length, 1);
  assert.equal(result.m.excluded[0].seed, 50505052);
  assert.match(result.m.excluded[0].error, /hash mismatch at step 17/);
  assert.match(await app.text('reasons'), /50505052.*step 17/);
  assert.equal(result.rows[0].status, 'excluded');
  assert.equal(result.rows[0].reason, result.m.excluded[0].error);
  for (const [key, value] of Object.entries(result.rows[0])) {
    if (!['seed','status','reason'].includes(key)) assert.equal(value, '', 'Excluded metric must stay absent');
  }
  assert.deepEqual(result.rows.slice(1), original.rows.slice(1));

  await app.ui('list').fill('9, 7');
  // Commit edits before WebKit scrolls the dialog for a pointer click.
  await app.ui('list').blur();
  const subset = await app.run();
  assert.equal(subset.m.excluded[0].sourceOnly, true);
  assert.deepEqual(subset.rows, original.rows.slice(1));
  assert.deepEqual(subset.m.summary, result.m.summary);
  await app.ui('recorded').click();
  const none = await app.run();
  assert.equal(none.m.summary, null);
  assert.equal(none.rows.length, 1);
  assert.equal(none.rows[0].status, 'excluded');
  assert(await app.ui('distribution').isHidden());

  broken.frames[20].entropy += 0.01;
  assert.match(await app.select(file(broken)), /replay required/i);
  await app.close();
  console.log(kind + ' recorded seed verification, hash-only exclusions, subset, all-excluded and tamper rejection passed');
}

async function main() {
  const [path, name = 'chromium'] = process.argv.slice(2);
  const html = readFileSync(path, 'utf8');
  const browser = await playwright[name].launch({
    executablePath: process.env[name.toUpperCase() + '_PATH'] || playwright[name].executablePath(),
  });
  try {
    const context = await browser.newContext({ acceptDownloads: true, serviceWorkers: 'block' });
    context.setDefaultTimeout(15000);
    const errors = [];
    context.on('page', page => page.on('pageerror', () => errors.push('Page error')));
    await context.route(/^https?:/, route => {
      const request = route.request();
      if (request.url() === origin && request.method() === 'GET') {
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
      }
      errors.push('Unexpected network request');
      return route.abort();
    });
    console.log(name, browser.version());
    const fixtures = await generate(context, html);
    await meterFiles(context, fixtures.meter);
    for (const kind of ['v1', 'v2']) await nativeFiles(context, kind, fixtures[kind]);
    await context.close();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
