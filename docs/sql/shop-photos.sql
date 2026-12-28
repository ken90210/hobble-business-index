-- Shopfront and inside photos, and the shop's own colours. Additive: existing rows and callers are unchanged.
alter table hbi.shop_media add column if not exists look text;
alter table hbi.shop_media drop constraint shop_media_kind_check;
alter table hbi.shop_media add constraint shop_media_kind_check check (kind in ('photo','video','front','inside'));
alter table hbi.shop_media add constraint shop_media_look_check check (look is null or (kind = 'front' and look ~ '^#[0-9a-f]{6}(,#[0-9a-f]{6}){2}$'));

create or replace function public.hbi_shop_looks()
 returns table(ref_no integer, kind text, path text, look text)
 language sql stable security definer set search_path to '' as $$
  select b.ref_no, m.kind, m.path, m.look
  from hbi.shop_media m join hbi.businesses b on b.id = m.business_id
  where m.kind in ('front','inside') and b.status = 'approved' and not b.is_sample
  order by b.ref_no limit 1000
$$;
revoke all on function public.hbi_shop_looks() from public;
grant execute on function public.hbi_shop_looks() to anon, authenticated, service_role;

create or replace function public.hbi_shop_media(p_refs integer[])
 returns table(ref_no integer, kind text, path text, title text, price text)
 language sql stable security definer set search_path to '' as $$
  select b.ref_no, m.kind, m.path, m.title, m.price
  from hbi.shop_media m join hbi.businesses b on b.id = m.business_id
  where m.kind in ('photo','video') and b.ref_no = any (p_refs[1:50]) and b.status = 'approved' and not b.is_sample
  order by b.ref_no, m.kind, m.position, m.created_at limit 1500
$$;

create or replace function public.hbi_shop_admin(p_hash text, p_action text, p jsonb default '{}'::jsonb)
 returns jsonb language plpgsql security definer set search_path to '' as $$
declare b hbi.businesses; v_path text; v_kind text; v_old text[]; v_look text := lower(nullif(btrim(coalesce(p->>'look','')),''));
begin
  select x.* into b from hbi.shop_keys k join hbi.businesses x on x.id = k.business_id where k.key_hash = p_hash and x.status = 'approved' for update of x;
  if b.id is null then raise exception 'This link has expired. Ask Hobble for a new one.'; end if;
  update hbi.shop_keys set last_used_at = now() where key_hash = p_hash;
  if v_look !~ '^#[0-9a-f]{6}(,#[0-9a-f]{6}){2}$' then v_look := null; end if;
  if p_action = 'open' then
    return jsonb_build_object('ref', b.ref_no, 'id', b.id, 'name', b.name, 'category', b.directory_category, 'claims', coalesce(b.claims_hobble_id, b.claims_place_id),
      'items', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'path', m.path, 'title', m.title, 'price', m.price, 'look', m.look) order by m.position, m.created_at) from hbi.shop_media m where m.business_id = b.id), '[]'));
  elsif p_action = 'upload' then
    if p->>'kind' = 'photo' and (select count(*) from hbi.shop_media where business_id = b.id and kind = 'photo') >= 16 then raise exception 'Your shop holds 16 photos. Remove one to add another.'; end if;
    return jsonb_build_object('folder', b.id);
  elsif p_action = 'add' then
    v_path := p->>'path'; v_kind := p->>'kind';
    if v_kind is null or v_kind not in ('photo','video','front','inside') or v_path is null or split_part(v_path, '/', 1) <> b.id::text then raise exception 'That upload does not belong to this shop.'; end if;
    if v_kind = 'photo' and (select count(*) from hbi.shop_media where business_id = b.id and kind = 'photo') >= 16 then raise exception 'Your shop holds 16 photos. Remove one to add another.'; end if;
    if v_kind <> 'photo' then
      with gone as (delete from hbi.shop_media where business_id = b.id and kind = v_kind returning path) select array_agg(path) into v_old from gone;
    end if;
    insert into hbi.shop_media (business_id, kind, path, title, price, position, look)
      values (b.id, v_kind, v_path, left(nullif(btrim(coalesce(p->>'title','')),''),60), left(nullif(btrim(coalesce(p->>'price','')),''),20),
        (select coalesce(max(position),0)+1 from hbi.shop_media where business_id = b.id), case when v_kind = 'front' then v_look end);
    return jsonb_build_object('old', coalesce(to_jsonb(v_old), '[]'));
  elsif p_action = 'edit' then
    update hbi.shop_media set title = left(nullif(btrim(coalesce(p->>'title','')),''),60), price = left(nullif(btrim(coalesce(p->>'price','')),''),20),
        look = case when kind = 'front' then coalesce(v_look, look) end
      where id = (p->>'id')::uuid and business_id = b.id;
    return '{}';
  elsif p_action = 'remove' then
    delete from hbi.shop_media where id = (p->>'id')::uuid and business_id = b.id returning path, kind into v_path, v_kind;
    return jsonb_build_object('path', v_path, 'kind', v_kind);
  end if;
  raise exception 'Unknown action';
end $$;
