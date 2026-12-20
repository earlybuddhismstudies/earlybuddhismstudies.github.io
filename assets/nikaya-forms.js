import {norm,words,data} from './pali-db.js';
import {mnForms} from './mn-forms.js';
export function bucket(key){
 let h=0;
 for(const ch of key)h=(Math.imul(16777619,h)^ch.codePointAt(0))>>>0;
 return h%64;
}
export function containsRef(file,ref){
 if(file===ref)return true;
 const range=/^((?:an|sn)\d+\.)(\d+)-(\d+)$/.exec(file);
 if(!range||!ref.startsWith(range[1]))return false;
 const sub=/^(\d+)(?:-(\d+))?$/.exec(ref.slice(range[1].length));
 return !!sub&&+sub[1]>=+range[2]&&+(sub[2]||sub[1])<=+range[3]&&+sub[1]<=+(sub[2]||sub[1]);
}
const read=name=>data('/assets/nikaya-forms/'+name+'.json?v=1');
export async function resolveRef(ref){
 if(!/^(?:an|sn)\d+\./.test(ref))return ref;
 const {files}=await read('catalog');
 return files.find(([file])=>containsRef(file,ref))?.[0]||ref;
}
export function matchesRef(ref,input){
 const q=norm(input.trim()).replace(/[–—]/g,'-').replace(/\s/g,'');
 const m=/^(dn|sn|mn|an)?(\d+(?:\.\d+(?:-\d+)?)?)$/.exec(q);
 if(!m)return false;
 return containsRef(ref,(m[1]||ref.slice(0,2))+m[2]);
}
export async function nikayaForms(text){
 const key=norm(text.trim());
 if(key==='pe'||words(key)[0]!==key)return [];
 const [{files},index,mn]=await Promise.all([read('catalog'),read(bucket(key)),mnForms(key)]);
 const rows=mn.map(({n,title,count})=>({ref:'mn'+n,title,count}));
 const pairs=Object.hasOwn(index,key)?index[key]:[];
 for(let i=0;i<pairs.length;i+=2){
  const [ref,title]=files[pairs[i]];
  rows.push({ref,title,count:pairs[i+1]});
 }
 return rows;
}
