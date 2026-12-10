"""Offline event aggregation for named profiles and historical exploration."""
import json,hashlib,re
from collections import Counter
from pathlib import Path
from shapely.geometry import Polygon
from spatial_join import SpatialIndex
ROOT=Path(__file__).resolve().parents[1]
def read(p):return json.loads((ROOT/p).read_text(encoding='utf-8-sig'))
def write(p,d):
 path=ROOT/p;path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(d,ensure_ascii=False,allow_nan=False,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
def rule_day(attributes):
 for k,v in attributes.items():
  if re.sub('[^a-z]','',k.lower()) in ('day','dayidenti','dayidentifi','dayid'):
   if isinstance(v,bool):return None
   m=re.fullmatch(r'(?:day\s*)?([123])(?:\.0)?',str(v).strip(),re.I)
   if m:return int(m[1])
 return None

def audit_event(event,raw,index,minimum):
 counts={name:[0,0,0] for name in index.ids};days=[0,0,0];unmatched=[0,0,0];reasons=Counter();ids=[];invalid_day=0
 for f in raw['features']:
  a=f['attributes'];day=rule_day(a);identifier=next((v for k,v in a.items() if k.lower() in ('objectid','fid','oid')),None);ids.append(identifier)
  if day is None:invalid_day+=1;continue
  days[day-1]+=1;g=f.get('geometry') or {};name,reason=index.assign(g.get('x'),g.get('y'))
  if name is None:unmatched[day-1]+=1;reasons[reason]+=1
  else:counts[name][day-1]+=1
 total=len(raw['features']);mapped=sum(sum(c) for c in counts.values());duplicate=len(ids)-len(set(ids));rejections=[]
 if raw.get('spatialReference',{}).get('wkid')!=4326:rejections.append('Unsupported coordinate reference system')
 if invalid_day:rejections.append('Invalid or missing rule day')
 if None in ids or duplicate:rejections.append('Missing or duplicate source record identifiers')
 if total!=event['tows'] or days!=[event[f'day{i}'] for i in (1,2,3)]:rejections.append('Published totals do not reconcile with timeline')
 if not all(days):rejections.append('Incomplete three-day coverage')
 fraction=mapped/total if total else 0
 if fraction<minimum:rejections.append(f'Mapped coverage below {minimum:.0%}')
 return {**{k:event[k] for k in ('id','name','start','winter','tows','snowMm')},'dayTotals':days,'mapped':mapped,'unmatched':total-mapped,'unmatchedByDay':unmatched,'coverage':fraction,'available':not rejections,'reasons':rejections,'quality':dict(reasons,invalidDay=invalid_day,duplicateIds=duplicate),'neighborhoods':[{'name':name,'days':counts[name]} for name in sorted(counts)] if not rejections else None,'source':event['sourceFile'],'sourceHash':hashlib.sha256((ROOT/event['sourceFile']).read_bytes().replace(b'\r\n',b'\n')).hexdigest() if (ROOT/event['sourceFile']).exists() else None}

def main():
 profile=read('config/data-profiles.json');raw=read(profile['boundaryFile']);polygons={}
 if raw['spatialReference']['wkid']!=4326:raise ValueError('Unsupported boundary CRS')
 for f in raw['features']:
  p=Polygon()
  for ring in f['geometry']['rings']:p=p.symmetric_difference(Polygon(ring))
  name=f['attributes']['BDNAME']
  if name in polygons:raise ValueError('Duplicate neighborhood name')
  polygons[name]=p
 index=SpatialIndex(polygons);events=[audit_event(e,read(e['sourceFile']),index,profile['minimumMappedFraction']) for e in profile['events']]
 history={'schemaVersion':1,'minimumMappedFraction':profile['minimumMappedFraction'],'boundaryHash':hashlib.sha256((ROOT/profile['boundaryFile']).read_bytes().replace(b'\r\n',b'\n')).hexdigest(),'method':'Published rule day and stored WGS84 point geometry, joined with covers to full-resolution frozen current neighborhood boundaries. Multiple matches remain unmatched. Coverage is not geocoding accuracy; historical boundary and street changes are not reconstructed. Missing coordinates remain in city totals.','events':events}
 write('static/data/history.json',history)
 byid={e['id']:e for e in events};selected=[]
 for p in profile['main']:
  e=byid[p['historyId']]
  if not e['available']:raise ValueError(f"Main profile contains unavailable event {e['id']}")
  selected.append((p,e))
 geo=read('datasetsForFP2/prepared/web-inputs/map-boundaries.geojson');hoods=[]
 for f in geo['features']:
  name=f['properties']['name'];byevent={p['id']:{'days':{str(i+1):v for i,v in enumerate(next(h['days'] for h in e['neighborhoods'] if h['name']==name))}} for p,e in selected}
  for d in byevent.values():d['total']=sum(d['days'].values())
  days={str(i):sum(d['days'][str(i)] for d in byevent.values()) for i in (1,2,3)};total=sum(days.values());f['properties']={'name':name,'total':total,'days':days,'byEvent':byevent}
  hoods.append({'name':name,'total':total,'days':[{'day':i,'count':days[str(i)]} for i in (1,2,3)],'event_count':sum(d['total']>0 for d in byevent.values())})
 summary={'status':'recomputed-official-arcgis','generated_at_utc':profile['snapshotDate'],'total':sum(e['tows'] for _,e in selected),'unassigned_neighborhood_count':sum(e['unmatched'] for _,e in selected),'days':[{'day':i,'count':sum(e['dayTotals'][i-1] for _,e in selected)} for i in (1,2,3)],'events':[{'id':p['id'],'season':p['season'],'total':e['tows'],'days':[{'day':i,'count':e['dayTotals'][i-1]} for i in (1,2,3)]} for p,e in selected],'neighborhoods':hoods,'sources':profile['mainSources']}
 write('static/data/summary.json',summary);write('static/data/neighborhoods.geojson',geo)
 quality={'events':[{'event':p['id'],'season':p['season'],'source_layer':profile['mainSources'][p['id']],'preliminary':e['tows'],'retrieved':e['tows'],'unassigned_neighborhood_count':e['unmatched'],'difference':0} for p,e in selected],'actual_total':summary['total'],'unassigned_neighborhood_count':summary['unassigned_neighborhood_count'],'preliminary_total':sum(e['tows'] for _,e in selected),'difference':0,'note':'Rebuilt from locked official snapshots with shared full-resolution spatial matching. Missing or ambiguous locations remain in city totals; no raw locations are exported.'}
 write('static/data/quality.json',quality)

 print('Historical coverage:',[(e['name'],round(e['coverage']*100,1),e['available']) for e in events]);print('Main:',summary['total'],'records;',summary['total']-summary['unassigned_neighborhood_count'],'mapped')
if __name__=='__main__':main()
