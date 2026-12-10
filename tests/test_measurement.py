import sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from measurement import allocate_paths, pooled, spearman
from shapely.geometry import box, Polygon
class MeasurementTests(unittest.TestCase):
 def test_crossing_and_outside(self):
  a=allocate_paths([[(-1,1),(3,1)]],[box(0,0,1,2),box(1,0,2,2)])
  self.assertAlmostEqual(a[0],1);self.assertAlmostEqual(a[1],1);self.assertAlmostEqual(a[None],2)
 def test_boundary_conserved(self):
  a=allocate_paths([[(1,0),(1,2)]],[box(0,0,1,2),box(1,0,2,2)])
  self.assertAlmostEqual(a[0],1);self.assertAlmostEqual(a[1],1);self.assertAlmostEqual(sum(a.values()),2)
 def test_multipart_and_hole(self):
  p=Polygon([(0,0),(4,0),(4,4),(0,4)],holes=[[(1,1),(3,1),(3,3),(1,3)]])
  a=allocate_paths([[(0,2),(4,2)],[(0,0),(4,0)]],[p]);self.assertAlmostEqual(a[0],6);self.assertAlmostEqual(a[None],2)
 def test_household_pooling_and_missing(self):
  self.assertAlmostEqual(pooled([{'numerator':1,'denominator':2},{'numerator':9,'denominator':90},None]),100*10/92)
  self.assertIsNone(pooled([None,{'numerator':0,'denominator':0}]))
 def test_rank_ties_and_degenerate(self):
  self.assertAlmostEqual(spearman([1,1,3],[2,2,1])[0],-1)
  self.assertIsNone(spearman([1,1],[2,3])[0])
if __name__=='__main__':unittest.main()
