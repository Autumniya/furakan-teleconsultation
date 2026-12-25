import {onRequest} from '../functions/_middleware.js'; import assert from 'assert';
const go=async(v,f,p='/structures')=>{globalThis.fetch=f;const r=await onRequest({request:new Request('https://furakan.donniya.in'+p),env:{FURAKAN_SERVER:v},next:()=>new Response('file')});return [r.status,(await r.text()).match(/Code \d+/)?.[0]??'page']};
const ok=async u=>new Response('hello '+u);
assert.deepEqual(await go(undefined,ok),[503,'Code 1']);assert.deepEqual(await go('  ',ok),[503,'Code 1']);
assert.deepEqual(await go('https://furakan.donniya.in/',ok),[503,'Code 2']);assert.deepEqual(await go('ht tp://x y',ok),[503,'Code 2']);
let seen;assert.deepEqual(await go(' srv.test/ ',async u=>{seen=u;return new Response('x')}),[200,'page']);assert.equal(seen,'https://srv.test/structures');
assert.deepEqual(await go('https://srv.test',async()=>{throw 1}),[503,'Code 3']);assert.deepEqual(await go('https://srv.test',async()=>new Response('',{status:522})),[503,'Code 522']);
assert.deepEqual(await go(undefined,ok,'/index.html'),[200,'page']);console.log('ok')
