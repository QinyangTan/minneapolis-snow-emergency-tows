import json, math, sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from measurement import canonical_km

class PlatformPrecisionTests(unittest.TestCase):
 def test_observed_windows_linux_lengths_match_at_millimeter_precision(self):
  fixture=json.loads((Path(__file__).parent/'fixtures/measurement-platforms.json').read_text())
  pairs=[(x,y) for row in fixture['rows'] for x,y in zip(row['windows'],row['linux'])]
  pairs.append((fixture['outside']['windows'],fixture['outside']['linux']))
  self.assertTrue(any(x!=y for x,y in pairs))
  for x,y in pairs:
   self.assertEqual(canonical_km(x),canonical_km(y))
   self.assertLessEqual(abs(canonical_km(x)-x),0.000000500001)
 def test_meaningful_changes_remain_visible(self):
  self.assertNotEqual(canonical_km(10.123456),canonical_km(10.123458))
 def test_invalid_measurements_fail(self):
  for value in [math.nan,math.inf,-math.inf,-1]:
   with self.assertRaises(ValueError): canonical_km(value)
