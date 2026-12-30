export const cities={sg:'Singapore',kl:'Kuala Lumpur'};
export const catalogue={
 sg0:['Kopi for two','City Hall','Raffles City Shopping Centre, by the main entrance facing Bras Basah Road','Choose a café together. Order your usual, then guess what the other person was like at school.',45,'S$8–18','coffee-for-two','Raffles City Shopping Centre Singapore'],
 sg1:['A different kind of gallery date','Civic District','National Gallery Singapore, Padang Atrium entrance','Pick a work each and give it a new title. Check exhibition admission before you go, or explore the architecture together.',60,'Check admission','solo-shophouse','National Gallery Singapore Padang Atrium'],
 sg2:['The waterfront photo walk','Marina Bay','Merlion Park, by the large Merlion statue','Find three things you would put on a postcard. Compare your photos as you walk along the water. Bring an umbrella.',45,'Free','terrace-date','Merlion Park Singapore'],
 kl0:['Teh tarik for two','Pasar Seni','Central Market, under the main entrance sign','Pick a nearby café for tea and a snack. Each bring one story about the city the other person might not know.',45,'RM10–25','coffee-for-two','Central Market Kuala Lumpur'],
 kl1:['The souvenir game','Pasar Seni','Central Market, under the main entrance sign','Explore the shops together and choose an imaginary souvenir for each other. No shopping required.',45,'Free','solo-shophouse','Central Market Kuala Lumpur'],
 kl2:['A garden walk at TRX','Tun Razak Exchange','The Exchange TRX, at the entrance to TRX City Park from the mall','Take a slow lap of the rooftop garden, then find a spot for something sweet if you both feel like staying.',60,'Free to walk','terrace-date','TRX City Park Kuala Lumpur']
};
export const times=['11:00','14:00','16:30'];
export const cityName=id=>cities[id.slice(0,2)];
const zone='Asia/Singapore';
export function sayDate(d,fmt={weekday:'short',day:'numeric',month:'short'}){
 return new Intl.DateTimeFormat('en-GB',{timeZone:zone,...fmt}).format(new Date(d));
}
export const sayTime=d=>sayDate(d,{hour:'numeric',minute:'2-digit',hour12:true});
export const stamp=(day,time)=>new Date(day+'T'+time+':00+08:00');
export function days(now=Date.now()){
 const out=[];
 for(let i=0;i<=14;i++){
  const date=new Date(now+8*3600000+i*86400000).toISOString().slice(0,10);
  const available=times.filter(t=>Number(stamp(date,t))>now+65*60000);
  if(available.length)out.push({date,available});
 }
 return out;
}
export function calendar(p){
 const [title,,point,,duration]=catalogue[p.activity];
 const start=new Date(p.starts),end=new Date(+start+duration*60000);
 const iso=d=>d.toISOString().replaceAll('-','').replaceAll(':','').replace('.000','');
 const esc=s=>s.replace(/[,;]/g,'\\$&');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//winkend.app//Plan//EN','BEGIN:VEVENT','UID:'+p.id+'@winkend.app','DTSTAMP:'+iso(new Date()),'DTSTART:'+iso(start),'DTEND:'+iso(end),'SUMMARY:'+esc(title),'LOCATION:'+esc(point+', '+cityName(p.activity)),'DESCRIPTION:Check My plans before leaving.','END:VEVENT','END:VCALENDAR',''];
 return lines.map(l=>l.replace(/(.{65})(?=.)/gu,'$1\r\n ')).join('\r\n');
}
