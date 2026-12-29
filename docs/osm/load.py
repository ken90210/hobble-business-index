import json,urllib.request,unicodedata,re
K=open('/home/claude/t/ikey').read(); H={'apikey':'sb_publishable_De3XHVxoOLl1NX3c2v4utw_LDzx4iEY','content-type':'application/json'}
def plain(s): 
    s=unicodedata.normalize('NFKD',(s or '').lower()); return re.sub("[’']",'',''.join(c for c in s if not unicodedata.combining(c)))
R=json.load(open('places.json')); D=json.load(open('contacts.json'))
for o in R: o['what']=plain(o['name']+' '+o['sub']); o['pl']=plain(f"{o['la']} {o['street'] or ''} {o['address']}")
R=[o for o in R if o['near']]; print(len(R))
def call(fn,a): return json.loads(urllib.request.urlopen(urllib.request.Request('https://swuqjoieffvplsslswwe.supabase.co/rest/v1/rpc/'+fn,data=json.dumps(a).encode(),headers=H),timeout=90).read())
t=0
try:
    for i in range(0,len(R),500): t+=call('hbi_import_places',dict(p_token=K,p_date='2026-12-28',p_rows=R[i:i+500],p_contacts=D if False else []))
    for i in range(0,len(D),2000): call('hbi_import_places',dict(p_token=K,p_date='2026-12-28',p_rows=[],p_contacts=D[i:i+2000]))
except urllib.error.HTTPError as e: print(e.code,e.read()[:400])
print('loaded',t)
json.dump(dict(about='Businesses in London from OpenStreetMap, © OpenStreetMap contributors, Open Database Licence 1.0 (https://opendatacommons.org/licenses/odbl/1-0/). Made by Hobble Business Index from the Geofabrik Greater London extract.',extract='2026-12-28',places=[{k:v for k,v in o.items() if k not in('what','pl') and v not in(None,'')} for o in R],contacts=D),open('osm-london.json','w'),ensure_ascii=False,separators=(',',':'))
