import assert from 'assert';
const { onRequest } = await import(new URL('../functions/pro/api/[name].js', import.meta.url));
let seen = null;
globalThis.fetch = async (url, options) => {
  seen = { url: String(url), headers: new Headers(options.headers), body: options.body };
  return new Response('{"status":false,"message":"Session expirée. Reconnectez-vous.","code":"auth"}', { status: 401 });
};
const env = { FURAKAN_SERVER: 'https://srv.example/', FURAKAN_APP_KEY: 'k' };
const call = (name, method = 'POST', body = 'doctor_id=7', e = env) => onRequest({
  request: new Request('https://furakan.donniya.in/pro/api/' + name, {
    method, body: method === 'POST' ? body : undefined,
    headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: 'Bearer proof' },
  }),
  env: e, params: { name },
});

// The doctor's proof and the app key both reach the server; its refusal comes back as it is.
let reply = await call('fetchPosts');
assert.equal(seen.url, 'https://srv.example/api/fetchPosts');
assert.equal(seen.headers.get('authorization'), 'Bearer proof');
assert.equal(seen.headers.get('apikey'), 'k');
assert.equal(seen.body, 'doctor_id=7');
assert.equal(reply.status, 401);
assert.equal((await reply.json()).code, 'auth');

// Nothing else passes: no payment, no account deletion, no admin address.
for (const name of ['startPayment', 'deleteDoctorAccount', 'updateDoctorDetails', 'submitDoctorWithdrawRequest', '../admin']) {
  seen = null;
  reply = await call(name);
  assert(reply.status >= 400 && seen === null, name);
}
seen = null;
assert((await call('fetchPosts', 'GET')).status >= 400 && seen === null);
assert((await call('fetchPosts', 'POST', 'x'.repeat(9000))).status >= 400 && seen === null);
assert.equal((await (await call('fetchPosts', 'POST', 'a=1', {})).json()).code, 1);
console.log('pro function ok');
