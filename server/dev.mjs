// Loopback-only, in-memory development harness. No production connection or analytics.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {randomUUID} from 'node:crypto';
import {catalogue,stamp} from '../public/plans.js';
const root=resolve('public');
const store=new Map();
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const gone={error:'gone'};
function act(d){
 const rows=Array.from(store.values());
 const mine=p=>p.hostKey===d.key||p.guestKey===d.key;
 const active=p=>p.state==='review'&&Date.parse(p.starts)>Date.now();
 if(!d.key)return gone;
 if(d.op==='list')return {plans:rows.filter(mine).map(({id,activity,state,starts,mode,hostKey,you,check,feedback})=>({id,activity,state,starts,mode,host:hostKey===d.key,you,here:check?.has(d.key),feedback:feedback?.get(d.key),again:[...feedback.values()].filter(v=>v==='again').length===2}))};
 if(d.op==='people')return {people:rows.filter(p=>active(p)&&p.you.visible&&p.activity.startsWith(d.city)).map(p=>({activity:p.activity,gender:p.you.gender,interest:p.you.interest,band:p.you.band}))};
 if(d.op==='erase'){for(const p of rows)if(mine(p))store.delete(p.id);return {ok:true}}
 if(d.op==='create'){
  if(!d.adult||!catalogue[d.activity])return {error:'invalid'};
  const id=randomUUID(),intro=d.mode==='intro',starts=stamp(d.date,d.time).toISOString();
  if(rows.some(p=>mine(p)&&p.state!=='closed'&&p.starts===starts))return {error:'busy'};
  if(intro&&rows.some(p=>mine(p)&&active(p)))return {error:'existing'};
  const {band,interest,language,gender,visible}=d;
  store.set(id,{id,hostKey:d.key,ticket:d.ticket,mode:d.mode,activity:d.activity,starts,state:intro?'review':'open',you:intro?{band,interest,language,gender,visible}:null,check:new Set(),feedback:new Map()});
  return {id};
 }
 if(d.ticket){
  const r=rows.find(p=>p.state==='open'&&p.ticket===d.ticket);
  if(!r)return gone;
  if(d.op==='view')return {activity:r.activity,starts:r.starts,own:mine(r)};
  if(mine(r))return {error:'own'};
  if(d.op==='claim'&&d.adult){r.guestKey=d.key;r.state='claimed'}
  else if(d.op==='pass'||d.op==='flag')r.state='closed';
  else return gone;
  return {ok:true};
 }
 const p=store.get(d.id);
 if(!p||!mine(p))return gone;
 if(d.op==='cancel'||d.op==='report')p.state='closed';
 else if(d.op==='hide'&&active(p))p.you.visible=false;
 else if(d.op==='yes'&&p.state==='claimed'&&p.hostKey===d.key)p.state='confirmed';
 else if(d.op==='feedback'&&p.state==='confirmed')p.feedback.set(d.key,d.reason);
 else if(d.op==='here'&&p.state==='confirmed')p.check.add(d.key);
 else return gone;
 return {ok:true};
}
export function start(port=4173){
 const base='http://127.0.0.1';
 return createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,base);
   if(!['127.0.0.1','localhost'].includes(req.headers.host?.split(':')[0])){res.writeHead(403);res.end();return}
   res.setHeader('Cache-Control','no-store');
   res.setHeader('Content-Security-Policy',"connect-src 'self'");
   if(url.pathname==='/local/dates'&&req.method==='POST'){
    if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host){res.writeHead(403);res.end();return}
    let body='';for await(const chunk of req){body+=chunk;if(body.length>3000)throw Error()}
    res.setHeader('Content-Type','application/json');res.end(JSON.stringify(act(JSON.parse(body))));return;
   }
   let path=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname);
   if(!extname(path))path+='.html';
   const file=resolve(root,'.'+path);if(!file.startsWith(root+sep))throw Error();
   let data=await readFile(file);
   if(extname(file)==='.html')data=data.toString().replace('<body>','<body><div style="text-align:center;background:#ffda8f;padding:5px">Local development · temporary plans · email off</div>');
   res.setHeader('Content-Type',types[extname(path)]||'text/plain');res.end(data);
  }catch{res.writeHead(404);res.end('Not found')}
 }).listen(port,'127.0.0.1');
}
if(process.argv[1]===new URL(import.meta.url).pathname){start();console.log('Open http://127.0.0.1:4173')}
