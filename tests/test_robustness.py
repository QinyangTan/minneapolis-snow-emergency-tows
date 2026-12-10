import sys,unittest,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from fp4_robustness import analyze,possible_types,ROOT
class RobustnessTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.story=json.loads((ROOT/'static/data/story.json').read_text(encoding='utf-8'));cls.geo=json.loads((ROOT/'static/data/neighborhoods.geojson').read_text(encoding='utf-8'));cls.summary=json.loads((ROOT/'static/data/summary.json').read_text(encoding='utf-8'));cls.result=analyze(cls.story,cls.geo,cls.summary)
 def test_omissions_reconcile_independent_counts(self):
  self.assertEqual(len(self.result['omitEvents']),9)
  for o in self.result['omitEvents']:
   expected=sum(f['properties']['byEvent'][o['id']]['total'] for f in self.geo['features']);self.assertEqual(o['removedMapped'],expected);self.assertEqual(o['remainingMapped'],5355-expected)
 def test_reliable_membership_and_bounds(self):
  for row in self.result['indicators']:
   eligible=[h for h in self.story['neighborhoods'] if h.get('acs',{}).get(row['key']) and h['acs'][row['key']]['reliability'] in ('High','Medium') and h['streetKm']>0]
   self.assertEqual(row['reliableN'],len(eligible));self.assertLessEqual(row['omitMin'],row['omitMax'])
 def test_threshold_groups_partition(self):
  self.assertEqual(len(self.result['thresholds']),8)
  for s in self.result['thresholds']:
   self.assertEqual(sum(g['neighborhoods'] for g in s['groups']),86);self.assertAlmostEqual(sum(g['snowShare'] for g in s['groups']),100);self.assertAlmostEqual(sum(g['streetShare'] for g in s['groups']),100)
 def test_envelope_includes_point_and_missing_is_not_zero(self):
  for h in self.story['neighborhoods']:
   p=possible_types(h)
   if p is not None:self.assertIn(h['type'],p)
  h=dict(self.story['neighborhoods'][0],acs={});self.assertIsNone(possible_types(h))
if __name__=='__main__':unittest.main()
