import {editorApi} from '../editor/config.js';
const $ = id => document.getElementById(id);
let channel, token, player, proof;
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
  } else return false;
  $('submit').hidden=true;
  return true;
}
$('channel').oninput=()=>{channel=null;$('submit').hidden=true;$('existing').hidden=true;};
on('lookup','submit',async()=>{
  const input=$('channel').value;
  const result=await post('lookup',{channel:input});
  if(input!==$('channel').value || outcome(result)) return;
  const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
  const nextProof=hex(crypto.getRandomValues(new Uint8Array(32)));
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(nextProof));
  if(input!==$('channel').value) return;
  proof=nextProof;
  channel=result.channel;
  $('marker').textContent='PlayerDatabase-'+hex(new Uint8Array(digest));
  $('name').value=result.name;
  $('avatar').src=result.avatar;
  $('submit').hidden=false;
  status('');
});
on('copy-marker','click',async()=>{await navigator.clipboard.writeText($('marker').textContent);status('Verification code copied.');});
on('submit','submit',async()=>{
  const result=await post('create',{channel,proof,name:$('name').value,game:$('game').value});
  if(outcome(result)) return;
  player=result.player;
  proof=null;
  reveal(result.code);
});
const params=new URLSearchParams(location.hash.slice(1));
if(params.has('claim')) {
  token=params.get('claim'); player=params.get('player');
  history.replaceState(null,'',location.pathname);
  $('lookup').hidden=true;
  $('claim').hidden=false;
}
on('generate','click',async()=>{
  const result=await post('claim',{player,token});
  token=null;
  reveal(result.code);
});
function reveal(code) {
  $('secret').textContent=code;
  $('lookup').hidden=$('submit').hidden=true;
  $('claim').hidden=false;
  $('generate').hidden=true;
  $('reveal').hidden=false;
  status('This is the only time your Player ID is shown. You can now remove the verification code from YouTube.');
}
on('copy','click',async()=>{await navigator.clipboard.writeText($('secret').textContent);status('Copied. Save your Player ID somewhere private.');});
on('done','click',()=>{$('secret').textContent='';location.replace('../#/player/'+player);});
window.addEventListener('pagehide',()=>{$('secret').textContent='';$('reveal').hidden=true;token=null;proof=null;});
