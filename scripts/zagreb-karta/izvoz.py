from karta import *
from PIL import Image, ImageDraw
import struct, random
hp=prepared.prep(hod); hb=hod.boundary
hodN=hod.buffer(.05)
# visine zgrada
zg=[]
for b in B2:
    p=b['p']; d=p.distance(hod)
    if d>14 and not DOM.contains(p.centroid): continue
    if d>40: continue
    b['kat']=14 if b['k']=='neboder' else 3 if b['k'] in('kolodvor','esplanade','sabor') else kat(b); c=p.centroid
    seg=list(p.exterior.coords); fr=[]
    for u,v in zip(seg,seg[1:]):
        mx,mz=(u[0]+v[0])/2,(u[1]+v[1])/2
        if hod.distance(Point(mx,mz))<.55: fr.append(tlo(mx,mz))
    g=[tlo(*q) for q in seg]
    b['g0']=max(min(fr),sorted(fr)[len(fr)//2]-1.2) if fr else sorted(g)[len(g)//2]
    b['min']=min(g+[tlo(c.x,c.y)])-.4
    fl=2.45 if b['kat']>9 else 2.7 if b['kat']>1 else 3
    b['pr']=p.intersection(prol).area>2
    b['top']=b['g0']+b['kat']*fl+.5
    if b['k'] in('katedrala','marko','lotrscak','paviljon'): b['pos']=True
    zg.append(b)
print('zgrada',len(zg),file=sys.stderr)
tr=STRtree([b['p'] for b in zg])
def stil(b):
    c=b['p'].centroid; r=(int(c.x*13)*7+int(c.y*11)*3)&1023
    n=b['n']
    if any(s in n for s in('Nama','Neboder','Hotel Dubrovnik','Ban centar','Gradska štedion','Superno','Leksiko','10000')): return 3
    if gornji(c.x,c.y): return 2
    if c.y<-60 and c.x<60: return 4 if c.x<12 else 2
    if c.y<-42: return 2
    if c.y>60: return [0,1,0,1,0,3][r%6]
    return [0,1,1,0,1][r%5]
def lokal(b):
    c=b['p'].centroid
    return 1 if (-60<c.y<150 and not gornji(c.x,c.y)) or (c.x>-66 and c.x<14 and c.y<0) or (300>c.y>150 and int(c.x+c.y)%2) else 0
PRH=3.7
S16=[]; nedge=0; nfront=0
for i,b in enumerate(zg):
    p=b['p']
    if p.exterior.is_ccw: p=Polygon(list(p.exterior.coords)[::-1])
    # u svijetu z prema dolje: orijentacija se rjesava u igri (uvijek ista)
    seg=list(p.exterior.coords)
    if b['pr']:
        ns=[seg[0]]; bd=prol.boundary
        for u,v in zip(seg,seg[1:]):
            I=LineString([u,v]).intersection(bd); q=[g for g in getattr(I,'geoms',[I]) if g.geom_type=='Point']
            q=sorted([(g.x,g.y) for g in q],key=lambda a:(a[0]-u[0])**2+(a[1]-u[1])**2)
            ns+=q+[v]
        seg=ns
    near=[zg[j] for j in tr.query(p.buffer(.6)) if j!=i]
    ed=[]
    for u,v in zip(seg,seg[1:]):
        L=math.hypot(v[0]-u[0],v[1]-u[1]); 
        if L<1e-3: ed.append(-1); continue
        nx_,nz_=-(v[1]-u[1])/L,(v[0]-u[0])/L   # vani za cw? provjera
        mx,mz=(u[0]+v[0])/2,(u[1]+v[1])/2
        if p.contains(Point(mx+nx_*.05,mz+nz_*.05)): nx_,nz_=-nx_,-nz_
        hh=[]
        for t in(.15,.5,.85):
            q=Point(u[0]+(v[0]-u[0])*t+nx_*.4,u[1]+(v[1]-u[1])*t+nz_*.4)
            h=-99
            for n in near:
                if n['p'].contains(q): h=max(h,n['top'])
            hh.append(h)
        f=hod.distance(Point(mx+nx_*.3,mz+nz_*.3))<.35 or hod.distance(LineString([(u[0]+nx_*.3,u[1]+nz_*.3),(v[0]+nx_*.3,v[1]+nz_*.3)]))<.05
        m=min(hh)
        if b['pr'] and prol.contains(Point(mx,mz)): ed.append(int((b['g0']+PRH+20)*20))
        elif m>=b['top']-.05: ed.append(-1)
        elif f: ed.append(-2); nfront+=1
        elif m>-90: ed.append(max(0,int((m+20)*20)))
        else: ed.append(-3)
        nedge+=1
    r=2.2 if b['p'].area>60 else 1.2
    ins=[]
    while r>.4:
        q=p.buffer(-r,join_style=2,mitre_limit=2)
        if q.geom_type=='MultiPolygon': q=max(q.geoms,key=lambda g:g.area) if max(g.area for g in q.geoms)>.8*q.area else Polygon()
        if not q.is_empty and q.area>1.5:
            q=q.simplify(.25)
            if q.is_valid and len(q.exterior.coords)<=len(seg)+8 and p.contains(q): 
                ins=list(q.exterior.coords)[:-1]
                if Polygon(ins).exterior.is_ccw!=p.exterior.is_ccw: ins=ins[::-1]
                break
        r-=.4
    st=stil(b); c=p.centroid; h=(int(c.x*17)*31+int(c.y*23)*17)&0x7fff
    zast=(1 if b.get('pos') else 0)
    S16+= [len(seg)-1,len(ins),st,b['kat'],lokal(b)|zast<<1|(4 if b['pr'] else 0),h%97,round(b['g0']*20),round(b['min']*20),round(b['top']*20),round(r*20) if ins else 0]
    for (x,z),e in zip(seg[:-1],ed): S16+=[round(x*20),round(z*20),e]
    for x,z in ins: S16+=[round(x*20),round(z*20)]
S16.append(0)
print('bridova',nedge,'lice',nfront,'int16',len(S16),file=sys.stderr)
# sudari: rub hodnog
rub=[]; zid=[]
allb=unary_union([b['p'] for b in zg]).buffer(.3)
h2=hod.simplify(.12)
for ring in [h2.exterior,*h2.interiors]:
    cs=list(ring.coords); ccw=ring.is_ccw
    for u,v in zip(cs,cs[1:]):
        L=math.hypot(v[0]-u[0],v[1]-u[1])
        if L<.12: continue
        nx_,nz_=-(v[1]-u[1])/L,(v[0]-u[0])/L; mx,mz=(u[0]+v[0])/2,(u[1]+v[1])/2
        if hod.contains(Point(mx+nx_*.03,mz+nz_*.03)): nx_,nz_=-nx_,-nz_; s=1
        else: s=0
        naRubu=min(abs(mx-X1),abs(mx-X2),abs(mz-Z1),abs(mz-Z2))<.6
        uz=allb.distance(Point(mx,mz))<1.35
        a,b_=(u,v) if s else (v,u)
        rub+= [round(a[0]*20),round(a[1]*20),round(b_[0]*20),round(b_[1]*20),2 if naRubu else 0 if uz else 1]
print('sudara',len(rub)//5,'zidova',sum(1 for i in range(4,len(rub),5) if rub[i]==1),'rubnih',sum(1 for i in range(4,len(rub),5) if rub[i]==2),file=sys.stderr)
# stabla
dr=[]
for e in D:
    if e['type']=='node' and e.get('tags',{}).get('natural')=='tree':
        x,z=P(e['lat'],e['lon'])
        if not DOM.contains(Point(x,z)) or not hod.contains(Point(x,z)) or hod.boundary.distance(Point(x,z))<1.3: continue
        if any((x-a)**2+(z-b)**2<3.4**2 for a,b in dr): continue
        dr.append((x,z))
print('stabala',len(dr),file=sys.stderr)
# parkovi i ceste → maska
R=.35; W=int((X2-X1)/R); HH=int((Z2-Z1)/R); Q=2
def px(l): return [((x-X1)/R*Q,(z-Z1)/R*Q) for x,z in l]
ch=[Image.new('L',(W*Q,HH*Q),0) for _ in range(3)]; dw=[ImageDraw.Draw(c) for c in ch]
parks=[]
for e in D:
    t=e.get('tags',{})
    if e['type']!='way' or len(e.get('geometry',[]))<3: continue
    if t.get('leisure') in('park','garden') or t.get('landuse') in('grass','flowerbed','forest') or t.get('natural') in('wood','scrub'):
        l=line(e); dw[0].polygon(px(l),fill=255)
SIR={'secondary':7.5,'tertiary':6.5,'residential':4.6,'unclassified':4.6,'living_street':4,'secondary_link':4.5,'tertiary_link':4.5}
def crta(d,l,w,f):
    q=px(l); d.line(q,fill=f,width=max(1,int(w/R*Q)),joint='curve'); r=w/R*Q/2
    for a,b in q: d.ellipse([a-r,b-r,a+r,b+r],fill=f)
ulice=[]
for e in D:
    t=e.get('tags',{}); h=t.get('highway')
    if e['type']!='way' or not h: continue
    l=line(e)
    if h in SIR:
        crta(dw[1],l,SIR[h]*.62,255); crta(dw[0],l,SIR[h]*.62+1.6,0); ulice.append((t.get('name',''),l))
    elif h=='pedestrian' and t.get('area')!='yes': crta(dw[0],l,4,0); ulice.append((t.get('name',''),l))
    elif h in('footway','path','steps','pedestrian'): crta(dw[0],l,1.5 if h!='steps' else 2,0)
for e in D:
    t=e.get('tags',{})
    if e['type']=='way' and t.get('railway')=='tram':
        L=LineString(line(e))
        for o in(-.36,.36):
            q=L.parallel_offset(abs(o),'left' if o>0 else 'right')
            for g in getattr(q,'geoms',[q]):
                if not g.is_empty: dw[2].line(px(g.coords),fill=255,width=int(.14/R*Q)+1)
im=Image.merge('RGB',[c.resize((W,HH),Image.LANCZOS) for c in ch])
im=im.quantize(48,dither=0); im.save('maska.png',optimize=True)
# karta za prozor
K=Image.new('RGB',(W,HH),'#cfc8bb'); d=ImageDraw.Draw(K); Q=1
m=Image.open('maska.png').convert('RGB').split()
K.paste('#8fb878',mask=m[0]); K.paste('#a9a69f',mask=m[1])
for b in zg: d.polygon(px(b['p'].exterior.coords),fill=['#d9b98a','#d2a68c','#d8b59a','#b9bcc0','#dcc08c'][stil(b)],outline='#8a6a58')
K.paste('#5f7f9f',mask=m[2])
K.quantize(48,dither=0).save('karta.png',optimize=True)
def b64(a): return base64.b64encode(struct.pack('<%dh'%len(a),*a)).decode()
Hd=[round(v*100) for v in G.flatten()]
def cl(v): return max(-32000,min(32000,v))
stu=[]
for e in D:
    t=e.get('tags',{})
    if e['type']!='way' or t.get('highway')!='steps': continue
    L=LineString(line(e)).intersection(hod.buffer(-.3))
    for g in getattr(L,'geoms',[L]):
        if g.geom_type!='LineString' or g.length<1.5: continue
        c=list(g.simplify(.3).coords); mx=max(hod.boundary.distance(Point(q)) for q in c)
        dh=abs(tlo(*c[0])-tlo(*c[-1]))
        w=min(5,max(1.6,2*hod.boundary.distance(g.interpolate(.5,normalized=True))-.2))
        if dh<.35: continue
        stu+=[len(c),round(w*20)]+[round(v*20) for q in c for v in q]
print('stube',len(stu),file=sys.stderr)
pu=[]; LL=[]
uz=hod.buffer(-1.7)
for e in D:
    t=e.get('tags',{}); h=t.get('highway')
    if e['type']!='way' or h not in('pedestrian','footway','residential','living_street','path','tertiary') or t.get('area')=='yes' or t.get('tunnel')=='yes': continue
    if h=='tertiary' and line(e)[0][1]>60: continue
    LL.append(LineString(line(e)))
mm=linemerge(unary_union(LL).intersection(uz))
for g in sorted(getattr(mm,'geoms',[mm]),key=lambda g:-g.length):
    if g.geom_type!='LineString' or g.length<16: continue
    c=list(g.simplify(.35).coords); pu+=[len(c)]+[round(v*20) for q in c for v in q]
print('putevi int',len(pu),file=sys.stderr)
dt=[int(round(c*20)) for p in dr for c in p]
js=f"""// Središte Zagreba: tlocrti zgrada, rub ulica, visine i stabla. Datoteku slaže scripts/zagreb-karta (ne mijenjaj je rukom).
// Podaci karte: © suradnici OpenStreetMapa, licenca ODbL 1.0 (https://www.openstreetmap.org/copyright).
// 1 jedinica = 2 m u stvarnosti, ishodište je spomenik banu Jelačiću, -z je sjever.
export const ZG_BOUNDS = {{ minX: {X1}, maxX: {X2}, minZ: {Z1}, maxZ: {Z2} }};
export const ZG_VISINE = {{ x0: {ox}, z0: {oz}, korak: {ST}, nx: {nx}, nz: {nz}, b64: '{b64(Hd)}' }};
export const ZG_ZGRADE = '{b64([cl(v) for v in S16])}';
export const ZG_RUB = '{b64(rub)}';
export const ZG_STUBE = '{b64(stu)}';
export const ZG_PUTEVI = '{b64(pu)}';
export const ZG_STABLA = '{b64(dt)}';
"""
open('zagreb-karta.js','w').write(js); print(len(js),file=sys.stderr)
import os
print(os.path.getsize('maska.png'),os.path.getsize('karta.png'),W,HH,file=sys.stderr)
for k,p in LM.items(): c=p.centroid; print(k,round(c.x,1),round(c.y,1),[round(v,1) for v in p.bounds],round(tlo(c.x,c.y),1),file=sys.stderr)

