# Turns the downloaded data into js/nicklastorp.js. See README.md in this folder.
import sys,os;HERE=os.path.dirname(os.path.abspath(__file__));exec(open(HERE+'/osm.py').read())
import numpy as np,base64,sys
from shapely.geometry import Polygon,LineString,Point,MultiPoint
from shapely.ops import unary_union,nearest_points
from shapely import wkt
from PIL import Image,ImageFilter
# ---- guide pictures: matching points (cell px -> metres), then extra features read off them ----
M={1:[(127,125,26,-223),(79,150,49,-212),(143,185,17,-193),(155,550,13,-3)],2:[(93,100,-202,156),(190,410,-53,-35),(170,95,-148,183)],3:[(140,130,-373,97),(152,200,-342,89),(132,382,-276,41)],
4:[(81,103,-514,388),(72,655,-275,152)],5:[(123,158,-577,426),(142,197,-564,411),(118,460,-532,332)],6:[(117,93,-62,405),(118,720,-467,438)],7:[(157,160,52,231),(170,630,47,393),(168,262,46,267),(167,530,47,361),(142,357,54,302)],
8:[(175,120,-250,271),(58,398,-148,183),(178,660,-16,200)],9:[(140,213,-54,333),(113,243,-68,340),(143,583,-185,305)],10:[(162,103,299,303),(155,140,279,317),(151,414,107,401),(202,495,47,393)],11:[(83,98,206,114),(127,95,188,106),(74,560,146,350)],
12:[(140,180,327,65),(138,490,250,141)],13:[(90,97,306,-350),(78,118,310,-333),(115,103,289,-348),(106,131,291,-328),(181,322,215,-215),(116,722,203,58)],14:[(103,130,551,-373),(73,162,541,-354),(128,174,526,-373),(107,725,317,-256)],
15:[(137,178,242,-400),(178,210,264,-381),(193,143,230,-367),(142,720,524,-481)],16:[(87,97,92,64),(70,120,83,45),(117,110,113,59),(162,523,215,-215),(170,205,165,6)],17:[(123,148,98,-230),(74,145,126,-225),(120,210,92,-191),(110,268,91,-162),(180,580,13,-3),(200,195,49,-212)],18:[(100,110,-11,54),(45,290,-53,-35),(165,205,13,-3),(100,560,-33,-183)]}
def fit(n):
    A=[];b=[]
    for u,v,x,y in M[n]: A+=[[u,-v*-1*-1,1,0]];A[-1]=[u,v,1,0];b+=[x];A+=[[-v,u,0,1]];b+=[y]   # x=a*u+c*v+e ; y=-(...) reflected similarity
    return A,b
def sim(n):                      # image y points down: use w=-v, then x=a u - c w + e, y=c u + a w + f
    A=[];b=[]
    for u,v,x,y in M[n]: w=-v;A+=[[u,-w,1,0],[w,u,0,1]];b+=[x,y]
    s,*_=np.linalg.lstsq(np.array(A,float),np.array(b,float),rcond=None);a,c,e,f=s
    F=lambda u,v:(a*u+c*v+e,c*u-a*v+f)
    r=[math.dist(F(u,v),(x,y)) for u,v,x,y in M[n]];print('guide',n,'m/px %.3f'%math.hypot(a,c),'error m',[round(q) for q in r]);return F
F={n:sim(n) for n in M}
T=lambda n,L:[F[n](*q) for q in L]
DITCH=[T(1,[(82,118),(140,72)]),T(2,[(60,650),(75,440),(62,370),(80,330),(145,292)]),T(2,[(118,240),(145,292),(165,345)]),T(2,[(85,40),(110,80),(165,140),(200,165)]),T(18,[(20,440),(85,470),(70,560),(55,635)]),T(3,[(125,75),(73,165),(110,330)]),T(4,[(70,545),(80,605),(55,660)]),T(4,[(50,90),(35,180)]),
T(5,[(45,250),(70,430),(150,530)]),T(5,[(203,100),(200,310)]),T(6,[(30,420),(50,480),(40,550),(90,610),(95,660)]),T(6,[(105,350),(100,390)]),T(8,[(40,220),(18,320)]),T(11,[(85,35),(170,95),(155,125)]),T(13,[(70,290),(213,465)]),T(14,[(85,30),(40,110),(15,240),(45,420),(70,560),(70,680),(60,780)]),T(15,[(95,110),(195,60)]),
T(16,[(115,60),(148,140),(125,190),(125,245),(95,262)]),T(16,[(20,562),(92,590),(75,690),(75,790)]),T(17,[(60,55),(180,110),(210,165)]),T(18,[(0,650),(45,725)])]
OOB={1:[[(45,75),(165,38)]],5:[[(110,40),(40,130),(12,240),(20,380),(110,520)]],7:[[(20,70),(240,85)]],10:[[(150,65),(40,215),(100,340),(165,500)]],11:[[(75,485),(85,330),(110,190),(48,198)]],12:[[(112,540),(60,300),(82,75),(210,65)]],13:[[(22,685),(60,500),(70,310)]],14:[[(75,760),(85,560),(60,420),(25,240),(65,60),(145,48)]],15:[[(205,768),(100,748),(120,690),(60,500),(55,180),(180,65)]],16:[[(20,570),(90,590),(75,690),(85,830)],[(130,55),(185,125)]],17:[[(55,55),(190,110)]]}
OOB={n:[T(n,l) for l in v] for n,v in OOB.items()}
ROCK=[T(8,[(165,190),(175,215)]),T(8,[(125,285),(130,330)]),T(8,[(133,370),(155,415)]),T(8,[(155,440),(190,510),(198,555)])]
PATH=[T(6,[(95,640),(100,700),(130,828)]),T(7,[(175,365),(195,540),(220,580),(215,655),(110,680)]),T(8,[(180,620),(245,745)]),T(10,[(110,347),(118,360),(150,365),(185,420),(180,470),(220,515)]),T(12,[(180,440),(245,432)])]
def blob(n,u,v,a,b,k=10): return [F[n](u+a*math.cos(i*6.283/k),v+b*math.sin(i*6.283/k)) for i in range(k)]
PONDX=[blob(6,147,475,24,30),blob(11,78,150,16,12),blob(11,140,293,16,24),T(16,[(110,256),(100,290),(82,320),(56,294)])]
# ---- mapped shapes ----
def chaikin(p,k=2):
    if p[0]==p[-1]:p=p[:-1]
    for _ in range(k): p=[q for a,b in zip(p,p[1:]+p[:1]) for q in((a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75))]
    return p
S={k:[] for k in('fairway','green','tee','bunker','pond')};lu=[r for r in json.load(open('lu.json')) if r['subtype']=='golf' and r['class']!='golf_course']
def loc(g): return [((x-LO)*kx,(y-LA)*ky) for x,y,*_ in g.exterior.coords]
for r in lu:
    g=wkt.loads(r['wkt'])
    if g.geom_type!='Polygon':continue
    p=loc(g)
    if not(-700<p[0][0]<700 and -600<p[0][1]<600) or r['id'].startswith('e9a2'):continue
    k={'water_hazard':'pond'}.get(r['class'],r['class'])
    if k in S:S[k].append(chaikin(p,1 if k in('tee',) else 2))
for w in W.values():
    if w['tags'].get('natural')=='water' and 'golf' not in w['tags'] and len(w['p'])>3 and Polygon(w['p']).area>300: S['pond'].append(chaikin(w['p'],1));print('lake',round(Polygon(w['p']).area))
S['pond']+=[chaikin(p) for p in PONDX]
S['fairway'].append(chaikin(T(3,[(100,165),(133,165),(135,235),(118,240),(100,200)])))
# ---- holes and tees at the club's lengths ----
CARD="""1 210 316 292 339 330 4 9|2 280 421 350 451 436 5 3|3 100 114 114 134 126 3 15|4 244 348 334 382 376 4 1|5 90 96 98 109 106 3 17|6 260 381 331 435 432 5 7|7 80 140 128 158 148 3 11|8 179 260 232 279 273 4 5|9 117 127 122 144 140 3 13|10 158 266 186 324 293 4 4|11 208 246 215 274 268 4 8|12 90 106 98 119 117 3 18|13 311 424 377 497 440 5 14|14 201 255 249 274 266 4 16|15 202 287 265 307 294 4 10|16 360 470 404 496 487 5 2|17 213 332 304 362 353 4 6|18 234 301 294 315 311 4 12"""
hl={int(w['tags']['ref']):w['p'] for w in W.values() if w['tags'].get('golf')=='hole'}
VIA={1:[(62,-70)],4:[(-318,232),(-415,335)],8:[(-120,203),(-215,215)],10:[(215,392)],11:[(136,215),(150,150)],15:[(350,-424)],17:[(84,-60)],18:[(-14,-90)],14:[(430,-318)],2:[(-108,-40),(-122,85)],13:[(236,-90),(258,-270)],16:[(184,-215),(172,-60)]}
DOT={1:dict(blue=(134,740),red=(115,692)),4:dict(white=(48,687),yellow=(63,665)),10:dict(white=(232,535),blue=(165,478),red=(102,347)),11:dict(blue=(75,556),red=(136,478)),13:dict(white=(28,800),yellow=(108,732)),15:dict(red=(150,666)),16:dict(red=(97,655)),8:dict(red=(158,620))}
teeU=unary_union([Polygon(p).buffer(0) for p in S['tee']]);H=[];PAD=[]
for row in CARD.split('|'):
    v=list(map(int,row.split()));n=v[0];g=hl[n][-1];p=[hl[n][0]]+(VIA.get(n) or hl[n][1:-1])+[g]
    G=min(S['green'],key=lambda q:Polygon(q).distance(Point(g)));c=Polygon(G).centroid;p[-1]=(c.x,c.y);rl=LineString(p[::-1]);tees={}
    d0=[p[0][i]-p[1][i] for i in(0,1)];m=math.hypot(*d0);ext=LineString(p[::-1]+[(p[0][0]+d0[0]/m*90,p[0][1]+d0[1]/m*90)]);off=[]
    for k,L in zip(('orange','blue','red','white','yellow'),v[1:6]):
        q=ext.interpolate(L);
        if k in DOT.get(n,{}): q=Point(F[n](*DOT[n][k]))
        if teeU.distance(q)<12:
            z=nearest_points(teeU.buffer(-1.6),q)[0];off.append(round(q.distance(z)));q=z
        else:off.append('own');PAD.append((q.x,q.y))
        tees[k]=[round(q.x,1),round(q.y,1),L]
    print(n,'line',round(rl.length),'white',v[4],'tee moved m (o,b,r,w,y)',off)
    H.append(dict(par=v[6],idx=v[7],tees=tees,via=[[round(a),round(b)] for a,b in p[1:-1]],green=S['green'].index(G),oob=[[[round(a),round(b)] for a,b in l] for l in OOB.get(n,[])]))
for x,y in PAD:
    if all(Polygon(p).distance(Point(x,y))>5 for p in S['fairway']): S['tee'].append(chaikin([(x-4,y-4),(x+4,y-4),(x+4,y+4),(x-4,y+4)],1))
# ---- bare ground: elevation model less the trees standing on it ----
dem=np.load('dem.npy')[0];chm=np.load('chm.npy')[0]                 # 5 m, 1 m; row 0 = north
z=dem<1;print('empty cells',z.sum(),np.argwhere(z).min(0) if z.any() else '',np.argwhere(z).max(0) if z.any() else '')
c5=chm.reshape(256,5,304,5).mean((1,3))
def blur(a,s):
    r=int(s*3);k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum();f=lambda v:np.convolve(np.pad(v,r,'edge'),k,'valid');return np.apply_along_axis(f,0,np.apply_along_axis(f,1,a))
dem[:,302:]=dem[:,301:302];ter=np.load('ter.npy');wide=blur(c5,4);w=np.exp(-(wide/.8)**2)+1e-4;gr=blur(ter,2)+blur(np.clip(dem-ter,-4,4)*w,7)/(blur(w,7)+.25)
exec(open(HERE+'/ground.py').read());gr=ground(gr,dem,wide,S['pond'])
print('raw DEM',dem.min(),dem.max(),'ground',gr.min(),gr.max())
E16=gr[::3,::3];nr,nc=E16.shape
# ---- trees: tops in the canopy map ----
play=unary_union([Polygon(p).buffer(0) for k in('fairway','green','tee','bunker','pond') for p in S[k]]);pb=play.buffer(3.5);from shapely.prepared import prep;pb=prep(pb)
fair=Image.new('L',(1520,1280));from PIL import ImageDraw;d=ImageDraw.Draw(fair)
for p in S['fairway']+S['green']:d.polygon([(x+760,640-y) for x,y in p],fill=1)
f=np.array(fair)>0
for dx,dy in((0,0),(8,0),(-8,0),(0,8),(0,-8)):print('canopy on fairways, shifted',dx,dy,round(float(np.roll(chm,(dy,dx),(0,1))[f].mean()),2),end=' | ')
sm=np.array(Image.fromarray(np.clip(chm*9,0,255).astype('u1')).filter(ImageFilter.GaussianBlur(1.2))).astype(float)/9;order=np.argsort(-sm,axis=None);rng=np.random.default_rng(3);sm=sm+rng.random(sm.shape)*1.5
order=np.argsort(-sm,axis=None);tk=np.zeros(sm.shape,bool);trees=[]
for i in order:
    r,c=divmod(int(i),1520);h=sm[r,c]
    if h<4.2:break
    if tk[r,c]:continue
    x,y=c+.5-760,640-r-.5;R=max(3,min(6,int(1.5+h*.24)));tk[max(0,r-R):r+R+1,max(0,c-R):c+R+1]=True
    if pb.contains(Point(x,y)):continue
    trees.append((x,y,min(h*1.08,25)))
print('\ntrees',len(trees),'mean h',np.mean([t[2] for t in trees]))
tr=np.array([(round((x+800)*10),round((y+700)*10),round(h*100)) for x,y,h in trees],dtype='<u2')
# ---- roads, houses ----
for w_ in W.values():
    if 'highway' in w_['tags']:PATH.append(w_['p'])
hs=[]
for r in json.load(open('o_bld.json')):
    q=wkt.loads(r['wkt']);q=q if q.geom_type=='Polygon' else q.geoms[0];q=Polygon(loc(q))
    if q.area<35 or abs(q.centroid.x)>740 or abs(q.centroid.y)>620:continue
    c=list(q.minimum_rotated_rectangle.exterior.coords);a,b=math.dist(c[0],c[1]),math.dist(c[1],c[2]);t=math.atan2(c[1][1]-c[0][1],c[1][0]-c[0][0])
    if a<b:a,b,t=b,a,t+math.pi/2
    hs.append([round(q.centroid.x,1),round(q.centroid.y,1),round(a,1),round(b,1),round(t,2)])
print('houses',len(hs),'near clubhouse',[h for h in hs if abs(h[0])<150 and 0<h[1]<250])
rd=lambda L,k=1:[[round(v,k) for q in p for v in q[:2]] for p in L]
b64=lambda a:base64.b64encode(a.tobytes()).decode()
o=dict(holes=H,fairway=rd(S['fairway']),green=rd(S['green']),tee=rd(S['tee']),bunker=rd(S['bunker']),pond=rd(S['pond']),ditch=rd(DITCH),rock=rd(ROCK),path=rd([p for p in PATH if len(p)>1]),house=hs)
s='// Nicklastorp Golfklubb, Karlskrona. Built by tools/build.py: do not edit by hand.\n// Metres east and north of 56.2245 N, 15.5464 E. Shapes are flat lists of x,y.\n// Map shapes (c) OpenStreetMap contributors, ODbL. Ground: height contours (c) Lantmateriet, CC BY 4.0, with detail from Copernicus DEM GLO-30. Trees: Meta/WRI canopy height map, CC BY 4.0.\nG.NICK = {\n'
for k,v in o.items():
    s+=f' {k}: [\n'+''.join('  '+json.dumps(x,separators=(",",":"))+',\n' for x in v)+' ],\n'
s+=f' ground: {{ x:-760, y:640, step:15, nx:{nc}, ny:{nr}, dm:"{b64((E16*100).astype("<i2"))}" }},\n trees: "{b64(tr)}",\n}};\n'
open(HERE+'/../js/nicklastorp.js','w').write(s);print(len(s)//1024,'KB',{k:len(v) for k,v in S.items()},'fairway to ha',round(sum(Polygon(p).area for p in S['fairway'])/1e4,1))
