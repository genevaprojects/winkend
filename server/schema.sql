-- Run once as the migration owner. Expose only winkend_api to PostgREST.
create schema if not exists winkend_api;
create schema date_app;
revoke all on schema date_app from public, anon, authenticated;
grant usage on schema date_app, winkend_api to service_role;
create table date_app.plans(
 id uuid primary key default gen_random_uuid(),
 owner_key text not null, guest_key text, invite_key text unique,
 activity text not null, starts timestamptz not null,
 state text not null check (state in ('open','review','offered','claimed','confirmed','closed')),
 details jsonb, guest_details jsonb,
 host_yes boolean default false, guest_yes boolean default false,
 host_here boolean default false, guest_here boolean default false,
 host_feedback text, guest_feedback text,
 created timestamptz default now(), consent_version text default '18plus-1',
 check(guest_key is distinct from owner_key)
);
create index plan_owner on date_app.plans(owner_key);
create index plan_guest on date_app.plans(guest_key);
create index plan_expiry on date_app.plans(starts);
create table date_app.reports(
 id uuid default gen_random_uuid() primary key, plan_id uuid not null, reporter text not null,
 subject_key text, reason text not null, created timestamptz default now(),
 unique(plan_id,reporter)
);
create index report_expiry on date_app.reports(created);
create table date_app.traffic(bucket text primary key,n int,created timestamptz default now());
create index traffic_time on date_app.traffic(created);
create table date_app.controls(only_row boolean primary key default true check(only_row),
 accepting boolean not null default true, introductions boolean not null default false);
insert into date_app.controls default values;
alter table date_app.plans enable row level security;
alter table date_app.reports enable row level security;
alter table date_app.traffic enable row level security;
alter table date_app.controls enable row level security;
grant select,insert,update,delete on date_app.plans,date_app.traffic to service_role;
grant select,insert,delete on date_app.reports to service_role;
grant select on date_app.controls to service_role;

-- Staff only. No API grants. Both reference numbers must have been reviewed out of band.
create function date_app.offer(first_id uuid,second_id uuid) returns uuid
language plpgsql security invoker set search_path='' as $$
declare a date_app.plans; b date_app.plans;
begin
 if not (select introductions from date_app.controls) then raise exception 'Introductions paused'; end if;
 perform 1 from date_app.plans where id in(first_id,second_id) order by id for update;
 select * into a from date_app.plans where id=first_id and state='review';
 select * into b from date_app.plans where id=second_id and state='review';
 if a.id is null or b.id is null or a.owner_key=b.owner_key or a.activity<>b.activity
    or a.starts<>b.starts or a.starts < now()+interval '2 hours' or exists(
     select 1 from date_app.reports where subject_key in(a.owner_key,b.owner_key)
     or (reporter in(a.owner_key,b.owner_key) and subject_key in(a.owner_key,b.owner_key))
    ) then raise exception 'Ineligible pair'; end if;
 update date_app.plans set guest_key=b.owner_key,guest_details=b.details,state='offered' where id=a.id;
 delete from date_app.plans where id=b.id;
 return a.id;
end $$;
revoke all on function date_app.offer(uuid,uuid) from public,anon,authenticated,service_role;

create function winkend_api.date_action(actor text,ticket text,bucket_id text,body jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 op text:=body->>'op'; p date_app.plans; answer jsonb; attempts int; slot timestamp; mine boolean;
 info jsonb; reason text:=body->>'reason'; active boolean; release_ready boolean;
begin
 if actor is null or actor!~'^[a-f0-9]{64}$' or bucket_id is null or bucket_id!~'^[a-f0-9]{64}$'
    or (ticket is not null and ticket!~'^[a-f0-9]{64}$') then return '{"error":"invalid"}'; end if;
 insert into date_app.traffic as t(bucket,n) values(bucket_id,1)
 on conflict(bucket) do update set n=t.n+1 returning n into attempts;
 if attempts>(case when op='create' then 48 else 1200 end) then return '{"error":"limit"}'; end if;
 if attempts=1 then
   delete from date_app.traffic where created<now()-interval '2 days';
   delete from date_app.plans where starts<now()-interval '7 days';
   delete from date_app.reports where created<now()-interval '90 days';
 end if;
 select accepting,introductions into active,release_ready from date_app.controls;
 if op='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'activity',activity,'starts',starts,'state',state,
   'host',owner_key=actor,'mode',case when details is null then 'invite' else 'intro' end,
   'you',case when owner_key=actor then details else guest_details end,
   'other',case when state in ('offered','confirmed') then case when owner_key=actor then guest_details else details end end,
   'accepted',case when owner_key=actor then host_yes else guest_yes end,
   'here',case when owner_key=actor then host_here else guest_here end,
   'feedback',case when owner_key=actor then host_feedback else guest_feedback end,
   'again',coalesce(host_feedback='again' and guest_feedback='again',false)
  ) order by created desc),'[]'::jsonb) into answer from
   (select * from date_app.plans where actor in(owner_key,guest_key) and starts>now()-interval '7 days' order by created desc limit 60) q;
  return jsonb_build_object('plans',answer,'introductions',release_ready);
 elsif op='erase' then
  update date_app.plans set state='closed',invite_key=null,details=null,guest_details=null,
    host_here=false,guest_here=false,host_feedback=null,guest_feedback=null,
    owner_key=case when owner_key=actor then gen_random_uuid()::text else owner_key end,
    guest_key=case when guest_key=actor then null else guest_key end
    where actor in(owner_key,guest_key) and guest_key is not null;
  delete from date_app.plans where owner_key=actor;
  return '{"ok":true}';
 elsif op='create' then
  if not active then return '{"error":"paused"}'; end if;
  if body->>'adult' is distinct from 'true' or coalesce(body->>'mode','') not in ('invite','intro')
    or coalesce(body->>'activity','')!~'^(sg|kl)[012]$'
    or coalesce(body->>'date','')!~'^20[0-9]{2}-[0-9]{2}-[0-9]{2}$'
    or coalesce(body->>'time','') not in ('11:00','14:00','16:30') then return '{"error":"invalid"}'; end if;
  begin slot:=(body->>'date')::date+(body->>'time')::time;
  exception when others then return '{"error":"invalid"}'; end;
  p.starts:=slot at time zone 'Asia/Singapore';
  if p.starts<now()+interval '1 hour' or p.starts>now()+interval '21 days' then return '{"error":"time"}';end if;
  perform pg_advisory_xact_lock(hashtextextended(actor,0));
  if exists(select 1 from date_app.plans where actor in (owner_key,guest_key) and starts=p.starts and state<>'closed')
     then return '{"error":"busy"}'; end if;
  if body->>'mode'='intro' then
    if coalesce(body->>'band','') not in ('18–24','25–34','35–44','45–54','55+')
     or coalesce(body->>'language','') not in ('English','Mandarin','Malay','Cantonese')
     or coalesce(body->>'interest','') not in ('Food','Travel','Art','Books','Music','Sport')
     or body->>'consent' is distinct from 'true' then return '{"error":"invalid"}';end if;
    if exists(select 1 from date_app.plans where actor in (owner_key,guest_key) and details is not null and state<>'closed' and starts>now())
    then return '{"error":"existing"}';end if;
    info:=jsonb_build_object('band',body->>'band','language',body->>'language','interest',body->>'interest');
  elsif ticket is null then return '{"error":"invalid"}';
  end if;
  insert into date_app.plans(owner_key,invite_key,activity,starts,state,details)
   values(actor,case when info is null then ticket end,body->>'activity',p.starts,
     case when info is null then 'open' else 'review' end,info) returning * into p;
  return jsonb_build_object('id',p.id);
 elsif op in ('view','claim','pass','flag') then
  select * into p from date_app.plans where invite_key=ticket for update;
  if p.id is null or p.state<>'open' or p.starts<=now() then return '{"error":"gone"}';end if;
  if op='view' then return jsonb_build_object('activity',p.activity,'starts',p.starts,'own',actor=p.owner_key);end if;
  if actor=p.owner_key then return '{"error":"own"}'; end if;
  if op='claim' then
   if body->>'adult' is distinct from 'true' then return '{"error":"invalid"}'; end if;
   perform pg_advisory_xact_lock(hashtextextended(actor,0));
   if exists(select 1 from date_app.plans where actor in (owner_key,guest_key) and starts=p.starts and state<>'closed')
     then return '{"error":"busy"}'; end if;
   update date_app.plans set guest_key=actor,guest_yes=true,state='claimed',invite_key=null where id=p.id;
  elsif op='pass' then update date_app.plans set state='closed',invite_key=null where id=p.id;
  end if;
  if op<>'flag' then return '{"ok":true}';end if;
 else
  select * into p from date_app.plans where id::text=body->>'id' and actor in (owner_key,guest_key) for update;
  if p.id is null then return '{"error":"gone"}'; end if;
 end if;
 mine:=p.owner_key=actor;
 if op in ('report','flag') and reason in('Pressure','Money','Age','Other') then
  insert into date_app.reports(plan_id,reporter,subject_key,reason) values(p.id,actor,
   case when mine then p.guest_key else p.owner_key end,reason) on conflict do nothing;
  update date_app.plans set state='closed',invite_key=null where id=p.id;
 elsif op='cancel' then update date_app.plans set state='closed',invite_key=null where id=p.id;
 elsif op='yes' and p.starts>now() and ((p.state='claimed' and mine) or (p.state='offered' and release_ready)) then
   update date_app.plans set host_yes=host_yes or mine, guest_yes=guest_yes or not mine,
     state=case when (host_yes or mine) and (guest_yes or not mine) then 'confirmed' else state end where id=p.id;
 elsif op='here' and p.state='confirmed' and now() between p.starts-interval '30 min' and p.starts+interval '2 hours' then
   update date_app.plans set host_here=host_here or mine,guest_here=guest_here or not mine where id=p.id;
 elsif op='feedback' and p.state='confirmed' and p.starts<=now() and reason in('again','once','absent') then
   update date_app.plans set host_feedback=case when mine then reason else host_feedback end,
     guest_feedback=case when not mine then reason else guest_feedback end where id=p.id;
 else return '{"error":"gone"}';end if;
 return '{"ok":true}';
end $$;
revoke all on function winkend_api.date_action(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function winkend_api.date_action(text,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
create function winkend_api.date_cards(actor text,ticket text,bucket_id text,body jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare answer jsonb; op text:=body->>'op'; cards jsonb; profile jsonb;
begin
 if op='create' and body->>'mode'='intro' then
  if coalesce(body->>'gender','Private') not in ('Women','Men','Non-binary','Private')
    or coalesce(body->>'seeking','Everyone') not in ('Women','Men','Non-binary','Everyone') then return '{"error":"invalid"}'; end if;
  answer:=winkend_api.date_action(actor,ticket,bucket_id,body);
  if answer?'id' then
   profile:=jsonb_build_object('gender',coalesce(body->>'gender','Private'),'seeking',coalesce(body->>'seeking','Everyone'),'visible',coalesce(body->'visible'='true'::jsonb,false));
   update date_app.plans set details=details||profile where id=(answer->>'id')::uuid and owner_key=actor and state='review';
  end if;
  return answer;
 elsif op in ('people','hide') then
  answer:=winkend_api.date_action(actor,null,bucket_id,'{"op":"list"}'::jsonb);
  if answer?'error' then return answer; end if;
  if op='hide' then
    update date_app.plans set details=details||'{"visible":false}' where id::text=body->>'id' and owner_key=actor and state='review';
    return jsonb_build_object('ok',found);
  end if;
  if coalesce(body->>'city','') not in ('sg','kl') then return '{"error":"invalid"}'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('activity',activity,'gender',details->>'gender','band',details->>'band','interest',details->>'interest')),'[]'::jsonb) into cards
  from (select activity,details from date_app.plans where state='review' and starts>now()
   and left(activity,2)=body->>'city' and details->'visible'='true'::jsonb
   and not exists(select 1 from date_app.reports where subject_key=owner_key)
   order by id limit 100) shared;
  return jsonb_build_object('people',cards);
 else
  answer:=winkend_api.date_action(actor,ticket,bucket_id,body);
  if op='list' and answer?'plans' then
   select coalesce(jsonb_agg(item #- '{other,seeking}' #- '{other,visible}' order by pos),'[]'::jsonb) into cards
   from jsonb_array_elements(answer->'plans') with ordinality as p(item,pos);
   answer:=jsonb_set(answer,'{plans}',cards);
  end if;
  return answer;
 end if;
end $$;
revoke execute on function winkend_api.date_cards(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function winkend_api.date_cards(text,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
-- Staff proposals must satisfy both members' preferences, even in a manual release.
alter table date_app.plans add constraint reciprocal_preference check (
  guest_details is null or (
    (coalesce(details->>'seeking','Everyone')='Everyone' or details->>'seeking'=coalesce(guest_details->>'gender','Private'))
    and (coalesce(guest_details->>'seeking','Everyone')='Everyone' or guest_details->>'seeking'=coalesce(details->>'gender','Private'))
  )
);

