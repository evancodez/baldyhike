import json,subprocess,concurrent.futures,os
root='https://services1.arcgis.com/fBc8EJBxQRMcHlei/ArcGIS/rest/services/SEKI_ParkAtlas'
sets={1:'VisitingtheParks',2:'HikingandBackpacking',4:'NaturalResources'}
def get(item):
 n,l,tol=item
 f=f'research/nps-{n}-{l}.raw'
 if os.path.exists(f):return
 features=[]
 while True:
  url=f'{root}{n}_4_{sets[n]}_MASTER/FeatureServer/{l}/query?where=1%3D1&outFields=*&outSR=32611&geometryPrecision=1&f=json&resultOffset={len(features)}&resultRecordCount=500&maxAllowableOffset={tol}'
  d=json.loads(subprocess.check_output(['curl','--compressed','-fsSL','--retry','2',url]))
  if 'features' not in d:print(n,l,str(d)[:220]);return
  features+=d['features']
  if not d.get('exceededTransferLimit') or not d['features']:break
 json.dump(features,open(f,'w'))
 print(n,l,len(features),str(features[0]['attributes'])[:255] if features else '',flush=True)
with concurrent.futures.ThreadPoolExecutor(4) as ex:list(ex.map(get,[(1,7,.5),(2,13,.6),(2,14,1),(4,3,5),(4,0,0),(4,1,6),(1,10,20),(2,8,0),(1,3,0),(4,8,0),(4,4,8),(2,11,1),(2,12,1),(2,10,1),(2,9,1)]))
