import csv
import json
import unittest
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / 'static' / 'data'


def centered(values):
    # Average the ranks of ties and subtract the common mean rank.
    return [sum(x < v for x in values) + (values.count(v) - len(values)) / 2 for v in values]


def correlation(rows, field):
    a = centered([float(r[field]) for r in rows])
    b = centered([int(r['snowTows']) / float(r['streetKm']) for r in rows])
    return sum(x*y for x, y in zip(a, b)) / (sum(x*x for x in a) * sum(y*y for y in b))**0.5


class ExportTest(unittest.TestCase):
    def test_analysis_from_download(self):
        with (DATA / 'neighborhood-analysis.csv').open(encoding='utf-8', newline='') as f:
            rows = list(csv.DictReader(f))
        self.assertEqual(len({r['neighborhood'] for r in rows}), 87)
        self.assertEqual(sum(int(r['snowTows']) for r in rows), 5355)
        self.assertEqual(sum(int(r['policeStopTows']) for r in rows), 1262)
        for row in rows:
            self.assertAlmostEqual(float(row['perStreetKm']), int(row['snowTows']) / float(row['streetKm']), places=9)
        reference = json.loads((DATA / 'story.json').read_text(encoding='utf-8'))
        for item in reference['robustness']['indicators']:
            field = item['key'] + 'Pct'
            pairs = [r for r in rows if r[field]]
            self.assertEqual(len(pairs), item['n'])
            self.assertAlmostEqual(correlation(pairs, field), item['rho'], places=10)
            subset = [r for r in pairs if r[item['key'] + 'Reliability'] in ('High', 'Medium')]
            self.assertEqual(len(subset), item['reliableN'])
            self.assertAlmostEqual(correlation(subset, field), item['reliableRho'], places=10)
