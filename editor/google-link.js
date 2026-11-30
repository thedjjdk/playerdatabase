import {connectGoogle,googleRequest,resultKey} from '../assets/google-youtube.js';
const $ = id => document.getElementById(id);
const form=$('google-link-form');
const status=message=>{$('google-link-status').textContent=message;};
let player, channels;
window.addEventListener('player-editor-ready',({detail})=>{
  player=detail.player;
  $('google-section').hidden=false;
  googleRequest('google-status',{player}).then(result=>{
    if (result.linked) {
      $('google-link').hidden=true;
      form.hidden=true;
      status('YouTube channel linked to this player.');
    } else if (!result.enabled) {
      $('google-link').disabled=true;
      status('Google connection is not set up yet.');
    }
  }).catch(error=>status(error.message));
  const raw=sessionStorage.getItem(resultKey);
  sessionStorage.removeItem(resultKey);
  if (!raw) return;
  const result=JSON.parse(raw);
  if (result.player!==player) return;
  if (result.error) {status(result.error);return;}
  channels=result.channels.filter(entry=>!detail.profile.channelId || detail.profile.channelId===entry.channel);
  if (!channels.length) {status('Choose the Google account that manages this profile’s YouTube channel.');return;}
  $('google-link-channel').replaceChildren(...channels.map((entry,i)=>new Option(entry.name+' ('+entry.channel+')',i)));
  form.hidden=false;
});
$('google-link').onclick=async event=>{
  const button=event.currentTarget;
  button.disabled=true;
  try {await connectGoogle(player);}
  catch(error){status(error.message);button.disabled=false;}
};
form.onsubmit=async event=>{
  event.preventDefault();
  event.submitter.disabled=true;
  try {
    const selected=channels[Number($('google-link-channel').value)];
    await googleRequest('google-link',{player,code:form.elements.code.value,googleProof:selected.proof});
    form.reset();
    form.hidden=true;
    channels=null;
    $('google-link').hidden=true;
    status('YouTube channel linked to this player.');
  } catch(error){status(error.message);}
  finally{event.submitter.disabled=false;}
};
