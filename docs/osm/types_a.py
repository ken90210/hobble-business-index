import json,re,collections,math,unicodedata,difflib
d=json.load(open('kc.json')); print(d.get('osm3s')); E=d['elements']; print(len(E))
C=collections.Counter
food_shop=set('supermarket convenience bakery butcher greengrocer deli confectionery alcohol wine beverages cheese seafood chocolate pastry coffee tea farm frozen_food dairy health_food newsagent kiosk general food'.split())
food_am=set('restaurant cafe pub bar fast_food ice_cream biergarten food_court'.split())
skip_am=set('bench waste_basket parking parking_space parking_entrance bicycle_parking bicycle_rental post_box telephone atm toilets drinking_water fountain school kindergarten university college place_of_worship police fire_station library embassy social_facility community_centre courthouse townhall hospital grave_yard charging_station vending_machine clock shelter public_bookcase recycling taxi motorcycle_parking monastery post_depot prison ferry_terminal loading_dock car_sharing letter_box social_centre nursing_home public_building'.split())
ok_am=set('dentist doctors clinic pharmacy veterinary bank bureau_de_change car_repair car_wash car_rental driving_school language_school music_school dancing_school prep_school training cinema theatre arts_centre nightclub studio events_venue conference_centre coworking_space childcare fuel post_office casino gambling internet_cafe money_transfer payment_centre animal_boarding spa marketplace exhibition_centre'.split())
skip_off=set('government diplomatic association charity ngo political_party religion quango foundation union educational_institution administrative'.split())
def kind(t):
    s=t.get('shop')
    if s and s not in('vacant','disused','no'): return ('food' if s in food_shop else 'new'),'shop:'+s
    a=t.get('amenity')
    if a in food_am: return 'food',a
    if t.get('tourism') in('hotel','guest_house','hostel','apartment'): return 'food',t['tourism']
    if a in ok_am: return 'new',a
    if t.get('craft'): return 'new','craft:'+t['craft']
    if t.get('leisure') in('fitness_centre','sports_centre','dance'): return 'new',t['leisure']
    if t.get('office') and t['office'] not in skip_off: return 'new','office:'+t['office']
    if t.get('tourism')=='gallery': return 'new','gallery'
    return None,(a or t.get('tourism') or t.get('office') or s)
new=[];food=[];other=C()
for e in E:
    t=e['tags'];k,s=kind(t); e['k']=s
    if any(x.startswith(('disused:','was:','abandoned:')) for x in t) and k is None: continue
    if k=='new': new.append(e)
    elif k=='food': food.append(e)
    else: other[s]+=1
print('new',len(new),'food/hotel',len(food),'skipped',sum(other.values()),other.most_common(12))
raw=json.load(open([__import__('glob').glob('/tmp/claude-tool-results/*/toolu_01TXnffh6YkueNzj7mFirGNc-*.txt')][0][0]))['result']
L=json.loads(re.search(r'\[\{.*\}\]',raw,re.S).group(0))[0]['j']; print('ours',len(L))
def n(s):
    s=unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode(); s=re.sub(r"['’`.]","",s); s=re.sub(r'&',' and ',s); s=re.sub(r'\b(ltd|limited|plc|uk|the|london|co|company|restaurant|cafe|and|store|stores)\b',' ',s); return ' '.join(re.findall(r'[a-z0-9]+',s))
def pos(e): 
    c=e.get('center',e); return c['lat'],c['lon']
def match(e):
    a=n(e['tags']['name']); la,lo=pos(e); b=None
    for l in L:
        if l[4] is None: continue
        m=math.hypot(la-float(l[4]),(lo-float(l[5]))*.6225)*111000
        if m>150: continue
        x=n(l[1]); 
        if not a or not x: continue
        r=difflib.SequenceMatcher(None,a,x).ratio(); sub=len(a)>3 and len(x)>3 and (a in x or x in a)
        if r>.8 or (sub and m<80): b=l;break
    return b
def q(xs,l):
    N=len(xs); g=lambda *k: sum(any(e['tags'].get(j) for j in k) for e in xs)
    print(l,N,{'phone':g('phone','contact:phone','contact:mobile','mobile'),'web':g('website','contact:website','url'),'hours':g('opening_hours'),'street':g('addr:street'),'street+no':sum(bool(e['tags'].get('addr:street') and (e['tags'].get('addr:housenumber') or e['tags'].get('addr:housename'))) for e in xs),'postcode':g('addr:postcode'),'checked24+':sum(any(re.match('check_date|survey:date',k) and v>='2024' for k,v in e['tags'].items()) for e in xs),'fullset':sum(bool((e['tags'].get('phone') or e['tags'].get('contact:phone')) and (e['tags'].get('website') or e['tags'].get('contact:website')) and e['tags'].get('opening_hours')) for e in xs)})
nm=[(e,match(e)) for e in new]; fm=[(e,match(e)) for e in food]
fresh=[e for e,m in nm if not m]; ff=[e for e,m in fm if not m]
print('new already ours',len(new)-len(fresh)); q(fresh,'FRESH non-food'); print('food matched',len(food)-len(ff)); q(ff,'food not matched'); q([e for e,m in fm if m],'food matched')
seen=set();dup=0
for e in fresh:
    la,lo=pos(e);k=(n(e['tags']['name']),round(la,3),round(lo,3)); dup+=k in seen; seen.add(k)
print('dups',dup); print(C(e['k'] for e in fresh).most_common(70))
json.dump(fresh,open('fresh.json','w')); json.dump([[e,m] for e,m in fm if m],open('fmatch.json','w'))
import random; random.seed(2)
for e in random.sample(fresh,14): t=e['tags'];print(t['name'],'|',e['k'],'|',t.get('addr:housenumber'),t.get('addr:street'),t.get('addr:postcode'),'|',t.get('phone') or t.get('contact:phone'),'|',t.get('website') or t.get('contact:website'))
print([ (e['tags']['name'],e['k'],m[1]) for e,m in nm if m][:25]); print([(e['tags']['name'],m[1]) for e,m in fm if m and n(e['tags']['name'])!=n(m[1])][:25]); print([e['tags']['name'] for e in ff][:40])
