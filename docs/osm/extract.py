import osmium,json,time,shapely,shapely.wkb,re
t0=time.time(); F='/mnt/user-data/uploads/Downloads/greater-london-261228.osm.pbf'
print(osmium.io.Reader(F).header().get('osmosis_replication_timestamp'))
KEYS=('shop','craft','office','leisure','amenity','tourism'); wkb=osmium.geom.WKBFactory(); out=[];B=[];bad=0
fp=osmium.FileProcessor(F).with_areas(osmium.filter.KeyFilter(*KEYS,'boundary')).with_filter(osmium.filter.KeyFilter(*KEYS,'boundary'))
for o in fp:
    if o.is_node():
        if 'name' in o.tags and any(k in o.tags for k in KEYS): out.append(dict(type='node',id=o.id,lat=o.location.lat,lon=o.location.lon,tags=dict(o.tags)))
    elif o.is_area():
        t=o.tags
        if t.get('boundary')=='administrative' and t.get('admin_level') in('8','6') and 'name' in t:
            try: B.append((t['name'],t['admin_level'],wkb.create_multipolygon(o)))
            except Exception as e: print('B',t['name'],e)
        elif 'name' in t and any(k in t for k in KEYS):
            try: g=shapely.wkb.loads(wkb.create_multipolygon(o),hex=True); c=g.centroid; c=c if g.contains(c) else g.representative_point()
            except Exception: bad+=1; continue
            out.append(dict(type='way' if o.from_way() else 'relation',id=o.orig_id(),lat=c.y,lon=c.x,tags=dict(t)))
print(len(out),'bad',bad,[(b[0],b[1]) for b in B],round(time.time()-t0))
json.dump(out,open('all.json','w')); json.dump(B,open('bounds.json','w'))
