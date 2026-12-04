import {getStorage,ref,getBlob} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

export function initPrivateAudio(auth){
  const blocks=[...document.querySelectorAll('.audio-pending[data-verse]')];
  if(!blocks.length)return;
  const storage=getStorage(auth.app);
  let current=null, generation=0, url=null, session=null;
  const audio=document.createElement('audio');
  audio.controls=true; audio.preload='none';
  const player=document.createElement('div');
  player.style.cssText='padding:12px;border:1px solid #e4dac8;border-radius:8px;background:#fffdf8;margin:8px 0';
  const status=document.createElement('div');
  status.setAttribute('role','status');
  const repeat=document.createElement('label');
  const loop=document.createElement('input');loop.type='checkbox';
  repeat.append(loop,' Repeat verse');
  loop.onchange=()=>{audio.loop=loop.checked};
  const next=document.createElement('button');next.type='button';next.textContent='Next verse';
  const chapter=document.createElement('label');
  const auto=document.createElement('input');auto.type='checkbox';
  chapter.append(auto,' Continue through chapter');
  auto.onchange=()=>{if(auto.checked){loop.checked=false;audio.loop=false}};
  loop.addEventListener('change',()=>{if(loop.checked)auto.checked=false});
  player.append(status,audio,repeat,document.createTextNode(' '),chapter,document.createTextNode(' '),next);
  const buttons=new Map();
  function clear(){
    generation++;audio.pause();audio.removeAttribute('src');audio.load();
    if(url)URL.revokeObjectURL(url);url=null;current=null;player.remove();
  }
  async function play(block){
    if(!session)return;
    const user=session;clear();const request=generation;current=block;
    block.append(player);status.textContent='Loading private verse '+block.dataset.verse+'…';
    try{
      const n=Number(block.dataset.verse);
      const blob=await getBlob(ref(storage,'users/'+user.uid+'/dhammapada/verse-'+String(n).padStart(3,'0')+'.mp3'),15*1024*1024);
      if(request!==generation||session?.uid!==user.uid)return;
      url=URL.createObjectURL(blob);audio.src=url;status.textContent='Verse '+n+' · Private audio';
      try{await audio.play()}catch{status.textContent='Verse '+n+' · Press play to listen'}
    }catch(e){if(request===generation)status.textContent=e.code==='storage/object-not-found'?'No private recording uploaded for this verse.':'Private audio unavailable. Check storage setup and permissions.'}
  }
  function advance(sameChapter){
    if(!current)return;
    const i=blocks.indexOf(current), nextBlock=blocks[i+1];
    if(nextBlock&&(!sameChapter||nextBlock.closest('.chapter')===current.closest('.chapter'))){
      if(!sameChapter){const ch=nextBlock.closest('.chapter');if(ch?.id&&location.hash!=='#'+ch.id)location.hash=ch.id;}
      play(nextBlock);nextBlock.scrollIntoView({block:'center'});
    }
  }
  next.onclick=()=>advance(false);
  audio.onended=()=>{if(auto.checked&&!audio.loop)advance(true)};
  for(const block of blocks){
    const button=document.createElement('button');button.type='button';button.textContent='Play private recording';button.hidden=true;
    button.onclick=()=>play(block);block.append(button);buttons.set(block,button);
  }
  onAuthStateChanged(auth,user=>{
    clear();session=user;
    for(const button of buttons.values())button.hidden=!user;
  },()=>{clear();session=null;for(const button of buttons.values())button.hidden=true});
}
