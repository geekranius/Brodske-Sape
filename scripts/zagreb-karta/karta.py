from base import *
import numpy as np, base64, sys
from shapely import affinity, prepared
from shapely.strtree import STRtree
X1,X2,Z1,Z2=-236,188,-262,476
DOM=box(X1,Z1,X2,Z2)
def Rc(a,b,c,d): return box(min(a,c),min(b,d),max(a,c),max(b,d))
# ---------------- visine
ST=3.0
nx=int((X2-X1+60)/ST)+1; nz=int((Z2-Z1+60)/ST)+1; ox,oz=X1-30,Z1-30
H=np.zeros((nz,nx)); F=np.zeros((nz,nx),bool)
gx=ox+np.arange(nx)*ST; gz=oz+np.arange(nz)*ST
def setpt(x,z,h):
    i=int(round((x-ox)/ST)); j=int(round((z-oz)/ST))
    if 0<=i<nx and 0<=j<nz: H[j,i]=h; F[j,i]=True
def area(x1,z1,x2,z2,f):
    for j,z in enumerate(gz):
        for i,x in enumerate(gx):
            if x1<=x<=x2 and z1<=z<=z2: H[j,i]=f(x,z) if callable(f) else f; F[j,i]=True
def road(pts,w=4):
    for (a,b,h),(c,d,k) in zip(pts,pts[1:]):
        L=math.hypot(c-a,d-b); n=max(2,int(L/1.2)); px,pz=-(d-b)/L,(c-a)/L
        for t in range(n+1):
            u=t/n
            for o in np.arange(-w/2,w/2+.1,1.2): setpt(a+(c-a)*u+px*o,b+(d-b)*u+pz*o,h+(k-h)*u)
area(-300,24,300,600,lambda x,z:-(z-24)*0.0078)
area(-75,-26,58,30,0)
road([(-60,-3,0),(-160,-8,.1),(-300,-14,.4)],12)
area(-100,-20,-60,26,0); area(-236,2,-60,26,.1)
area(58,-20,240,26,0)
area(100,-110,136,-52,4.2); area(56,-104,104,-52,4.2)
road([(48,-22,.2),(50,-47,2.6),(50,-75,4.1),(48,-110,4.6),(42,-150,5),(18,-300,6)],10)
road([(52,-24,.3),(90,-26,.2),(160,-22,.1),(240,-46,.2)],8)
area(-14,-84,10,-41,3.4)
road([(-20,-20,0),(-17,-30,.8),(-14,-41,3.2)],5); road([(-4,-28,.3),(16,-33,1),(36,-36,1.9),(48,-46,2.6)],5)
road([(-33,-30,.2),(-42,-50,.9),(-38,-90,1.6),(-28,-180,3),(-46,-230,4),(-48,-300,5)],6)
road([(-48,-34,.2),(-58,-70,2),(-61,-93,3.2),(-63,-150,7.5),(-60,-200,8),(-54,-300,9)],5)
road([(-61,-93,3.2),(-43,-91,1.6)],4)
road([(-66,-158,8),(-70,-174,9),(-78,-150,11.6),(-96,-154,13.8),(-128,-160,15)],5)
area(-232,-262,-96,-102,15); area(-160,-205,-124,-156,15)
road([(-93,-120,14.6),(-92,-262,15.5)],5)
area(-232,-102,-104,-92,15); area(-240,-300,-90,-262,15)
road([(-250,-78,8),(-225,-66,11),(-195,-74,13),(-166,-81,14),(-130,-72,13.6),(-100,-63,13),(-88,-61,12.6)],5)
road([(-88,-61,12.6),(-72,-54,5.5),(-59,-50,1.4)],4)
road([(-163,-10,.1),(-164,-47,1.2)],6); road([(-164,-47,1.2),(-165,-80,13.8)],6)
road([(-250,-14,.4),(-262,-110,8)],6)
road([(-300,-45,2),(-60,-42,1.2)],6)
road([(20,-90,4.2),(16,-150,4.4),(8,-190,4.6),(20,-206,5)],5)
area(60,-300,240,-112,lambda x,z:2.6-(x-60)*.006); area(140,-110,240,-60,1.4)
road([(-35,-190,3.4),(10,-203,4.8),(38,-203,5.4)],4)
for j in range(nz):
    if not F[j].any(): pass
G=H.copy()
# pocetna procjena pa Laplace
from itertools import repeat
G[~F]=5
for lev in range(6000):
    PP=np.pad(G,1,mode='edge'); A=(PP[:-2,1:-1]+PP[2:,1:-1]+PP[1:-1,:-2]+PP[1:-1,2:])/4
    G=np.where(F,H,A)
# zagladi
for _ in range(3):
    PP=np.pad(G,1,mode='edge'); A=(PP[:-2,1:-1]+PP[2:,1:-1]+PP[1:-1,:-2]+PP[1:-1,2:])/4
    G=.5*G+.5*A
def tlo(x,z):
    fx=min(max((x-ox)/ST,0),nx-1.001); fz=min(max((z-oz)/ST,0),nz-1.001); i,j=int(fx),int(fz); u,v=fx-i,fz-j
    a,b,c,d=G[j,i],G[j+1,i],G[j+1,i+1],G[j,i+1]
    return a+(d-a)*u+(b-a)*v if u+v<=1 else c+(b-c)*(1-u)+(d-c)*(1-v)
# ---------------- zgrade
POSEBNE={'katedrala Uznesenja':'katedrala','crkva svetog Marka':'marko','Kula Lotr':'lotrscak','Umjetnički pav':'paviljon','Glazbeni pav':'glazbeni','Tržnica Dolac':'dolac','Zagreb Glavni kol':'kolodvor','Saborna crkva Preob':'pravoslavna','crkva svete Kat':'katarina','Neboder':'neboder','crkva svete Marije':'marija','konkatedrala svetog':'ciril','crkva svetog Franje':'franjo','Palača Hrvatske akademije':'hazu','Hotel Esplanade':'esplanade','bazilika Pres':'srce','Saborska':'sabor','Južno krilo':'banski','Sjeverno krilo':'banski2'}
B=[]
for e in D:
    t=e.get('tags',{})
    if 'building' not in t or t.get('building') in('roof','ruins') : continue
    p=poly(e)
    if p is None or p.is_empty: continue
    n=t.get('name','')
    k=next((v for s,v in POSEBNE.items() if n.startswith(s)),'')
    for q in getattr(p,'geoms',[p]):
        if not q.intersects(DOM.buffer(22)) or q.area<9: continue
        q=Polygon(q.exterior).simplify(.22)
        if q.geom_type!='Polygon' or not q.is_valid or q.area<9: continue
        B.append(dict(p=q,k=k,n=n,l=t.get('building:levels')))
# bez posebnih koje nisu zgrade
LM={b['k']:b['p'] for b in B if b['k']}
B2=[b for b in B if b['k'] not in('dolac','glazbeni')]
# makni zgrade unutar drugih
tr=STRtree([b['p'] for b in B2]); drop=set()
for i,b in enumerate(B2):
    for j in tr.query(b['p']):
        if j!=i and B2[j]['p'].intersection(b['p']).area>.6*b['p'].area and (B2[j]['p'].area>b['p'].area or (B2[j]['p'].area==b['p'].area and j<i)): drop.add(i)
B2=[b for i,b in enumerate(B2) if i not in drop]
def gornji(x,z): return -236<=x<-84 and z<-60
def kat(b):
    c=b['p'].centroid
    try: l=int(float(b['l']))
    except: l=None
    if l is None:
        if gornji(c.x,c.y): l=2
        elif c.y<-45 and c.x<60: l=2
        elif c.y<-40: l=2
        elif b['p'].area<25: l=2
        else: l=4 if int(abs(c.x*7+c.y*3))%3 else 3
    else: l=min(l,7)+(1 if c.y>-40 and l<4 else 0)
    if b['p'].area<14: l=1
    return l
# ---------------- hodno
# uske ulice malo prosiri: kuce se odmaknu od sredine ulice, da pas i kamera imaju mjesta
_os=[]
for e in D:
    t=e.get('tags',{})
    if e['type']=='way' and t.get('highway') in('pedestrian','residential','living_street','tertiary','unclassified') and t.get('area')!='yes' and not t.get('tunnel') and 'Prolaz' not in t.get('name',''):
        _os.append(LineString(line(e)).buffer(2.95,cap_style=2))
_os=unary_union(_os)
for b in B2:
    if b['k'] in('katedrala','marko','lotrscak','paviljon'): continue
    if b['p'].distance(_os)<=0:
        q=b['p'].difference(_os)
        if q.is_empty: continue
        if q.geom_type!='Polygon': q=max(getattr(q,'geoms',[q]),key=lambda g:g.area)
        q=Polygon(q.exterior).simplify(.15)
        if q.area>8 and q.is_valid: b['p']=q
# prolaz Kamenita vrata i Oktogon se probiju kroz zgrade
KAM=LineString([(-73.5,-158),(-76.3,-151.6),(-79,-148.6),(-88,-150)]).buffer(1.9,cap_style=2)
OKT=LineString([(-89,0),(-91,28),(-107,42),(-115,48)]).buffer(2.1,cap_style=2)
prol=unary_union([KAM,OKT])
U=unary_union([b['p'] for b in B2]).buffer(.35,join_style=2).buffer(-.35,join_style=2)
slob=DOM.difference(U).union(prol.intersection(DOM))
jug=box(-300,60,300,600)
otv=unary_union([slob.buffer(-1.25).difference(jug),slob.buffer(-2.3).intersection(jug)])
comp=[g for g in getattr(otv,'geoms',[otv]) if g.contains(Point(-5,10))][0]
hod=unary_union([comp.difference(jug).buffer(1.27),comp.intersection(jug).buffer(2.32)]).intersection(slob)
if hod.geom_type!='Polygon': hod=max(hod.geoms,key=lambda g:g.area)
print('hodno',hod.area,'rupe',len(hod.interiors),file=sys.stderr)
if __name__=='__main__':
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    f,a=plt.subplots(figsize=(15,24))
    X,Z=np.meshgrid(gx,gz); cs=a.contour(X,Z,G,levels=np.arange(-4,17,1),cmap='terrain',linewidths=.6); a.clabel(cs,fontsize=5)
    a.fill(*hod.exterior.xy,fc='#ffd',ec='k',lw=.5)
    for i in hod.interiors: a.fill(*i.xy,fc='#caa',ec='k',lw=.4)
    a.contour(X,Z,G,levels=np.arange(-4,17,1),cmap='terrain',linewidths=.6)
    a.set_xlim(X1-10,X2+10); a.set_ylim(Z2+5,Z1-5); a.set_aspect('equal'); a.set_xticks(range(-240,190,20)); a.set_yticks(range(-260,480,20)); a.grid(lw=.2)
    f.savefig('hod.png',dpi=100,bbox_inches='tight')
