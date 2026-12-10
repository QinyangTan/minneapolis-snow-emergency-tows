import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from spatial_join import SpatialIndex
from build_profiles import audit_event,rule_day
from shapely.geometry import box
class ProfilesTest(unittest.TestCase):
 def test_boundary_missing_and_outside(self):
  i=SpatialIndex({'a':box(0,0,1,1),'b':box(1,0,2,1)})
  self.assertEqual(i.assign(.5,.5),('a',None));self.assertEqual(i.assign(1,.5),(None,'boundary ambiguity'));self.assertEqual(i.assign(None,0),(None,'missing coordinates'));self.assertEqual(i.assign(400,0),(None,'invalid coordinates'));self.assertEqual(i.assign(20,20),(None,'outside boundary'))
 def test_day_aliases(self):
  self.assertEqual(rule_day({'Day_identi':'Day 2'}),2);self.assertIsNone(rule_day({'Day':0}));self.assertIsNone(rule_day({'Day':True}))
 def test_unavailable_is_not_zero(self):
  event=dict(id='test',name='test',start='2020-01-01',winter='2019/20',tows=3,snowMm=1,day1=1,day2=1,day3=1,sourceFile='missing-fixture')
  raw={'spatialReference':{'wkid':4326},'features':[{'attributes':{'OBJECTID':i,'Day':i},'geometry':None} for i in [1,2,3]]}
  r=audit_event(event,raw,SpatialIndex({'a':box(0,0,1,1)}),.8);self.assertFalse(r['available']);self.assertIsNone(r['neighborhoods']);self.assertEqual(r['unmatched'],3)
  for f in raw['features']:f['geometry']={'x':.5,'y':.5}
  r=audit_event(event,raw,SpatialIndex({'a':box(0,0,1,1)}),.8);self.assertTrue(r['available']);self.assertEqual(r['mapped'],3)
  raw['features'][0]['attributes']['OBJECTID']=2;self.assertFalse(audit_event(event,raw,SpatialIndex({'a':box(0,0,1,1)}),.8)['available'])
if __name__=='__main__':unittest.main()
