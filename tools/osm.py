# Reads osm.xml into metres east and north of the site origin.
import xml.etree.ElementTree as E,math,json
LA,LO=56.2245,15.5464;kx=111320*math.cos(math.radians(LA));ky=111250
r=E.parse('osm.xml').getroot()
N={n.get('id'):((float(n.get('lon'))-LO)*kx,(float(n.get('lat'))-LA)*ky) for n in r.iter('node')}
W={}
for w in r.iter('way'): W[w.get('id')]=dict(id=w.get('id'),tags={t.get('k'):t.get('v') for t in w.iter('tag')},p=[N[n.get('ref')] for n in w.iter('nd') if n.get('ref') in N])
R=[dict(tags={t.get('k'):t.get('v') for t in w.iter('tag')},m=[(m.get('role'),m.get('ref')) for m in w.iter('member')]) for w in r.iter('relation')]
NT=[(N[n.get('id')],{t.get('k'):t.get('v') for t in n.iter('tag')}) for n in r.iter('node') if len(n)]
