// Capability-based invitations. No account JWT, no user-defined redirects or free text.
const db = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const encoder = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), n => n.toString(16).padStart(2,"0")).join("");
const digest = async (label: string, value: string) => hex(await crypto.subtle.digest("SHA-256", encoder.encode(label+"|"+value)));
const allowed = new Set(["https://winkend.app","https://www.winkend.app","https://winkend.vercel.app"]);
const ops = new Set(["list","people","hide","view","create","claim","pass","cancel","yes","here","feedback","report","flag","erase"]);
const valid = (x: unknown): x is string => typeof x==="string" && /^[a-f0-9]{64}$/.test(x);
Deno.serve(async (req: Request) => {
 const origin = req.headers.get("origin") || "";
 if (!allowed.has(origin)) return new Response(null,{status:403});
 const headers = {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS",
  "Access-Control-Allow-Headers":"content-type","Cache-Control":"no-store","Vary":"Origin"};
 const json = (payload: unknown, status=200) => Response.json(payload,{status,headers});
 if(req.method==="OPTIONS") return new Response(null,{status:204,headers});
 if(req.method!=="POST" || req.headers.get("content-type")?.split(";")[0]!=="application/json") return json({error:"invalid"},400);
 const size=Number(req.headers.get("content-length")||"0");
 if(size>1800) return json({error:"invalid"},413);
 try {
  const raw=await req.text();
  if(raw.length>1800) return json({error:"invalid"},413);
  const data=JSON.parse(raw);
  if(!data || !ops.has(data.op) || !valid(data.key) || (data.ticket!=null && !valid(data.ticket))) return json({error:"invalid"},400);
  const {key,ticket,op,id,city,gender,seeking,visible,activity,mode,adult,date,time,band,language,interest,consent,reason}=data;
  if(![op,id,city,gender,seeking,activity,mode,date,time,band,language,interest,reason].every(x=>x===undefined||typeof x==="string"))return json({error:"invalid"},400);
  const body={op,id,city,gender,seeking,visible:visible===true,activity,mode,adult:adult===true,date,time,band,language,interest,consent:consent===true,reason};
  const ip=req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const bucket_id=await digest("winkend-day-"+new Date().toISOString().slice(0,10)+(op==="create"?"/write":"/use"),ip);
  const r=await fetch(db+"/rest/v1/rpc/date_cards",{method:"POST",headers:{
   apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json","Content-Profile":"winkend_api","Accept-Profile":"winkend_api"
  },body:JSON.stringify({actor:await digest("device",key),ticket:ticket?await digest("invite",ticket):null,bucket_id,body}),signal:AbortSignal.timeout(9000)});
  if(!r.ok){console.error("Date service",r.status);return json({error:"offline"},503)}
  const value=await r.json();
  return json(value,value.error==="limit"?429:value.error?400:200);
 } catch(e) {return e instanceof SyntaxError ? json({error:"invalid"},400) : json({error:"offline"},503)}
});
