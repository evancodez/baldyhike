"""Resample public Terrain Tiles into the game's UTM grid. Signed horizontal deltas, half metres."""
import concurrent.futures,subprocess,io,gzip,os
import numpy as np,pyproj
from PIL import Image
from scipy.ndimage import map_coordinates
pr=pyproj.Transformer.from_crs(32611,3857,always_xy=True)
out=np.zeros((4609,4097),np.int16)
cache='research/terrarium'
os.makedirs(cache,exist_ok=True)
def tile(p):
 x,y=p
 name=f'{cache}/{x}-{y}.png'
 if not os.path.exists(name):
  data=subprocess.check_output(['curl','-fsSL','--retry','3',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png'])
  Image.open(io.BytesIO(data)).verify()
  open(name,'wb').write(data)
 rgb=np.asarray(Image.open(name)).astype('f')
 return rgb[:,:,0]*256+rgb[:,:,1]-32768+rgb[:,:,2]/256
with concurrent.futures.ThreadPoolExecutor(6) as pool:
 for j in range(0,4609,128):
  z,x=np.mgrid[j:min(4609,j+128),0:4097]*24
  a,b=pr.transform(x+331500-24576,4063000+61440-z)
  u=(a/40075016.686+.5)*4096;v=(.5-b/40075016.686)*4096
  x0=int(u.min()-.02);y0=int(v.min()-.02);nx=int(u.max()+.02)-x0+1
  coords=[(i,k) for k in range(y0,int(v.max()+.02)+1) for i in range(x0,x0+nx)]
  arr=np.vstack([np.hstack(row) for row in np.array(list(pool.map(tile,coords))).reshape(-1,nx,256,256)])
  h=map_coordinates(arr,[(v-y0)*256-.5,(u-x0)*256-.5],order=1,mode='nearest')
  out[j:j+len(h)]=np.round(h*2)
  print(j,h.min(),h.max(),flush=True)
with gzip.GzipFile('public/assets/sierra.gz','wb',compresslevel=6,mtime=0) as f:f.write(np.diff(out,axis=1,prepend=np.int16(0)).astype('<i2').tobytes())
