import sys,tempfile,unittest,shutil,os
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from data_pipeline import ROOT,publish,reconcile,digest,verify_inputs
class PipelineTests(unittest.TestCase):
 def test_profiles_reconcile(self):
  checks=reconcile(ROOT);self.assertEqual(checks['mainNeighborhoodEventChecks'],783);self.assertEqual(checks['mappableEvents'],28)
 def test_source_inventory_locked(self):self.assertGreater(len(verify_inputs()['files']),40)
 def test_partial_write_rolls_back(self):
  directory=ROOT/'artifacts/pipeline-tests';directory.mkdir(parents=True,exist_ok=True);temp=Path(tempfile.mkdtemp(dir=directory)).resolve()
  self.assertTrue(temp.is_relative_to(directory.resolve()))
  try:
   src=temp/'stage';dest=temp/'out';src.mkdir();dest.mkdir()
   for name in ['a','b']:(src/name).write_text('new');(dest/name).write_text('old')
   replace=os.replace;calls=0
   def fail_once(a,b):
    nonlocal calls
    calls+=1
    if calls==2:raise OSError('simulated replacement failure')
    return replace(a,b)
   with patch('data_pipeline.os.replace',fail_once):
    with self.assertRaises(OSError):publish(src,dest,['a','b'])
   self.assertEqual((dest/'a').read_text(),'old');self.assertEqual((dest/'b').read_text(),'old');self.assertEqual(len(list(dest.iterdir())),2)
  finally:
   if not temp.is_relative_to(directory.resolve()) or temp==directory.resolve():raise RuntimeError('Unsafe test cleanup')
   shutil.rmtree(temp)
if __name__=='__main__':unittest.main()
