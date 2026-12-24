# Builds the data of a real course from open data: python course.py <course> fetch, then python course.py <course> build.
# Run it in an empty work folder. <course> is a folder beside this file with config.py and contours.csv. See README.md.
import sys,os,math,json,io,base64,concurrent.futures as cf,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));C=os.path.join(HERE,sys.argv[1]);exec(open(C+'/config.py').read())
TOL=globals().get("TOL",14);kx=111320*math.cos(math.radians(LA));ky=111250;nc,nr=2*HX//5,2*HY//5
def fetch(only):
    import requests,rasterio
    from rasterio.windows import from_bounds,Window
    from rasterio.warp import transform_bounds,reproject,Resampling
    from rasterio.transform import from_origin
    from PIL import Image
    def grab(urls,name,res,rs):          # an area on the edge between two map sheets needs both
        T=from_origin(LO-HX/kx,LA+HY/ky,res/kx,res/ky)
        a=np.zeros((2*HY//res,2*HX//res),'f4')
        for url in urls:
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_TIMEOUT='40'),rasterio.open('/vsicurl/'+url) as s:
                w=from_bounds(*transform_bounds('EPSG:4326',s.crs,LO-(HX+100)/kx,LA-(HY+100)/ky,LO+(HX+100)/kx,LA+(HY+100)/ky),s.transform).round_offsets().round_lengths().intersection(Window(0,0,s.width,s.height))
                o=np.full(a.shape,-1,'f4');reproject(s.read(1,window=w).astype('f4'),o,src_transform=s.window_transform(w),src_crs=s.crs,dst_transform=T,dst_crs='EPSG:4326',resampling=rs,dst_nodata=-1,init_dest_nodata=True);a=np.where(o>-1,np.maximum(o,a),a)
        np.save(name,a);print(name,a.shape,a.min(),a.max(),len(urls),'sheets')
    def osm():
        r=requests.get('https://www.openstreetmap.org/api/0.6/map?bbox='+','.join(map(str,BBOX)));r.raise_for_status();open('osm.xml','wb').write(r.content);print('osm.xml',len(r.content))
    def dem(): n=f'Copernicus_DSM_COG_10_N{int(LA):02}_00_E{int(LO):03}_00_DEM';grab([f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif'],'dem.npy',5,Resampling.cubic)
    def chm():
        z=9;X=lambda x:int((LO+x/kx+180)/360*2**z);Y=lambda y:int((1-math.asinh(math.tan(math.radians(LA+y/ky)))/math.pi)/2*2**z)
        qs=sorted({''.join(str(((x>>i)&1)+2*((y>>i)&1)) for i in range(z-1,-1,-1)) for x in(X(-HX),X(HX)) for y in(Y(-HY),Y(HY))});grab([f'https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{q}.tif' for q in qs],'chm.npy',1,Resampling.bilinear)
    def houses(): import subprocess;subprocess.run([sys.executable,HERE+'/overture.py','theme=buildings/type=building/',','.join(map(str,BBOX)),'o_bld.json'],check=True)
    with cf.ThreadPoolExecutor(4) as x:
        for f in [x.submit(g) for g in(osm,dem,chm,houses) if not only or g.__name__ in only]:f.result()
if sys.argv[2]=='fetch':fetch(sys.argv[3:]);sys.exit()

import xml.etree.ElementTree as E
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union,nearest_points
from shapely.prepared import prep
from shapely import wkt
from scipy import sparse as SP,ndimage as ND
from scipy.sparse.linalg import spsolve
from PIL import Image,ImageFilter
r=E.parse('osm.xml').getroot();N={n.get('id'):((float(n.get('lon'))-LO)*kx,(float(n.get('lat'))-LA)*ky) for n in r.iter('node')}
W=[dict(id=w.get('id'),tags={t.get('k'):t.get('v') for t in w.iter('tag')},p=[N[n.get('ref')] for n in w.iter('nd') if n.get('ref') in N]) for w in r.iter('way')]
# shapes and lines of play that were traced from the aerial photo come first, so that the map's older version of the same thing is left out
DROP=globals().get('DROP',[]);W=[dict(id='',tags={'golf':k},p=[*map(tuple,p),tuple(p[0])]) for k,L in globals().get('DRAWN',{}).items() for p in L]+[w for w in W if w['id'] not in DROP]
def chaikin(p,k=2):
    if p[0]==p[-1]:p=p[:-1]
    for _ in range(k): p=[q for a,b in zip(p,p[1:]+p[:1]) for q in((a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75))]
    return p
inn=lambda p,m=0:any(abs(x)<HX+m and abs(y)<HY+m for x,y in p)
S={k:[] for k in('fairway','green','tee','bunker','pond')};DI=[list(map(tuple,p)) for p in globals().get('DITCHES',[])];PATH=[];hl={}
for w in W:
    t=w['tags'];k={'water_hazard':'pond','lateral_water_hazard':'pond'}.get(t.get('golf'),t.get('golf'));p=w['p']
    if len(p)<2 or not inn(p):continue
    if k=='hole':
        if t.get('ref','').isdigit():hl[int(t['ref'])]=p
    elif 'highway' in t:PATH.append(p)
    elif t.get('waterway') in('ditch','stream','drain'):DI.append(p)
    elif k is None and t.get('natural')=='water' and len(p)>3 and Polygon(p).area>300:k='pond'
    if k in S:
        q=Polygon(p).buffer(0)
        if k=='pond' and 2*q.area/q.length<2.2:      # a long thin one is a ditch: one bank of it, end to end
            ring=p[:-1];a,b=max(((i,j) for i in range(len(ring)) for j in range(i)),key=lambda e:math.dist(ring[e[0]],ring[e[1]]));DI.append(ring[b:a+1]);continue
        if any(Polygon(o).buffer(0).intersection(q).area>.6*q.area for o in S[k]):continue
        S[k].append(chaikin(p,1 if k=='tee' else 2))
hl.update({n:list(map(tuple,p)) for n,p in globals().get('LINES',{}).items()})
cen=lambda p:(lambda c:(c.x,c.y))(Polygon(p).centroid)
gr_of={n:min(S['green'],key=lambda q:Polygon(q).distance(Point(p[-1]))) for n,p in hl.items()}
# ---- the guide's pictures, tied to the map by green, back tee and bunkers ----
F={}
for n,(g,t,*bk) in GUIDE.items():
    def sim(pairs):                      # picture y points down
        A=[];b=[]
        for (u,v),(x,y) in pairs:A+=[[u,v,1,0],[-v,u,0,1]];b+=[x,y]
        a,c,e,f=np.linalg.lstsq(np.array(A,float),np.array(b,float),rcond=None)[0];return lambda u,v:(a*u+c*v+e,c*u-a*v+f)
    base=[(g,cen(gr_of[n])),(t,hl[n][0])];f=sim(base);B=[cen(b) for b in S['bunker']]
    for _ in range(4):
        m=[(q,min(B,key=lambda b:math.dist(b,f(*q)))) for q in bk];m=[e for e in m if math.dist(f(*e[0]),e[1])<25];f=sim(base+m)
    for q in bk:                         # a bunker the map does not have
        if q not in [e[0] for e in m]:x,y=f(*q);S['bunker'].append([(x+4.5*math.cos(i/10*6.283),y+4.5*math.sin(i/10*6.283)) for i in range(10)])
    F[n]=f;print('guide',n,'error m',[round(math.dist(f(*u),x)) for u,x in base+m],len(bk)-len(m) or '')
T=lambda n,L:[F[n](*q) for q in L]
WALLS=[]
for n,l in WALL:                         # neighbouring pictures show the same wall: keep it once
    l=LineString(T(n,l))
    if not any(o.buffer(14).intersection(l).length>.5*l.length for o in WALLS):WALLS.append(l)
fw=unary_union([Polygon(p).buffer(1.5) for k in('green','tee','pond','fairway') for p in S[k]]);ROCK=[]
for l in WALLS:
    l=l.difference(fw);ROCK+=[list(q.coords) for q in getattr(l,'geoms',[l]) if q.length>4]
for n,l in DITCH:
    l=LineString(T(n,l))
    if not any(LineString(o).buffer(14).intersection(l).length>.5*l.length for o in DI):DI.append(list(l.coords))
wet=unary_union([Polygon(p).buffer(2) for k in('green','tee','pond','bunker') for p in S[k]]);d2=[]
for l in DI:
    l=LineString(l).difference(wet);d2+=[list(q.simplify(.4).coords) for q in getattr(l,'geoms',[l]) if q.length>6]
DI=d2
S['tee']=[list(Polygon(p).buffer(2).simplify(.3).exterior.coords)[:-1] if Polygon(p).area<globals().get('SMALL',0) else p for p in S['tee']]
# ---- the sea or a river, where it comes into play ----
SHORE=[]
if os.path.exists(C+'/sea.json'):
    dry=unary_union([Polygon(p).buffer(2) for k in('green','tee','fairway','bunker') for p in S[k]])
    for q in json.load(open(C+'/sea.json')):
        q=Polygon(q[0],q[1:]).buffer(0).difference(dry);SHORE+=[g for g in getattr(q,'geoms',[q]) if g.area>500]
    S['pond']=[p for p in S['pond'] if not any(g.intersection(Polygon(p).buffer(0)).area>.3*Polygon(p).area for g in SHORE)]
RIVER=globals().get('RIVER');nosea=unary_union(SHORE).buffer(30) if SHORE and RIVER is None else Polygon()   # RIVER: sea.json is a river, and its height
# ---- holes and tees at the card's lengths ----
ways=lambda q:unary_union([LineString(p) for p in [w['p'] for w in W if w['id'] in q and len(w['p'])>1]+[p for p in q if not isinstance(p,str)]])
ring=ways([RING] if isinstance(RING,str) else RING);edge=lambda n:ways(EDGE[n]) if n in EDGE else ring;EDGE=globals().get('EDGE',{})   # EDGE: another boundary for some holes, as way ids or lines in metres
teeU=unary_union([Polygon(p).buffer(0) for p in S['tee']]);H=[];PAD=[];line={};OOBGAP=globals().get('OOBGAP',0)   # OOBGAP: leaves out the boundary where it is this close to the line of play, as beside a tee
for row in CARD.split('|'):
    v=list(map(int,row.split()));n=v[0];G=gr_of[n];p=[hl[n][0]]+(VIA.get(n) or [q for q in hl[n][1:-1] if math.dist(q,cen(G))>45])+[cen(G)];rl=line[n]=LineString(p);tees={};off=[]
    d=[p[0][i]-p[1][i] for i in(0,1)];m=math.hypot(*d);ext=LineString(p[::-1]+[(p[0][0]+d[0]/m*90,p[0][1]+d[1]/m*90)])
    for k,L in zip(TEES,v[1:6]):
        q=ext.interpolate(L)
        if teeU.distance(q)<TOL:z=nearest_points(teeU.buffer(-1.6),q)[0];off.append(round(q.distance(z)));q=z
        else:
            off.append('own');wat=unary_union([Polygon(p).buffer(0) for p in S['pond']]+SHORE).buffer(7)
            if wat.contains(q):q=nearest_points(wat.boundary,q)[0]
            PAD.append((q.x,q.y))
        tees[k]=[round(q.x,1),round(q.y,1),L]
    print(n,'line',round(rl.length),'card',v[5],'tee moved m',off)
    near=(edge(n) if n in globals().get('OOBHOLES',range(99)) else LineString()).intersection(rl.buffer(150)).difference(nosea).difference(rl.buffer(OOBGAP) if OOBGAP else Polygon());near=near if near.geom_type!='LineString' else type('G',(),{'geoms':[near]});from shapely.ops import linemerge
    parts=[q for q in near.geoms if q.geom_type=='LineString' and not q.is_empty];mg=linemerge(parts) if parts else None;parts=list(getattr(mg,'geoms',[mg])) if mg else []
    ob=[list(q.simplify(.8).coords) for q in parts if q.length>15]+[T(n,l) for a,l in OOB if a==n]
    for q in ob:
        if LineString(q).intersects(rl):print('   !! out of bounds crosses the line of play on',n)
    H.append(dict(par=v[6],idx=v[7],tees=tees,via=[[round(a),round(b)] for a,b in p[1:-1]],green=S['green'].index(G),oob=[[[round(a),round(b)] for a,b in l] for l in ob]))
for x,y in PAD:
    if all(Polygon(p).distance(Point(x,y))>5 for p in S['fairway']):S['tee'].append(chaikin([(x-4,y-4),(x+4,y-4),(x+4,y+4),(x-4,y+4)],1))
# ---- the ground: a smooth surface through the 5 m contours, the shore and the guide's own heights ----
# The satellite height model only adds detail between them, in open terrain and where it agrees: it sees treetops as ground.
dem=np.load('dem.npy');chm=np.load('chm.npy');P=np.loadtxt(C+'/contours.csv',delimiter=',');SEA=P[:,2]<0;col=lambda x:(np.asarray(x)+HX-2.5)/5;rw=lambda y:(HY-2.5-np.asarray(y))/5
def ground():
    wide=ND.gaussian_filter(chm.reshape(nr,5,nc,5).mean((1,3)),4);I=lambda r,c:r*nc+c;n=nr*nc
    def at(x,y):
        c,r=np.atleast_1d(col(x)),np.atleast_1d(rw(y));ok=(c>0)&(c<nc-1)&(r>0)&(r<nr-1);c,r=c[ok],r[ok];i=np.arange(len(c));ci,ri=c.astype(int),r.astype(int);a,b=c-ci,r-ri
        return SP.csr_matrix((np.r_[(1-b)*(1-a),(1-b)*a,b*(1-a),b*a],(np.r_[i,i,i,i],np.r_[I(ri,ci),I(ri,ci+1),I(ri+1,ci),I(ri+1,ci+1)])),(len(c),n)),ok
    A,ok=at(P[:,0],P[:,1]);Z=P[ok,2]
    d=lambda n:SP.diags([1.,-2.,1.],[0,1,2],(n-2,n));e=lambda n:SP.diags([-1.,1.],[0,1],(n-1,n))
    B=SP.vstack([SP.kron(SP.eye(nr),d(nc)),SP.kron(d(nr),SP.eye(nc)),2**.5*SP.kron(e(nr),e(nc))]).tocsr()
    free=np.exp(-(wide/.25)**2);land=(Z>0)&(A@free.ravel()>.8);z=dem-np.median((A@dem.ravel()-Z)[land]);print('satellite heights off by',round(float(np.median((A@dem.ravel()-Z)[land])),2))
    ro,co,va,k=[],[],[],0                # water is level: every cell in a pond is tied to the pond's first
    for p in S['pond']:
        q=Polygon(p).buffer(4);x0,y0,x1,y1=q.bounds
        g=[I(r,c) for r in range(max(0,int((HY-y1)/5)),min(nr,int((HY-y0)/5)+1)) for c in range(max(0,int((x0+HX)/5)),min(nc,int((x1+HX)/5)+1)) if q.contains(Point(c*5-HX+2.5,HY-2.5-r*5))]
        for j in g[1:]:ro+=[k,k];co+=[g[0],j];va+=[1.,-1.];k+=1
    L=SP.csr_matrix((va,(ro,co)),(k,n));sp=[(F[a](*q),cen(gr_of[a]),v) for a,q,v in SPOT];K=B.T@B*6+A.T@A*.8+L.T@L*4;rhs=A.T@Z*.8
    if sp:
        a,_=at(*np.array([s[0] for s in sp]).T);b,_=at(*np.array([s[1] for s in sp]).T);Q=a-b;V=np.array([s[2] for s in sp],float);K=K+Q.T@Q*1.5;rhs=rhs+Q.T@V*1.5
    h=z.copy()
    for _ in range(6):
        w=(free*.02/(1+(z-h)**2)**2+1e-6).ravel();h=spsolve((K+SP.diags(w)).tocsc(),rhs+w*z.ravel()).reshape(nr,nc)
    print('ground minus contours, 5 50 95 %',np.percentile(A@h.ravel()-Z,[5,50,95]).round(2))
    if sp:print('guide heights, asked and got',[(s[0],v,round(float(g),1)) for s,v,g in zip(SPOT,V,Q@h.ravel())])
    return h
gr=ground();FLOOR=globals().get('FLOOR')   # low land with no height lines: the fit must not sink below this
if FLOOR is not None:gr=FLOOR+.6*np.logaddexp(0,(gr-FLOOR)/.6)
for q in S['green'] if globals().get('RAISE') else []:   # built-up greens
    q=Polygon(q).buffer(3);x0,y0,x1,y1=q.buffer(20).bounds
    for r in range(max(0,int(rw(y1))),min(nr,int(rw(y0))+2)):
        for c in range(max(0,int(col(x0))),min(nc,int(col(x1))+2)):t=max(0,1-q.distance(Point(c*5-HX+2.5,HY-2.5-r*5))/18);gr[r,c]+=RAISE*t*t*(3-2*t)
np.save('ground.npy',gr);print('ground',gr.min(),gr.max());Eo=gr[::3,::3]
# ---- trees: tops in the canopy map ----
pb=prep(unary_union([Polygon(p).buffer(0) for k in S for p in S[k]]).buffer(3.5));R_=np.random.default_rng(3)
sm=np.array(Image.fromarray(np.clip(chm*9,0,255).astype('u1')).filter(ImageFilter.GaussianBlur(1.2))).astype(float)/9+R_.random(chm.shape)*1.5;tk=np.zeros(sm.shape,bool);trees=[]
for i in np.argsort(-sm,axis=None):
    a,c=divmod(int(i),2*HX);h=sm[a,c]
    if h<4.2:break
    if tk[a,c]:continue
    x,y=c+.5-HX,HY-a-.5;q=max(3,min(6,int(1.5+h*.24)));tk[max(0,a-q):a+q+1,max(0,c-q):c+q+1]=True
    if pb.contains(Point(x,y)) or gr[min(nr-1,a//5),min(nc-1,c//5)]<.1:continue
    trees.append((x,y,min(h*1.08,25)))
print('trees',len(trees),'mean height',round(float(np.mean([t[2] for t in trees])),1));tr=np.array([(round((x+HX)*10),round((y+HY)*10),round(h*100)) for x,y,h in trees],dtype='<u2')
# ---- houses ----
hs=[]
for q in json.load(open('o_bld.json')):
    q=wkt.loads(q['wkt']);q=q if q.geom_type=='Polygon' else q.geoms[0];q=Polygon([((x-LO)*kx,(y-LA)*ky) for x,y,*_ in q.exterior.coords])
    if q.area<35 or abs(q.centroid.x)>HX or abs(q.centroid.y)>HY:continue
    c=list(q.minimum_rotated_rectangle.exterior.coords);a,b=math.dist(c[0],c[1]),math.dist(c[1],c[2]);t=math.atan2(c[1][1]-c[0][1],c[1][0]-c[0][0])
    if a<b:a,b,t=b,a,t+math.pi/2
    hs.append([round(q.centroid.x,1),round(q.centroid.y,1),round(a,1),round(b,1),round(t,2)])
b64=lambda a:base64.b64encode(a.tobytes()).decode();rd=lambda L:[[round(v,1) for q in p for v in q[:2]] for p in L]
o=dict(holes=H,**{k:rd(S[k]) for k in S},ditch=rd(DI),rock=rd(ROCK),path=rd(PATH),house=hs)
s=f'// {NAME}. Built by tools/course.py: do not edit by hand.\n// Metres east and north of {LA} N, {LO} E. Shapes are flat lists of x,y.\n// Map shapes (c) OpenStreetMap contributors, ODbL. Ground: height contours (c) Lantmateriet, CC BY 4.0, with detail from Copernicus DEM GLO-30. Trees: Meta/WRI canopy height map, CC BY 4.0.\nG.{VAR} = {{\n'
for k,v in o.items():s+=f' {k}: [\n'+''.join('  '+json.dumps(x,separators=(',',':'))+',\n' for x in v)+' ],\n'
shore=' shore: '+json.dumps([rd([list(r.coords)[:-1] for r in (q.exterior,*q.interiors)]) for q in SHORE],separators=(',',':'))+',' if SHORE else ''
river=f' river: {RIVER},' if SHORE and RIVER is not None else ''
s+=f' sea: {str(bool(SEA.any())).lower()}, from: [{-HX}, {-HY}],{shore}{river}\n ground: {{ x:{-HX+2.5}, y:{HY-2.5}, step:15, nx:{Eo.shape[1]}, ny:{Eo.shape[0]}, dm:"{b64((Eo*100).round().astype("<i2"))}" }},\n trees: "{b64(tr)}",\n}};\n'
open(HERE+'/../js/'+OUT,'w').write(s);print(len(s)//1024,'KB',{k:len(v) for k,v in o.items()})
