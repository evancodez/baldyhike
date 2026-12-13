import xml.etree.ElementTree as ET
import numpy as np
root=ET.parse('research/map.osm')
nodes={n.get('id'):np.array([float(n.get('lon')),float(n.get('lat'))]) for n in root.findall('node')}
ways={w.get('id'):({e.get('k'):e.get('v') for e in w.findall('tag')},np.array([nodes[e.get('ref')] for e in w.findall('nd')])) for w in root.findall('way')}
if __name__=='__main__':
 for i,(t,p) in ways.items():
  if 'highway' in t or 'name' in t:print(i,t.get('highway',''),t.get('name',''),p[0],p[-1])
 for n in root.findall('node'):
  for e in n.findall('tag'):
   if e.get('k')=='name': print(e.get('v'),nodes[n.get('id')])
