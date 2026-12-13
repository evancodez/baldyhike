import concurrent.futures,subprocess,io
import numpy as np,pyproj
from PIL import Image
from scipy.ndimage import map_coordinates
pr=pyproj.Transformer.from_crs(32611,3857,always_xy=True)
def get(p):
 x,y,z=p
 data=subprocess.check_output(['curl','-sfSL','--retry','3',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'])
 rgb=np.asarray(Image.open(io.BytesIO(data))).astype('f')
 return rgb[:,:,0]*256+rgb[:,:,1]-32768+rgb[:,:,2]/256
for z,res in [(13,16),(11,64),(9,256)]:
 y,x=np.mgrid[-288:289,-288:289]*res
 a,b=pr.transform(x+332200,4061500-y)
 u=(a/40075016.686+.5)*2**z;v=(.5-b/40075016.686)*2**z
 x0=int(u.min());y0=int(v.min())
 coords=[(i,j,z) for j in range(y0,int(v.max())+1) for i in range(x0,int(u.max())+1)]
 with concurrent.futures.ThreadPoolExecutor(6) as ex:
  tiles=list(ex.map(get,coords))
 arr=np.vstack([np.hstack(row) for row in np.array(tiles).reshape(-1,int(u.max())+1-x0,256,256)])
 h=map_coordinates(arr,[(v-y0)*256-.5,(u-x0)*256-.5],order=1,mode='nearest')
 print(z,len(coords),h.min(),h.max(),flush=True)
 np.round(h*4).astype('<i2').tofile('public/assets/land%d.bin'%res)
