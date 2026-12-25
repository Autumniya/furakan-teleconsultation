'use strict';
// Furakan Dr in a browser, for doctors who already have an account:
// announcements, replacements, messages from patients, visibility.
// Sign-up, payments, publishing, opinions and ChatDoc stay in the app.
//
// Nothing the server sends is kept on the device: only the sign-in is.

const view = document.getElementById('view');
const tabs = document.getElementById('tabs');
const sheet = document.getElementById('sheet');
const PLAY = 'https://play.google.com/store/apps/details?id=com.ari.furakandr.furakan_dr';

// The public key of the Firebase project, the same one the Android app
// carries. It names the project; it gives no right by itself.
const FIREBASE_KEY = 'AIzaSyDDAMxxo5es9fYBdtYg1TWkiF-O6JaptJg';
const IDENTITY = 'https://identitytoolkit.googleapis.com/v1/accounts:';

// ------------------------------------------------------------- helpers

const store = {
  get() {
    try {
      return JSON.parse(localStorage.getItem('fkdr_session') || 'null');
    } catch (e) {
      return null;
    }
  },
  set(value) {
    try {
      if (value) localStorage.setItem('fkdr_session', JSON.stringify(value));
      else localStorage.removeItem('fkdr_session');
    } catch (e) { /* private browsing: the session lasts as long as the page */ }
  },
};

/** Who is signed in: { email, refresh, token, expires, id, name, number }. */
let session = store.get();

/** Builds an element. Texts are always set as text, never as HTML. */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const kid of kids.flat(3)) {
    if (kid != null && kid !== false) el.append(kid);
  }
  return el;
}

/** Puts [kids] in [el], in place of what it held. */
function fill(el, ...kids) {
  el.replaceChildren(...kids.flat(3).filter((kid) => kid != null && kid !== false));
}

const digits = (phone) => String(phone || '').replace(/[^0-9+]/g, '');
const tel = (phone) => 'tel:' + digits(phone);
const webLink = (url) => (/^https?:\/\//i.test(url || '') ? url : null);
const empty = (text) => h('p', { class: 'empty' }, text);
const NO_NETWORK = 'Le service ne répond pas. Vérifiez la connexion, puis réessayez.';

/** "20/12/2026" from "2026-12-20". */
function day(raw) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw || '');
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

/** "20/12 à 14:05" from a date of the server. */
function moment(raw) {
  const date = new Date(String(raw || '').replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function amount(value, currency) {
  const number = Number(value);
  if (!value || Number.isNaN(number)) return '';
  return `${Math.round(number).toLocaleString('fr-FR')} ${currency || 'FCFA'}`;
}

function act(label, href, props) {
  return h('a', { class: 'act', href, ...(props || {}) }, label);
}

function button(label, onclick, kind) {
  return h('button', { type: 'button', class: 'act' + (kind ? ' ' + kind : ''), onclick }, label);
}

function chip(label, pressed, onclick) {
  return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(pressed), onclick }, label);
}

/** Asks before an action that others will see. Resolves to true on "yes". */
function confirmSheet(title, text, yes) {
  return new Promise((resolve) => {
    const close = (value) => {
      if (sheet.close) sheet.close();
      else sheet.removeAttribute('open');
      resolve(value);
    };
    fill(sheet,
      h('h2', null, title),
      h('p', null, text),
      h('div', { class: 'acts' }, button(yes, () => close(true), 'full'), button('Retour', () => close(false))));
    if (sheet.showModal) sheet.showModal();
    else sheet.setAttribute('open', '');
  });
}

// ------------------------------------------------------- sign-in proof

async function firebase(action, body) {
  const reply = await fetch(`${IDENTITY}${action}?key=${FIREBASE_KEY}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await reply.json();
  if (!reply.ok) throw new Error((json.error && json.error.message) || 'ERROR');
  return json;
}

/** What Firebase answers, in words a doctor can act on. */
function signInError(code) {
  if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL|MISSING_PASSWORD/.test(code)) {
    return 'Adresse e-mail ou mot de passe incorrect.';
  }
  if (/TOO_MANY_ATTEMPTS/.test(code)) return 'Trop d’essais. Réessayez dans quelques minutes.';
  if (/USER_DISABLED/.test(code)) return 'Ce compte est désactivé. Écrivez à support.furakan@donniya.in.';
  return NO_NETWORK;
}

/** The current proof, renewed when it is about to end. Null when signed out. */
async function proof() {
  if (!session) return null;
  if (session.token && session.expires > Date.now() + 60000) return session.token;
  const reply = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE_KEY}`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: session.refresh }),
  });
  if (reply.status === 400) {
    // The password changed or the account was closed: sign in again.
    signOut();
    return null;
  }
  const json = await reply.json();
  if (!reply.ok || !json.id_token) throw new Error('refresh');
  session = { ...session, token: json.id_token, refresh: json.refresh_token || session.refresh, expires: Date.now() + Number(json.expires_in || 3600) * 1000 };
  store.set(session);
  return session.token;
}

class Refused extends Error {}

/** Asks the server. Throws Refused with the server's words, or Error. */
async function api(name, body, withToken) {
  const token = withToken || await proof();
  if (!token) throw new Refused('Session expirée. Reconnectez-vous.');
  const fields = new URLSearchParams();
  if (session && session.id) fields.set('doctor_id', session.id);
  for (const [key, value] of Object.entries(body || {})) {
    if (value !== '' && value != null) fields.set(key, value);
  }
  const reply = await fetch('/pro/api/' + name, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: 'Bearer ' + token },
    body: fields,
  });
  const json = await reply.json();
  if (reply.status === 401) {
    signOut();
    throw new Refused((json && json.message) || 'Session expirée. Reconnectez-vous.');
  }
  if (!json || json.status !== true) {
    if (json && json.code != null && reply.status >= 500) {
      // 1: a Cloudflare variable is missing, 2: wrong server address, 3: server unreachable.
      lastCode = json.code;
      throw new Error('down');
    }
    throw new Refused((json && json.message) || 'La demande a été refusée.');
  }
  return json.data;
}

let lastCode = null;
const said = (error) => (error instanceof Refused ? error.message : NO_NETWORK + (lastCode ? ` (Code ${lastCode})` : ''));

function signOut() {
  session = null;
  store.set(null);
  route();
}

// -------------------------------------------------------------- sign in

function signIn() {
  const email = h('input', { class: 'field', type: 'email', id: 'email', autocomplete: 'username', required: true, inputmode: 'email' });
  const password = h('input', { class: 'field', type: 'password', id: 'password', autocomplete: 'current-password', required: true });
  const message = h('div', { role: 'alert' });
  const send = h('button', { type: 'submit', class: 'act full' }, 'Se connecter');
  const say = (text, kind) => fill(message, text && h('p', { class: kind || 'error' }, text));

  async function submit(event) {
    event.preventDefault();
    say('');
    send.disabled = true;
    try {
      const mail = email.value.trim();
      let signed;
      try {
        signed = await firebase('signInWithPassword', { email: mail, password: password.value, returnSecureToken: true });
      } catch (error) {
        say(error instanceof TypeError ? NO_NETWORK : signInError(error.message));
        return;
      }
      const account = await firebase('lookup', { idToken: signed.idToken });
      if (!(account.users && account.users[0] && account.users[0].emailVerified)) {
        say('Confirmez d’abord votre adresse e-mail : ouvrez le lien reçu par e-mail. L’application Furakan Dr peut vous le renvoyer.');
        return;
      }
      let doctor;
      try {
        doctor = await api('doctorRegistration',
          { identity: mail, is_login: 1, device_type: 1, device_token: 'web' }, signed.idToken);
      } catch (error) {
        say(error instanceof Refused
          ? 'Aucun compte médecin pour cette adresse. Créez votre compte dans l’application Furakan Dr.'
          : said(error));
        return;
      }
      session = {
        email: mail, refresh: signed.refreshToken, token: signed.idToken,
        expires: Date.now() + Number(signed.expiresIn || 3600) * 1000,
        id: doctor.id, name: doctor.name || '', number: doctor.doctor_number || '',
      };
      store.set(session);
      location.hash = '#annonces';
      route();
    } catch (error) {
      say(NO_NETWORK);
    } finally {
      send.disabled = false;
    }
  }

  async function forgot() {
    const mail = email.value.trim();
    if (!mail) {
      say('Écrivez d’abord votre adresse e-mail.');
      email.focus();
      return;
    }
    try {
      await firebase('sendOobCode', { requestType: 'PASSWORD_RESET', email: mail });
    } catch (error) {
      if (error instanceof TypeError) {
        say(NO_NETWORK);
        return;
      }
    }
    // The same words whether the address has an account or not.
    say('Si un compte existe pour cette adresse, un e-mail pour choisir un nouveau mot de passe vient d’être envoyé.', 'done');
  }

  fill(view, h('form', { class: 'form', onsubmit: submit },
    h('h2', null, 'Connexion'),
    h('p', { class: 'note' }, 'Avec l’adresse e-mail et le mot de passe de votre compte Furakan Dr.'),
    h('label', { for: 'email' }, 'Adresse e-mail'), email,
    h('label', { for: 'password' }, 'Mot de passe'), password,
    message,
    send,
    h('p', { class: 'acts' }, h('button', { type: 'button', class: 'link', onclick: forgot }, 'Mot de passe oublié')),
    h('p', { class: 'note' }, 'Pas encore de compte ? L’inscription se fait dans l’',
      h('a', { href: PLAY, target: '_blank', rel: 'noopener' }, 'application Furakan Dr'), '.')));
}

// -------------------------------------------------------- announcements

const POST_TYPES = { 1: 'Événement', 2: 'Offre d’emploi', 3: 'Clinique', 4: 'Formation' };
let postType = '';

function announcements() {
  const mine = turn;
  const filters = h('div', { class: 'chips' });
  const list = h('div', null, empty('Chargement…'));

  function card(post) {
    const track = (action) => { api('trackPost', { post_id: post.id, action }).catch(() => {}); };
    const author = post.author && post.author.name ? 'Dr ' + post.author.name : null;
    const sub = [POST_TYPES[post.type], post.organisation || author, post.city, day(post.event_date)].filter(Boolean).join(' · ');
    return h('details', { class: 'card', ontoggle: (event) => { if (event.target.open) track('view'); } },
      h('summary', null, post.title, h('span', { class: 'sub' }, sub)),
      post.verified_by && h('p', { class: 'ok' }, post.verified_by === 'doctor' ? 'Publiée par un médecin vérifié' : 'Structure vérifiée par Furakan'),
      h('p', { class: 'text' }, post.body),
      webLink(post.image_url) && h('img', { class: 'poster', src: post.image_url, alt: '', loading: 'lazy' }),
      h('div', { class: 'acts' },
        post.contact_phone && act('Appeler', tel(post.contact_phone), { onclick: () => track('contact') }),
        webLink(post.contact_link) && act('Ouvrir le lien', post.contact_link, { onclick: () => track('contact'), target: '_blank', rel: 'noopener' })));
  }

  async function load() {
    fill(filters, chip('Tout', postType === '', () => { postType = ''; load(); }),
      Object.entries(POST_TYPES).map(([type, label]) => chip(label, postType === type, () => { postType = type; load(); })));
    fill(list, empty('Chargement…'));
    const asked = postType;
    try {
      const posts = await api('fetchPosts', { start: 0, count: 50, type: postType });
      if (mine !== turn || asked !== postType) return;
      fill(list, posts.length === 0 ? empty('Aucune annonce pour le moment.') : posts.map(card));
    } catch (error) {
      if (mine === turn) fill(list, empty(said(error)));
    }
  }

  fill(view, filters, list,
    h('p', { class: 'note' }, 'Pour publier une annonce, ouvrez l’application Furakan Dr.'));
  load();
}

// --------------------------------------------------------- replacements

const REQUEST_STATUS = { 0: 'Ouverte', 1: 'Pourvue', 2: 'Annulée' };
let ownRequests = false;

function replacements() {
  const mine = turn;
  const filters = h('div', { class: 'chips' });
  const message = h('div', { role: 'alert' });
  const list = h('div');

  async function run(name, request, question) {
    if (question && !await confirmSheet(...question)) return;
    fill(message);
    try {
      await api(name, { request_id: request.id });
      load();
    } catch (error) {
      if (mine === turn) fill(message, h('p', { class: 'error' }, said(error)));
    }
  }

  function person(label, doctor) {
    if (!doctor || !doctor.name) return null;
    return [
      h('p', { class: 'tagname' }, label),
      h('p', null, 'Dr ' + doctor.name, doctor.designation ? ' · ' + doctor.designation : ''),
      doctor.phone && h('div', { class: 'acts' }, act('Appeler', tel(doctor.phone))),
    ];
  }

  function card(request) {
    const open = Number(request.status) === 0;
    const hours = [request.start_time, request.end_time].filter(Boolean).map((time) => String(time).slice(0, 5)).join(' – ');
    const pay = amount(request.pay_amount, request.currency);
    return h('article', { class: 'card' },
      h('h2', null, request.clinic_name || 'Remplacement'),
      h('p', { class: 'sub' }, [request.city, day(request.date), hours].filter(Boolean).join(' · ')),
      h('div', { class: 'tags' },
        request.is_urgent && h('span', { class: 'tag urgent' }, 'URGENT'),
        request.category_title && h('span', { class: 'tag' }, request.category_title),
        pay && h('span', { class: 'tag' }, pay),
        (request.is_mine || !open) && h('span', { class: 'tag' }, REQUEST_STATUS[request.status] || '')),
      request.note && h('p', { class: 'text' }, request.note),
      request.handover_note && [h('p', { class: 'tagname' }, 'Note de passation'), h('p', { class: 'text' }, request.handover_note)],
      request.is_mine ? person('Médecin qui remplace', request.accepted_doctor) : person('Demande de', request.poster),
      request.accepted_by_me && h('p', { class: 'ok' }, 'Vous avez accepté ce remplacement.'),
      h('div', { class: 'acts' },
        !request.is_mine && open && !request.accepted_by_me && button('Accepter', () => run('acceptReplacementRequest', request,
          ['Accepter ce remplacement ?', 'Le médecin qui a fait la demande sera prévenu et verra votre numéro.', 'Accepter']), 'full'),
        request.accepted_by_me && Number(request.status) === 1 && button('Me désister', () => run('withdrawReplacementAcceptance', request,
          ['Vous désister ?', 'Le médecin qui a fait la demande sera prévenu et la demande sera de nouveau ouverte.', 'Me désister'])),
        !request.is_mine && open && h('button', { type: 'button', class: 'link', onclick: async () => {
          if (!await confirmSheet('Signaler cette demande ?', 'L’équipe Furakan est prévenue. À faire pour une demande fausse, abusive ou qui n’est pas un remplacement.', 'Signaler')) return;
          try {
            await api('reportReplacementRequest', { request_id: request.id });
            fill(message, h('p', { class: 'done' }, 'Signalement envoyé. Merci.'));
          } catch (error) {
            fill(message, h('p', { class: 'error' }, said(error)));
          }
        } }, 'Signaler'),
        request.is_mine && open && button('Annuler la demande', () => run('cancelReplacementRequest', request,
          ['Annuler cette demande ?', 'Elle ne sera plus proposée aux autres médecins.', 'Annuler la demande']))));
  }

  async function load() {
    fill(filters, chip('Demandes', !ownRequests, () => { ownRequests = false; load(); }),
      chip('Mes demandes', ownRequests, () => { ownRequests = true; load(); }));
    fill(list, empty('Chargement…'));
    const asked = ownRequests;
    try {
      const requests = await api(ownRequests ? 'fetchMyReplacementRequests' : 'fetchReplacementRequests', { start: 0, count: 50 });
      if (mine !== turn || asked !== ownRequests) return;
      fill(list, requests.length === 0
        ? empty(ownRequests ? 'Vous n’avez fait aucune demande.' : 'Aucune demande de remplacement pour le moment.')
        : requests.map(card));
    } catch (error) {
      if (mine === turn) fill(list, empty(said(error)));
    }
  }

  fill(view, filters, message, list,
    h('p', { class: 'note' }, 'Pour faire une demande de remplacement ou donner vos jours libres, ouvrez l’application Furakan Dr.'));
  load();
}

// ------------------------------------------------------------- patients

function patients(conversationId) {
  if (conversationId) return thread(conversationId);
  const mine = turn;
  const list = h('div', null, empty('Chargement…'));

  const card = (item) => h('a', { class: 'card', href: '#patients/' + item.id },
    h('div', { class: 'who' },
      h('div', { class: 'grow' },
        h('h2', null, item.patient_name || 'Patient'),
        h('p', { class: 'sub one-line' }, item.last_message || ''),
        h('p', { class: 'sub' }, moment(item.last_message_at), item.is_blocked ? ' · Bloqué' : '')),
      Number(item.unread) > 0 && h('span', { class: 'badge' }, String(item.unread))));

  fill(view, list);
  api('fetchPatientConversations', { start: 0, count: 30 }).then((items) => {
    if (mine !== turn) return;
    fill(list, items.length === 0 ? empty('Aucun message de patient pour le moment.') : items.map(card));
  }).catch((error) => {
    if (mine === turn) fill(list, empty(said(error)));
  });
}

function thread(conversationId) {
  const mine = turn;
  const messages = h('div', { class: 'thread' }, empty('Chargement…'));
  const message = h('div', { role: 'alert' });
  const box = h('textarea', { rows: 1, maxlength: 2000, placeholder: 'Votre réponse', 'aria-label': 'Votre réponse' });
  const send = h('button', { type: 'submit', class: 'act full' }, 'Envoyer');
  const form = h('form', { class: 'reply', hidden: true, onsubmit: reply }, box, send);

  const bubble = (item) => h('div', { class: 'bubble' + (item.from_doctor ? ' mine' : '') },
    item.body || '',
    webLink(item.attachment_url) && h('a', { href: item.attachment_url, target: '_blank', rel: 'noopener' }, 'Voir l’image jointe'),
    h('small', null, moment(item.created_at)));

  async function load(toEnd) {
    try {
      const data = await api('fetchPatientConversation', { conversation_id: conversationId });
      if (mine !== turn) return;
      const blocked = data.conversation && data.conversation.is_blocked;
      document.getElementById('title').textContent = (data.conversation && data.conversation.patient_name) || 'Patient';
      fill(messages, (data.messages || []).length === 0 ? empty('Aucun message.') : data.messages.map(bubble),
        blocked && h('p', { class: 'note' }, 'Vous avez bloqué ce patient. Débloquez-le dans l’application pour répondre.'));
      form.hidden = Boolean(blocked);
      if (toEnd) window.scrollTo(0, document.body.scrollHeight);
    } catch (error) {
      if (mine === turn) fill(messages, empty(said(error)));
    }
  }

  async function reply(event) {
    event.preventDefault();
    const text = box.value.trim();
    if (!text) return;
    fill(message);
    send.disabled = true;
    try {
      await api('replyToPatient', { conversation_id: conversationId, body: text });
      if (mine !== turn) return;
      box.value = '';
      await load(true);
    } catch (error) {
      if (mine === turn) fill(message, h('p', { class: 'error' }, said(error)));
    } finally {
      send.disabled = false;
    }
  }

  fill(view,
    h('p', { class: 'acts' }, h('a', { class: 'link', href: '#patients' }, '‹ Tous les messages'),
      h('button', { type: 'button', class: 'link', onclick: () => load(true) }, 'Actualiser')),
    messages, message, form);
  load(true);
}

// -------------------------------------------------------------- profile

function profile() {
  const mine = turn;
  const body = h('div', null, empty('Chargement…'));

  function show(info) {
    const listed = info.is_listed && info.listed_until;
    const stats = info.stats || {};
    const copied = h('span', { class: 'sub', role: 'status' });
    const share = async () => {
      try {
        if (navigator.share) await navigator.share({ title: 'Dr ' + session.name, url: info.profile_url });
        else {
          await navigator.clipboard.writeText(info.profile_url);
          copied.textContent = 'Lien copié.';
        }
      } catch (e) { /* the doctor closed the share sheet */ }
    };
    fill(body,
      h('article', { class: 'card' },
        h('h2', null, 'Annuaire des patients'),
        h('p', { class: listed ? 'ok' : 'sub' }, listed
          ? `Votre fiche est visible jusqu’au ${day(info.listed_until)}.`
          : 'Votre fiche n’est pas visible des patients.'),
        (info.missing_profile || []).length > 0 && h('p', { class: 'error' }, 'Votre fiche est incomplète : complétez-la dans l’application pour être visible.'),
        Number(info.unread_patient_messages) > 0 && h('p', null, h('a', { href: '#patients' }, `Messages de patients non lus : ${info.unread_patient_messages}`)),
        webLink(info.profile_url) && h('div', { class: 'acts' },
          act('Voir ma fiche', info.profile_url, { target: '_blank', rel: 'noopener' }),
          button('Partager le lien', share), copied)),
      h('article', { class: 'card' },
        h('h2', null, 'Mon activité, 30 derniers jours'),
        h('div', { class: 'stats' },
          [['profile_views', 'Vues dans l’annuaire'], ['contact_taps', 'Appels et WhatsApp'], ['followers', 'Patients qui me suivent'], ['link_opens', 'Ouvertures du lien']]
            .map(([key, label]) => h('div', null, h('strong', null, String(stats[key] || 0)), h('span', null, label))))));
  }

  fill(view,
    h('article', { class: 'card' },
      h('h2', null, session.name ? 'Dr ' + session.name : 'Mon compte'),
      h('p', { class: 'sub' }, [session.number, session.email].filter(Boolean).join(' · '))),
    body,
    h('p', { class: 'note' }, 'Paiements, publication d’annonces, avis entre confrères et ChatDoc : dans l’',
      h('a', { href: PLAY, target: '_blank', rel: 'noopener' }, 'application Furakan Dr'), '.'),
    h('div', { class: 'acts' }, button('Se déconnecter', signOut)));

  api('fetchVisibility', {}).then((info) => {
    if (mine === turn) show(info || {});
  }).catch((error) => {
    if (mine === turn) fill(body, empty(said(error)));
  });
}

// ------------------------------------------------------ tabs and install

const TABS = {
  annonces: ['Annonces', announcements],
  remplacements: ['Remplacements', replacements],
  patients: ['Messages de patients', patients],
  profil: ['Profil', profile],
};
let turn = 0;

function route() {
  turn++;
  view.replaceChildren();
  tabs.hidden = !session;
  if (!session) {
    document.getElementById('title').textContent = 'Furakan Dr';
    signIn();
    return;
  }
  const [wanted, detail] = location.hash.slice(1).split('/');
  const name = TABS[wanted] ? wanted : 'annonces';
  document.getElementById('title').textContent = TABS[name][0];
  for (const link of tabs.querySelectorAll('a')) {
    if (link.dataset.tab === name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  TABS[name][1](detail);
  window.scrollTo(0, 0);
}

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const installButton = document.getElementById('install');
let installOffer = null;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installOffer = event;
  installButton.hidden = false;
});
window.addEventListener('appinstalled', () => { installButton.hidden = true; });
if (isIos && !installed) installButton.hidden = false;

installButton.addEventListener('click', async () => {
  if (installOffer) {
    installOffer.prompt();
    await installOffer.userChoice;
    installOffer = null;
    installButton.hidden = true;
    return;
  }
  fill(sheet,
    h('h2', null, 'Installer Furakan Dr sur l’iPhone'),
    h('ol', null,
      h('li', null, 'Ouvrez cette page dans Safari.'),
      h('li', null, 'Touchez le bouton Partager.'),
      h('li', null, 'Choisissez « Sur l’écran d’accueil ».')),
    button('Fermer', () => sheet.close(), 'full'));
  if (sheet.showModal) sheet.showModal();
  else sheet.setAttribute('open', '');
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

window.addEventListener('hashchange', route);
route();
