# The ground: a smooth surface through the surveyed 5 m contours (contours.csv).
# The satellite height model only adds detail between them, in open terrain and where it agrees: it sees treetops as ground.
from scipy import sparse as SP,ndimage as ND
from scipy.sparse.linalg import spsolve
def ground(old,dem,wide,ponds):
    P=np.loadtxt(HERE+'/contours.csv',delimiter=',');nr,nc=old.shape;C=(P[:,0]+757.5)/5;R=(637.5-P[:,1])/5;ok=(C>0)&(C<nc-1)&(R>0)&(R<nr-1);C,R,Z=C[ok],R[ok],P[ok,2]
    c,r=C.astype(int),R.astype(int);a,b=C-c,R-r;m=len(Z);i=np.arange(m);I=lambda r,c:r*nc+c;n=nr*nc
    A=SP.csr_matrix((np.r_[(1-b)*(1-a),(1-b)*a,b*(1-a),b*a],(np.r_[i,i,i,i],np.r_[I(r,c),I(r,c+1),I(r+1,c),I(r+1,c+1)])),(m,n))
    d=lambda n:SP.diags([1.,-2.,1.],[0,1,2],(n-2,n));e=lambda n:SP.diags([-1.,1.],[0,1],(n-1,n))
    B=SP.vstack([SP.kron(SP.eye(nr),d(nc)),SP.kron(d(nr),SP.eye(nc)),2**.5*SP.kron(e(nr),e(nc))]).tocsr()
    free=np.exp(-(wide/.25)**2);s=ND.map_coordinates(dem,[R,C],order=1);o=ND.map_coordinates(free,[R,C],order=1)>.8;z=dem-np.median((s-Z)[o])
    # water is level: every cell in a pond is tied to the pond's first cell, with a margin for the banks
    ro,co,va=[],[],[];k=0
    for p in ponds:
        q=Polygon(p).buffer(4);x0,y0,x1,y1=q.bounds
        g=[I(r,c) for r in range(max(0,int((640-y1)/5)),min(nr,int((640-y0)/5)+1)) for c in range(max(0,int((x0+760)/5)),min(nc,int((x1+760)/5)+1)) if q.contains(Point(c*5-757.5,637.5-r*5))]
        for j in g[1:]:ro+=[k,k];co+=[g[0],j];va+=[1.,-1.];k+=1
    W=SP.csr_matrix((va,(ro,co)),(k,n));K=B.T@B*6+A.T@A*.8+W.T@W*4;h=old.copy()
    for _ in range(6):
        w=(free*.02/(1+(z-h)**2)**2+1e-6).ravel();h=spsolve((K+SP.diags(w)).tocsc(),A.T@Z*.8+w*z.ravel()).reshape(nr,nc)
    f=ND.map_coordinates(h,[R,C],order=1)-Z;print('ground minus contours, 5 50 95 %',np.percentile(f,[5,50,95]).round(2));return h
