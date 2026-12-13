import concurrent.futures, json, subprocess
def download(url):
 return subprocess.check_output(['curl','-fsSL','--retry','2',url])
def asset(pair):
 name,kind=pair
 try:
  f=json.loads(download('https://api.polyhaven.com/files/'+name))[kind]['1k']['jpg']
  b=download(f['url']);open('public/assets/'+name+'_'+kind+'.jpg','wb').write(b);print(name,kind,len(b))
 except Exception as e: print(e)
with concurrent.futures.ThreadPoolExecutor(6) as ex:list(ex.map(asset,[(name,k) for name in ['pine_bark','forest_ground_04','rocky_trail','rock_boulder_dry'] for k in ['Diffuse','nor_gl']]))
