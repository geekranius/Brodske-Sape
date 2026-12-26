import json,math
from shapely.geometry import *
from shapely.ops import unary_union,polygonize,linemerge
LAT0,LON0=45.81307,15.97728; S=0.5
kx=111320*math.cos(math.radians(LAT0))*S; kz=111195*S
def P(lat,lon): return ((lon-LON0)*kx, -(lat-LAT0)*kz)
D=json.load(open('osm.json'))['elements']
def line(e): return [P(g['lat'],g['lon']) for g in e['geometry'] if g]
def poly(e):
    if e['type']=='way':
        l=line(e)
        if len(l)<4: return None
        p=Polygon(l)
    else:
        o=[LineString(line({'geometry':m['geometry']})) for m in e['members'] if m.get('role') in('outer','outline') and m.get('geometry')]
        i=[LineString(line({'geometry':m['geometry']})) for m in e['members'] if m.get('role')=='inner' and m.get('geometry')]
        ps=list(polygonize(unary_union(o)))
        if not ps: return None
        p=unary_union(ps)
        for q in polygonize(unary_union(i)) if i else []: p=p.difference(q)
    return p.buffer(0)
X1,X2=-240,250; Z1,Z2=-268,490
