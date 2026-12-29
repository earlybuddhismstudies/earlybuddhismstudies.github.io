/* Deterministic asset processing, not a generative redraw. Originals are
   preserved. Convert only editorial paper illustrations; record other rasters. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const base='assets/lotus/alpha',manifestPath=base+'/manifest.json';
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const digest=p=>hash(fs.readFileSync(p));
const convert=process.env.EBS_IMAGEMAGICK||'convert';
const run=(args,input)=>execFileSync(convert,args,{input,maxBuffer:40*1024*1024,stdio:['pipe','pipe','pipe']});
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>{
 const p=path.join(dir,f.name);return p===base?[]:f.isDirectory()?walk(p):[p];
});}
const files=walk('assets').filter(p=>/\.(webp|png|jpe?g)$/i.test(p)).sort();
const inventory=[],next={};
const clamp=n=>Math.max(0,Math.min(1,n)),byte=n=>Math.round(clamp(n)*255);
function save(out,raw,w,h){
 fs.mkdirSync(path.dirname(out),{recursive:true});
 run(['-size',w+'x'+h,'-depth','8','rgba:-','-define','webp:alpha-quality=82','-define','webp:method=5','-quality','80',out],raw);
 return '/'+out+'?v='+digest(out).slice(0,8);
}
for(const p of files){
 const key='/'+p,source=digest(p),prior=manifest.images[key];
 if(prior?.source===source && [prior.day,prior.night].every(v=>fs.existsSync(v.split('?')[0].slice(1)))){
   next[key]=prior;inventory.push({file:p,status:'prepared'});continue;
 }
 // App icons, flags, interface sprites, logos and documentary sources are not
 // paper drawings. Do not remove intentional white design elements.
 if(/(?:^|\/)(?:app-icons|language|icons?|logos?|flags?|sources?|screenshots?|vendor)(?:\/|$)/i.test(p)){
   inventory.push({file:p,status:'interface-or-documentary'});continue;
 }
 try{
   const dims=run([p,'-resize','1080x1080>','-format','%w %h','info:']).toString().trim().split(/\s+/).map(Number);
   const [w,h]=dims;if(!(w>=100&&h>=100)) {inventory.push({file:p,status:'small-graphic'});continue;}
   const rgba=run([p,'-resize','1080x1080>','-colorspace','sRGB','-alpha','on','-depth','8','rgba:-']);if(rgba.length!==w*h*4)throw Error('unexpected raster dimensions');
   const samples=[],step=Math.max(1,Math.floor(Math.min(w,h)/80));
   for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step)if(x<w*.045||x>w*.955||y<h*.045||y>h*.955){
     const i=(y*w+x)*4;samples.push([rgba[i],rgba[i+1],rgba[i+2],rgba[i+3]].map(v=>v/255));
   }
   const transparent=samples.filter(c=>c[3]<.1).length/samples.length;
   const paper=samples.filter(c=>Math.min(...c.slice(0,3))>.77&&Math.max(...c.slice(0,3))-Math.min(...c.slice(0,3))<.20).length/samples.length;
   if(transparent<.65&&paper<.82){inventory.push({file:p,status:'non-paper-or-review',paper:+paper.toFixed(2),transparent:+transparent.toFixed(2)});continue;}
   const already=transparent>=.65;
   const white=[0,1,2].map(k=>{const values=samples.map(c=>c[k]).sort((a,b)=>a-b);return Math.max(.90,values[Math.floor(values.length*.8)]||1);});
   const day=Buffer.alloc(rgba.length),night=Buffer.alloc(rgba.length);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=(y*w+x)*4,c=[rgba[i]/255,rgba[i+1]/255,rgba[i+2]/255],a=rgba[i+3]/255;
     const neutral=c.map((v,k)=>clamp(v/white[k]*1.004)),m=Math.min(...neutral);
     const edge=clamp(x/(w*.035))*clamp((w-1-x)/(w*.035))*clamp(y/(h*.035))*clamp((h-1-y)/(h*.035));
     const ink=already?a:(1-m)*a;
     for(let k=0;k<3;k++)day[i+k]=already?rgba[i+k]:(m<1?byte((neutral[k]-m)/(1-m)):0);
     day[i+3]=byte(ink*edge);
     const lum=.2126*neutral[0]+.7152*neutral[1]+.0722*neutral[2];
     const density=clamp(1.55*Math.pow(clamp(1.43-1.5*lum),.76))*a;
     night[i]=208;night[i+1]=170;night[i+2]=114;night[i+3]=byte(density*edge);
   }
   const rel=(p.startsWith('assets/lotus/')?p.slice('assets/lotus/'.length):'external/'+p.slice('assets/'.length)).replace(/\.[^.]+$/,'.webp');
   const d=save(base+'/day/'+rel,day,w,h),n=save(base+'/night/'+rel,night,w,h);
   next[key]={source,day:d,night:n};inventory.push({file:p,status:'prepared'});
 }catch(e){inventory.push({file:p,status:'error',message:String(e.message).slice(0,250)});}
}
fs.writeFileSync(manifestPath,JSON.stringify({version:1,images:next},null,2)+'\n');
const summary={total:inventory.length,prepared:Object.keys(next).length,byStatus:{}};
for(const i of inventory)summary.byStatus[i.status]=(summary.byStatus[i.status]||0)+1;
fs.writeFileSync(base+'/inventory.json',JSON.stringify({summary,files:inventory},null,2)+'\n');
console.log('EBS_ALPHA_SUMMARY '+JSON.stringify(summary));
if(inventory.some(i=>i.status==='error'))process.exitCode=1;
