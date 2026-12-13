"""Public-domain USDA NAIP 2022 via California Department of Fish and Wildlife orthoimagery, 16 metres per pixel in UTM 11N."""
from concurrent.futures import ThreadPoolExecutor
import io, os, subprocess
from PIL import Image
service='https://gis.wildlife.ca.gov/images/rest/services/Base_Remote_Sensing/NAIP_2022/ImageServer/exportImage'
def fetch(tile):
    i,j=tile
    x=306924+i*32768
    y=4124440-j*36864
    url=f'{service}?bbox={x},{y-36864},{x+32768},{y}&bboxSR=32611&size=2048,2304&imageSR=32611&format=jpg&compressionQuality=93&f=image'
    path=f'research/ca-{i}-{j}.raw'
    if not os.path.exists(path):
        raw=subprocess.check_output(['curl','--retry','2','--max-time','180','-fsSL',url])
        img=Image.open(io.BytesIO(raw))
        img.verify()
        assert img.size==(2048,2304)
        open(path,'wb').write(raw)
    print(i,j,flush=True)
    return Image.open(path).convert('RGB')
tiles=[(x,y) for y in range(3) for x in range(3)]
out=Image.new('RGB',(6144,6912))
with ThreadPoolExecutor(3) as pool:
    for (i,j),tile in zip(tiles,pool.map(fetch,tiles)):
        out.paste(tile,(2048*i,2304*j))
out.save('public/assets/ortho.jpg',quality=84,optimize=True)
