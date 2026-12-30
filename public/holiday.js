(() => {
 const holidays={
 christmas:{label:'Christmas',edition:'CHRISTMAS EDITION · 2026',headline:'A little hello, a lovely holiday.',question:'Christmas together?',date:'25 DECEMBER',accent:'#b22e44',plans:[
 {id:'lights',name:'Lights & little treats',description:'Find a public spot with holiday lights, pick a sweet treat each and take a photo together.',message:'Christmas lights and something sweet? ✨ I thought it would be lovely to spend a little time together.'},
 {id:'coffee',name:'Coffee & Christmas wishes',description:'Share a cosy coffee, trade one good memory from this year, and one wish for next year.',message:'Fancy a Christmas coffee? ☕ Let’s trade one good memory and a wish for the year ahead.'},
 {id:'walk',name:'A festive photo walk',description:'Pick a festive street or park, go on a photo hunt and end with your favourite dessert.',message:'Want to go on a festive photo walk together? 📸 Dessert afterwards sounds like a good idea.'}]},
 newyear:{label:'New Year',edition:'NEW YEAR EDITION · 2027',headline:'Start the year with someone.',question:'Cheers to 2027?',date:'31 DEC / 1 JAN',accent:'#b89a5f',plans:[
 {id:'toast',name:'A toast to 2027',description:'Choose a relaxed public café or restaurant, toast to a fresh start and share one thing you want to try.',message:'Would you like to ring in the new year together? 🥂 One little toast to 2027, wherever feels comfortable.'},
 {id:'sunrise',name:'First coffee of 2027',description:'Meet for a relaxed New Year’s Day coffee and swap three little things you’re looking forward to.',message:'First coffee of 2027 together? ☕ Let’s start the year with a little good company.'},
 {id:'memory',name:'One last walk of 2026',description:'Take a public evening stroll, share your favourite moments of the year and make one tiny plan for 2027.',message:'One last little walk before 2027? ✨ Let’s share some memories and look forward to the next chapter.'}]}
 };
 const params=new URLSearchParams(location.search);
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Singapore',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
 const today=parts.year+'-'+parts.month+'-'+parts.day;
 const defaultOccasion=today<'2026-12-26'?'christmas':'newyear';
 const requested=params.get('occasion');
 const selected=Object.hasOwn(holidays,requested)?requested:defaultOccasion;
 const active=today>='2026-12-20'&&today<='2027-01-07';
 window.WinkendHoliday={holidays,selected,active};
})();

