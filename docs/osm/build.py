import json,re,collections,math,unicodedata,difflib,glob,shapely,shapely.wkb,time
src=open('/home/claude/osm/a.py').read(); srcb=open('/home/claude/osm/b.py').read(); C=collections.Counter
exec(src[src.index('food_shop='):src.index('new=[];food=[]')])
exec(re.search(r'def n\(s\):.*',src).group(0) if False else src[src.index('def n(s):'):src.index('def pos(e)')])
exec(srcb[srcb.index('SUB={}'):srcb.index("F=json.load(open('fresh.json'))")]); exec(srcb[srcb.index('url=lambda t'):srcb.index('for e in F:')])
okpc=re.compile(r'^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$')
E=json.load(open('all.json')); M=[json.loads(json.dumps(x)) for x in re.findall(r'\["([a-z-]+)", "([^"]+)", "([^"]+)", (\d+)\]',open('/home/claude/hobble-business-index/assets/data.js').read())]
key=lambda s:re.sub(r'^(london borough|royal borough|city) of ','',s.lower().replace('-',' '))
BY={key(m[1]):m[2] for m in M}; BY['london']='City of London Corporation'
P=[(BY[key(nm)],shapely.wkb.loads(g,hex=True)) for nm,l,g in json.load(open('bounds.json'))]; assert len({p[0] for p in P})==33
tree=shapely.STRtree([p[1] for p in P])
ids=set(re.search(r'"s":"([^"]+)"',json.loads(open(glob.glob('/tmp/claude-tool-results/*/toolu_01L48xFtahwHYNegAWCNiKgA-*.txt')[0]).read())['result']).group(1).split(','))
L=[d for i,d in json.load(open('/home/claude/fsa/now.json')).items() if i in ids and d.get('lat')]
cell=lambda la,lo:(int(la/.002),int(lo/.003))
G=collections.defaultdict(list); PCG=collections.defaultdict(list)
for d in L: d['_n']=n(d['BusinessName']); d['p']=(float(d['lat']),float(d['lng'])); G[cell(*d['p'])].append(d)
pcs={}
for d in json.load(open('/home/claude/fsa/now.json')).values():
    if d['reg']=='London' and d.get('lat') and okpc.match(d.get('PostCode','')): pcs.setdefault(d['PostCode'],(float(d['lat']),float(d['lng'])))
for p,x in pcs.items(): PCG[cell(*x)].append((p,x))
for e in E:
    p=e['tags'].get('addr:postcode','').upper()
    if okpc.match(p): PCG[cell(e['lat'],e['lon'])].append((p,(e['lat'],e['lon'])))
def around(g,la,lo,r=1):
    a,b=cell(la,lo); return [x for i in range(a-r,a+r+1) for j in range(b-r,b+r+1) for x in g.get((i,j),())]
dist=lambda la,lo,q:math.hypot(la-q[0],(lo-q[1])*.6225)*111000
def match(e,nm,strict=False):
    best=[]
    for l in around(G,e['lat'],e['lon']):
        m=dist(e['lat'],e['lon'],l['p']); x=l['_n']
        if not nm or not x: continue
        if m>(90 if strict else 150): continue
        s=difflib.SequenceMatcher(None,nm,x)
        if s.real_quick_ratio()<.4: r=0
        else: r=s.ratio()
        w,y=set(nm.split()),set(x.split())
        if strict: ok=r>=.86 or (len(min(nm,x,key=len))>=5 and w and y and (w<=y or y<=w) and m<=50)
        else: ok=r>.8 or (len(nm)>3 and len(x)>3 and (nm in x or x in nm) and m<80)
        if ok: best.append((r-m/400,l['FHRSID'],l['BusinessName']))
    return sorted(best,reverse=True)
out=[];cand={};seen=set();st=C();unk=C();t0=time.time()
for e in E:
    t=e['tags']; k,s=kind(t); st[k]+=1
    if k is None or any(x.startswith(('disused:','was:','abandoned:','demolished:')) for x in t): continue
    if t.get('access')=='private' and s in('fitness_centre','sports_centre'): continue
    la,lo=e['lat'],e['lon']; pt=shapely.Point(lo,la); a=[i for i in tree.query(pt) if P[i][1].covers(pt)]
    if not a: st['outside']+=1; continue
    area=P[a[0]][0]; nm=n(t['name'])
    if k=='food':
        ph,we,ho=tel(t),url(t),hours(t)
        if ph or we or ho:
            b=match(e,nm,True)
            if b and (len(b)==1 or b[0][0]-b[1][0]>.1): cand.setdefault(b[0][1],[]).append((b[0][0],['HBI-'+b[0][1],ph,we,ho,chk(t)]))
        continue
    if match(e,nm): st['ours']+=1; continue
    dk=(re.sub(r'\W','',t['name'].lower()),round(la,3),round(lo,3))
    if dk in seen: st['dup']+=1; continue
    seen.add(dk)
    if s not in SUB: unk[s]+=1
    cat,sub=SUB.get(s,('professional','Office') if s.startswith('office:') else ('trades','Trade & Craft') if s.startswith('craft:') else ('shops','Shop'))
    if s=='driving_school': pass
    elif s in('language_school','music_school','prep_school','training'): cat,sub='general','Language & Music School'
    no=(t.get('addr:housenumber') or t.get('addr:housename') or '').replace(';',', '); sr=t.get('addr:street') or t.get('addr:place') or ''
    pc=t.get('addr:postcode','').upper(); pc=pc if okpc.match(pc) else None
    nr=sorted((dist(la,lo,x),p) for p,x in around(PCG,la,lo,2))[:3]; near=pc or (nr[0][1] if nr else None); sure=bool(pc) or (len(nr)==3 and len({x[1].split()[0] for x in nr})==1)
    out.append(dict(hobble_id='HBI-'+e['type'][0].upper()+str(e['id']),name=re.sub(r'\s+',' ',t['name']).strip()[:120],cat=cat,sub=sub,address=', '.join(x for x in[t.get('addr:unit') and 'Unit '+t['addr:unit'],' '.join(x for x in(no,sr) if x)] if x)[:200],street=sr or None,postcode=pc,near=near,area=near.split()[0] if sure and near else None,la=area,lat=round(la,6),lng=round(lo,6),phone=tel(t),website=url(t),hours=hours(t),checked=chk(t)))
con=[max(v,key=lambda z:z[0])[1] for v in cand.values()]
print(round(time.time()-t0),st,len(out),'contacts',len(con)); print(C(o['la'] for o in out).most_common()); print(C(o['sub'] for o in out).most_common()); print(unk.most_common(25))
print('no address',sum(not o['address'] for o in out),'no near',sum(not o['near'] for o in out),'phone',sum(bool(o['phone']) for o in out),'web',sum(bool(o['website']) for o in out))
old=json.load(open('/home/claude/hobble-business-index/assets/data/openstreetmap-kensington-chelsea.json')); oi={p[0]:p for p in old['places']}; ne={o['hobble_id']:o for o in out if o['la'].startswith('Kens')}
print('RBKC old',len(oi),'new',len(ne),'both',len(oi.keys()&ne.keys()),'sub diff',C((oi[i][3],ne[i]['sub']) for i in oi.keys()&ne.keys() if oi[i][3]!=ne[i]['sub']).most_common(8)); print('lost',[(oi[i][1],oi[i][3]) for i in list(oi.keys()-ne.keys())[:12]]); print('gained',[(ne[i]['name'],ne[i]['sub']) for i in list(ne.keys()-oi.keys())[:12]])
json.dump(out,open('places.json','w'),ensure_ascii=False,separators=(',',':')); json.dump(con,open('contacts.json','w'),ensure_ascii=False)
