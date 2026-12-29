import json,re,collections,math,unicodedata,difflib,glob
exec(open('a.py').read().split("nm=[(e,match(e))")[0].replace('print(','(lambda *a,**k:None)('))
P=re.search(r'"j":"([^"]+)"',json.load(open(glob.glob('/tmp/claude-tool-results/*/toolu_01EfYn18MkMAHG4FmTw8ALzm-*.txt')[0]))['result']).group(1)
PC=[(a[:-3]+' '+a[-3:],float(b),float(c)) for a,b,c in (x.split(',') for x in P.split(';'))]
okpc=re.compile(r'^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$')
known=[(e['tags']['addr:postcode'],*pos(e)) for e in E if okpc.match(e['tags'].get('addr:postcode',''))]
def near(la,lo,skip=None,k=3):
    s=sorted(((math.hypot(la-b,(lo-c)*.6225)*111000,p) for p,b,c in PC+known if (b,c)!=skip),)[:k]
    return s
t=[(p,near(a,b,(a,b))) for p,a,b in known]
print('postcode test',len(t),'outward ok',sum(p.split()[0]==s[0][1].split()[0] for p,s in t)/len(t),'agree3',sum(len({x[1].split()[0] for x in s})==1 for p,s in t)/len(t),'ok when agree',(lambda u:sum(p.split()[0]==s[0][1].split()[0] for p,s in u)/len(u))([(p,s) for p,s in t if len({x[1].split()[0] for x in s})==1]))
SUB={}
def m(cat,label,*ks):
    for k in ks: SUB[k]=(cat,label)
s=lambda x:['shop:'+i for i in x.split()]
m('shops','Clothes Shop',*s('clothes boutique fashion second_hand vintage')); m('shops','Shoe Shop',*s('shoes')); m('shops','Jeweller',*s('jewelry')); m('shops','Watch Shop',*s('watches')); m('shops','Bags & Accessories',*s('fashion_accessories bag leather'))
m('shops','Charity Shop',*s('charity')); m('shops','Department Store',*s('department_store mall')); m('shops','Tailor & Fabrics',*s('tailor fabric sewing wool haberdashery'),'craft:tailor','craft:dressmaker')
m('shops','Antiques Shop',*s('antiques')); m('artists','Art Gallery','gallery',*s('art')); m('artists','Picture Framer',*s('frame'))
m('shops','Furniture & Interiors',*s('furniture interior_decoration carpet lighting curtain bed fireplace houseware kitchen bathroom_furnishing window_blind tiles household_linen pottery'))
m('trades','Interior Designer','office:interior_design'); m('trades','Flooring, Paint & DIY',*s('flooring paint doityourself hardware glaziery trade building_materials'))
m('health','Hairdresser & Barber',*s('hairdresser hairdresser_supply')); m('health','Beauty Salon',*s('beauty massage tattoo nails'),'spa'); m('health','Cosmetics & Perfume',*s('cosmetics perfumery'))
m('health','Dentist','dentist'); m('health','Doctor & Clinic','doctors','clinic','office:therapist'); m('health','Pharmacy','pharmacy',*s('chemist')); m('health','Optician',*s('optician')); m('health','Vet & Pet Care','veterinary','animal_boarding',*s('pet pet_grooming')); m('health','Hearing & Mobility',*s('hearing_aids medical_supply')); m('health','Health Shop',*s('nutrition_supplements herbalist'))
m('health','Gym & Fitness','fitness_centre'); m('leisure','Sports Centre','sports_centre'); m('leisure','Dance Studio','dance','dancing_school'); m('shops','Sports & Outdoor Shop',*s('sports outdoor fishing hunting golf'))
m('professional','Estate Agent','office:estate_agent',*s('estate_agent')); m('professional','Bank','bank'); m('professional','Money Exchange & Transfer','bureau_de_change','money_transfer','payment_centre',*s('money_lender pawnbroker'))
m('professional','Accountant','office:accountant','office:tax_advisor'); m('professional','Solicitor','office:lawyer','office:notary'); m('professional','Architect','office:architect'); m('professional','Travel Agent',*s('travel_agency'),'office:travel_agent'); m('professional','Coworking Space','coworking_space','office:coworking'); m('professional','Post Office','post_office'); m('professional','Funeral Director',*s('funeral_directors'))
m('professional','Insurance & Finance','office:insurance','office:financial','office:financial_advisor'); m('professional','Employment Agency','office:employment_agency')
m('trades','Dry Cleaner & Laundry',*s('dry_cleaning laundry')); m('trades','Repairs',*s('shoe_repair locksmith repair'),'craft:shoemaker','craft:electronics_repair','craft:locksmith','craft:key_cutter','craft:watchmaker','craft:clockmaker')
m('automotive','Garage & Car Repair','car_repair','car_wash',*s('car_repair tyres car_parts')); m('automotive','Car Showroom',*s('car motorcycle'),'car_rental'); m('automotive','Bike Shop',*s('bicycle')); m('automotive','Petrol Station','fuel'); m('automotive','Driving School','driving_school')
m('shops','Florist',*s('florist garden_centre')); m('shops','Bookshop',*s('books')); m('shops','Gift Shop',*s('gift party')); m('shops','Toy Shop',*s('toys baby_goods games')); m('shops','Stationery & Print',*s('stationery copyshop printing')); m('shops','Phones & Electronics',*s('mobile_phone electronics computer hifi appliance vacuum_cleaner electrical camera photo')); m('shops','Tobacco & Vapes',*s('tobacco e-cigarette')); m('shops','Music Shop',*s('music musical_instrument')); m('shops','Variety Shop',*s('variety_store'))
m('leisure','Cinema','cinema'); m('leisure','Theatre','theatre'); m('leisure','Arts Centre','arts_centre'); m('leisure','Nightclub','nightclub'); m('leisure','Betting & Casino','casino','gambling',*s('bookmaker lottery')); m('leisure','Events Venue','events_venue','conference_centre','exhibition_centre'); m('leisure','Market','marketplace')
m('artists','Photographer & Studio','studio','craft:photographer',*s('photo_studio')); m('general','School of Language, Music or Driving','language_school','music_school','prep_school','training'); m('general','Nursery & Childcare','childcare')
F=json.load(open('fresh.json')); out=[];seen=set();unk=C()
url=lambda t:next((v for k in('website','contact:website','url') for v in[t.get(k,'').split(';')[0].strip()] if re.match(r'^https?://\S+\.\S+$',v) and len(v)<=300),None)
def tel(t):
    v=next((t[k] for k in('phone','contact:phone','contact:mobile','mobile') if t.get(k)),'').split(';')[0].strip(); g=re.sub(r'[^\d+]','',v); g=re.sub(r'^00','+',g)
    if g.startswith('+440'): g='+44'+g[4:]
    if g.startswith('+44'): g='0'+g[3:]
    if not re.match(r'^0\d{9,10}$',g): return None
    return f'{g[:3]} {g[3:7]} {g[7:]}' if g.startswith('02') else f'{g[:4]} {g[4:7]} {g[7:]}' if g.startswith(('08','03')) else f'{g[:5]} {g[5:]}'
chk=lambda t:max([v for k,v in t.items() if re.match('check_date|survey:date',k) and re.match(r'^20\d\d-\d\d-\d\d$',v)],default=None)
def hours(t):
    h=t.get('opening_hours','').strip(); return h if h and len(h)<=160 else None
for e in F:
    t=e['tags'];la,lo=pos(e);k=(re.sub(r'\W','',t['name'].lower()),round(la,3),round(lo,3))
    if k in seen: continue
    seen.add(k)
    if e['k'] not in SUB: unk[e['k']]+=1
    cat,sub=SUB.get(e['k'],('general','Office' if e['k'].startswith('office:') else 'Trade & Craft' if e['k'].startswith('craft:') else 'Shop'))
    if sub=='Office': cat='professional'
    if sub=='Trade & Craft': cat='trades'
    if sub=='Shop': cat='shops'
    no=t.get('addr:housenumber') or t.get('addr:housename') or ''; st=t.get('addr:street') or t.get('addr:place') or ''
    no=no.replace(';',', '); pc=t.get('addr:postcode','').upper(); pc=pc if okpc.match(pc) else None; nr=near(la,lo)
    out.append(dict(hobble_id='HBI-'+e['type'][0].upper()+str(e['id']),name=t['name'].strip()[:120],cat=cat,sub=sub,address=', '.join(x for x in[t.get('addr:unit') and 'Unit '+t['addr:unit'],' '.join(x for x in(no,st) if x)] if x)[:200],street=st or None,postcode=pc,near=pc or nr[0][1],sure=bool(pc) or len({x[1].split()[0] for x in nr})==1,lat=round(la,6),lng=round(lo,6),phone=tel(t),website=url(t),hours=hours(t),checked=chk(t),src=f"{e['type']}/{e['id']}"))
print(len(out),'unmapped',sum(unk.values()),unk.most_common(40)); print(C(o['sub'] for o in out).most_common()); print(C(o['cat'] for o in out)); print('area unsure',sum(not o['sure'] for o in out),'no addr',sum(not o['address'] for o in out),'phone',sum(bool(o['phone']) for o in out),'web',sum(bool(o['website']) for o in out))
# contacts for businesses already listed: strict
A={l[0]:l for l in L}; cand={}
for e,_ in json.load(open('fmatch.json')):
    t=e['tags']; ph,we,ho=tel(t),url(t),hours(t)
    if not(ph or we or ho): continue
    a=n(t['name']);la,lo=pos(e);best=[]
    for l in L:
        if l[4] is None: continue
        d=math.hypot(la-float(l[4]),(lo-float(l[5]))*.6225)*111000
        if d>90: continue
        x=n(l[1]); r=difflib.SequenceMatcher(None,a,x).ratio(); w=set(a.split()); y=set(x.split()); 
        if (r>=.86) or (len(min(a,x,key=len))>=5 and w and y and (w<=y or y<=w) and d<=50): best.append((r-d/400,l[0]))
    best.sort(reverse=True)
    if best and (len(best)==1 or best[0][0]-best[1][0]>.1): cand.setdefault(best[0][1],[]).append((best[0][0],dict(hobble_id=best[0][1],phone=ph,website=we,hours=ho,checked=chk(t),src=f"{e['type']}/{e['id']}"),t['name']))
ext=[max(v,key=lambda z:z[0]) for v in cand.values()]
print('contacts',len(ext),'phone or web',sum(bool(x[1]['phone'] or x[1]['website']) for x in ext)); print(sorted([(round(x[0],2),x[2],A[x[1]['hobble_id']][1]) for x in ext])[:30])
json.dump(out,open('places.json','w')); json.dump([x[1] for x in ext],open('contacts.json','w'))
