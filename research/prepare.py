from route import *
import scipy.ndimage as nd
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from PIL import Image
import os
folder='public/assets/'
W,H=1500,4000
Y,X=np.mgrid[0:H,0:W].astype('f')
surveys=[np.load('research/'+name+'.npz') for name in ('region','south')]
d={k:np.vstack([s[k] for s in surveys]) for k in ('base','top')}
h=d['base'];valid=h>1500
print('ground coverage',valid.mean(),h[valid].min(),h.max())
h=h[tuple(nd.distance_transform_edt(~valid,return_distances=False,return_indices=True))]
h=nd.gaussian_filter(nd.median_filter(h,3),.65)
canopy=np.clip(d["top"]-h,0,68)
canopy[canopy>64]=0
canopy=nd.gaussian_filter(nd.maximum_filter(canopy,2),.86)
Image.fromarray(np.clip(canopy*6,0,255).astype('uint8')).save('research/canopy.png')
def smooth(a):
 t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=1))]
 return CubicSpline(t,a,bc_type='natural')(np.linspace(0,t[-1],round(t[-1]*2)))
r=smooth(np.vstack(([[941,438],[945,447]],way(314517544)[26:30],road,ridge[86:])))
summit=len(r)-1
# The mapped line stops on the incline. Continue across the bare slab to the lidar crest.
outcrop=[[156.6,3866],[155.4,3875],[154.7,3886],[154.3,3899],[155.4,3910],[156.1,3921.5]]
extension=smooth(np.vstack((way(942271774)[::-1],outcrop)))
assert np.allclose(extension[0], r[-1])
r=np.vstack((r,extension[1:]))
def ix(p):return np.linalg.norm(r-p,axis=1).argmin()
turn=ix(road[81]);merge=ix(road[-1])
print('route',len(r)/2,turn/2,merge/2)
other=[way(314517544)[15:27],ridge[62:86],np.array([[945,447],[972,422],[1004,399],[1034,390],[1069,385],[1108,377],[1134,368],[1160,362],[1185,350],[1211,337]]),np.array([[1047,482],[1084,470],[1100,453],[1117,421],[1113,380]])]
info=dict(summit=summit//4,way=r[:-1:4].round(2).tolist()+[r[-1].round(2).tolist()],turn=int(turn//4),merge=int(merge//4),lake=way(79588048).tolist(),buildings=[way(i).tolist() for i,(t,p) in ways.items() if 'building' in t and p[0,0]<-118.87 and way(i)[0,1]<600])
json.dump(info,open(folder+'route.json','w'),separators=(',',':'))
allpoints=np.vstack([r]+[smooth(a) for a in other])
dist=np.zeros_like(X);idx=np.zeros_like(X,int)
tree=cKDTree(allpoints)
for j in range(0,H,100):dist[j:j+100],idx[j:j+100]=tree.query(np.stack([X[j:j+100],Y[j:j+100]],axis=2),workers=4)
width=np.where(idx<turn,1.83,np.where(idx<len(r),.77,1.44))
width[(idx>summit)&(idx<len(r))]=.58
width[(idx>=len(r))&(Y>1000)]=.75
dist-=width
center=nd.gaussian_filter1d(nd.map_coordinates(h,r.T[::-1],order=1),4)
print('height',center[0],center[-1],center.max(),np.diff(center).clip(0).sum(), 'summit',h[2875,278])
mix=np.clip(1.-dist/2.8,0,1)*(idx<len(r))
h+=mix*(center[np.minimum(idx,len(r)-1)]-h)
np.round((h-1650)*50).clip(0,65535).astype('<u2').tofile(folder+'height.bin')
p=(canopy==nd.maximum_filter(canopy,5))&(canopy>3)&(dist>1.18)
p&=(canopy>=nd.maximum_filter(canopy,9)*.84)
p&=~((X>916)&(X<948)&(Y>427)&(Y<455))
for b in info['buildings']:
 a=np.array(b)
 p[int(min(a[:,1]))-2:int(max(a[:,1]))+2,int(min(a[:,0]))-2:int(max(a[:,0]))+2]=False
p&=~(((X-1061)/18)**2+((Y-422)/13)**2<1)
p&=~((X-276)**2+(Y-2873)**2<15**2)
p&=~((X-155)**2+(Y-3858)**2<6**2)
z,x=np.where(p)
print('trees',len(x))
np.stack([x,z,canopy[p]*10],axis=1).astype('<u2').tofile(folder+'trees.bin')
# Trail distance, ambient crown density, contact shade, granite exposure
contact=nd.distance_transform_edt(~p)
covers=nd.gaussian_filter((canopy>3).astype('f'),8)
slope=np.hypot(*np.gradient(h))
rock=np.clip((slope-.32)*2.7,0,1)
# Exposed granite on the ridge, with occasional duff between stands.
exposed=np.clip(1-covers*2.2,0,1)
rock=np.maximum(rock,np.clip((Y-2260)/180,0,1)*exposed)
rock=np.maximum(rock,np.clip((42-np.hypot(X-278,Y-2875))/20,0,1))
mask=np.stack([np.clip((dist+3)/9,0,1),np.clip(covers*1.15,0,1),np.clip(contact/4,0,1),.5+.5*rock],axis=-1)
Image.fromarray(np.round(mask*255).astype('uint8')).save(folder+'surface.png')
dz,dx=np.gradient(nd.gaussian_filter(h,2))
shade=np.clip((.65*dx+.36*dz+.55)/np.sqrt(1+dz*dz+dx*dx),-.4,1)
topo=80+shade*65-covers*34-24*((h%12)<.65)
Image.fromarray(topo.astype('uint8')).resize((750,2000)).save(folder+'map.jpg',quality=90)
