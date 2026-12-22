# Surface heights (dem.npy, 5 m) and tree heights (chm.npy, 1 m) for the site.
import math,requests,io,re,numpy as np,rasterio,concurrent.futures as cf
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds,reproject,Resampling
from rasterio.transform import from_origin
from PIL import Image
LA,LO=56.2245,15.5464;kx=111320*math.cos(math.radians(LA));ky=111250
# local metric raster: x -760..760, y -640..640
def grab(url,name,res,rs=Resampling.bilinear,bands=None):
    W,H=int(1520/res),int(1280/res);T=from_origin(LO-760/kx,LA+640/ky,res/kx,res/ky)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_TIMEOUT='40'):
        with rasterio.open('/vsicurl/'+url) as s:
            b=transform_bounds('EPSG:4326',s.crs,LO-780/kx,LA-660/ky,LO+780/kx,LA+660/ky);w=from_bounds(*b,s.transform).round_offsets().round_lengths()
            a=s.read(bands,window=w).astype('f4');t=s.window_transform(w);n=1 if a.ndim==2 else a.shape[0]
            o=np.zeros((n,H,W),'f4');reproject(a if a.ndim==3 else a[None],o,src_transform=t,src_crs=s.crs,dst_transform=T,dst_crs='EPSG:4326',resampling=rs,src_nodata=None)
            np.save(name,o);print(name,s.crs,s.res,s.nodata,o.min(),o.max(),o.mean())
def job(f):
    try:f()
    except Exception as e:print('FAIL',str(e)[:300])
def qk(z):
    x=int((LO+180)/360*2**z);r=math.radians(LA);y=int((1-math.asinh(math.tan(r))/math.pi)/2*2**z);return ''.join(str(((x>>i)&1)+2*((y>>i)&1)) for i in range(z-1,-1,-1))
def cop():
    n='Copernicus_DSM_COG_10_N56_00_E015_00_DEM';grab(f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif','dem.npy',5,Resampling.cubic,1)
def chm(): print(qk(9));grab(f'https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{qk(9)}.tif','chm.npy',1,Resampling.bilinear,1)
with cf.ThreadPoolExecutor(2) as x:list(x.map(job,[cop,chm]))
