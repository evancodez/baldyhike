from osm import *
from pyproj import Transformer
import json
project=Transformer.from_crs(4326,32611,always_xy=True)
def way(i):
 p=ways[str(i)][1]
 x,y=project.transform(*p.T)
 return np.round(np.stack([x-331500,4063000-y],axis=1),2)
road=way(314517543)
ridge=way(446536172)
def length(p):return np.sum(np.linalg.norm(np.diff(p,axis=0),axis=1))
if __name__=='__main__':
 print(road[:18],road[76:],ridge[80:],length(ridge[85:]),way(314517544)[20:])
 print('lake',way(79588048)[::4])
 for i,(t,p) in ways.items():
  if 'building' in t and p[0,0]<-118.87:print(i,t.get('name'),way(i).mean(axis=0))
