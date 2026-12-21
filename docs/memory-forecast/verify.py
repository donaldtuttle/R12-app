"""Verify the public tables and selected arithmetic. No simulation or downloads."""
import csv
import hashlib
import json
import math
from datetime import datetime
from pathlib import Path

if not __debug__:
    raise RuntimeError('Enable assertions')

root = Path(__file__).resolve().parent
tables = root / 'tables'
explore = root / 'exploratory' / 'analysis'


def rows(name, folder=tables):
    with (folder / name).open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


def close(x, y):
    assert math.isclose(float(x), float(y), abs_tol=1e-8), (x, y)


records = json.loads((root / 'study-records.json').read_bytes())
assert len(records) == 7
total = 0
for i, (record, count) in enumerate(zip(records, [55, 13, 9, 24, 45, 20, 40]), 1):
    assert record['study'] == f'MEMORY-FORECAST-{i}'
    assert record['registered'] is False and record['owner_seed_attestation'] is None
    assert record['owner_registration'] is None
    assert record['validity'] == 'PASS' and record['excluded'] == 0
    times = [datetime.fromisoformat(record[k].replace('Z', '+00:00')) for k in
             ('local_design_commit_time', 'local_execution_commit_time', 'started_at', 'finished_at')]
    assert times[0] < times[1] < times[2] < times[3]
    for path, digest in record['published_tables_sha256'].items():
        assert hashlib.sha256((tables / path).read_bytes()).hexdigest() == digest, path
    filename = 'contrasts' if 2 <= i <= 5 else 'comparisons'
    tests = rows(f'mf{i}-{filename}.csv')
    assert len(tests) == count
    total += count
    if i == 1:
        for r in tests:
            close(r['percent'], 100 * math.expm1(float(r['mean_r'])))
    if 2 <= i <= 5:
        scores = {'zero': 0.0}
        for r in rows(f'mf{i}-scores.csv'):
            key = r.get('arm', r.get('model'))
            scores[key] = float(r['skill'])
            close(scores[key], 100 * (1 - float(r['mse']) / float(r.get('base', .07236666666666667))))
        for r in tests:
            a, b = ('on', r['arm']) if i == 2 else (r['a'], r['b'])
            close(r['estimate'], scores[a] - scores[b])
    if i == 6:
        diag = {v['id']: v for v in rows('mf6-diagnostics.csv')}
        assert len(diag) == 32
        for r in diag.values():
            assert sum(int(r[k]) for k in ('hit', 'rival', 'other', 'none')) == int(r['n']) == 8192
        for r in tests:
            c, q, metric = r['id'].split('_', 2)
            d = diag[f'{c}_six_{q}_11']
            hit = int(d['hit']) * 100 / int(d['n'])
            size = 4 if c == 'both' and q == 'rival' else 2
            close(r['estimate'], {
                'uniform': hit - size * 100 / 26,
                'majority': hit - 50,
                'swap': hit - int(d['wrong_hit']) * 100 / int(d['n']),
                'sign': float(d['sign']) - 50,
                'sign_swap': float(d['sign']) - float(d['wrong_sign']),
            }[metric])
    if i == 7:
        diag7 = {v['id']: v for v in rows('mf7-diagnostics.csv')}
        assert len(diag7) == 49
        for r in diag7.values():
            assert int(r['n']) == 4096
            assert int(r['prefix']) - int(r['hit']) == int(r['displaced'])
            close(r['specific'], 100 * (int(r['hit']) - int(r['wrong'])) / 4096)
        for r in tests:
            key = {'crowding': 'displaced'}.get(r['measure'], r['measure'])
            diff = float(diag7[r['left']][key]) - float(diag7[r['right']][key])
            close(r['estimate'], diff if key == 'specific' else 100 * diff / 4096)
assert total == 206
by_slot = rows('by-slot.csv', explore)
groups = rows('groups.csv', explore)
assert len(groups) == 10 and len(by_slot) == 260
for group in groups:
    slots = [s for s in by_slot if s['group'] == group['group']]
    assert [int(s['stamp']) for s in slots] == list(range(12, 313, 12))
    wins = [int(s['wins']) for s in slots]
    assert sum(wins) == int(group['calls'])
    assert wins[-1] == int(group['newest_wins'])
    assert sum(wins[-3:]) == int(group['last_3_wins'])
    assert sum(wins[-8:]) == int(group['last_8_wins'])
    for s in slots:
        assert abs(float(s['win_pct']) - int(s['wins']) * 100 / sum(wins)) < 0.00000051
main = next(v for v in groups if v['group'] == 'six_11')
cells = [v for k, v in diag.items() if '_six_' in k and k.endswith('_11')]
assert sum(int(v['newest']) for v in cells) == int(main['newest_wins']) == 10871
assert sum(int(v['n']) for v in cells) == int(main['calls']) == 32768
assert int(main['last_8_wins']) == 26081
for d in cells:
    c, _, q, _ = d['id'].split('_')
    halves = [v for v in rows('targets.csv', explore) if v['schedule'] == c and v['request'] == q]
    assert sum(int(v['target_wins']) for v in halves) == int(d['hit'])
    assert sum(int(v['calls']) for v in halves) == int(d['n'])
print('PASS: 7 study records, 206 comparison rows, 10 exploratory groups and 260 slot rows.')
