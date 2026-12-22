# python overture.py <theme prefix> <west,south,east,north> <out.json>: features from Overture Maps.
import requests,re,io,sys,json,concurrent.futures as cf,pyarrow.parquet as pq
from shapely import wkb
B='https://overturemaps-us-west-2.s3.amazonaws.com/';REL='release/2026-12-16.0/'
S=requests.Session()
class H(io.RawIOBase):
    def __init__(s,u): s.u=u;s.p=0;s.n=int(S.head(u).headers['Content-Length'])
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def read(s,k=-1):
        if k<0:k=s.n-s.p
        if k==0:return b''
        r=S.get(s.u,headers={'Range':f'bytes={s.p}-{s.p+k-1}'}).content; s.p+=len(r); return r
def keys(pre):
    t=None;o=[]
    while 1:
        r=S.get(B,params={'list-type':2,'prefix':REL+pre,**({'continuation-token':t} if t else {})}).text
        o+=re.findall('<Key>([^<]*parquet)</Key>',r); m=re.search('<NextContinuationToken>([^<]*)',r)
        if not m:return o
        t=m[1]
W,So,E,N=map(float,sys.argv[2].split(','))
def scan(k):
    f=pq.ParquetFile(H(B+k),pre_buffer=False);md=f.metadata
    ix={md.schema.column(i).path:i for i in range(md.num_columns)};rg=[]
    for g in range(md.num_row_groups):
        R=md.row_group(g);st=lambda c:R.column(ix['bbox.'+c]).statistics
        if st('xmin').min<=E and st('xmax').max>=W and st('ymin').min<=N and st('ymax').max>=So: rg.append(g)
    out=[]
    for g in rg:
        t=f.read_row_group(g,columns=['bbox']).column('bbox').to_pylist()
        hit=[i for i,b in enumerate(t) if b['xmin']<=E and b['xmax']>=W and b['ymin']<=N and b['ymax']>=So]
        if hit:
            for r in f.read_row_group(g).take(hit).to_pylist():
                r['wkt']=wkb.loads(r.pop('geometry')).wkt; out.append(r)
    return out
res=[]
ks=keys(sys.argv[1])
with cf.ThreadPoolExecutor(12) as x:
    for r in x.map(scan,ks): res+=r
json.dump(res,open(sys.argv[3],'w'),default=str)
print(sys.argv[1],len(ks),'files',len(res),'rows')
