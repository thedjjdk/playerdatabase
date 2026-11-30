import {editorApi} from '../editor/config.js';
const $ = id => document.getElementById(id);
let channel, token, player;
const status = message => { $('status').textContent = message; };
async function post(action,body) {
  const response = await fetch(editorApi+'/profiles/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Request failed.');
  return result;
}
function on(id,event,fn) {
  $(id).addEventListener(event,async e=>{
    e.preventDefault();
    const button = e.submitter || (e.target.tagName==='BUTTON' ? e.target : null);
    if (button) button.disabled=true;
    try { await fn(e); } catch(error) { status(error.message); } finally { if(button) button.disabled=false; }
  });
}
function outcome(data) {
  if (data.existing) {
    $('existing').href='../#/player/'+data.existing;
    $('existing').hidden=false;
    status('This channel already has a profile.');
  } else if (data.pending) status('Submitted for admin review. DJ JDK will verify channel ownership before sharing a claim link.');
  else return false;
  $('submit').hidden=true;
  return true;
}
$('channel').oninput=()=>{channel=null;$('submit').hidden=true;$('existing').hidden=true;};
on('lookup','submit',async()=>{
  const input=$('channel').value;
  const result=await post('lookup',{channel:input});
  if(input!==$('channel').value || outcome(result)) return;
  channel=result.channel;
  $('name').value=result.name;
  $('avatar').src=result.avatar;
  $('submit').hidden=false;
  status('');
});
on('submit','submit',async()=>outcome(await post('submit',{channel,name:$('name').value,game:$('game').value})));
const params=new URLSearchParams(location.hash.slice(1));
if(params.has('claim')) {
  token=params.get('claim'); player=params.get('player');
  history.replaceState(null,'',location.pathname);
  $('lookup').hidden=$('review').hidden=true;
  $('claim').hidden=false;
}
on('generate','click',async()=>{
  const result=await post('claim',{player,token});
  token=null;
  $('secret').textContent=result.code;
  $('generate').hidden=true;
  $('reveal').hidden=false;
  status('This is the only time your Player ID is shown.');
});
on('copy','click',async()=>{await navigator.clipboard.writeText($('secret').textContent);status('Copied. Save your Player ID somewhere private.');});
on('done','click',()=>{$('secret').textContent='';location.replace('../#/player/'+player);});
window.addEventListener('pagehide',()=>{$('secret').textContent='';$('reveal').hidden=true;token=null;$('admin-code').value='';$('queue').replaceChildren();});
on('admin','submit',async()=>{
  const {requests}=await post('queue',{code:$('admin-code').value});
  $('queue').replaceChildren();
  status('Verify ownership through the channel before sharing a claim link privately.');
  for(const row of requests){
    const section=document.createElement('section');section.className='singlepanel';
    const link=document.createElement('a');link.href='https://www.youtube.com/channel/'+row.channel;link.target='_blank';link.rel='noopener';link.textContent=row.name+' · View channel';
    section.append(link);
    for(const action of row.approved?['approve']:['approve','reject']){
      const button=document.createElement('button');
      button.textContent=action==='reject'?'Decline':row.approved?'Issue replacement claim link':'Approve and get claim link';
      button.onclick=async()=>{
        button.disabled=true;
        try {
          const result=await post(action,{player:row.player,code:$('admin-code').value});
          if(result.token){
            const field=document.createElement('input');field.readOnly=true;field.setAttribute('aria-label','Private claim link, valid for 24 hours');
            field.value=location.origin+location.pathname+'#'+new URLSearchParams({player:row.player,claim:result.token});
            section.replaceChildren('Private claim link · expires in 24 hours ',field);field.select();
          } else section.remove();
        } catch(error){status(error.message);button.disabled=false;}
      };
      section.append(' ',button);
    }
    $('queue').append(section);
  }
});
