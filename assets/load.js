(async()=>{
const main=document.getElementById('top');
const paths=['nibbana','anupubbikatha','nirodha','sammaditthi','sankhara','bhava'];
try {
 const parts=await Promise.all(paths.map(async name=>{const r=await fetch('concepts/'+name+'.html');if(!r.ok)throw Error(name+': HTTP '+r.status);return r.text()}));
 main.innerHTML=parts.join('');
 for(const name of ['navigation','dictionary']) await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='assets/'+name+'.js';s.onload=resolve;s.onerror=()=>reject(Error(name));document.body.append(s)});
 if(location.hash){const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target)target.scrollIntoView();}
} catch(e){const status=document.createElement('p');status.setAttribute('role','alert');status.textContent='Unable to load the wiki: '+e.message+'. Please reload the page or open it through a web server.';main.prepend(status);console.error(e);}
})();