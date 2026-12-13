"""USGS 3DEP 1 m bare-earth model. Read only the tiles along the Marble Fork."""
import numpy as np,os,subprocess,concurrent.futures,gzip,struct,io
from PIL import Image
url='https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CA_SierraNevada_B22/TIFF/USGS_1M_11_x34y406_CA_SierraNevada_B22.tif'
head='research/tokhead.raw'
def get(start,end,path):
 if not os.path.exists(path):
  subprocess.run(['curl','--retry','3','-fsSL','--range',str(start)+'-'+str(end-1),url,'-o',path],check=True)
 raw=open(path,'rb').read()
 assert len(raw)==end-start,(len(raw),start,end)
 return raw
Image.MAX_IMAGE_PIXELS=None
get(0,262144,head)
a=Image.open(head)
pos,size=a.tag_v2[324],a.tag_v2[325]
def row(j):
 first=j*20+10
 raw=get(pos[first],pos[first+8]+size[first+8],'research/tok%d.raw'%j)
 def decode(i):
  # Single-tile TIFF with the original floating point predictor and compressed bytes.
  tags=[(256,4,512),(257,4,512),(258,3,32),(259,3,5),(262,3,1),(273,4,134),(277,3,1),(278,4,512),(279,4,size[i]),(317,3,3),(339,3,3)]
  hdr=b'II'+struct.pack('<HIH',42,8,len(tags))+b''.join(struct.pack('<HHII',k,t,1,v if k!=273 else 14+12*len(tags)) for k,t,v in tags)+bytes(4)
  start=pos[i]-pos[first]
  return np.array(Image.open(io.BytesIO(hdr+raw[start:start+size[i]])))
 return np.hstack([decode(i) for i in range(first,first+9)])
with concurrent.futures.ThreadPoolExecutor(5) as pool:
 h=np.vstack(list(pool.map(row,range(11,16))))
# UTM11 x=345500..349399 y=4054000..4051901
h=h[6006-11*512:6006-11*512+2100,5506-10*512:5506-10*512+3900]
print(h.shape,h.min(),h.max())
assert h.shape==(2100,3900) and h.min()>1700 and h.max()<4000
np.savez_compressed('research/tokopah.npz',h=h)
with gzip.GzipFile('public/assets/tokopah.gz','wb',compresslevel=5,mtime=0) as f:f.write(np.diff(np.rint(h*10).astype('i2'),axis=1,prepend=np.int16(0)).astype('<i2').tobytes())
