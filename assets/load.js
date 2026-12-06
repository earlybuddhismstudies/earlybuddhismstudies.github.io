(async()=>{
const main=document.getElementById('top');
const paths=['nibbana','anupubbikatha','nirodha','sammaditthi','sankhara','bhava'];
try {
 const parts=await Promise.all(paths.map(async name=>{const r=await fetch('concepts/'+name+'.html');if(!r.ok)throw Error(name+': HTTP '+r.status);return r.text()}));
 const optional=[['sanna','Saññā'],['manasikara','Manasikāra — In progress']];
 const additions=await Promise.all(optional.map(async ([name,label])=>{try{const r=await fetch('concepts/'+name+'.html');if(!r.ok)return null;const body=await r.text();if(!body.includes('id="'+name+'"'))return null;return {name,label,body};}catch(e){console.warn(name,e);return null;}}));
 const ready=additions.filter(Boolean);
 main.innerHTML=parts.join('')+ready.map(x=>x.body).join('');
 const sidebar=document.querySelector('.wiki-sidebar');
 const last=sidebar?.querySelector('a[href="#bhava"]');
 if(last){let anchor=last;for(const x of ready){if(sidebar.querySelector('a[href="#'+x.name+'"]'))continue;const a=document.createElement('a');a.className='concept';a.href='#'+x.name;a.textContent=x.label;anchor.after(a);anchor=a;}const count=sidebar.querySelector('.side-heading span');if(count)count.textContent=String(paths.length+ready.length);}
 if(ready.length)document.title='Early Buddhism Studies — '+(paths.length+ready.length)+' concepts';
 for(const name of ['navigation','dictionary']) await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='assets/'+name+'.js';s.onload=resolve;s.onerror=()=>reject(Error(name));document.body.append(s)});
 if(location.hash){const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target)target.scrollIntoView();}
} catch(e){const status=document.createElement('p');status.setAttribute('role','alert');status.textContent='Unable to load the wiki: '+e.message+'. Please reload the page or open it through a web server.';main.prepend(status);console.error(e);}
})();