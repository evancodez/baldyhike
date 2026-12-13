"""Identify contiguous, low-relief WorldCover water bodies and level each to its core median."""
import gzip,numpy as np,scipy.ndimage as nd
from PIL import Image
shape=(4609,4097)
h=np.cumsum(np.frombuffer(gzip.open('public/assets/sierra.gz').read(),'<i2').reshape(shape),axis=1,dtype='i4')
water=np.frombuffer(gzip.open('public/assets/cover.gz').read(),'uint8').reshape(*shape,4)[:,:,2]==255
labels,n=nd.label(nd.binary_closing(water,iterations=1))
entries=[]
for i,box in enumerate(nd.find_objects(labels),1):
 region=labels[box]==i
 if region.sum()<20:continue
 core=nd.binary_erosion(region)
 if core.sum()<5:continue
 y=h[box][core]
 level=int(np.median(y))
 if np.percentile(np.abs(y-level),80)>7:continue
 z,x=np.where(region)
 z+=box[0].start;x+=box[1].start
 # Exclude the original camp pond, which uses a separate surveyed outline.
 if np.any((x>=1066)&(x<1076)&(z>2563)&(z<2575)):continue
 entries.append(np.column_stack((x,z,np.full_like(x,level))))
print(len(entries),'level basins',sum(map(len,entries)),'samples')
with gzip.GzipFile('public/assets/basins.gz','wb',mtime=0) as f:f.write(np.concatenate(entries).astype('<u2').tobytes())
