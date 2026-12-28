
export function initPrivateAudio(){
  const blocks=[...document.querySelectorAll('.audio-pending[data-verse]')];
  if(!blocks.length)return;

  let current=null, generation=0, url=null, session=true;
  const audio=document.createElement('audio');
  audio.controls=true; audio.preload='none';
  const player=document.createElement('div');
  player.className='verse-audio-player';
  const status=document.createElement('div');
  status.setAttribute('role','status');status.className='verse-audio-status';
  const repeat=document.createElement('label');
  const loop=document.createElement('input');loop.type='checkbox';
  repeat.className='verse-audio-toggle';repeat.append(loop,' Repeat verse');
  loop.onchange=()=>{audio.loop=loop.checked};
  const next=document.createElement('button');next.type='button';next.textContent='Next verse →';next.className='verse-audio-next';
  const chapter=document.createElement('label');
  const auto=document.createElement('input');auto.type='checkbox';
  chapter.className='verse-audio-toggle';chapter.append(auto,' Continue through chapter');
  auto.onchange=()=>{if(auto.checked){loop.checked=false;audio.loop=false}};
  loop.addEventListener('change',()=>{if(loop.checked)auto.checked=false});
  player.append(status,audio,repeat,document.createTextNode(' '),chapter,document.createTextNode(' '),next);
  const buttons=new Map();
  const originals=new Map();
  function clear(){
    generation++;audio.pause();audio.removeAttribute('src');audio.load();
    if(url)URL.revokeObjectURL(url);url=null;current=null;player.remove();
  }
  async function play(block){
    if(!session)return;
    clear();const request=generation;current=block;
    block.append(player);status.textContent='Loading local verse '+block.dataset.verse+'…';
    try{
      const n=Number(block.dataset.verse);
      const blob=await readVerse(n);
      if(!blob){status.textContent='Import your recording files first.';return;}
      if(request!==generation)return;
      url=URL.createObjectURL(blob);audio.src=url;status.textContent='Verse '+n+' · Local audio';
      try{await audio.play()}catch{status.textContent='Verse '+n+' · Press play to listen'}
    }catch(e){if(request===generation)status.textContent=e.code==='storage/object-not-found'?'No private recording uploaded for this verse.':'Private audio unavailable. Try importing your files again.'}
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
    const button=document.createElement('button');button.type='button';button.textContent='▶  Play verse';button.className='verse-audio-launch';button.hidden=false;
    button.onclick=()=>play(block);button.hidden=true;block.replaceChildren();originals.set(block,[]);block.append(button);buttons.set(block,button);
  }
  const panel=document.createElement('section');
  panel.className='personal-audio-panel';panel.innerHTML='<h2>Personal audio library</h2><p>Unzip your own recording archive and select all 423 MP3 files. Files stay on this device and are never uploaded. Import separately on each browser or device.</p>';
  const picker=document.createElement('input');picker.type='file';picker.multiple=true;picker.accept='.mp3,audio/mpeg';
  const notice=document.createElement('p');notice.setAttribute('role','status');
  const erase=document.createElement('button');erase.type='button';erase.textContent='Remove local recordings';
  panel.append(picker,notice,erase);
  // Keep the study title and purpose at the start; put the import beside its audio note.
  const home=document.querySelector('#home'),audioNotice=home?.querySelector('.audio-notice');
  if(audioNotice)audioNotice.after(panel);else home?.append(panel);
  const db=new Promise((resolve,reject)=>{const req=indexedDB.open('ebw-personal-audio',1);req.onupgradeneeded=()=>req.result.createObjectStore('verses');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  async function readVerse(n){const d=await db;return new Promise((resolve,reject)=>{const req=d.transaction('verses').objectStore('verses').get(n);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
  async function count(){try{const d=await db;const req=d.transaction('verses').objectStore('verses').getAllKeys();req.onsuccess=()=>{const keys=new Set(req.result);notice.textContent=keys.size+' / 423 recordings stored on this device.';for(const [block,button] of buttons){const available=keys.has(Number(block.dataset.verse));button.hidden=false;button.disabled=!available;button.textContent=available?'▶  Play verse':'Audio not imported';for(const el of originals.get(block))el.hidden=available;}const note=document.querySelector('.audio-notice');if(note){if(keys.size===423)note.innerHTML='<strong>Audio:</strong> All 423 personal recordings are available on this device. Recording: Pratham Creations (Pariyatti).';else note.innerHTML='<strong>Audio:</strong> Import your personal recordings above to enable individual verse playback. Only recordings stored on this device can be played.';}}}catch{notice.textContent='Local storage unavailable.'}}
  picker.onchange=async()=>{try{const files=[...picker.files].map(f=>[Number(f.name.match(/^verse-(\d{3})\.mp3$/i)?.[1]),f]).filter(([n])=>n>=1&&n<=423);if(!files.length){notice.textContent='Choose verse-001.mp3 through verse-423.mp3.';return;}const d=await db;const tx=d.transaction('verses','readwrite');for(const [n,file] of files)tx.objectStore('verses').put(file,n);notice.textContent='Importing recordings…';tx.oncomplete=()=>{picker.value='';count()};tx.onerror=tx.onabort=()=>notice.textContent='Import failed. Check available device storage.'}catch{notice.textContent='Import failed.'}};
  erase.onclick=async()=>{if(!confirm('Remove all recordings from this browser?'))return;clear();const d=await db;const tx=d.transaction('verses','readwrite');tx.objectStore('verses').clear();tx.oncomplete=count};
  count();
}
