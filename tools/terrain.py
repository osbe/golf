# A second, smoother height source (ter.npy), used under trees.
import numpy as np,math,requests,io;from PIL import Image
LA,LO=56.2245,15.5464;kx=111320*math.cos(math.radians(LA));ky=111250;z=14;C={}
o=np.zeros((256,304))
def px(i,j):
    k=(i//256,j//256)
    if k not in C:
        r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{k[0]}/{k[1]}.png').content;a=np.array(Image.open(io.BytesIO(r)).convert('RGB')).astype(float);C[k]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    return C[k][j%256,i%256]
for r in range(256):
    for c in range(304):
        X=((LO+(c*5-757.5)/kx)+180)/360*2**z*256-.5;Y=(1-math.asinh(math.tan(math.radians(LA+(637.5-r*5)/ky)))/math.pi)/2*2**z*256-.5
        i,j=int(X),int(Y);a,b=X-i,Y-j;o[r,c]=(px(i,j)*(1-a)+px(i+1,j)*a)*(1-b)+(px(i,j+1)*(1-a)+px(i+1,j+1)*a)*b
np.save('ter.npy',o);print(o.min(),o.max())
