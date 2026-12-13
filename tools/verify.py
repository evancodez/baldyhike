import numpy as np,json
from scipy.spatial import cKDTree
from PIL import Image
assets='public/assets/'
h=np.fromfile(assets+'height.bin','<u2').reshape(4000,1500)*.02+1650
route=json.load(open(assets+'route.json'))
trees=np.fromfile(assets+'trees.bin','<u2').reshape(-1,3).astype(float)
r=np.array(route['way'])
x,z=np.round(r).astype(int).T
y=h[z,x]
m=np.asarray(Image.open(assets+'surface.png'))
length=np.linalg.norm(np.diff(r,axis=0),axis=1)
rise=np.diff(y)
trail=np.hypot(length,rise).sum()
print('Range, merge and summit elevations',y[0],y[route['merge']],y[route['summit']])
print('Length',trail,trail/1609.344,'miles. Net gain',y[-1]-y[0],'m')
print('steepest',np.percentile(abs(rise/length),[95,99,100]),'m/m')
print('tallest trees',np.percentile(trees[:,2]/10,[50,90,99,100]))
dist=cKDTree(trees[:,:2]).query(r)[0]
print('closest tree',np.min(dist),'meters, points without surface mask',len(np.where(m[z,x,0]>91)[0]))
print('ground elevations',h.min(),h.max(),'treetops',len(trees),'camp',h[368,1140],'lake',h[220,1105])
print('Ground at views',[(k,h[b,a]) for k,(a,b) in enumerate([(286,2863),(286,2875),(253,2860),(260,2870),(278,2875),(275,2860)])])
assert len(trees)>1000 and dist.min()>1.25 and abs(y[route['summit']]-2502)<10 and 4100<trail<4450
assert r[-1,1]>3800 and y[-1]>2200
print('South ridge elevation range',y[route['summit']:].min(),y[route['summit']:].max())
assert length.min()>.05 and length.max()<3
