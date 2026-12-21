"""Exploratory MF-6 reanalysis of archived synthetic vectors, 21 December 2026.

Usage: python recency.py PATH_TO_MF6 EMPTY_OUTPUT_DIRECTORY
Requires Python 3 and NumPy. No simulation, training, random numbers or network.
Only summary statistics are written. Do not use Python's -O flag.
"""
import csv
import hashlib
import json
from pathlib import Path
import sys

import numpy as np

MANIFEST = '7599b6c165c13aaa5ccdce206ba9d8eab75eac56290e07a82e6d5fad382b38bc'
SCHEDULES = ['equal', 'both']
REQUESTS = ['standard', 'rival']
PROBES = ['three', 'six', 'shared', 'full']
N = 2048


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def product(x, y):
    # Left-to-right summation as in Batch 1.1.1.
    result = x[..., 0] * y[..., 0]
    for i in range(1, 12):
        result += x[..., i] * y[..., i]
    return result


def alignment(queries, bank):
    q, b = queries[..., None, :], bank[:, :, :, None, None, None, :, :]
    nq, nb = np.sqrt(product(q, q)), np.sqrt(product(b, b))
    numerator = product(q, b)
    valid = (nq >= 1e-9) & (nb >= 1e-9)
    np.divide(numerator, nq * nb, out=numerator, where=valid)
    return np.where(valid, np.clip((numerator + 1) / 2, 0, 1), 0)


def csv_file(out, name, rows):
    with (out / name).open('x', newline='', encoding='utf-8') as stream:
        w = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator='\n')
        w.writeheader()
        w.writerows(rows)


def run(root, out):
    manifest = root / 'results/manifest.json'
    assert digest(manifest) == MANIFEST
    records = json.loads(manifest.read_bytes())['files']
    for name in ['observations.bin', 'metadata.jsonl', 'diagnostics.csv']:
        path = 'results/' + name
        assert digest(root / path) == records[path]
    raw = np.memmap(root / 'results/observations.bin', dtype='<f8', mode='r',
                    shape=(N, 2, 4, 42, 12))
    with (root / 'results/metadata.jsonl').open() as f:
        metadata = [json.loads(line) for line in f]
    assert len(metadata) == len(set(m['unit'] for m in metadata)) == N
    assert all(hashlib.sha256(raw[i].tobytes()).hexdigest() == m['sha256']
               for i, m in enumerate(metadata))
    with (root / 'results/diagnostics.csv').open() as f:
        diag = {r['id']: r for r in csv.DictReader(f)}
    assert len(diag) == 32
    assert np.isfinite(raw).all()
    # Axes: unit, schedule, hidden-sign variant, probe, request, exposure, node.
    queries = raw[:, :, :, 26:].reshape(N, 2, 4, 4, 2, 2, 12)
    scores = alignment(queries, raw[:, :, :, :26])
    best = scores.max(axis=-1)
    winners = np.where(best >= .15, scores.argmax(axis=-1), -1)
    reference = np.array([m['ids'] for m in metadata])
    similarity = np.array([m['similarities'] for m in metadata])
    assert np.array_equal(winners, reference)
    err = np.max(np.abs(np.where(winners < 0, 0, best) - similarity))
    assert err < 5e-15
    assert not (winners < 0).any()
    assert (scores == best[..., None]).sum() == winners.size
    starts = np.array([m['starts'] for m in metadata])
    # A zero-based node j summarizes inputs 12*j+1 to 12*j+12.
    # Verify the last 8 slots cannot overlap either event.
    assert np.all((starts - 1) % 12 == 0)
    assert np.all(starts + [23, 47] <= 216)
    rows, groups, locations = [], [], []
    for c, label in enumerate(SCHEDULES):
        for j, request in enumerate(REQUESTS):
            first = ((starts[:, j] - 1) // 12)[:, None]
            event = (np.arange(26) >= first) & (np.arange(26) < first + (4 if c*j else 2))
            for k, probe in enumerate(PROBES):
                for t, exp in enumerate([1, 11]):
                    w = winners[:, c, :, k, j, t]
                    item = diag[f'{label}_{probe}_{request}_{exp}']
                    hits = np.take_along_axis(event, w, axis=1)
                    assert hits.sum() == int(item['hit'])
                    assert (w == 25).sum() == int(item['newest'])
            s = scores[:, c, :, 1, j, 1, :]
            top = np.where(event[:, None, :], s, -1).max(axis=-1)
            rank = 1 + (s > top[..., None]).sum(axis=-1)
            for earlier in [True, False]:
                mask = (starts[:, j] < starts[:, 1-j]) == earlier
                r = rank[mask]
                locations.append(dict(schedule=label, request=request,
                    position='earlier' if earlier else 'later', calls=r.size,
                    target_wins=int((r == 1).sum()), mean_best_target=f'{top[mask].mean():.9f}',
                    mean_rank=f'{r.mean():.5f}', median_rank=f'{np.median(r):.1f}'))

    def describe(group, data):
        s = data.reshape(N, -1, 26)
        flat = s.reshape(-1, 26)
        w = flat.argmax(axis=1)
        counts = np.bincount(w, minlength=26)
        assert counts.sum() == len(flat)
        margins = np.partition(flat, -2, axis=1)[:, -2:]
        for idx in range(26):
            col = flat[:, idx]
            rows.append(dict(group=group, calls=len(flat), slot=idx+1, stamp=12*(idx+1),
                mean_score=f'{col.mean():.9f}', median_score=f'{np.median(col):.9f}',
                wins=counts[idx], win_pct=f'{counts[idx]*100/len(flat):.6f}'))
        diff = np.diff(flat, axis=1)
        groups.append(dict(group=group, calls=len(flat), newest_wins=counts[-1],
            last_3_wins=counts[-3:].sum(), last_8_wins=counts[-8:].sum(),
            newest_above_oldest=int((flat[:, -1] > flat[:, 0]).sum()),
            units_positive_gap=int(((s[:, :, -1] - s[:, :, 0]).mean(axis=1) > 0).sum()),
            newer_above_previous=int((diff > 0).sum()), adjacent_pairs=diff.size,
            monotone_increasing=int((diff > 0).all(axis=1).sum()),
            last8_newer_above_previous=int((diff[:, -7:] > 0).sum()),
            last8_pairs=7*len(flat),
            median_top_gap=f'{np.median(margins[:, 1] - margins[:, 0]):.9f}'))

    main = scores[:, :, :, 1, :, 1, :]
    describe('six_11', main)
    for c, label in enumerate(SCHEDULES):
        describe(label+'_six_11', main[:, c])
        for j, request in enumerate(REQUESTS):
            describe(label+'_'+request+'_six_11', main[:, c, :, j])
    describe('six_1', scores[:, :, :, 1, :, 0, :])
    describe('all_probes_11', scores[..., 1, :])
    describe('all_calls', scores)
    audit = dict(status='EXPLORATORY', manifest_sha256=MANIFEST,
                 units=N, scores=scores.size, matched_winners=winners.size,
                 minimum_score=round(float(scores.min()), 10), maximum_winner_error=float(err),
                 below_threshold=int((scores < .15).sum()), tied_maxima=0,
                 diagnostic_cells_verified=len(diag))
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        raise FileExistsError('Use a new or empty directory')
    csv_file(out, 'by-slot.csv', rows)
    csv_file(out, 'groups.csv', groups)
    csv_file(out, 'targets.csv', locations)
    (out / 'audit.json').write_text(json.dumps(audit, indent=2)+'\n', encoding='utf-8')


if __name__ == '__main__':
    if not __debug__ or len(sys.argv) != 3:
        raise SystemExit(__doc__)
    run(Path(sys.argv[1]), Path(sys.argv[2]))
