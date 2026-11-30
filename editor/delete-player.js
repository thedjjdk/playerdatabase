import {editorApi} from './config.js';
const $ = id => document.getElementById(id);
const dialog = $('delete-player-dialog');
const form = $('delete-player-form');
let player;
window.addEventListener('player-editor-ready', ({detail}) => {
  player = detail.player;
  $('delete-player-name').textContent = detail.profile.name;
  $('delete-player').disabled = false;
});
$('delete-player').onclick = () => dialog.showModal();
$('delete-player-cancel').onclick = () => dialog.close();
dialog.addEventListener('close', () => {
  form.reset();
  $('delete-player-status').textContent = '';
});
form.onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  $('delete-player-status').textContent = 'Deleting player data…';
  try {
    const response = await fetch(editorApi+'/profiles/delete', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({player,code:form.elements.code.value,confirm:form.elements.confirm.value})
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'Could not delete player data.');
    form.reset();
    location.replace('../');
  } catch (error) {
    $('delete-player-status').textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
