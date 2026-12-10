"""Deterministic measurement helpers; lengths use caller's projected coordinate units."""
from collections import defaultdict
from math import sqrt, isfinite
from shapely.geometry import LineString
from shapely.strtree import STRtree

def canonical_km(value):
 """Publish aggregate spatial lengths at 1 mm precision (six decimal km).
 Apply after full-precision clipping/conservation checks, before derived statistics.
 This removes platform math noise, not differences in input records or counts.
 """
 if not isfinite(value) or value < 0:
  raise ValueError('Length must be finite and nonnegative')
 return round(value, 6)

def endpoints(geometry):
 if geometry.is_empty:return []
 if geometry.geom_type=='Point':return [geometry]
 if geometry.geom_type in ('LineString','LinearRing'):
  from shapely.geometry import Point
  return [Point(geometry.coords[0]),Point(geometry.coords[-1])]
 return [p for g in geometry.geoms for p in endpoints(g)]

def allocate_paths(paths, polygons, tree=None):
 """Partition every straight edge at polygon boundaries; share boundary edges equally.
 Outside length stays under None. Handles multipart, holes, repeated vertices and overlaps.
 """
 tree=tree if tree is not None else STRtree(polygons);allocated=defaultdict(float)
 for path in paths:
  for start,end in zip(path,path[1:]):
   line=LineString([start,end]);length=line.length
   if length==0:continue
   candidates=list(tree.query(line));cuts={0.0,length}
   for i in candidates:
    cuts.update(max(0,min(length,line.project(p))) for p in endpoints(line.intersection(polygons[i].boundary)))
   cuts=sorted(cuts)
   for left,right in zip(cuts,cuts[1:]):
    if right-left<1e-9:continue
    point=line.interpolate((left+right)/2)
    owners=[int(i) for i in candidates if polygons[i].covers(point) or polygons[i].distance(point)<1e-7]
    for owner in owners or [None]:allocated[owner]+=(right-left)/max(1,len(owners))
 return allocated

def pooled(metrics):
 valid=[m for m in metrics if m is not None and m.get('numerator') is not None and m.get('denominator',0)>0]
 return 100*sum(m['numerator'] for m in valid)/sum(m['denominator'] for m in valid) if valid else None

def ranks(values):
 order=sorted(range(len(values)),key=values.__getitem__);result=[0.0]*len(values);i=0
 while i<len(order):
  j=i+1
  while j<len(order) and values[order[j]]==values[order[i]]:j+=1
  for k in range(i,j):result[order[k]]=(i+j-1)/2
  i=j
 return result

def spearman(xs,ys):
 pairs=[(x,y) for x,y in zip(xs,ys) if x is not None and y is not None];n=len(pairs)
 if n<3:return None,n
 a=ranks([p[0] for p in pairs]);b=ranks([p[1] for p in pairs]);mean=(n-1)/2
 den=sqrt(sum((v-mean)**2 for v in a)*sum((v-mean)**2 for v in b))
 return (sum((x-mean)*(y-mean) for x,y in zip(a,b))/den if den else None),n

def bootstrap(xs,ys,n=4000):
 import random
 rng=random.Random(5609);pairs=[(x,y) for x,y in zip(xs,ys) if x is not None and y is not None];values=[]
 for _ in range(n):
  sample=[rng.choice(pairs) for _ in pairs];rho,_=spearman(*zip(*sample))
  if rho is not None:values.append(rho)
 values.sort();return [values[int(.025*len(values))],values[min(len(values)-1,int(.975*len(values)))]] if values else [None,None]

TYPE_ORDER=['Student area','Young renter area','Lower-income area','Mixed area','Homeowner / family area']
def neighborhood_type(h,student=25,renter=60,poverty=20,homeowner=40):
 if any(h[k] is None for k in ['age1824','renters','poverty']):return None
 if h['age1824']>=student:return TYPE_ORDER[0]
 if h['renters']>=renter and h['poverty']<poverty:return TYPE_ORDER[1]
 if h['poverty']>=poverty:return TYPE_ORDER[2]
 if h['renters']<homeowner:return TYPE_ORDER[4]
 return TYPE_ORDER[3]
