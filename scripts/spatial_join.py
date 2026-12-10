"""Shared conservative point-to-neighborhood assignment. No coordinate inference."""
import math
from shapely.geometry import Point
from shapely.strtree import STRtree
class SpatialIndex:
 def __init__(self,polygons):
  self.ids=list(polygons);self.polygons=list(polygons.values());self.tree=STRtree(self.polygons)
  if not self.ids or any(p.is_empty or not p.is_valid for p in self.polygons):raise ValueError('Invalid neighborhood geometry')
 def assign(self,lon,lat):
  if any(isinstance(v,bool) or not isinstance(v,(float,int)) or not math.isfinite(v) for v in (lon,lat)):return None,'missing coordinates'
  if not(-180<=lon<=180 and -90<=lat<=90):return None,'invalid coordinates'
  point=Point(lon,lat);matches=[i for i in self.tree.query(point) if self.polygons[i].covers(point)]
  if len(matches)!=1:return None,'boundary ambiguity' if matches else 'outside boundary'
  return self.ids[int(matches[0])],None
