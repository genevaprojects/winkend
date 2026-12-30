import {catalogue,cityName,cities,calendar,days,sayDate,sayTime,stamp} from './plans.js';
const $=q=>document.querySelector(q);
const app=$('#app'), display='Winkend', params=new URLSearchParams(location.search);
const storage={
 read(k){try{return localStorage.getItem('wk1:'+k)}catch{return null}},
 save(k,v){try{localStorage.setItem('wk1:'+k,v);return this.read(k)===v}catch{return false}},
 remove(k){try{localStorage.removeItem('wk1:'+k)}catch{}}
};
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const valid=v=>/^[0-9a-f]{64}$/.test(v);
const clean=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const endpoint=['winkend.app','www.winkend.app','winkend.vercel.app'].includes(location.hostname)
 ?'https://brsiyimlssjpuaqgudqx.supabase.co/functions/v1/winkend-dates':'/local/dates';
const messages={gone:'This plan has changed, expired or closed. Check My plans before heading out.',time:'Please choose another time at least an hour from now.',busy:'You already have a plan at that time. Choose another slot or close the existing plan.',existing:'You have an introduction in progress. Close it in My plans before requesting another.',own:'This is your own invitation. Send it to the person you have in mind.',limit:'Too many requests. Try again later.',invalid:'Check your details and try again.',paused:'New plans are paused at the moment.',offline:'We couldn’t reach Winkend. Check your connection and refresh My plans before trying again.'};
function device(){
 let k=storage.read('device');
 if(!valid(k)){ k=secret(); if(!storage.save('device',k))throw Error('Enable browser storage so you can return to your plans.');}
 return k;
}
async function rpc(op,payload={}){
 const key=device();
 let data;
 try{
  const res=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,key,op}),signal:AbortSignal.timeout(15000)});
  data=await res.json();
  if(!res.ok&&!data?.error)throw Error();
 }catch{throw Error(messages.offline)}
 if(!data||data.error)throw Error(messages[data?.error]||messages.offline);
 return data;
}
let city=(params.get('city')||storage.read('city'))==='kl'?'kl':'sg';
let toastTimer, current=[],generation=0;
const button=(action,label,style='primary',attrs='')=>'<button type="button" class="'+style+'" data-do="'+action+'" '+attrs+'>'+label+'</button>';
const back='<a class="back" href="#ideas">← All date ideas</a>';
const caution='<p class="fine">Meet in public. Never transfer money or send ID to a date. <a href="#safety">Safety guide</a></p>';
const age='<label class="agree"><input name="adult" type="checkbox" required><span>I’m 18 or older and agree to the <a href="#privacy" target="_blank" rel="noopener">terms and privacy notice</a>.</span></label>';
const photo=(name,alt='')=>'<img src="/images/'+name+'.webp" alt="'+alt+'">';
const dateLabel=d=>sayDate(d)+' · '+sayTime(d)+' (UTC+8)';
function tell(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;toastTimer=setTimeout(()=>$('#toast').textContent='',4800)}
function show(html,title){
 app.innerHTML=html;document.title=title+' · '+display;
 window.scrollTo(0,0);app.focus({preventScroll:true});
}
function box(html){return '<section class="sheet wrap">'+html+'</section>'}
function picker(){return '<div role="group" class="switch" aria-label="City">'+Object.entries(cities).map(([id,name])=>button('city',name,'','data-city="'+id+'" aria-pressed="'+(city===id)+'"')).join('')+'</div>'}
function home(introFirst=false){
 const cards=Object.entries(catalogue).filter(([id])=>id.startsWith(city)).map(([id,[title,hood,,,mins,cost,image]],i)=>'<a class="idea" href="#'+(introFirst?'meet':'plan')+'/'+id+'"><div class="thumb">'+photo(image)+'<span>0'+(i+1)+'</span></div><small>'+hood+' · '+mins+' min</small><h3>'+title+' <b>↗</b></h3><p>'+cost+(cost.includes('$')||cost.includes('RM')?' per person':'')+'</p></a>').join('');
 show(`<div class="wrap">
 <section class="hero"><div class="intro"><small><i></i> Singapore &amp; Kuala Lumpur</small>
 <h1>Free this<br><em>weekend?</em></h1>
 <p>Pick a date you’d actually enjoy. Invite someone you know or request a private introduction.</p>
 <div class="actions"><a class="primary" href="#ideas">Plan a date <b>↘</b></a><a class="plain" href="#people">Who’s interested?</a></div></div>
 <div class="scene">${photo('terrace-date','Two people chatting over coffee at sunset')}<div class="stamp" aria-hidden="true">a little<br><em>hello.</em><span>♥</span></div></div></section>
 <section class="catalog" id="ideas"><div class="sectionbar"><div><small>Choose your city</small><h2>Ideas for two.</h2></div>${picker()}</div>
 <div class="cards">${cards}</div><a class="peoplelink" href="#people">See who’s interested in ${cities[city]} <b>↗</b></a></section>
 <section class="aside"><div><small>The date game</small><h2>Would you pick<br>the <em>same date?</em></h2></div><div><p>Three quick choices. Send your picks to someone and find out where you agree.</p><a class="primary" href="/play">Play together ↗</a></div></section></div>`,'Plan a date in '+cities[city]);
 if(introFirst||location.hash==='#ideas')$('#ideas').scrollIntoView();
}
function summary(id,starts){
 const [title,area,where,description,minutes,cost,image,place]=catalogue[id];
 const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place);
 return `<aside class="summary">${photo(image)}<div><small>${cityName(id)} · ${area}</small><h2>${title}</h2>
 ${starts?'<strong>'+dateLabel(starts)+'</strong>':''}<p>${description}</p><p class="meta">${minutes} min · ${cost} ${cost.includes('$')||cost.startsWith('RM')?'each, estimated':''}</p>
 <a class="point" href="${maps}" target="_blank" rel="noreferrer">${where} ↗</a><p class="fine">Check opening hours and costs before you go. Everyone pays their own way. No table is reserved.</p></div></aside>`;
}
function select(label,name,list){
 return '<label class="field">'+label+'<select name="'+name+'">'+list.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>';
}
const choose=(label,name,values)=>select(label,name,values.map(v=>[v,v]));
function gender(v){return ({Women:'Woman',Men:'Man','Non-binary':'Non-binary',Private:'Gender private'})[v]||'Gender private'}
let filter='Everyone';
const interests={Food:'The foodie',Travel:'The explorer',Art:'The art lover',Books:'The bookworm',Music:'The music fan',Sport:'The sports fan'};
async function people(n){
 const requested=city;
 show(box(back+'<div class="sectionbar"><h2>Who’s interested?</h2>'+picker()+'</div><p>See who’s up for a date in '+cities[city]+'. Only members who opt in appear here. These are expressions of interest, not confirmed attendance.</p><div id="people"><p role="status">Checking shared cards…</p></div>'),'People in '+cities[city]);
 const data=await rpc('people',{city:requested});
 if(n!==generation||requested!==city)return;
 function paint(){
  const subset=data.people.filter(p=>filter==='Everyone'||p.gender===filter);
  const options=['Everyone','Women','Men','Non-binary'].map(t=>button('filter',t,'','data-filter="'+t+'" aria-pressed="'+(filter===t)+'"')).join('');
  const items=subset.map(p=>{
   const label=interests[p.interest];
   return `<article class="record"><div class="initial">${clean(p.interest[0])}</div><small>${gender(p.gender)} · ${clean(p.band)}</small><h3>${label}</h3><p>Interested in ${catalogue[p.activity][0].toLowerCase()}</p><a class="plain" href="#meet/${p.activity}">Explore this idea ↗</a></article>`;
  }).join('');
  $('#people').innerHTML='<div class="switch filters" role="group" aria-label="Filter interest cards">'+options+'</div><div class="records">'+(items||'<article class="record"><h3>No shared cards here yet.</h3><p>Choose a plan in '+cities[city]+' and select “Meet someone new” to share your own. You can keep it private, too.</p><a class="primary" href="#meet">Choose my activity</a></article>')+'</div><p class="fine">Self-described, unverified cards. You can request an activity. You can’t contact someone through their card. Reviewed introductions are still closed.</p>';
  document.querySelectorAll('[data-filter]').forEach(el=>el.onclick=()=>{filter=el.dataset.filter;paint()});
 }
 paint();
}

function setup(id,introFirst=false){
 city=id.slice(0,2);storage.save('city',city);
 const dates=days();
 show(box(back+`<div class="split">${summary(id)}<form id="new" data-id="${id}">
 <small>Make a plan · ${cities[city]}</small><h2>When are you free?</h2>
 <div class="fields">${select('Day','date',dates.map(d=>[d.date,sayDate(stamp(d.date,'12:00'))]))}<div id="times"></div></div>
 <p class="fine">Local time in Singapore and Kuala Lumpur (UTC+8).</p>
 <fieldset><legend>Who’s joining you?</legend>
 <label class="choice"><input type="radio" name="mode" value="invite" checked><span><strong>Invite someone I know</strong><span>Share a private link. They reply, then you confirm.</span></span></label>
 <label class="choice"><input type="radio" name="mode" value="intro"><span><strong>Meet someone new</strong><span>Request a reviewed introduction for this plan. Matching hasn’t opened yet.</span></span></label></fieldset>
 <div id="profile" hidden><p>Choose who you’d like to meet. We keep this preference private and check it both ways.</p>
 <div class="fields">${choose('Age group','band',['18–24','25–34','35–44','45–54','55+'])}${choose('Conversation in','language',['English','Mandarin','Malay','Cantonese'])}</div>
 <div class="fields">${select('I am','gender',[['Private','Prefer not to say'],['Women','A woman'],['Men','A man'],['Non-binary','Non-binary']])}${choose('I’d like to meet','seeking',['Everyone','Women','Men','Non-binary'])}</div>
 ${choose('I could talk for hours about','interest',['Food','Travel','Art','Books','Music','Sport'])}
 <label class="agree"><input type="checkbox" name="consent"><span>I consent to using these details for a private introduction. I can withdraw in My plans.</span></label>
 <label class="agree"><input type="checkbox" name="visible"><span>Show my age group, gender choice, conversation topic and activity on the public “Who’s interested?” page. Optional. Hide it anytime in My plans.</span></label><div id="card-preview" hidden aria-live="polite"></div><p class="fine">A request is valid until its start time. There is no guarantee of a match. Return to this browser to check progress.</p></div>
 <p class="fine">Free · This browser is your pass. Use your own device and keep site data to access or cancel your plans.</p>
 ${age}<button class="primary wide">Create invitation ↗</button><div role="alert"></div></form></div>`),catalogue[id][0]);
 const form=$('#new');
 function updateTime(){const d=dates.find(d=>d.date===form.elements.date.value);$('#times').innerHTML=select('Time','time',d.available.map(t=>[t,sayTime(stamp(d.date,t))]))}
 updateTime();form.elements.date.onchange=updateTime;
 const f=form.elements;
 for(const name of ['band','interest','language']){
  f[name].insertBefore(new Option('Select…',''),f[name].firstChild);
  f[name].value='';
 }
 function updateMode(){
  const intro=f.mode.value==='intro';$('#profile').hidden=!intro;
  for(const field of [f.consent,f.band,f.interest,f.language])field.required=intro;
  if(!intro)f.visible.checked=false;
  form.querySelector('button').textContent=intro?'Request introduction →':'Create invitation ↗';
  const preview=$('#card-preview');
  preview.hidden=!intro||!f.visible.checked;
  if(!preview.hidden)preview.innerHTML='<small>Public card preview · '+cities[city]+'</small><h3>'+(interests[f.interest.value]||'Choose a topic')+'</h3><p>'+gender(f.gender.value)+' · '+(f.band.value||'Choose an age group')+' · '+catalogue[id][0]+'</p><p class="fine">Your time, language and who you’d like to meet are hidden.</p>';
 }
 if(introFirst)f.mode.value='intro';
 form.addEventListener('change',updateMode);
 updateMode();
}
function inviteLink(p){
 const ticket=storage.read('ticket:'+p.id);
 return valid(ticket)?location.origin+'/#invite/'+ticket:'';
}
function actions(p){
 const id='data-id="'+p.id+'"',b=(op,label,style='primary')=>button(op,label,style,id);
 const at=Date.parse(p.starts),now=Date.now(),future=now<at,expired=!future&&p.state!=='confirmed';
 let text='',controls='',state=({open:'Ready to share',review:'Introduction requested',offered:'Introduction offered',claimed:'Reply received',confirmed:'Confirmed',closed:'Closed'})[p.state];
 if(p.state==='closed')return ['Closed','This plan is closed.',''];
 if(expired){state='Expired';text='This time has passed without confirmation.'}
 else if(p.state==='open'){
  text='Send this link directly to one person. Anyone with it can reply once. Make sure you know who responded before confirming.';
  controls=inviteLink(p)?b('share','Share invite ↗')+b('copy','Copy link','secondary'):'This device has lost the link. Close this plan and create another.';
 }else if(p.state==='review'){
  text='Your request is saved for this time. No meeting is booked. Introductions require review of both members. Check here again before your chosen date.';
  controls='<p class="fine">Request '+p.id.slice(0,8).toUpperCase()+' · '+p.you.band+' · '+p.you.language+' · '+p.you.interest+'</p>'+(p.you.visible?b('hide','Hide my public card','secondary'):'<p class="fine">Your card is private.</p>');
 }else if(p.state==='claimed'){
  text=p.host?'Someone said yes. Check with your intended guest in your original conversation. Confirm only if it was them.':'You said yes. Wait for the organiser to confirm here before you travel.';
  if(p.host)controls=b('yes','Confirm our date');
 }else if(p.state==='offered'){
  text='Your proposed match · '+gender(p.other.gender)+' · '+p.other.band+' · '+p.other.language+' · '+p.other.interest+'. '+(p.accepted?'Your answer is saved. Waiting for the other person.':'You both decide independently.');
  if(!p.accepted)controls=b('yes','I’m interested');
 }else if(p.state==='confirmed'){
  text=future?'You both agreed. Refresh here before you travel. This plan doesn’t include a reservation.':'How did it go? Only mutual interest in a second date is shown.';
  if(future)controls=b('calendar','Add to calendar','secondary');
  if(now>=at-1800000&&now<=at+7200000)controls+=p.here?'<p>Arrival saved privately.</p>':b('here','I’m here');
  if(!future)controls+='<p>'+(p.again?'You both want to meet again.':p.feedback?'Your response is saved.':'Private feedback')+'</p>'+b('again','Meet again','secondary')+b('once','Just once','secondary')+b('absent','Didn’t meet','secondary');
 }
 controls+='<div class="subactions">'+(future?b('cancel',p.state==='review'?'Withdraw request':p.state==='offered'?'Pass':'Cancel plan','plain'):'')+b('report','Report & close','plain')+'</div>';
 return [state,text,controls];
}
function renderPlan(p){
 const [title,,, ,mins,,img,place]=catalogue[p.activity];
 const [state,text,controls]=actions(p);
 return `<article class="record"><small>${state} · ${cityName(p.activity)}</small><h3>${title}</h3><strong>${dateLabel(p.starts)}</strong>
 <p><a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}">${catalogue[p.activity][2]} ↗</a></p>
 <p>${text}</p><div class="controls">${controls}</div></article>`;
}
async function plans(n){
 const data=storage.read('device')?await rpc('list'):{plans:[]};
 if(n!==generation)return;
 current=data.plans;
 const active=current.filter(p=>p.state!=='closed' && (Date.parse(p.starts)>Date.now()||p.state==='confirmed'));
 const old=current.filter(p=>!active.includes(p));
 show(box(`<div class="sectionbar"><h2>My plans.</h2>${button('refresh','Refresh ↻','plain')}</div><p>Saved on this browser. Check back for replies and changes. No automatic messages are sent.</p>
 <div class="records">${active.map(renderPlan).join('')||'<article class="record"><h3>Your next date starts here.</h3><p>Choose a city, a public place and a time that works for you.</p><a class="primary" href="#ideas">Find a plan →</a></article>'}</div>
 ${old.length?'<details><summary>Closed &amp; expired ('+old.length+')</summary>'+old.map(renderPlan).join('')+'</details>':''}
 <div class="actions"><a href="#ideas" class="plain">+ New plan</a><a href="#privacy" class="plain">Manage my data</a></div>${caution}`),'My plans');
}
async function receive(ticket,n){
 const p=await rpc('view',{ticket});
 if(n!==generation)return;
 show(box(`<div class="split">${summary(p.activity,p.starts)}<section class="reply"><small>Private invitation</small><h2>A date for two?</h2>
 ${p.own?'<p>This is your own invitation. Share it privately with your guest.</p><a class="primary" href="#plans">My plans</a>':
 `<p>Check who sent you this link. Winkend doesn’t verify private guests. The organiser must confirm after you reply.</p>
 <form id="reply">${age}<button class="primary wide">I’m in</button><div role="alert"></div></form>
 <div class="actions">${button('pass','Pass on this plan','plain')}${button('flag','Report','plain')}</div><p class="fine">Keep this browser to see the final confirmation in My plans.</p>`}${caution}</section></div>`),'Your invitation');
}
const pages={
 how:['How it works','Make room for two.',`<h3>01 &nbsp; Pick something simple</h3><p>Choose a public meeting point in Singapore or Kuala Lumpur and a time in the next two weeks. Planning is free. Pay your own expenses directly at the venue.</p>
 <h3>02 &nbsp; Invite someone you know</h3><p>Send a single-use link in your usual chat. They can accept or pass. Check the reply came from the person you intended, then confirm in My plans. Until both people agree, there’s no date.</p>
 <h3>Prefer a new introduction?</h3><p>You can submit a request for a specific plan now. Matching between strangers is still closed. We won’t offer introductions until both participants have been reviewed. An unanswered request expires at the start time.</p>
 <h3>03 &nbsp; Check before leaving</h3><p>Open My plans on the same browser. Check the details and tell a friend where you’re going. Either person can cancel. After the date, you can each say privately if you’d like another.</p>
 <a class="primary" href="#ideas">Choose a plan</a>`],
 safety:['Safety','Meet on your terms.',`<h3>Know who invited you</h3><p>Anyone with an invitation link can respond once. Share it privately. Confirm who answered in your original conversation. A confirmed plan means two browsers agreed, with no identity or background check for private invitations.</p>
 <h3>Keep the first meeting public</h3><p>Tell a friend where you’ll be and arrange your own way home. Don’t send money, private documents or intimate images. Leave if you feel pressured. You can cancel in My plans.</p>
 <h3>Need help?</h3><p>For urgent police assistance in Singapore or Malaysia, call <a href="tel:999">999</a>. Winkend doesn’t monitor check-ins or dispatch help. Reporting closes a plan and logs it for review. For follow-up, email <a href="mailto:hello@winkend.app">hello@winkend.app</a>. Support is not monitored continuously.</p>
 <h3>Community rules</h3><p>Adults only. No harassment, impersonation, paid companionship, solicitation or requests for money. Accept a pass without pursuing another reply.</p><a href="#plans" class="primary">Manage my plans</a>`],
 privacy:['Privacy & terms','Your plans stay private.',`<p>Winkend is for adults 18 and over in Singapore and Kuala Lumpur. Participation is voluntary. Invitations are free and don’t include venue bookings, verification or guarantees that someone will attend.</p>
 <h3>How the app works</h3><p>We store a random device key on this browser and a digest on our server to recognise you. Clearing site data or switching browsers can disconnect your plans. There’s no email recovery. People with access to your browser can see your plans.</p>
 <p>We use Vercel for hosting and Supabase in Singapore for plans. Providers may process IP addresses and technical logs. We use a daily digest of the network address to limit abuse. Plans store your chosen activity, time, consent, replies and any voluntary check-in and feedback. Each invite link shows the place and time to whoever has it until a reply, cancellation or expiry.</p>
 <h3>Introductions</h3><p>Reviewers can see your selected age group, gender, private dating preference, language, interest and plan. A proposed match can see the card and language, never your dating preference. If you explicitly share a public card, anyone can see your age group, gender choice, interest and activity until you hide it, withdraw, receive an offer or the start time passes. Public viewers may make copies. Your feedback stays private unless both of you want to meet again. We don’t collect ID images here.</p>
 <h3>Control and retention</h3><p>Plans fall out of My plans seven days after the start time. Old plans, reports over 90 days and rate counters over two days are cleared on subsequent traffic. Erasing cancels your plans and clears your browser pass. The other participant may still see a closed plan. Safety reports are retained separately.</p>
 <p>The optional <a href="/join#privacy">launch email</a>, quiz and game have a separate privacy notice. For access, withdrawal, correction or deletion assistance, email <a href="mailto:hello@winkend.app">hello@winkend.app</a>. Never email invitation links, private keys or identity documents.</p>
 ${button('erase','Erase my plan data','secondary')}`]
};
async function route(){
 const n=++generation;
 const [path,arg]=location.hash.slice(1).split('/');
 try{
  if(path==='ideas'||!path)return home();
  if(Object.hasOwn(pages,path)){
   const [label,title,html]=pages[path];return show(box(back+'<article class="prose"><small>'+label+'</small><h2>'+title+'</h2>'+html+'</article>'),label);
  }
  if(path==='meet'&&!arg)return home(true);
  if((path==='plan'||path==='meet')&&Object.hasOwn(catalogue,arg))return setup(arg,path==='meet');
  show(box('<p role="status">Checking your plans…</p>'),'Winkend');
  if(path==='people')return await people(n);
  if(path==='plans')return await plans(n);
  if(path==='invite'&&valid(arg))return await receive(arg,n);
  if(path==='invite')throw Error(messages.gone);
  return home();
 }catch(e){if(n===generation)show(box('<h2>Let’s check that.</h2><p>'+clean(e.message)+'</p><div class="actions">'+button('refresh','Try again')+'<a href="#plans">My plans</a><a href="/">Home</a></div>'),'Check plan')}
}
function dashboard(){if(location.hash==='#plans')route();else location.replace('#plans')}
let pending=false;
async function task(el,job){
 if(pending)return;
 pending=true;el.disabled=true;el.setAttribute('aria-busy','true');
 try{await job()}catch(e){if(e.name!=='AbortError'){const a=el.closest('form')?.querySelector('[role=alert]');if(a)a.textContent=e.message;else tell(e.message)}}
 finally{pending=false;el.disabled=false;el.removeAttribute('aria-busy')}
}
app.addEventListener('submit',e=>{
 e.preventDefault();const form=e.target;
 task(form.querySelector('button'),async()=>{
  if(form.id==='new'){
   const data=Object.fromEntries(new FormData(form));data.adult=true;data.activity=form.dataset.id;
   if(data.mode==='invite'){
    delete data.band;delete data.language;delete data.interest;
    data.ticket=secret();
   }else {data.consent=form.elements.consent.checked;data.visible=form.elements.visible.checked;}
   const {id}=await rpc('create',data);
   if(data.ticket&&!storage.save('ticket:'+id,data.ticket))tell('Link storage failed. Cancel this plan before retrying.');
   dashboard();
  }else if(form.id==='reply'){await rpc('claim',{ticket:location.hash.split('/')[1],adult:true});dashboard()}
 });
});
function reportForm(op,payload){
 const d=document.createElement('dialog');
 d.innerHTML='<form><h3>Report and close</h3><p>This ends the plan. Reports are not monitored live. For immediate police help call 999.</p>'+choose('Reason','reason',['Pressure','Money','Age','Other'])+'<div class="actions"><button class="primary">Submit report</button><button class="plain" type="button">Back</button></div><div role="alert"></div></form>';
 document.body.append(d);d.onclose=()=>d.remove();d.querySelector('[type=button]').onclick=()=>d.close();
 d.querySelector('form').onsubmit=e=>{e.preventDefault();task(d.querySelector('button'),async()=>{
  await rpc(op,{...payload,reason:d.querySelector('select').value});d.close();tell('Report saved. The plan is closed.');dashboard();
 })};d.showModal();
}
app.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');if(!el)return;
 const {do:op,id,city:next}=el.dataset;
 const p=current.find(item=>item.id===id);
 if(op==='filter')return;
 if(op==='city'){city=next;storage.save('city',city);if(location.hash==='#people'){route();return}const y=window.scrollY;home(location.hash==='#meet');window.scrollTo(0,y);app.querySelector('[data-city="'+city+'"]').focus({preventScroll:true});return}
 if(op==='refresh')return route();
 if(op==='report'||op==='flag')return reportForm(op,id?{id}:{ticket:location.hash.split('/')[1]});
 task(el,async()=>{
  if(op==='share'||op==='copy'){
   const url=inviteLink(p);if(!url)throw Error('Link unavailable. Please refresh.');
   if(op==='share'&&navigator.share)return navigator.share({title:'Winkend',text:catalogue[p.activity][0]+'? '+dateLabel(p.starts)+'.',url});
   try{await navigator.clipboard.writeText(url);tell('Link copied. Send it to one person privately.')}catch{prompt('Copy your private link',url)}return;
  }
  if(op==='calendar'){
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([calendar(p)],{type:'text/calendar;charset=utf-8'}));a.download='winkend.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return;
  }
  if(op==='erase'){
   if(!confirm('Permanently erase your plan data and close all current plans? This cannot be undone.'))return;
   if(storage.read('device'))await rpc('erase');
   for(const key of Object.keys(localStorage))if(key.startsWith('wk1:'))localStorage.removeItem(key);
   current=[];tell('Plan data erased.');location.hash='ideas';return;
  }
  if(op==='pass'){if(!confirm('Pass and close this invitation?'))return;await rpc('pass',{ticket:location.hash.split('/')[1]});tell('Invitation closed.');location.replace('#ideas');return}
  if(op==='cancel'&&!confirm('Close this plan? The decision is final.'))return;
  if(op==='yes'&&p.mode==='invite'&&!confirm('Have you checked the reply came from your intended guest?'))return;
  if(['again','once','absent'].includes(op))await rpc('feedback',{id,reason:op});
  else await rpc(op,{id});
  dashboard();
 });
});
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',e=>{if(e.persisted)route()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&location.hash==='#plans'&&!pending&&!$('dialog'))route()});
route();
