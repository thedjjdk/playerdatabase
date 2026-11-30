import {editorApi} from '../editor/config.js';

const flowKey = 'playerdatabase-google-flow';
export const resultKey = 'playerdatabase-google-result';
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export async function googleRequest(action, data) {
  const response = await fetch(editorApi+'/profiles/'+action,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Google connection failed.');
  return result;
}
export async function connectGoogle(player) {
  const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
  const state = random(), verifier = random();
  const challenge = encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  const {url} = await googleRequest('google-start',{state,challenge});
  sessionStorage.setItem(flowKey,JSON.stringify({state,verifier,player,expires:Date.now()+600000}));
  location.assign(url);
}
export async function finishGoogle() {
  const params = new URLSearchParams(location.search);
  if (!params.has('code') && !params.has('error')) return null;
  history.replaceState(null,'',location.pathname);
  const flow = JSON.parse(sessionStorage.getItem(flowKey) || 'null');
  sessionStorage.removeItem(flowKey);
  if (!flow || flow.state !== params.get('state') || flow.expires < Date.now()) throw Error('Google connection expired. Please try again.');
  try {
    if (params.has('error')) throw Error('Google connection was cancelled or declined.');
    return {...await googleRequest('google-exchange',{code:params.get('code'),verifier:flow.verifier}),player:flow.player};
  } catch (error) { return {error:error.message,player:flow.player}; }
}
