-- Executes without keeping fixtures. Run in an isolated database or the SQL editor as owner.
begin;
set local role service_role;
do $$
declare
 a text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); b text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); c text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 t text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); day text:=((now() at time zone 'Asia/Singapore')::date+4)::text;
 base jsonb:=jsonb_build_object('op','create','mode','invite','activity','sg0','time','14:00','adult',true,'date',day);
 j jsonb; pid text;
begin
 assert (winkend_api.date_cards(a,t,a,base||'{"adult":false}') ->>'error')='invalid';
 j:=winkend_api.date_cards(a,t,a,base); pid:=j->>'id'; assert pid is not null;
 assert (winkend_api.date_cards(b,t,b,'{"op":"view"}')->>'activity')='sg0';
 assert (winkend_api.date_cards(a,t,a,'{"op":"claim","adult":true}')->>'error')='own';
 assert winkend_api.date_cards(b,t,b,'{"op":"claim","adult":true}')='{"ok":true}';
 assert winkend_api.date_cards(c,t,c,'{"op":"claim","adult":true}')='{"error":"gone"}';
 assert winkend_api.date_cards(c,null,c,jsonb_build_object('op','yes','id',pid))='{"error":"gone"}';
 assert winkend_api.date_cards(b,null,b,jsonb_build_object('op','yes','id',pid))='{"error":"gone"}';
 assert winkend_api.date_cards(a,null,a,jsonb_build_object('op','yes','id',pid))='{"ok":true}';
 assert (winkend_api.date_cards(b,null,b,'{"op":"list"}')#>>'{plans,0,state}')='confirmed';
 assert winkend_api.date_cards(b,null,b,jsonb_build_object('op','cancel','id',pid))='{"ok":true}';
 assert winkend_api.date_cards(a,null,a,jsonb_build_object('op','yes','id',pid))='{"error":"gone"}';
 assert winkend_api.date_cards(a,null,a,'{"op":"erase"}')='{"ok":true}';
 assert jsonb_array_length(winkend_api.date_cards(a,null,a,'{"op":"list"}')->'plans')=0;
 base:=base||'{"activity":"kl1","mode":"intro","consent":true,"language":"English","band":"25–34","interest":"Art","gender":"Women","seeking":"Men","visible":true}';
 j:=winkend_api.date_cards(a,null,a,base); assert (j->>'id') is not null;
 assert exists(select 1 from jsonb_array_elements(winkend_api.date_cards(c,null,c,'{"op":"people","city":"kl"}')->'people') card where card='{"activity":"kl1","gender":"Women","band":"25–34","interest":"Art"}');
 assert not exists(select 1 from jsonb_array_elements(winkend_api.date_cards(c,null,c,'{"op":"people","city":"sg"}')->'people') card where card->>'activity'='kl1');
 assert winkend_api.date_cards(a,null,a,jsonb_build_object('op','hide','id',j->>'id'))='{"ok":true}';
 assert not (select (details->>'visible')::boolean from date_app.plans where id=(j->>'id')::uuid);
 assert winkend_api.date_cards(a,null,a,base||'{"time":"11:00"}')='{"error":"existing"}';
 assert (winkend_api.date_cards(c,null,c,'{"op":"list"}')->'plans')='[]';
 assert winkend_api.date_cards(a,null,a,jsonb_build_object('op','report','id',j->>'id','reason','Money'))='{"ok":true}';
end $$;
rollback;
