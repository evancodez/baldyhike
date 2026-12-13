"""Sky exposure and terrain shadows for two additional sun angles on the 24 m park grid."""
import gzip
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, shift
h=np.cumsum(np.frombuffer(gzip.open('public/assets/sierra.gz').read(),'<i2').reshape(4609,4097),axis=1,dtype='f')*.5
# Shift the up-sun envelope by powers of two, accumulating a continuous horizon.
def shade(dy,dz):
    top=h.copy()
    for i in range(10):
        dx=2**i
        top=np.maximum(top,shift(top,(round(dz*dx),dx),order=0,mode='constant',cval=-9999)-dx*24*dy)
    return gaussian_filter(np.clip((top-h)/20,0,1),.85)
sky=np.zeros_like(h)
for r in [2,8,32]:
    for x,z in [(r,0),(0,r),(-r,0),(0,-r)]:
        sky+=np.clip((np.roll(h,(x,z),axis=(0,1))-h)/(24*r),0,1)
rgb=np.stack([shade(.121/.937,.326/.937),np.clip(sky*.22,0,1),shade(.82/.66,-.36/.66)],axis=2)
Image.fromarray(np.uint8(rgb*255)).save('public/assets/exposure.jpg',quality=88,optimize=True)
