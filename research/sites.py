"""Export mapped OSM footprints for visitor areas. Run from project root with PYTHONPATH=research/lib."""
import gzip,json,subprocess,xml.etree.ElementTree as ET
from pathlib import Path
from pyproj import Transformer
pr=Transformer.from_crs(4326,32611,always_xy=True)
regions={
 'lodgepole':'-118.754,36.598,-118.725,36.617',
 'grant':'-118.978,36.732,-118.951,36.752',
 'cedar':'-118.692,36.782,-118.649,36.8',
 'forest':'-118.782,36.555,-118.76,36.575',
 'mineral':'-118.623,36.443,-118.584,36.46',
 'foothills':'-118.843,36.48,-118.814,36.506',
 'dorst':'-118.822,36.63,-118.8,36.647',
 'potwisha':'-118.809,36.51,-118.764,36.527',
 'sherman':'-118.763,36.575,-118.739,36.594',
 'stony':'-118.841,36.654,-118.816,36.676'}
sites={}
for region,box in regions.items():
 f=Path('research/sites-'+region+'.raw')
 if not f.exists():
  raw=subprocess.check_output(['curl','--compressed','--retry','2','-fsSL','https://api.openstreetmap.org/api/0.6/map?bbox='+box])
  ET.fromstring(raw)
  f.write_bytes(raw)
 root=ET.parse(f)
 nodes={}
 for n in root.findall('node'):
  x,y=pr.transform(float(n.get('lon')),float(n.get('lat')))
  nodes[n.get('id')]=[round(x-331500,1),round(4063000-y,1)]
 for w in root.findall('way'):
  tags={t.get('k'):t.get('v') for t in w.findall('tag')}
  k=tags.get('building')
  if not k and tags.get('amenity')=='parking':k='lot'
  if not k or k in ['no','ruins','construction']:continue
  p=[nodes[n.get('ref')] for n in w.findall('nd')]
  if len(p)<4 or p[0]!=p[-1]:continue
  sites[w.get('id')]=[k,tags.get('name',''),tags.get('building:levels',''),tags.get('roof:shape',''),p[:-1]]
 print(region,len(sites),flush=True)
with gzip.GzipFile('public/assets/sites.gz','wb',mtime=0) as out:out.write(json.dumps(list(sites.values()),separators=(',',':')).encode())
