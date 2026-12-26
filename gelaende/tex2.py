import re,sys
s=open('terr.py').read(); i=s.index('W,Ht=1000,1200'); 
pre=s[:s.index("gt=Tr")]
exec(pre); ut=Transformer.from_crs(2056,32632,always_xy=True)
exec(s[s.index('def bil'):s.index('def H(')])
exec(s[i:s.index('def tex(')])
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/T/NS/'
def band(a):
    p,b=a
    with rasterio.open(B+p+f'/{b}.tif') as t:
        bb=(U.min()-50,V.min()-50,U.max()+50,V.max()+50);wi=from_bounds(*bb,t.transform);A=t.read(1,window=wi).astype(float);tr=t.window_transform(wi)
    return bil(A,(U-tr.c)/tr.a-.5,(V-tr.f)/tr.e-.5)
for name,p in [a.split('=') for a in sys.argv[1:]]:
    with ThreadPoolExecutor(3) as ex: o=np.stack(list(ex.map(band,[(p,'B04'),(p,'B03'),(p,'B02')])),-1)
    print(name,np.percentile(o,[1,50,99],axis=(0,1)),(o==0).mean())
    np.save(f'raw_{name}.npy',o.astype('float32'))
