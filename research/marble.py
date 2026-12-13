"""Refine the NPS river centerline against the USGS bare-earth channel."""
import json,gzip,numpy as np,scipy.ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
h=np.load('research/tokopah.npz')['h']
path=next(p for _,_,p,i in json.load(gzip.open('public/assets/atlas.gz'))['lines'] if i=='4-3-9')
p=np.array([q for q in path if 14100<q[0]<17750])
t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
x,z=[np.rint(np.interp(np.arange(0,t[-1],.45),t,p[:,i])).astype(int)-off for i,off in enumerate([14000,9000])]
d=np.ones(h.shape,bool)
d[z,x]=0
d=nd.distance_transform_edt(d)
a=nd.gaussian_filter(h,1.7)
cost=1+np.maximum(0,a-nd.gaussian_filter(a,11)+1)*1.9+(d/55)**2
mask=d<99
inds=np.full(h.shape,-1,int)
inds[mask]=np.arange(mask.sum())
edges=[]
for j in [-1,0,1]:
 for i in [-1,0,1]:
  if not i and not j:continue
  v=np.roll(inds,(i,j),(0,1))
  valid=mask&(v>=0)
  diff=np.roll(a,(i,j),(0,1))[valid]-a[valid]
  edges.append((inds[valid],v[valid],cost[valid]*np.hypot(i,j)+np.maximum(0,-diff-.03)*60))
u,v,w=[np.concatenate(f) for f in zip(*edges)]
g=coo_matrix((w,(u,v))).tocsr()
start=inds[z[0],x[0]]
_,pred=dijkstra(g,indices=start,return_predecessors=True)
ids=[inds[z[-1],x[-1]]]
while ids[-1]!=start:ids.append(pred[ids[-1]])
Z,X=np.where(mask)
r=nd.gaussian_filter1d(np.array([X[ids]+14000,Z[ids]+9000],float),3,axis=1).T[::-1]
print(r[::200])
json.dump(r[::3].round(2).tolist(),open('public/assets/marble.json','w'),separators=(',',':'))
