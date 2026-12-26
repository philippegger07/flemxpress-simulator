import numpy as np
from PIL import Image,ImageFilter
w=np.load('raw_winter.npy');s=np.load('raw_sommer.npy')
def st(a,lo,hi,g): return (np.clip((a-lo)/(hi-lo),0,1)**g*255).astype('uint8')
W=Image.fromarray(st(w,0,10500,.5));S=Image.fromarray(st(s,np.percentile(s,.5,axis=(0,1))*.8,np.percentile(s,98.5,axis=(0,1)).max()*1.05,.52))
W.save('winter.jpg',quality=82);S.save('sommer.jpg',quality=82)
o=Image.new('RGB',(1500,900));o.paste(W.resize((750,900)),(0,0));o.paste(S.resize((750,900)),(750,0));o.save('t.png')
