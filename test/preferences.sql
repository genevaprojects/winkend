-- Synthetic pair. No change to the operator's matching switch or any existing records.
begin;
set local role service_role;
do $$
declare
 a text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 b text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 ref uuid; profile jsonb:='{"gender":"Men","seeking":"Women","band":"25–34","interest":"Art","visible":true}';
 other_card jsonb;
begin
 insert into date_app.plans(owner_key,activity,starts,state,details) values(a,'sg1',now()+interval '5 days','review',profile) returning id into ref;
 begin
  update date_app.plans set guest_key=b,guest_details=profile,state='offered' where id=ref;
  raise exception 'Expected a reciprocal preference rejection';
 exception when check_violation then null;
 end;
 update date_app.plans set guest_key=b,guest_details=profile||'{"gender":"Women","seeking":"Men"}',state='offered' where id=ref;
 other_card:=winkend_api.date_cards(a,null,a,'{"op":"list"}')#>'{plans,0,other}';
 assert other_card->>'gender'='Women' and not (other_card?'seeking' or other_card?'visible');
 assert winkend_api.date_cards(a,null,a,jsonb_build_object('op','yes','id',ref))='{"error":"gone"}';
 assert winkend_api.date_cards(a,null,a,jsonb_build_object('op','cancel','id',ref))='{"ok":true}';
end $$;
rollback;
