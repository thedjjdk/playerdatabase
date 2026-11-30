import {editorApi} from './config.js';
const form=document.getElementById('identity');
const player=new URLSearchParams(location.search).get('player');
let revision;
window.addEventListener('player-editor-ready',async()=>{
  try {
    const response=await fetch(editorApi+'/appearance?'+new URLSearchParams({player}));
    const data=await response.json();
    if(!response.ok) throw Error(data.error);
    revision=data.revision;
    form.elements.name.value=data.document.name;
    form.hidden=false;
  } catch(error){form.querySelector('output').textContent=error.message;}
},{once:true});
async function avatarImage(file){
  if(file.size>10000000) throw Error('Choose an image smaller than 10 MB.');
  const bitmap=await createImageBitmap(file);
  const side=Math.min(bitmap.width,bitmap.height);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,256,256);
  bitmap.close();
  return canvas.toDataURL('image/webp',0.9).split(',')[1];
}
form.onsubmit=async event=>{
  event.preventDefault();
  const button=form.querySelector('button'),output=form.querySelector('output');
  button.disabled=true;
  try{
    const file=form.elements.picture.files[0];
    const payload={player,revision,name:form.elements.name.value,code:form.elements.code.value};
    if(file) payload.image=await avatarImage(file);
    const response=await fetch(editorApi+'/profiles/identity',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const data=await response.json();
    if(!response.ok) throw Error(data.error);
    output.textContent='Profile saved. Reload the editor before making further profile edits.';
    form.elements.code.value='';
  }catch(error){output.textContent=error.message;button.disabled=false;}
};
