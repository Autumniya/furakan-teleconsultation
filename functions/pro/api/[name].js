// What the doctors' web app (/pro/) asks the Furakan server. The server's
// address and the key stay here, in two Cloudflare variables:
// FURAKAN_SERVER and FURAKAN_APP_KEY. The doctor's sign-in proof (the
// Authorization header) is passed on as it is: the server checks it.
// Only the addresses listed below pass.

const ALLOWED = new Set([
  'doctorRegistration',
  'fetchPosts',
  'trackPost',
  'fetchReplacementRequests',
  'fetchMyReplacementRequests',
  'acceptReplacementRequest',
  'withdrawReplacementAcceptance',
  'cancelReplacementRequest',
  'reportReplacementRequest',
  'fetchPatientConversations',
  'fetchPatientConversation',
  'replyToPatient',
  'fetchVisibility',
]);

const answer = (status, message, code) => new Response(
  JSON.stringify({ status: false, message, code }),
  { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } },
);

const unavailable = (code) => answer(503, 'Le service ne répond pas. Réessayez dans quelques minutes.', code);

export async function onRequest({ request, env, params }) {
  if (request.method !== 'POST') return answer(405, 'Méthode refusée.', 0);
  if (!ALLOWED.has(params.name)) return answer(404, 'Adresse inconnue.', 0);

  // Same codes as the public pages: 1 a variable is missing, 2 the address
  // is wrong, 3 the server could not be reached.
  const address = (env.FURAKAN_SERVER || '').trim();
  if (!address || !env.FURAKAN_APP_KEY) return unavailable(1);
  let server;
  try {
    server = new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`).origin;
  } catch (e) {
    return unavailable(2);
  }
  if (server === new URL(request.url).origin) return unavailable(2);

  const body = await request.text();
  if (body.length > 8000) return answer(413, 'Demande trop longue.', 0);

  let reply;
  try {
    reply = await fetch(`${server}/api/${params.name}`, {
      method: 'POST',
      headers: {
        apikey: env.FURAKAN_APP_KEY.trim(),
        authorization: request.headers.get('authorization') || '',
        accept: 'application/json',
        'content-type': 'application/x-www-form-urlencoded',
      },
      body,
    });
  } catch (e) {
    return unavailable(3);
  }
  if (reply.status >= 500) return unavailable(reply.status);

  return new Response(reply.body, {
    status: reply.status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
