import json,gzip,numpy as np
from route import way
from PIL import Image
import scipy.ndimage as nd
def layer(i):
 return json.load(open('research/nps-'+i+'.raw'))
def point(x,y):return [round(x-331500,1),round(4063000-y,1)]
def inside(x,z):return -24000<x<73000 and -61000<z<48600
data=dict(lines=[],parks=[],groves=[],meadows=[],places=[],giants=[])
for i,key,kind in [('1-7','RDNAME',3),('2-13','TRLNAME',1),('2-14','NAME',1),('4-3','NAME',4)]:
 for j,o in enumerate(layer(i)):
  a=o['attributes'];name=a[key] or ''
  if i=='1-7' and a['ParkClass']=='Private':continue
  k=kind
  if i=='1-7':
   k=3 if a['RDSURFACE']=='Asphalt' else 2
  if i=='2-14':
   if '4WD' in (a.get('DESIGNED_USE') or ''): k=2
   name=name.title()
  for line in o.get('geometry',{}).get('paths',[]):
   coords=[]
   for q in line+[[0,0]]:
    x,z=point(*q)
    if inside(x,z):
     if not coords or coords[-1]!=[x,z]:coords.append([x,z])
    elif coords:
     if len(coords)>1:data['lines'].append([k,name,coords,i+'-'+str(j)])
     coords=[]
# The first point of 1434228118 lies on the final segment of highway 1-7-460.
approach=[]
for n in [1434228118,1434228119,28561040,1293527145]:
 path=way(n).tolist()
 assert not approach or approach[-1]==path[0]
 approach.extend(path if not approach else path[1:])
data['lines'].append([3,'Montecito Camp Road · Lake & Lodge',approach,'osm1434228118'])
for n in [314517544,314517540,314517543,1293527146,942271776,942271777]:
 data['lines'].append([2,'Montecito Camp Road' if n not in [942271776,942271777,1293527146] else 'Big Baldy Road',way(n).tolist(),'osm'+str(n)])
for i,t in [('1-10','parks'),('4-1','groves'),('4-4','meadows')]:
 for o in layer(i):
  if not o.get('geometry'):continue
  for poly in o['geometry']['rings']:
   if len(poly)<4:continue
   data[t].append([point(*v) for v in poly])
for i,t,key in [('4-0','giants','Tree_Name'),('4-8','places','LOCATION'),('2-8','places','name'),('1-3','places','Name')]:
 for o in layer(i):
  a=o['attributes'];g=o.get('geometry')
  if not g or not a[key]:continue
  x,z=point(g['x'],g['y'])
  if inside(x,z):data[t].append([x,z,a[key],a.get('TYPE','trailhead' if i=='2-8' else 'view')])
for k,v in data.items():print(k,len(v))
for k in range(1,5): print(k,sum(np.linalg.norm(np.diff(np.array(q[2]),axis=0),axis=1).sum() for q in data['lines'] if q[0]==k)/1000)
with gzip.GzipFile('public/assets/atlas.gz','wb',compresslevel=6,mtime=0) as f:f.write(json.dumps(data,separators=(',',':')).encode())
h=np.cumsum(np.frombuffer(gzip.open('public/assets/sierra.gz').read(),'<i2').reshape(4609,4097),axis=1).astype('f')*.5
h=nd.zoom(h,.5,order=1)
dz,dx=np.gradient(h/48)
shade=np.clip((dx*.8+dz*.45+.65)/np.sqrt(1+dx**2+dz**2),-.5,1)
c=np.stack([25+shade*44+h*.013,43+shade*57+h*.01,39+shade*48+h*.012],axis=-1)
c+=(np.clip((h-2800)/1300,0,1)*50-11*((h%160)<14))[:,:,None]
Image.fromarray(np.clip(c,0,255).astype('uint8')).save('public/assets/relief.jpg',quality=90)
