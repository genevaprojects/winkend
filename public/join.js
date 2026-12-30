(() => {
const $=id=>document.getElementById(id),form=$('waitlist-form');
const city=new URLSearchParams(location.search).get('city');if(city==='kl')form.elements.city.value='kl';
if(location.hash==='#privacy')$('privacy').open=true;
form.addEventListener('submit',async e=>{e.preventDefault();if(!form.reportValidity())return;$('submit').disabled=true;$('submit').textContent='Joining…';$('form-status').textContent='';try{await Winkend.request({action:'join',email:form.email.value.trim(),city:form.elements.city.value,consent:$('consent').checked,website:form.website.value,ref:Winkend.ref(),source:Winkend.source(),sid:Winkend.sid()});form.hidden=true;$('success').hidden=false;$('success').querySelector('h3').setAttribute('tabindex','-1');$('success').querySelector('h3').focus();}catch(err){$('form-status').textContent=err.status===429?'Please wait a little before trying again.':'We couldn’t save your request. Please try again, or email hello@winkend.app.';}finally{$('submit').disabled=false;$('submit').textContent='Count me in ↗';}});
const invite=()=>Winkend.inviteLink('/quiz');
$('invite').onclick=async()=>{const r=await Winkend.share({title:'Winkend',text:'Let’s find out our dating personalities ♥',url:invite()});$('invite-status').textContent=r==='shared'?'Invite shared!':r==='copied'?'Invite link copied!':r==='cancelled'?'':invite();if(r==='shared'||r==='copied')Winkend.track('share','waitlist');};
$('invite-copy').onclick=async()=>{let done=await Winkend.copy(invite());$('invite-status').textContent=done?'Invite link copied!':invite();if(done)Winkend.track('share','waitlist');};
})();


document.getElementById('go-plan').href='/?city='+(new URLSearchParams(location.search).get('city')==='kl'?'kl':'sg')+'#ideas';
