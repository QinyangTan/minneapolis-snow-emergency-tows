"""Single offline data entry point. lock -> build -> check. No network acquisition.
All generation happens in a staging checkout before validated outputs replace public files.
"""
import argparse,hashlib,json,os,shutil,subprocess,sys,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
LOCK='config/source-lock.json'
RECEIPT='config/data-release.json'
def digest(path):return hashlib.sha256(path.read_bytes().replace(b'\r\n',b'\n')).hexdigest()
def load(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def dump(path,value):path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def input_paths():
 profile=load(ROOT/'config/data-profiles.json')
 files=['config/data-profiles.json',profile['boundaryFile'],'datasetsForFP2/raw/city/PW_Street_Centerline__0.json','datasetsForFP2/prepared/city_acs2024_observations.json','output/fp4-measurement/baseline-story.json']
 files += [e['sourceFile'] for e in profile['events']]
 files += [p.relative_to(ROOT).as_posix() for folder in ['datasetsForFP2/prepared/web-inputs','demo/data/raw'] for p in (ROOT/folder).rglob('*') if p.is_file()]
 return sorted(set(files))
def code_paths():return sorted([p.relative_to(ROOT).as_posix() for folder in ['scripts','demo/scripts'] for p in (ROOT/folder).glob('*.py')]+['scripts/build-data-manifest.mjs','src/lib/dataContract.mjs','src/lib/historyContract.mjs','scripts/check-data-release.mjs','scripts/build-google-maps-extension.mjs'])
def verify_inputs():
 profile=load(ROOT/'config/data-profiles.json')
 if profile.get('schemaVersion')!=1 or profile.get('extension')!={'inherits':'main'}:raise ValueError('Unsupported profile schema or extension inheritance; review adapters before changing scope')
 lock=load(ROOT/LOCK)
 if set(lock['files'])!=set(input_paths()):raise ValueError('Input inventory changed; review profiles and refresh source lock explicitly')
 for p,expected in lock['files'].items():
  if digest(ROOT/p)!=expected:raise ValueError('Frozen source changed: '+p)
 return lock

def reconcile(stage):
 profile=load(stage/'config/data-profiles.json');history=load(stage/'static/data/history.json');main=load(stage/'static/data/neighborhoods.geojson');demo=load(stage/'demo/public/data/snow-emergencies.json');summary=load(stage/'static/data/summary.json');byhistory={e['id']:e for e in history['events']};bydemo={e['event']['id']:e for e in demo['events']};matches=0
 for p in profile['demo']:
  d=bydemo[p['id']];h=byhistory[p['historyId']]
  if d['event']['total']!=h['tows'] or d['event']['dayTotals']!=h['dayTotals'] or d['quality']['matched']!=h['mapped']:raise ValueError('3D/historical event mismatch: '+p['id'])
  counts={n['name']:n['days'] for n in h['neighborhoods']}
  for n in d['neighborhoods']:
   if n['counts']!=counts[n['name']]:raise ValueError('3D neighborhood mismatch: '+p['id']+' / '+n['name'])
 for p in profile['main']:
  h=byhistory[p['historyId']];lookup={n['name']:n['days'] for n in h['neighborhoods']}
  for f in main['features']:
   d=f['properties']['byEvent'][p['id']]
   if [d['days'][str(i)] for i in [1,2,3]]!=lookup[f['properties']['name']]:raise ValueError('Main neighborhood mismatch')
   matches+=1
 if summary['total']!=sum(byhistory[p['historyId']]['tows'] for p in profile['main']):raise ValueError('Main total mismatch')
 bridge=load(stage/'demo/public/data/bridge.json');collection_bridge=bydemo['bridge-2025']
 if {n['name']:n['counts'] for n in bridge['neighborhoods']}!={n['name']:n['counts'] for n in collection_bridge['neighborhoods']}:raise ValueError('Single-event 3D adapter drift')
 return {'mainEvents':len(profile['main']),'demoEvents':len(profile['demo']),'historicalEvents':len(history['events']),'mappableEvents':sum(e['available'] for e in history['events']),'mainNeighborhoodEventChecks':matches,'extensionProfile':'inherits main exactly'}

def publish(stage,root,ordered):
 originals={p:(root/p).read_bytes() if (root/p).exists() else None for p in ordered};written=[];temporary=[]
 try:
  for p in ordered:
   dest=root/p;dest.parent.mkdir(parents=True,exist_ok=True);tmp=dest.with_name(dest.name+'.pipeline-tmp');temporary.append(tmp);tmp.write_bytes((stage/p).read_bytes());os.replace(tmp,dest);written.append(p)
 except BaseException:
  for p in written:
   if originals[p] is None:(root/p).unlink(missing_ok=True)
   else:(root/p).write_bytes(originals[p])
  raise
 finally:
  for tmp in temporary:tmp.unlink(missing_ok=True)

def run(mode):
 lock=verify_inputs();stage_root=ROOT/'artifacts/pipeline';stage_root.mkdir(parents=True,exist_ok=True);stage=Path(tempfile.mkdtemp(prefix='stage-',dir=stage_root)).resolve()
 assert stage.is_relative_to(stage_root.resolve()) and stage!=stage_root.resolve()
 try:
  files=set(lock['files'])|set(code_paths())
  for p in files:
   dest=stage/p;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/p,dest)
  # Seed only explicitly frozen context/legacy police comparison inputs; observations are rebuilt below.
  for p in ['neighborhood-context.json','fp2-context.json','fp2-geography.json']:
   dest=stage/'static/data'/p;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(stage/'datasetsForFP2/prepared/web-inputs'/p,dest)
  shutil.copyfile(stage/'datasetsForFP2/prepared/web-inputs/comparison-story.json',stage/'static/data/story.json')
  env={**os.environ,'PYTHONUTF8':'1','PYTHONDONTWRITEBYTECODE':'1','DATA_PIPELINE_INTERNAL':'1'}
  commands=[[sys.executable,'scripts/build_profiles.py'],[sys.executable,'scripts/fp4_measurement.py'],[sys.executable,'demo/scripts/build_data.py'],[sys.executable,'demo/scripts/build_collection.py'],['node','scripts/build-data-manifest.mjs']]
  for command in commands:
   result=subprocess.run(command,cwd=stage,env=env,capture_output=True,text=True,encoding='utf-8')
   if result.returncode:raise RuntimeError('Stage failed: '+' '.join(command)+'\n'+result.stdout+'\n'+result.stderr)
  checks=reconcile(stage)
  outputs=sorted(p.relative_to(stage).as_posix() for folder in ['static/data','demo/public/data','output/fp4-measurement'] for p in (stage/folder).rglob('*') if p.is_file() and p.name!='baseline-story.json')
  receipt={'schemaVersion':1,'hashMethod':'SHA-256 of UTF-8 source/output bytes with CRLF normalized to LF','inputs':lock['files'],'generators':{p:digest(ROOT/p) for p in code_paths()},'outputs':{p:digest(stage/p) for p in outputs},'checks':checks}
  dump(stage/RECEIPT,receipt)
  if mode=='check':
   changed=[p for p in outputs+[RECEIPT] if not (ROOT/p).exists() or digest(ROOT/p)!=digest(stage/p)]
   if changed:raise ValueError('Generated outputs are stale: '+', '.join(changed))
   print('PASS: deterministic offline regeneration; all outputs and cross-profile joins match.')
  else:
   # Manifest and receipt go last. Runtime fingerprint checks reject any mixed bundle during replacement.
   ordered=[p for p in outputs if not p.endswith('dataset-manifest.json')]+['static/data/dataset-manifest.json',RECEIPT]
   publish(stage,ROOT,ordered)
   print('PASS: published validated data outputs locally:',json.dumps(checks))
 finally:
  if not stage.is_relative_to(stage_root.resolve()) or stage==stage_root.resolve():raise RuntimeError('Unsafe staging cleanup path')
  shutil.rmtree(stage)

def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('mode',choices=['lock','build','check'],nargs='?',default='build');args=parser.parse_args()
 if args.mode=='lock':dump(ROOT/LOCK,{'schemaVersion':1,'files':{p:digest(ROOT/p) for p in input_paths()}});print('Locked reviewed frozen input files. No sources downloaded.')
 else:run(args.mode)
if __name__=='__main__':main()
