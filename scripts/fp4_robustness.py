"""Frozen-sample sensitivity, not causal inference or new participant evaluation."""
import itertools,json,hashlib
from pathlib import Path
from measurement import spearman,neighborhood_type,TYPE_ORDER
ROOT=Path(__file__).resolve().parents[1]
INDICATORS={'noVehicle':'Households without a vehicle','renters':'Renter households','poverty':'People below poverty','age1824':'Residents aged 18–24'}
def association(rows,key,counts=None):
 return spearman([h[key] for h in rows],[(counts[h['name']] if counts is not None else h['snowTows'])/h['streetKm'] if h['streetKm'] else None for h in rows])
def top_ten(rows,counts):
 return [h['name'] for h in sorted((h for h in rows if h['streetKm']>0),key=lambda h:(-counts[h['name']]/h['streetKm'],h['name']))[:10]]
def possible_types(h):
 keys=['age1824','renters','poverty'];values=[]
 for key in keys:
  m=h.get('acs',{}).get(key)
  if h[key] is None or not m or m.get('percentMoe') is None:return None
  lo=max(0,h[key]-m['percentMoe']);hi=min(100,h[key]+m['percentMoe'])
  # Include both sides of every decision boundary inside each MOE interval.
  thresholds={'age1824':[25],'renters':[40,60],'poverty':[20]}[key]
  v={lo,hi,h[key]}
  for t in thresholds:
   if lo<=t<=hi:v.add(t)
   if lo<t<=hi:v.add(max(lo,t-1e-8))
  values.append(sorted(v))
 return sorted({neighborhood_type(dict(h,**dict(zip(keys,combo)))) for combo in itertools.product(*values)})
def analyze(story,geography,summary):
 rows=story['neighborhoods'];props={f['properties']['name']:f['properties'] for f in geography['features']};total={h['name']:h['snowTows'] for h in rows};baseline_top=top_ten(rows,total);indicators=[]
 for key,label in INDICATORS.items():
  rho,n=association(rows,key);reliable=[h for h in rows if h.get('acs',{}).get(key) and h['acs'][key]['reliability'] in ('High','Medium')]
  rr,rn=association(reliable,key);indicators.append({'key':key,'label':label,'rho':rho,'n':n,'reliableRho':rr,'reliableN':rn,'excludedN':n-rn})
 omission=[]
 for event in summary['events']:
  counts={name:value-props[name]['byEvent'][event['id']]['total'] for name,value in total.items()}
  assert all(v>=0 for v in counts.values())
  removed=sum(total.values())-sum(counts.values());top=top_ten(rows,counts)
  omission.append({'id':event['id'],'label':f"{event['name']} ({event['season']})" if 'name' in event else f"{event['id']} ({event['season']})",'removedMapped':removed,'remainingMapped':sum(counts.values()),'top10':top,'top10Overlap':len(set(top)&set(baseline_top)),'associations':{k:{'rho':association(rows,k,counts)[0],'n':association(rows,k,counts)[1]} for k in INDICATORS}})
 for i in indicators:
  values=[o['associations'][i['key']]['rho'] for o in omission if o['associations'][i['key']]['rho'] is not None];i['omitMin']=min(values) if values else None;i['omitMax']=max(values) if values else None
 scenarios=[];base={'student':25,'renter':60,'poverty':20,'homeowner':40}
 for key in base:
  for delta in [-5,5]:
   rules={**base,key:base[key]+delta};assignments={h['name']:neighborhood_type(h,**rules) for h in rows};eligible=[h for h in rows if assignments[h['name']] is not None and h['population']];groups=[]
   for label in TYPE_ORDER:
    group=[h for h in eligible if assignments[h['name']]==label];street=sum(h['streetKm'] for h in group)
    groups.append({'type':label,'neighborhoods':len(group),'snowShare':100*sum(h['snowTows'] for h in group)/sum(h['snowTows'] for h in eligible),'streetShare':100*street/sum(h['streetKm'] for h in eligible),'perStreetKm':sum(h['snowTows'] for h in group)/street if street else None})
   scenarios.append({'id':f'{key}-{rules[key]}','label':f'{key} cutoff {base[key]}% → {rules[key]}%','rules':rules,'changed':[h['name'] for h in rows if assignments[h['name']]!=h['type']],'groups':groups})
 uncertainty=[{'name':h['name'],'type':h['type'],'possibleTypes':possible_types(h)} for h in rows]
 return {'schemaVersion':1,'method':'Spearman rank association of neighborhood ACS point estimates with mapped snow tows per corrected street-km. Leave-one-event-out removes each mapped event in turn; reliability subset retains High/Medium for the chosen indicator. Scenarios are descriptive, not confidence intervals or representative resamples.','baselineMapped':sum(total.values()),'baselineTop10':baseline_top,'indicators':indicators,'omitEvents':omission,'thresholds':scenarios,'classificationUncertainty':uncertainty,'uncertaintyNote':'Possible classifications allow each available ACS trait to range independently over estimate ± published MOE, clipped to 0–100%. This is a sensitivity envelope, not a joint confidence region or probability. Missing MOE is unavailable, never zero. Different indicator vintages remain unchanged.'}
def main():
 def read(p):return json.loads((ROOT/p).read_text(encoding='utf-8'))
 story=read('static/data/story.json');geo=read('static/data/neighborhoods.geojson');summary=read('static/data/summary.json');result=analyze(story,geo,summary)
 result['inputHashes']={p:hashlib.sha256((ROOT/p).read_bytes().replace(b'\r\n',b'\n')).hexdigest() for p in ['static/data/neighborhoods.geojson','static/data/summary.json']}
 # Hash exactly the numeric/ACS inputs, independent of generated report fields.
 result['measurementHash']=hashlib.sha256(json.dumps(story['neighborhoods'],sort_keys=True,separators=(',',':')).encode()).hexdigest()
 story['robustness']=result;(ROOT/'static/data/story.json').write_text(json.dumps(story,ensure_ascii=False,allow_nan=False,separators=(',',':')),encoding='utf-8')
 (ROOT/'output/fp4-measurement/robustness.json').write_text(json.dumps(result,ensure_ascii=False,allow_nan=False,indent=2),encoding='utf-8')
 print(json.dumps(result['indicators'],indent=2));print('Classification envelope:',sum(r['possibleTypes'] is not None and len(r['possibleTypes'])>1 for r in result['classificationUncertainty']),'ambiguous;',sum(r['possibleTypes'] is None for r in result['classificationUncertainty']),'unavailable')
if __name__=='__main__':main()
