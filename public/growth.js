(() => {
const endpoint='https://brsiyimlssjpuaqgudqx.supabase.co/functions/v1/winkend-growth';
const anon="__PUBLIC_GROWTH_ANON__";
const valid=v=>typeof v==='string'&&/^[a-f0-9]{24}$/.test(v);
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
const read=k=>{try{return sessionStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{try{sessionStorage.setItem(k,v)}catch{}};
const params=new URLSearchParams(location.search);
const incoming=valid(params.get('ref'))?params.get('ref'):null;
const sid=valid(read('winkend_sid'))?read('winkend_sid'):random();write('winkend_sid',sid);
const own=valid(read('winkend_own'))?read('winkend_own'):random();write('winkend_own',own);
const storedRef=read('winkend_ref');
const firstRef=valid(storedRef)&&storedRef!==own?storedRef:incoming!==own?incoming:null;
if(firstRef)write('winkend_ref',firstRef);
const source=()=>firstRef?'referral':(location.pathname.includes('quiz')||location.pathname.startsWith('/r/'))?'quiz':location.pathname.includes('play')?'game':read('winkend_source')||'direct';
if((location.pathname.includes('quiz')||location.pathname.startsWith('/r/')))write('winkend_source','quiz');else if(location.pathname.includes('play'))write('winkend_source','game');
async function request(body){const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+anon,'apikey':anon},body:JSON.stringify(body),keepalive:true});if(!response.ok){let e=new Error('Request failed');e.status=response.status;throw e;}return response.json();}
const allowed=['visit','quiz_start','quiz_complete','share','card_save','game_complete'];
function track(event,context){if(!allowed.includes(event))return;request({action:'event',event,sid,ref:firstRef||null,own:event==='share'?own:null,source:context==='quiz'||context==='waitlist'||context==='game'?context:source()}).catch(()=>{});}
function inviteLink(path,type,extras={}){const u=new URL(path,'https://winkend.app');u.searchParams.set('ref',own);if(type)u.searchParams.set('type',type);for(const [key,val] of Object.entries(extras))if(typeof val==='string'&&['occasion','plan','city'].includes(key))u.searchParams.set(key,val);return u.href;}
async function copy(s){try{await navigator.clipboard.writeText(s);return true;}catch{const t=document.createElement('textarea');t.value=s;t.setAttribute('readonly','');document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();return ok;}}
async function share(data){if(navigator.share){try{let payload={title:data.title,text:data.text,url:data.url};if(data.files&&navigator.canShare?.({files:data.files})){payload={title:data.title,text:data.text+' '+data.url,files:data.files};}await navigator.share(payload);return 'shared'}catch(e){if(e.name==='AbortError')return 'cancelled';}}return await copy(data.text+' '+data.url)?'copied':'failed';}
window.Winkend={request,track,inviteLink,copy,share,ref:()=>firstRef||null,sid:()=>sid,source};
if(firstRef&&firstRef!==own&&!read('winkend_visit_'+firstRef)){write('winkend_visit_'+firstRef,'1');track('visit');}
})();

