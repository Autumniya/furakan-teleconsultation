import assert from 'assert';
const mod = await import(new URL('../functions/app/api/[name].js', import.meta.url));
const h = mod.onRequest || mod.onRequestPost;
let seen=null; globalThis.fetch=async(u,o)=>{seen={u:String(u),o}; return new Response('{"status":true,"data":[]}',{status:200,headers:{'content-type':'application/json'}})};
const call=(name,env,method='POST',body='a=1')=>h({request:new Request('https://furakan.donniya.in/app/api/'+name,{method,body:method==='POST'?body:undefined,headers:{'content-type':'application/x-www-form-urlencoded'}}),env,params:{name}});
const E={FURAKAN_SERVER:'https://srv.example/',FURAKAN_APP_KEY:'k'};
let r=await call('fetchFacilities',E); assert.equal(r.status,200); assert.equal(seen.u,'https://srv.example/api/user/fetchFacilities'); 
const hd=new Headers(seen.o.headers); assert.equal(hd.get('apikey'),'k');
seen=null; r=await call('fetchMyUserDetails',E); assert(r.status>=400&&seen===null,'not on the list must be refused');
r=await call('fetchFacilities',{}); let j=await r.json(); assert.equal(j.code,1);
r=await call('fetchFacilities',{FURAKAN_SERVER:'https://srv.example'}); j=await r.json(); assert.equal(j.code,1,'missing key');
r=await call('fetchFacilities',{...E,FURAKAN_SERVER:'https://furakan.donniya.in'}); j=await r.json(); assert.equal(j.code,2);
seen=null; r=await call('fetchFacilities',E,'POST','x'.repeat(3000)); assert(r.status>=400&&seen===null,'long body');
if(mod.onRequest){seen=null; r=await call('fetchFacilities',E,'GET'); assert(r.status>=400&&seen===null,'GET');}
globalThis.fetch=async()=>{throw new Error('down')}; r=await call('fetchFacilities',E); j=await r.json(); assert.equal(j.code,3);
const txt=JSON.stringify(j); assert(!txt.includes('srv.example'));
seen=null; globalThis.fetch=async(u,o)=>{seen={u:String(u),o}; return new Response('{"status":true,"data":{}}',{status:200})};
for (const name of ['fetchDirectoryDoctor','followDoctor','fetchFollowedDoctors']) { r=await call(name,E); assert.equal(r.status,200,name); assert.equal(seen.u,'https://srv.example/api/user/'+name); }
console.log('function ok');
