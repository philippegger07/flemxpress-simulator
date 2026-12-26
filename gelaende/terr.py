import numpy as np, io, json, math, os, sys
from urllib.request import urlopen
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import rasterio
from rasterio.windows import from_bounds
from pyproj import Transformer
E0,E1,N0,N1=2736300,2741300,1188100,1194100
gt=Transformer.from_crs(2056,4326,always_xy=True); ut=Transformer.from_crs(2056,32632,always_xy=True)
step=25
xs=np.arange(E0,E1+1,step); ys=np.arange(N1,N0-1,-step)
X,Y=np.meshgrid(xs,ys); lon,lat=gt.transform(X,Y)
Z=14;n=2**Z
px=(lon+180)/360*n*256; py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n*256
tx0,tx1,ty0,ty1=int(px.min()//256),int(px.max()//256),int(py.min()//256),int(py.max()//256)
def g(t):
    b=urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png').read()
    a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(float); return t,a[...,0]*256+a[...,1]+a[...,2]/256-32768
M=np.zeros(((ty1-ty0+1)*256,(tx1-tx0+1)*256))
with ThreadPoolExecutor(12) as ex:
    for (a,b),d in ex.map(g,[(a,b) for a in range(tx0,tx1+1) for b in range(ty0,ty1+1)]): M[(b-ty0)*256:(b-ty0+1)*256,(a-tx0)*256:(a-tx0+1)*256]=d
def bil(M,x,y):
    x=np.clip(x,0,M.shape[1]-1.001);y=np.clip(y,0,M.shape[0]-1.001);i=x.astype(int);j=y.astype(int);u=x-i;v=y-j
    return M[j,i]*(1-u)*(1-v)+M[j,i+1]*u*(1-v)+M[j+1,i]*(1-u)*v+M[j+1,i+1]*u*v
def H(E,N):
    lo,la=gt.transform(E,N);p=(np.asarray(lo)+180)/360*n*256-tx0*256-.5;q=(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n*256-ty0*256-.5
    return bil(M,p,q)
G=H(X,Y)
D=json.load(open('../daten/flemxpress_parameter.json'))
P=[]
for k,pts in D['gelaendeprofil']['punkte'].items():
    a=D['gelaendeprofil']['achse_lv95'][k];L=math.hypot(a[2]-a[0],a[3]-a[1])
    for d,h in pts: P.append((a[0]+(a[2]-a[0])*d/L,a[1]+(a[3]-a[1])*d/L,h))
P=np.array(P); r=P[:,2]-H(P[:,0],P[:,1]); print('residual terrarium vs swisstopo: median',np.median(r),'p5/95',np.percentile(r,[5,95]))
corr=np.zeros(G.size);w=np.zeros(G.size);xf,yf=X.ravel(),Y.ravel()
for (e,nn,_),ri in zip(P,r):
    d2=(xf-e)**2+(yf-nn)**2; k=np.exp(-d2/(2*60**2)); corr+=k*ri;w+=k
G2=G+(corr/(w+.15)).reshape(G.shape)
np.save('G.npy',G2);print(G2.shape,G2.min(),G2.max())
q=P[:,2]-bil(G2,(P[:,0]-E0)/step,(N1-P[:,1])/step);print('after corr',np.median(q),np.percentile(q,[5,95]))
W,Ht=1000,1200
gx=np.linspace(E0,E1,W);gy=np.linspace(N1,N0,Ht);GX,GY=np.meshgrid(gx,gy);U,V=ut.transform(GX,GY)
def tex(a):
    name,url=a
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open(url) as s:
        b=(U.min()-50,V.min()-50,U.max()+50,V.max()+50);wi=from_bounds(*b,s.transform);A=s.read(window=wi);t=s.window_transform(wi)
    cx=(U-t.c)/t.a-.5;cy=(V-t.f)/t.e-.5
    o=np.stack([bil(A[i].astype(float),cx,cy) for i in range(3)],-1)
    Image.fromarray(o.clip(0,255).astype('uint8')).save(f'tex_{name}.png'); return name,A.shape,(A.sum(0)==0).mean()
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/T/NS/'
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(tex,[('sommer',B+'2025/8/S2C_32TNS_20250813_0_L2A/TCI.tif'),('winter',B+'2026/2/S2B_32TNS_20260201_0_L2A/TCI.tif'),('winter2',B+'2026/2/S2C_32TNS_20260226_0_L2A/TCI.tif'),('winter3',B+'2025/2/S2B_32TNS_20250202_0_L2A/TCI.tif')]):print(r)
