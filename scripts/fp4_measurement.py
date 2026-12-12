"""Offline FP4 correction: frozen streets/ACS -> consistent web data and audit.
Run with scripts/requirements-measurement.txt installed. Does not download observations.
"""
import csv,json,hashlib
from pathlib import Path
from collections import defaultdict
from shapely.geometry import Polygon
from shapely.ops import transform
from shapely.strtree import STRtree
from pyproj import Transformer
from measurement import canonical_km,allocate_paths,pooled,neighborhood_type,TYPE_ORDER,spearman,bootstrap
ROOT=Path(__file__).resolve().parents[1]
def read(path):return json.loads((ROOT/path).read_text(encoding='utf-8-sig'))
def write(path,data):(ROOT/path).write_text(json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':')),encoding='utf-8')
ATTRS={'no_vehicle_pct':('noVehicle','Households without a vehicle'),'pop_density_per_km2':('density','Population density'),'renter_pct':('renters','Renter households'),'poverty_pct':('poverty','People below poverty'),'age_18_24_pct':('age1824','Residents aged 18–24'),'street_km':('streetKm','Street length (km)')}

def main():
 street_path='datasetsForFP2/raw/city/PW_Street_Centerline__0.json';boundary_path='datasetsForFP2/raw/city/Minneapolis_Neighborhoods__0.json'
 streets=read(street_path);boundaries=read(boundary_path)
 assert streets['spatialReference']['wkid']==boundaries['spatialReference']['wkid']==4326
 assert len({f['attributes']['OBJECTID'] for f in streets['features']})==len(streets['features'])
 project=Transformer.from_crs('EPSG:4326','EPSG:26915',always_xy=True).transform
 names=[];polygons=[]
 for f in boundaries['features']:
  # ArcGIS rings may encode disconnected exteriors or holes; parity handles both.
  polygon=Polygon()
  for ring in f['geometry']['rings']:polygon=polygon.symmetric_difference(Polygon(ring))
  assert polygon.is_valid
  names.append(f['attributes']['BDNAME']);polygons.append(transform(project,polygon))
 assert len(set(names))==len(names)
 tree=STRtree(polygons);km=defaultdict(float);route=defaultdict(float);source_km=0;skipped=[];crossing=0;multipart=0;excluded=0
 for f in streets['features']:
  a=f['attributes'];length=a.get('SEGMENT_LENGTH');paths=f.get('geometry',{}).get('paths',[])
  if a['JURISDICTION'] not in ('CITY','COUNTY','PARK BOARD','STATE') or a['STREET_TYPE']=='Highway' or a['SYMBOL_NAME']=='ROAD_NONEX':
   excluded+=1
   continue
  if not paths or length is None or length<=0:skipped.append({'id':a['OBJECTID'],'sourceFeet':length,'reason':'missing geometry or nonpositive length'});continue
  projected=[[project(*p[:2]) for p in path] for path in paths];parts=allocate_paths(projected,polygons,tree);geometric=sum(parts.values())
  if not geometric:skipped.append({'id':a['OBJECTID'],'sourceFeet':length,'reason':'zero geometry length'});continue
  record_km=length*.0003048;source_km+=record_km;multipart+=len(paths)>1;crossing+=len([i for i,v in parts.items() if i is not None and v>1e-6])>1
  for i,part in parts.items():
   name=names[i] if i is not None else '__outside__';value=record_km*part/geometric;km[name]+=value
   if str(a['SNOW_EMERGENCY_ROUTE']).upper() in ('Y','YES','1','TRUE'):route[name]+=value
 assert abs(sum(km.values())-source_km)<1e-7
 # Preserve full-precision conservation above; canonicalize only final aggregates.
 km=defaultdict(float,{name:canonical_km(value) for name,value in km.items()})
 route=defaultdict(float,{name:canonical_km(value) for name,value in route.items()})
 source_km=canonical_km(source_km)
 story=read('static/data/story.json');baseline=read('output/fp4-measurement/baseline-story.json');old={h['name']:h for h in baseline['neighborhoods']}
 context=read('static/data/neighborhood-context.json');ctx={h['name']:h for h in context['neighborhoods']};acs={h['name']:h for h in read('static/data/fp2-context.json')['rows']}
 age_rows=read('datasetsForFP2/prepared/city_acs2024_observations.json')['rows'];ages={r['map_neighborhood']:r for r in age_rows if r['Topic']=='age' and r['Desc1']=='18 - 24 years' and r['Race Ethnicity']=='all' and r['Subuniverse']=='all'}
 assert set(names)==set(ctx)==set(acs)==set(old)
 for h in story['neighborhoods']:
  name=h['name'];h['streetKm']=km[name];h['snowRouteKm']=route[name];h['perStreetKm']=h['snowTows']/km[name] if km[name] else None;ctx[name]['streetKm']=km[name];h['acs']={}
  for key in ('renters','noVehicle','poverty'):
   m=acs[name]['metrics'][key];h[key]=pooled([m]);h['acs'][key]=m
   if m is not None:ctx[name]['attributes'][key]={'percent':h[key],'moe':m['percentMoe'],'period':m['period'],'reliability':m['reliability']}
  r=ages.get(name);pop=h['population']
  if r and pop and r['Estimate'] not in ('',None):
   h['age1824']=100*float(str(r['Estimate']).replace(',',''))/pop
   h['acs']['age1824']={'numerator':float(str(r['Estimate']).replace(',','')),'denominator':pop,'value':h['age1824'],'percentMoe':float(r['Percent Universe MOE'])*100 if r['Percent Universe MOE'] else None,'reliability':r['Reliability Level'],'period':r['ACS5 Release'],'table':r['ACS5 Table ID']}
   assert r['ACS5 Release']==acs[name]['population']['period']
  else:h['age1824']=None;h['acs']['age1824']=None
  h['type']=neighborhood_type(h)
 hoods=story['neighborhoods'];ranked=sorted((h for h in hoods if h['poverty'] is not None and h['population']),key=lambda h:(h['poverty'],h['name']))
 def group(rows,universe):
  out={'neighborhoods':len(rows),'perStreetKm':sum(h['snowTows'] for h in rows)/sum(h['streetKm'] for h in rows)}
  for field,key in [('streetKm','streetShare'),('population','populationShare'),('snowTows','snowShare'),('ordinaryTows','ordinaryShare')]:out[key]=100*sum(h[field] for h in rows)/sum(h[field] for h in universe if h[field] is not None)
  for key in ['renters','noVehicle','poverty','age1824']:out[key]=pooled([h['acs'][key] for h in rows])
  out['coverage']={key:sum(h['acs'][key] is not None and h['acs'][key].get('denominator',0)>0 for h in rows) for key in ['renters','noVehicle','poverty','age1824']}
  return out
 groups=[]
 rates=[round(h['poverty'],6) for h in ranked]
 for h in hoods:h.pop('povertyGroup',None)
 for h,rate in zip(ranked,rates):
  first=rates.index(rate);last=len(rates)-1-rates[::-1].index(rate)
  h['povertyGroup']=int((first+last)/2*5/len(ranked))+1
 for i in range(5):
  rows=[h for h in ranked if h['povertyGroup']==i+1]
  groups.append(dict(group(rows,hoods),group=i+1,povertyMin=rows[0]['poverty'],povertyMax=rows[-1]['poverty']))
 typed=[h for h in hoods if h['type'] and h['population']];types=[]
 for label in TYPE_ORDER:
  rows=[h for h in typed if h['type']==label];types.append(dict(group(rows,typed),type=label,examples=[h['name'] for h in sorted(rows,key=lambda h:-h['snowTows'])[:3]]))
 story['povertyGroups']=groups;story['neighborhoodTypes']=types;story['totals']['streetKm']=sum(h['streetKm'] for h in hoods)
 associations=[]
 for key,(field,label) in ATTRS.items():
  xs=[h[field] for h in hoods];ys=[h['perStreetKm'] for h in hoods];rho,n=spearman(xs,ys);low,high=bootstrap(xs,ys)
  associations.append(dict(key=key,label=label,rho=rho,n=n,low=low,high=high))
 story['associations']=sorted(associations,key=lambda a:-a['rho'])
 inputs=[street_path,boundary_path,'datasetsForFP2/prepared/web-inputs/comparison-story.json','static/data/fp2-context.json','datasetsForFP2/prepared/city_acs2024_observations.json','output/fp4-measurement/baseline-story.json']
 audit={'schemaVersion':1,'method':'City, County, Park Board and State surface streets only, excluding Highway and ROAD_NONEX. All eligible paths clipped in EPSG:26915 against frozen full-resolution neighborhood rings; source SEGMENT_LENGTH feet allocated by clipped projected-length fractions. Shared boundary length split equally. Outside length retained separately. Final aggregate lengths rounded to 0.000001 km (1 mm) before derived statistics for cross-platform reproducibility; this is output precision, not a claim of source accuracy. No curb/parking-supply inference.', 'aggregation':'Sum ACS numerators / sum corresponding denominators; households for renters/noVehicle, persons in poverty universe for poverty, residents for age. Point estimates pooled; group MOE not inferred.', 'sourceHashes':{p:hashlib.sha256((ROOT/p).read_bytes().replace(b'\r\n',b'\n')).hexdigest() for p in inputs},'excludedSegments':excluded,'segments':len(streets['features']),'crossingSegments':crossing,'multipartSegments':multipart,'skipped':skipped,'sourceKm':source_km,'allocatedKm':story['totals']['streetKm'],'outsideKm':km['__outside__'],'baselineKm':baseline['totals']['streetKm'],'neighborhoods':[{'name':h['name'],'oldKm':old[h['name']]['streetKm'],'newKm':h['streetKm'],'oldRate':old[h['name']]['perStreetKm'],'newRate':h['perStreetKm'],'oldType':old[h['name']]['type'],'newType':h['type']} for h in hoods], 'baselineAssociations':baseline['associations']}
 story['definitions']['street_km']=audit['method'];story['measurement']=audit;story['definitions']['streetKm']=audit['method'];story['definitions']['groupContext']=audit['aggregation'];context['streetMethod']=audit['method']
 write('static/data/story.json',story);write('static/data/neighborhood-context.json',context);write('output/fp4-measurement/audit.json',audit)
 with (ROOT/'output/fp4-measurement/neighborhood-comparison.csv').open('w',newline='',encoding='utf-8') as f:
  writer=csv.DictWriter(f,fieldnames=list(audit['neighborhoods'][0]));writer.writeheader();writer.writerows(audit['neighborhoods'])
 print(json.dumps({k:audit[k] for k in ['segments','crossingSegments','multipartSegments','sourceKm','allocatedKm','outsideKm']},indent=2));print('Skipped:',len(skipped));print('Associations:',[(a['key'],round(a['rho'],3)) for a in associations]);print('Types:',[(t['type'],t['neighborhoods'],round(t['streetShare'],1),round(t['snowShare'],1)) for t in types])
if __name__=='__main__':
 main()
 from fp4_robustness import main as update_robustness
 update_robustness()
