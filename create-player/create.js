import {editorApi} from '../editor/config.js';
import {connectGoogle,finishGoogle,resultKey} from '../assets/google-youtube.js';
const $ = id => document.getElementById(id);
let channel, token, player, proof, googleProof;
let googleChannels = [];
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
  googleProof=null;
  $('manual-proof').hidden=false;
  $('google-picker').hidden=true;
  $('create-submit').textContent='Verify channel and create profile';
  $('marker').textContent='PlayerDatabase-'+hex(new Uint8Array(digest));
  $('name').value=result.name;
  $('avatar').src=result.avatar;
  $('submit').hidden=false;
  status('');
});
on('copy-marker','click',async()=>{await navigator.clipboard.writeText($('marker').textContent);status('Verification code copied.');});
const gameKey = title=>title.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
let games=[
  {id:'geometry-dash',title:'Geometry Dash'}, {id:'celeste',title:'Celeste'},
  {id:'beat-saber',title:'Beat Saber'}, {id:'fnaf-challenges',title:'FNaF'}
];
function gameChoice() {
  const title=$('game').value.trim();
  const match=games.find(entry=>gameKey(entry.title)===gameKey(title));
  $('game-choice').textContent=title && !match ? 'A new game category will be added when you create your profile.' : '';
  return match ? {game:match.id} : {game:'__create__',gameTitle:title};
}
function showGames() {
  $('signup-games').replaceChildren(...games.map(({title})=>new Option(title)));
  gameChoice();
}
$('game').addEventListener('input',gameChoice);
showGames();
fetch(editorApi+'/games').then(response=>{
  if (!response.ok) throw Error('Game list unavailable.');
  return response.json();
}).then(data=>{
  if (Array.isArray(data.games)) {games=data.games;showGames();}
}).catch(()=>{});

on('submit','submit',async()=>{
  const result=await post('create',{channel,proof,googleProof,name:$('name').value,...gameChoice()});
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
  $('google-option').hidden=$('lookup').hidden=$('submit').hidden=true;
  $('claim').hidden=false;
  $('generate').hidden=true;
  $('reveal').hidden=false;
  status(googleProof ? 'This is the only time your Player ID is shown.' : 'This is the only time your Player ID is shown. You can now remove the verification code from YouTube.');
}
on('copy','click',async()=>{await navigator.clipboard.writeText($('secret').textContent);status('Copied. Save your Player ID somewhere private.');});
on('done','click',()=>{$('secret').textContent='';location.replace('../#/player/'+player);});
window.addEventListener('pagehide',()=>{$('secret').textContent='';$('reveal').hidden=true;token=null;proof=null;});

on('google-connect','click',()=>connectGoogle());
function selectGoogleChannel() {
  const selected=googleChannels[Number($('google-channel').value)];
  channel=selected.channel;
  googleProof=selected.proof;
  $('name').value=selected.name;
  $('avatar').src=selected.avatar;
}
$('google-channel').addEventListener('change',selectGoogleChannel);
finishGoogle().then(result=>{
  if (!result) return;
  if (result.player && /^[a-z0-9-]{1,80}$/.test(result.player)) {
    sessionStorage.setItem(resultKey,JSON.stringify(result));
    location.replace('../editor/?'+new URLSearchParams({player:result.player}));
    return;
  }
  if (result.error) throw Error(result.error);
  googleChannels=result.channels;
  $('google-channel').replaceChildren(...googleChannels.map((entry,i)=>new Option(entry.name+' ('+entry.channel+')',i)));
  $('google-picker').hidden=googleChannels.length<2;
  $('manual-proof').hidden=true;
  $('existing').hidden=true;
  $('create-submit').textContent='Create player';
  selectGoogleChannel();
  $('submit').hidden=false;
  status('YouTube channel verified through Google.');
}).catch(error=>status(error.message));
