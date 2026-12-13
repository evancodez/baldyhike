import concurrent.futures, io, json, time
import numpy as np
import laspy, sys
south="--south" in sys.argv
z0,rows=((4060000,1000) if south else (4063000,3000))
import pyproj,requests,threading
url='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SierraNevada_14_B22/ept-'
tls=threading.local()
def get(k):
 if not hasattr(tls,'s'):tls.s=requests.Session()
 for attempt in range(5):
  try:
   r=tls.s.get(url+k,timeout=30);r.raise_for_status();return r.content
  except Exception as e:print(k,e);time.sleep(2)
 raise Exception(k)
pr=pyproj.Transformer.from_crs(3857,32611,always_xy=True)
X,Z=pr.transform([331500,333000,331500,333000],[z0-rows,z0-rows,z0,z0],direction='INVERSE')
low=[min(X),min(Z),1700];high=[max(X),max(Z),2650]
def hit(key):
 d,*p=map(int,key.split('-'));res=176156/2**d
 return all(a+b*res<hi and a+(b+1)*res>lo for a,b,lo,hi in zip([-13315416,4320123,-86197],p,low,high))
files=[]
def visit(key):
 for k,v in json.loads(get('hierarchy/'+key+'.json')).items():
  if hit(k):
   if v==-1:visit(k)
   elif v:files.append((k,v))
visit('0-0-0-0')
print(len(files),sum(v for k,v in files),flush=True)
n=1500*rows
top=np.zeros(n,'f');base=top.copy();count=base.copy();inten=base.copy()
def read(item):
 k,v=item
 f=laspy.read(io.BytesIO(get('data/'+k+'.laz')))
 x,y=pr.transform(np.asarray(f.x),np.asarray(f.y))
 ix=(x-331500).astype(int);iz=(z0-y).astype(int)
 m=(ix>=0)&(ix<1500)&(iz>=0)&(iz<rows)
 return ix[m]+iz[m]*1500,np.array(f.z)[m].astype('f'),np.isin(f.classification[m],[2,9]),f.intensity[m]
with concurrent.futures.ThreadPoolExecutor(8) as ex:
 for i,(ix,h,m,ins) in enumerate(ex.map(read,files)):
  np.maximum.at(top,ix,h);np.add.at(base,ix[m],h[m]);np.add.at(count,ix[m],1);np.add.at(inten,ix[m],ins[m])
  if i%100==0:print(i,np.mean(base>0),np.max(top),flush=True)
np.savez_compressed('research/south.npz' if south else 'research/region.npz',top=top.reshape(rows,-1),base=(base/np.maximum(count,1)).reshape(rows,-1),inten=(inten/np.maximum(count,1)).reshape(rows,-1).astype('uint16'))
