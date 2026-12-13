"""Resample ESA WorldCover 2021 v200, N36W120, to the regional DEM grid.
© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021)
processed by ESA WorldCover consortium. Licensed CC BY 4.0.
"""
import gzip,os,zlib,subprocess,pyproj
import numpy as np
from PIL import Image
file='research/cover.raw'
if not os.path.exists(file):
 subprocess.run(['curl','-fLsS','https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36W120_Map.tif','-o',file],check=True)
Image.MAX_IMAGE_PIXELS=None
a=Image.open(file)
assert a.tag_v2[259]==8 and a.tag_v2[317]==1 and a.tag_v2[322]==a.tag_v2[323]==1024
pr=pyproj.Transformer.from_crs(32611,4326,always_xy=True)
def uv(x,z):
 lon,lat=pr.transform(x+331500-24576,4063000+61440-z)
 return ((lon+120)*12000).astype(int),((39-lat)*12000).astype(int)
# Read only the DEFLATE tiles overlapping the park envelope.
xs,ys=uv(np.array([0,0,98304,98304]),np.array([0,110592,0,110592]))
x0,y0=xs.min()//1024,ys.min()//1024
print(xs,ys)
def tile(i,j):
 k=j*36+i
 a.fp.seek(a.tag_v2[324][k])
 return np.frombuffer(zlib.decompress(a.fp.read(a.tag_v2[325][k])),'uint8').reshape(1024,1024)
grid=np.vstack([np.hstack([tile(i,j) for i in range(x0,xs.max()//1024+1)]) for j in range(y0,ys.max()//1024+1)])
out=np.zeros((4609,4097),np.uint8)
for j in range(0,4609,128):
 z,x=np.mgrid[j:min(4609,j+128),0:4097]*24
 u,v=uv(x,z)
 out[j:j+len(z)]=grid[v-y0*1024,u-x0*1024]
print(np.unique(out,return_counts=True))
# Precompute the late afternoon terrain shadow looking west towards the sun.
import scipy.ndimage as nd,json
from PIL import ImageDraw
h=np.cumsum(np.frombuffer(gzip.open('public/assets/sierra.gz').read(),'<i2').reshape(out.shape),axis=1,dtype='f')*.5
sun=h.copy()
for dx in [1,2,4,8,16,32,64,128,256]:
 dz=round(dx/6)
 sun[dz:,dx:]=np.maximum(sun[dz:,dx:],sun[:len(h)-dz,:-dx]-dx*9.75)
shade=nd.gaussian_filter(np.clip((sun-h)*.04,0,1),1.5)
im=Image.new('L',(4097,4609))
pen=ImageDraw.Draw(im)
a=json.load(gzip.open('public/assets/atlas.gz'))
def points(line):return [((x+24576)/24,(z+61440)/24) for x,z in line]
water=Image.fromarray(np.uint8(out==80)*255)
wet=ImageDraw.Draw(water)
for k,n,line,i in a['lines']:
 if k==4:wet.line(points(line),180,1)
 if k in [2,3]:pen.line(points(line),145 if k==3 else 70,1)
land=np.uint8(out==10)*255+np.uint8((out==20)|(out==30))*96
channels=[nd.gaussian_filter(land,.59)//32*36,np.uint8(shade*7)*36,np.asarray(water),np.asarray(im)]
with gzip.GzipFile('public/assets/cover.gz','wb',compresslevel=4,mtime=0) as f:f.write(np.stack(channels,axis=-1).tobytes())
