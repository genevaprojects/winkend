import {cp,readFile,writeFile,rm} from 'node:fs/promises';
const anon=process.env.WINKEND_GROWTH_ANON;
if(anon){
 const claims=JSON.parse(Buffer.from(anon.split('.')[1]||'','base64url').toString());
 if(claims.role!=='anon'||claims.ref!=='brsiyimlssjpuaqgudqx'||!/^[a-zA-Z0-9._-]+$/.test(anon))throw Error('Only the designated public campaign key is supported.');
}
await rm('dist',{recursive:true,force:true});
await cp('public','dist',{recursive:true});
if(anon){
 const js=await readFile('dist/growth.js','utf8');
 await writeFile('dist/growth.js',js.replace('__PUBLIC_GROWTH_ANON__',anon));
}else console.log('Static build without campaign email or metrics.');
