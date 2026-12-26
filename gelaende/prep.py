import numpy as np,json,base64,math,csv
G=np.load('G.npy');E0,N1,step=2736300,2741300,25
E0,E1,N0,N1=2736300,2741300,1188100,1194100
rows=list(csv.DictReader(open('../daten/masten_und_stationen.csv',encoding='utf-8-sig')))
for r in rows:
    for k in ('ost_lv95','nord_lv95','oberkante_muem','boden_muem','distanz_horizontal_m'): r[k]=float(r[k])
xs=np.arange(E0,E1+1,step);ys=np.arange(N1,N0-1,-step);X,Y=np.meshgrid(xs,ys)
for r in sorted(rows,key=lambda r:r['typ']=='Station'):  # Gelände unter Stationen einebnen (zuletzt), an Stützen anpassen
    st=r['typ']=='Station';R=52 if st else 18
    d=np.hypot(X-r['ost_lv95'],Y-r['nord_lv95']);w=np.clip(1-(d-R)/(70 if st else 45),0,1)*(1 if st else .8)
    G=G*(1-w)+(r['boden_muem']-(1.6 if st else 0))*w
h=np.round((G-1000)*10).astype('<i2')
sec=[[] for _ in range(5)]
for r in rows: sec[int(r['sektion'])-1].append([0 if r['typ']=='Station' else int(r['nr']),round(r['ost_lv95']-2738800,1),round(r['nord_lv95']-1191100,1),r['oberkante_muem'],r['boden_muem']])
b=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode()
open('../web/gelaende.js','w').write('window.GEL='+json.dumps(dict(nx=G.shape[1],ny=G.shape[0],step=step,x0=E0-2738800,n1=N1-1191100,h=base64.b64encode(h.tobytes()).decode(),sec=sec,sommer=b('sommer.jpg'),winter=b('winter.jpg')))+';')
print(G.shape)
s=np.load('raw_sommer.npy');w=np.load('raw_winter.npy');rng=np.random.default_rng(3)
lum=s.sum(-1);mask=(lum<1500)&(s[...,1]>s[...,0]*1.05)   # Nadelwald: dunkel und grün
Hh,Ww=mask.shape
ax=[];[ax.extend((sc[i],sc[i+1]) for i in range(len(sc)-1)) for sc in sec]
def dist(e,n):
    d=np.full(e.shape,1e9)
    for a,b in ax:
        dx,dy=b[1]-a[1],b[2]-a[2];L=dx*dx+dy*dy or 1;t=np.clip(((e-a[1])*dx+(n-a[2])*dy)/L,0,1);d=np.minimum(d,np.hypot(e-a[1]-t*dx,n-a[2]-t*dy))
    return d
N=260000;e=rng.uniform(E0,E1,N);n=rng.uniform(N0,N1,N);i=((N1-n)/(N1-N0)*(Hh-1)).astype(int);j=((e-E0)/(E1-E0)*(Ww-1)).astype(int)
e2,n2=e-2738800,n-1191100;d=dist(e2,n2);hg=bil=G[((N1-n)/step).astype(int),((e-E0)/step).astype(int)]
k=mask[i,j]&(d>14)&(d<900)&(hg<2050)&(rng.random(N)<np.clip(1.15-d/900,.1,1))
e2,n2=e2[k][:15000],n2[k][:15000];print('Bäume',k.sum(),mask.mean())
open('../web/wald.js','w').write('GEL.wald="'+base64.b64encode(np.stack([np.round(e2*5),np.round(n2*5)],-1).astype('<i2').tobytes()).decode()+'";')
