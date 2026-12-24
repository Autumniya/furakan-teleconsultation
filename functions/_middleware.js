// Shows the public pages kept on the Furakan server under this website's
// address: announcements, doctors' pages, the two forms, payment return and
// legal texts. Everything else stays a file of this site.
//
// The server's address is not written here. It is the variable FURAKAN_SERVER
// in Cloudflare: Pages, Settings, Variables and Secrets.

const PAGES = [
  /^\/dr\/[\w-]+(\/contact\/(call|whatsapp))?$/,
  /^\/annonce\/[\w-]+$/,
  /^\/publier$/,
  /^\/publier\/suivi\/[\w-]+(\/payer)?$/,
  /^\/structures$/,
  /^\/paiement\/retour$/,
  /^\/(termsOfUse|privacypolicy)$/,
];

// The code tells what to repair, without naming the server:
// 1  FURAKAN_SERVER is not set for this deployment
// 2  FURAKAN_SERVER is not an address, or is the address of this website
// 3  the server could not be reached
// 5xx  the server answered with this error
const unavailable = (code) => new Response(
  '<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  + '<title>Page indisponible | Furakan</title><body style="font:17px/1.6 system-ui,sans-serif;max-width:34em;margin:15vh auto;padding:0 20px">'
  + '<h1 style="font-size:26px">Cette page ne répond pas</h1><p>Réessayez dans quelques minutes. Si cela continue, écrivez à '
  + '<a href="mailto:support.furakan@donniya.in">support.furakan@donniya.in</a>.</p><p><a href="/">Aller à l’accueil</a></p>'
  + `<p style="font-size:14px;color:#666">Code ${code}</p>`,
  { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
);

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  if (!PAGES.some((page) => page.test(path))) return next();
  if (!['GET', 'HEAD', 'POST'].includes(request.method)) return new Response(null, { status: 405 });
  const address = (env.FURAKAN_SERVER || '').trim();
  if (!address) return unavailable(1);

  let server;
  try {
    server = new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`).origin;
  } catch (e) {
    return unavailable(2);
  }
  if (server === url.origin) return unavailable(2);

  const headers = new Headers();
  for (const name of ['accept', 'accept-language', 'content-type', 'cookie', 'origin', 'referer', 'user-agent']) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  headers.set('X-Furakan-Site', '1');
  headers.set('X-Furakan-Visitor', request.headers.get('CF-Connecting-IP') || '');

  let answer;
  try {
    answer = await fetch(server + path + url.search, {
      method: request.method,
      headers,
      body: request.method === 'POST' ? request.body : undefined,
      redirect: 'manual',
    });
  } catch (e) {
    return unavailable(3);
  }
  if (answer.status >= 502) return unavailable(answer.status);

  const page = new Response(answer.body, answer);
  page.headers.delete('x-powered-by');
  const location = page.headers.get('location');
  if (location && location.startsWith(server)) {
    page.headers.set('location', url.origin + location.slice(server.length));
  }
  return page;
}
