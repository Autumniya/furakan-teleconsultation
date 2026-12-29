'use strict';
// Furakan for patients, in a browser: doctors, places and exams, health
// announcements, emergency numbers. Installable on Android and iPhone.
// Nothing about the patient is sent: no account, no name, no position.
// Following a doctor only sends a random key made on this phone.

const view = document.getElementById('view');
const PLAY = 'https://play.google.com/store/apps/details?id=com.ari.furakanpt.furakan';

// The numbers the Android app lists. A country is added once its numbers
// have been checked.
const EMERGENCY = {
  ML: ['Mali', [
    ['N° Vert Sécurité', '80331'], ['Police', '80 00 11 15'], ['Centre de secours', '80 00 11 11'],
    ['Gendarmerie', '80 00 11 14'], ['Garde Nationale', '80 00 11 25'], ['Protection Civile', '80 00 12 01'],
    ['Violences basées sur le genre', '80 333'], ['Hôpital du Point G', '20 22 50 02'],
    ['Hôpital Gabriel Touré', '20 22 27 12'], ['Clinique Pasteur', '20 29 10 10'],
    ['Centre médico-social de Bamako', '20 22 50 72'], ['Ambulance de l’Ordre de Malte', '76 29 14 70'],
  ]],
  CI: ['Côte d’Ivoire', [
    ['Ambulance (SAMU)', '185'], ['Sapeurs-pompiers', '180'], ['Police', '110'], ['Police', '111'], ['Police', '170'],
  ]],
};

// ------------------------------------------------------------- helpers

const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem('fk_' + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('fk_' + key, JSON.stringify(value));
    } catch (e) { /* private browsing or a full phone: the app works without */ }
  },
};

/** Builds an element. Texts are always set as text, never as HTML. */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const kid of kids.flat()) {
    if (kid != null && kid !== false) el.append(kid);
  }
  return el;
}

/** Puts [kids] in [el], in place of what it held. Arrays are opened; null and false are left out. */
function fill(el, ...kids) {
  el.replaceChildren(...kids.flat(3).filter((kid) => kid != null && kid !== false));
}

async function api(name, body) {
  const fields = new URLSearchParams();
  for (const [key, value] of Object.entries(body || {})) {
    if (value !== '' && value != null) fields.set(key, value);
  }
  const reply = await fetch('/app/api/' + name, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: fields,
  });
  const json = await reply.json();
  lastCode = json && json.status !== true && json.code ? json.code : null;
  if (!json || json.status !== true) throw new Error((json && json.message) || '');
  return json.data;
}

/** Counts a contact. Nothing depends on the answer. */
const track = (name, body) => { api(name, body).catch(() => {}); };

/** "Hôpital" and "hopital" are the same word in a search. */
const fold = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const digits = (phone) => String(phone || '').replace(/[^0-9+]/g, '');
const tel = (phone) => 'tel:' + digits(phone);
const whatsapp = (phone) => 'https://wa.me/' + digits(phone).replace('+', '');
const webLink = (url) => (/^https?:\/\//i.test(url || '') ? url : null);

function shortDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

/**
 * The random key under which this phone follows doctors. It says nothing
 * about the person; it only lets the server give the list back.
 */
function followerKey() {
  let key = store.get('follower', '');
  if (typeof key !== 'string' || key.length < 16) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    key = 'web' + [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    store.set('follower', key);
  }
  return key;
}

const isAndroid = /android/i.test(navigator.userAgent);

/**
 * Opens a doctor in the Android app, or the store when it is not installed.
 * The link carries this browser's key, so the app follows the same doctors:
 * what was followed here is not lost on the way.
 */
const openInApp = (number) => 'intent://dr/' + encodeURIComponent(number) + '?k=' + followerKey()
  + '#Intent;scheme=furakan;package=com.ari.furakanpt.furakan;S.browser_fallback_url=' + encodeURIComponent(PLAY) + ';end';

const initialsOf = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

const empty = (text) => h('p', { class: 'empty' }, text);
// The code the site gave with its last refusal (1: a Cloudflare variable is
// missing, 2: wrong server address, 3: server unreachable), shown to help.
let lastCode = null;
const noNetwork = () => 'La liste n’a pas pu être chargée. Vérifiez la connexion, puis réessayez.'
  + (lastCode ? ` (Code ${lastCode})` : '');

let turn = 0;

/**
 * Shows the copy kept on the phone at once, then the fresh list. [show]
 * gets null when there is neither. Does nothing once another tab is open.
 */
async function load(key, name, body, show) {
  const mine = turn;
  const kept = store.get(key);
  if (kept != null) show(kept);
  try {
    const data = await api(name, body);
    store.set(key, data);
    if (mine === turn) show(data);
  } catch (e) {
    if (mine === turn && kept == null) show(null);
  }
}

function act(label, href, props) {
  return h('a', { class: 'act', href, ...(props || {}) }, label);
}

function chip(label, pressed, onclick) {
  return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(pressed), onclick }, label);
}

function select(label, options, value, onchange) {
  return h('select', { class: 'field', 'aria-label': label, onchange: (event) => onchange(event.target.value) },
    options.map(([key, text]) => h('option', { value: key, selected: String(key) === String(value) }, text)));
}

function searchField(placeholder, value, oninput) {
  return h('input', {
    class: 'field', type: 'search', placeholder, value, 'aria-label': placeholder,
    oninput: (event) => oninput(event.target.value),
  });
}

// ------------------------------------------------------------- doctors

const doctorsState = { country: store.get('country', ''), category: '', city: '', keyword: '' };

function doctors() {
  const state = doctorsState;
  const filters = h('div', { class: 'row' });
  const list = h('div');
  let names = {};
  let items = [];
  let finished = false;
  let wait = 0;

  function drawFilters(data) {
    if (!data) return;
    names = {};
    for (const country of [...data.countries, ...(data.other_countries || [])]) names[country.code] = country.name;
    fill(filters, 
      data.countries.length > 1 && select('Pays', [['', 'Tous les pays'], ...data.countries.map((c) => [c.code, c.name])],
        state.country, (value) => {
          state.country = value;
          state.city = '';
          store.set('country', value);
          start();
        }),
      select('Spécialité', [['', 'Toutes les spécialités'], ...data.categories.map((c) => [c.id, c.title])],
        state.category, (value) => { state.category = value; fetchPage(true); }),
      data.cities.length > 1 && select('Ville', [['', 'Toutes les villes'], ...data.cities.map((c) => [c, c])],
        state.city, (value) => { state.city = value; fetchPage(true); }),
    );
    drawList();
  }

  function card(doctor) {
    const place = [doctor.city, names[doctor.country]].filter(Boolean).join(', ');
    const initials = initialsOf(doctor.name);
    const contact = () => track('trackDirectoryContact', { doctor_id: doctor.id });
    return h('article', { class: 'card' },
      h('div', { class: 'who' },
        h('div', { class: 'avatar', 'aria-hidden': 'true' }, initials),
        h('div', null,
          h('h2', null, 'Dr ' + doctor.name),
          h('p', { class: 'sub' }, [doctor.category_title, place].filter(Boolean).join(' · ')),
          h('p', { class: 'ok' }, 'Médecin vérifié'))),
      doctor.clinic_name && h('p', { class: 'tagname' }, doctor.clinic_name),
      doctor.public_hours && h('p', { class: 'sub' }, doctor.public_hours),
      doctor.languages_spoken && h('p', { class: 'sub' }, 'Langues : ' + doctor.languages_spoken),
      h('div', { class: 'acts' },
        doctor.public_phone && act('Appeler', tel(doctor.public_phone), { onclick: contact }),
        doctor.public_phone && act('WhatsApp', whatsapp(doctor.public_phone), { onclick: contact, target: '_blank', rel: 'noopener' }),
        doctor.doctor_number && act('Voir la fiche', '#dr=' + encodeURIComponent(doctor.doctor_number))));
  }

  /** The doctors this phone follows, above the directory. */
  const followedBox = h('div');
  function drawFollowed(followed) {
    if (!followed || followed.length === 0) {
      fill(followedBox);
      return;
    }
    const first = followed.find((doctor) => doctor.doctor_number);
    fill(followedBox,
      h('p', { class: 'group' }, 'Mes médecins'),
      followed.map(card),
      isAndroid && first && h('p', null,
        h('a', { class: 'link', href: openInApp(first.doctor_number) }, 'Retrouver mes médecins dans l’application')),
      h('p', { class: 'group' }, 'Tous les médecins'));
  }

  function drawList(failed) {
    fill(list, 
      items.map(card),
      items.length === 0 && empty(failed ? noNetwork()
        : (finished ? 'Aucun médecin ne correspond. Changez un filtre.' : 'Chargement…')),
      items.length > 0 && !finished && h('button', { type: 'button', class: 'act more', onclick: () => fetchPage(false) }, 'Voir plus de médecins'),
    );
  }

  async function fetchPage(reset) {
    const mine = turn;
    const ask = ++wait;
    if (reset) {
      items = [];
      finished = false;
      drawList();
    }
    try {
      const page = await api('fetchDirectory', {
        start: items.length, count: 20, keyword: state.keyword.trim(),
        category_id: state.category, country: state.country, city: state.city,
      });
      if (mine !== turn || ask !== wait) return;
      items = items.concat(page);
      finished = page.length < 20;
      drawList();
    } catch (e) {
      if (mine === turn && ask === wait) drawList(true);
    }
  }

  function start() {
    load('filters_' + state.country, 'fetchDirectoryFilters', { country: state.country }, drawFilters);
    fetchPage(true);
  }

  let typing;
  fill(view,
    searchField('Nom du médecin', state.keyword, (value) => {
      state.keyword = value;
      clearTimeout(typing);
      typing = setTimeout(() => fetchPage(true), 450);
    }),
    filters,
    h('p', { class: 'count' }, 'L’inscription de chaque médecin à l’Ordre est contrôlée par Furakan.'),
    followedBox,
    list,
    !isIos && h('p', { class: 'note' }, 'Rappels de médicaments et assistant : ',
      h('a', { href: PLAY, target: '_blank', rel: 'noopener' }, 'application Furakan pour Android'), '.'),
  );
  start();
  if (store.get('follows', false)) {
    load('followed', 'fetchFollowedDoctors', { follower_key: followerKey() }, drawFollowed);
  }
}

// ------------------------------------------------------- one doctor

/**
 * A doctor's page, reached from the directory, a shared link or a printed
 * code (#dr=NUMBER). The patient follows the doctor here, then is told how
 * to keep that doctor at hand.
 */
function doctorPage(number) {
  const mine = turn;
  const body = h('div', null, empty('Chargement…'));
  view.append(h('p', null, h('a', { class: 'link back', href: '#medecins' }, '‹ Tous les médecins')), body);

  function draw(doctor, justFollowed) {
    const place = [doctor.clinic_address, doctor.city].filter(Boolean).join(', ');
    const contact = () => track('trackDirectoryContact', { doctor_id: doctor.id });
    const follow = h('button', { type: 'button', class: 'act' + (doctor.is_following ? '' : ' full') },
      doctor.is_following ? 'Suivi ✓' : 'Suivre ce médecin');
    follow.addEventListener('click', async () => {
      follow.disabled = true;
      const wanted = !doctor.is_following;
      try {
        await api('followDoctor', { doctor_id: doctor.id, follower_key: followerKey(), follow: wanted ? 1 : 0 });
        doctor.is_following = wanted;
        if (wanted) store.set('follows', true);
        if (mine === turn) draw(doctor, wanted);
      } catch (e) {
        follow.disabled = false;
        follow.textContent = 'Réessayer';
      }
    });
    const fact = (label, value) => value && h('p', null, h('span', { class: 'sub' }, label), h('br'), value);

    fill(body,
      h('article', { class: 'card' },
        h('div', { class: 'who' },
          h('div', { class: 'avatar', 'aria-hidden': 'true' }, initialsOf(doctor.name)),
          h('div', null,
            h('h2', null, 'Dr ' + doctor.name),
            h('p', { class: 'sub' }, [doctor.category_title, doctor.city].filter(Boolean).join(' · ')),
            h('p', { class: 'ok' }, 'Médecin vérifié'))),
        h('div', { class: 'acts' },
          follow,
          doctor.public_phone && act('Appeler', tel(doctor.public_phone), { onclick: contact }),
          doctor.public_phone && act('WhatsApp', whatsapp(doctor.public_phone), { onclick: contact, target: '_blank', rel: 'noopener' }))),
      justFollowed && h('div', { class: 'card keep' },
        h('h2', null, 'Vous suivez Dr ' + doctor.name),
        h('p', { class: 'sub' }, 'Ce médecin reste dans « Mes médecins », en haut de la liste, sur ce téléphone et dans ce navigateur.'),
        isAndroid
          ? h('p', { class: 'sub' }, 'Dans l’application Furakan, vous pouvez aussi lui écrire et noter vos rendez-vous. Vos médecins suivis ici vous y suivent : après l’installation, revenez sur cette page et touchez de nouveau ce bouton.')
          : h('p', { class: 'sub' }, 'Pour le retrouver d’un geste, ajoutez Furakan à l’écran d’accueil avec le bouton Installer.'),
        isAndroid && h('div', { class: 'acts' }, act('Ouvrir dans l’application', openInApp(number), { class: 'act full' }))),
      (doctor.clinic_name || place || doctor.public_hours) && h('article', { class: 'card' },
        h('h2', null, 'Consultation'),
        fact('Lieu', doctor.clinic_name),
        fact('Adresse', place),
        fact('Horaires', doctor.public_hours)),
      (doctor.languages_spoken || doctor.about) && h('article', { class: 'card' },
        h('h2', null, 'À propos'),
        fact('Langues', doctor.languages_spoken),
        doctor.about && h('p', { class: 'text' }, doctor.about)),
      h('p', { class: 'note' }, 'Furakan contrôle l’inscription du médecin à l’Ordre. La consultation et les soins relèvent du médecin.'),
    );
  }

  api('fetchDirectoryDoctor', { doctor_number: number, follower_key: followerKey() })
    .then((doctor) => { if (mine === turn) draw(doctor, false); })
    .catch(() => { if (mine === turn) fill(body, empty(lastCode ? noNetwork() : 'Ce médecin est introuvable.')); });
}

// -------------------------------------------------------------- places

const placesState = { country: '', exams: new Set(), services: new Set(), query: '', allExams: false, allServices: false };
const TAGS_SHOWN = 8;

function places() {
  const state = placesState;
  const body = h('div');
  let all = null;
  let failed = false;

  const inCountry = (place) => !state.country || place.country === state.country;

  /** The tags of one kind, the most common first; chosen ones lead. */
  function tags(kind, chosen) {
    const found = new Map();
    for (const place of all.filter(inCountry)) {
      for (const tag of place[kind] || []) {
        const entry = found.get(tag.id) || { ...tag, count: 0 };
        entry.count++;
        found.set(tag.id, entry);
      }
    }
    return [...found.values()].sort((a, b) => (chosen.has(b.id) - chosen.has(a.id)) || (b.count - a.count) || a.name.localeCompare(b.name));
  }

  function shown() {
    const query = fold(state.query.trim());
    return all.filter((place) => {
      if (!inCountry(place)) return false;
      const exams = new Set((place.exams || []).map((tag) => tag.id));
      const services = new Set((place.services || []).map((tag) => tag.id));
      for (const id of state.exams) if (!exams.has(id)) return false;
      for (const id of state.services) if (!services.has(id)) return false;
      if (!query) return true;
      const words = [place.name, place.city, place.kind, ...(place.exams || []).map((t) => t.name), ...(place.services || []).map((t) => t.name)];
      return fold(words.join(' ')).includes(query);
    });
  }

  function tagBlock(title, kind, chosen, allKey, plural) {
    const list = tags(kind, chosen);
    if (list.length === 0) return null;
    const visible = state[allKey] ? list : list.slice(0, TAGS_SHOWN);
    return [
      h('p', { class: 'label' }, title),
      h('div', { class: 'chips' },
        visible.map((tag) => chip(tag.name, chosen.has(tag.id), () => {
          if (!chosen.delete(tag.id)) chosen.add(tag.id);
          draw();
        })),
        list.length > TAGS_SHOWN && h('button', { type: 'button', class: 'link', onclick: () => { state[allKey] = !state[allKey]; draw(); } },
          state[allKey] ? 'Voir moins' : `Voir les ${list.length} ${plural}`)),
    ];
  }

  function card(place) {
    const contact = () => track('trackFacilityContact', { facility_id: place.id });
    const where = [place.city, place.country_name].filter(Boolean).join(', ');
    const route = 'https://www.google.com/maps/search/?api=1&query='
      + encodeURIComponent([place.name, place.address, place.city, place.country_name].filter(Boolean).join(', '));
    const line = (title, list) => list && list.length > 0 && [
      h('p', { class: 'tagname' }, title),
      h('div', { class: 'tags' }, list.map((tag) => h('span', { class: 'tag' }, tag.name))),
    ];
    return h('article', { class: 'card' },
      h('h2', null, place.name),
      h('p', { class: 'sub' }, [place.kind, where].filter(Boolean).join(' · ')),
      place.address && h('p', null, place.address),
      place.hours && h('p', null, place.hours),
      place.confirmed === false && h('p', { class: 'sub' }, 'Informations publiques, non confirmées par ce lieu. Appelez avant de vous déplacer.'),
      line('Services', place.services),
      line('Examens', place.exams),
      h('div', { class: 'acts' },
        place.phone && act('Appeler', tel(place.phone), { onclick: contact }),
        place.whatsapp && act('WhatsApp', whatsapp(place.whatsapp), { onclick: contact, target: '_blank', rel: 'noopener' }),
        act('Itinéraire', route, { onclick: contact, target: '_blank', rel: 'noopener' })));
  }

  function draw() {
    if (all == null) {
      fill(body, empty(failed ? noNetwork() : 'Chargement…'));
      return;
    }
    const countries = new Map(all.filter((p) => p.country).map((p) => [p.country, p.country_name]));
    if (state.country && !countries.has(state.country)) state.country = '';
    const items = shown();
    const filtered = state.exams.size + state.services.size > 0;
    fill(body, [
      countries.size > 1 && h('div', { class: 'row' }, select('Pays', [['', 'Tous les pays'], ...countries], state.country, (value) => {
        state.country = value;
        state.exams.clear();
        state.services.clear();
        draw();
      })),
      tagBlock('Quel examen ?', 'exams', state.exams, 'allExams', 'examens'),
      tagBlock('Quel service ?', 'services', state.services, 'allServices', 'services'),
      filtered && h('button', { type: 'button', class: 'link', onclick: () => { state.exams.clear(); state.services.clear(); draw(); } }, 'Effacer les filtres'),
      items.length > 0 && h('p', { class: 'count' }, items.length === 1 ? '1 lieu' : `${items.length} lieux`),
      items.map(card),
      items.length === 0 && empty(filtered || state.query.trim()
        ? 'Aucun lieu ne correspond à tous ces choix. Enlevez-en un.' : 'Aucun lieu inscrit pour le moment.'),
    ]);
  }

  view.append(searchField('Examen, service, ville ou nom du lieu', state.query, (value) => { state.query = value; draw(); }), body);
  draw();
  load('places', 'fetchFacilities', {}, (data) => {
    failed = data == null;
    if (data != null) all = data;
    draw();
  });
}

// --------------------------------------------------------------- exams

function exams() {
  const body = h('div');
  let all = null;
  let failed = false;
  let query = '';

  function row(exam) {
    const count = exam.facilities === 0 ? '' : (exam.facilities === 1 ? '1 lieu' : `${exam.facilities} lieux`);
    return h('details', { class: 'card' },
      h('summary', null, exam.name, h('span', { class: 'sub' }, [count, exam.preparation && 'Comment se préparer'].filter(Boolean).join(' · '))),
      h('p', { class: 'text' }, exam.preparation || 'La préparation de cet examen n’est pas encore publiée. Demandez au lieu qui le fait.'),
      exam.facilities > 0 && h('div', { class: 'acts' }, h('button', {
        type: 'button', class: 'act full',
        onclick: () => {
          placesState.exams = new Set([exam.id]);
          placesState.services.clear();
          placesState.query = '';
          location.hash = '#lieux';
        },
      }, 'Voir où le faire')));
  }

  function draw() {
    if (all == null) {
      fill(body, empty(failed ? noNetwork() : 'Chargement…'));
      return;
    }
    const wanted = fold(query.trim());
    const items = all.filter((exam) => !wanted || fold(exam.name + ' ' + (exam.synonyms || '')).includes(wanted));
    const out = [];
    let group = null;
    for (const exam of items) {
      if (exam.category !== group) {
        group = exam.category;
        out.push(h('p', { class: 'group' }, group));
      }
      out.push(row(exam));
    }
    if (items.length === 0) out.push(empty('Aucun examen ne correspond. Essayez un autre mot.'));
    fill(body, out);
  }

  view.append(searchField('Échographie, prise de sang, radio…', '', (value) => { query = value; draw(); }), body);
  draw();
  load('exams', 'fetchExams', {}, (data) => {
    failed = data == null;
    if (data != null) all = data.exams || [];
    draw();
  });
}

// ------------------------------------------------------- announcements

function announcements() {
  const body = h('div', null, empty('Chargement…'));
  const country = store.get('country', '');

  function card(item) {
    const seen = () => track('trackAnnouncement', { post_id: item.id, action: 'view' });
    const contact = () => track('trackAnnouncement', { post_id: item.id, action: 'contact' });
    const where = [item.city, item.country_name].filter(Boolean).join(', ');
    const report = h('button', {
      type: 'button', class: 'link',
      onclick: () => {
        track('trackAnnouncement', { post_id: item.id, action: 'report' });
        report.replaceWith(h('span', { class: 'sub' }, 'Signalée. Merci.'));
      },
    }, 'Signaler');
    return h('details', { class: 'card', ontoggle: (event) => { if (event.target.open) seen(); } },
      h('summary', null, item.title,
        h('span', { class: 'sub' }, ['Annonce', item.organisation, where, item.event_date && shortDate(item.event_date)].filter(Boolean).join(' · '))),
      h('p', { class: 'text' }, item.body),
      h('div', { class: 'acts' },
        item.contact_phone && act('Appeler', tel(item.contact_phone), { onclick: contact }),
        webLink(item.contact_link) && act('Ouvrir le lien', item.contact_link, { onclick: contact, target: '_blank', rel: 'noopener' }),
        report));
  }

  view.append(body);
  load('announcements_' + country, 'fetchAnnouncements', { country, count: 30 }, (items) => {
    fill(body, (items == null ? [empty(noNetwork())]
      : (items.length === 0 ? [empty('Aucune annonce santé pour le moment.')] : items.map(card))));
  });
}

// ----------------------------------------------------------- emergency

function emergency() {
  const body = h('div');
  let country = store.get('emergency', store.get('country', ''));
  if (!EMERGENCY[country]) country = 'ML';

  function draw() {
    fill(body, EMERGENCY[country][1].map(([label, number]) => h('div', { class: 'card number' },
      h('div', null, h('p', { class: 'sub' }, label), h('strong', null, number)),
      h('a', { class: 'act call', href: tel(number) }, 'Appeler'))));
  }

  view.append(
    select('Pays', Object.entries(EMERGENCY).map(([code, entry]) => [code, entry[0]]), country, (value) => {
      country = value;
      store.set('emergency', value);
      draw();
    }),
    h('p', { class: 'note' }, 'Ces numéros restent affichés sans connexion.'),
    body,
  );
  draw();
}

// ------------------------------------------------------ tabs and install

const TABS = {
  medecins: ['Médecins', doctors],
  lieux: ['Lieux de soins', places],
  examens: ['Examens', exams],
  annonces: ['Annonces santé', announcements],
  urgence: ['Urgence', emergency],
};

function route() {
  // "#dr=NUMBER" is a doctor's page; it belongs to the doctors' tab.
  let hash = location.hash;
  try { hash = decodeURIComponent(hash); } catch (e) { /* a broken link opens the directory */ }
  const asked = /^#dr=([\w-]{1,40})$/.exec(hash);
  const name = !asked && TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'medecins';
  turn++;
  view.replaceChildren();
  document.getElementById('title').textContent = asked ? 'Médecin' : TABS[name][0];
  for (const link of document.querySelectorAll('.tabs a')) {
    if (link.dataset.tab === name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (asked) doctorPage(asked[1]);
  else TABS[name][1]();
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
// An iPhone never offers the installation by itself: the steps are shown.
if (isIos && !installed) installButton.hidden = false;

installButton.addEventListener('click', async () => {
  if (installOffer) {
    installOffer.prompt();
    await installOffer.userChoice;
    installOffer = null;
    installButton.hidden = true;
    return;
  }
  const sheet = document.getElementById('sheet');
  fill(sheet, 
    h('h2', null, 'Installer Furakan sur l’iPhone'),
    h('ol', null,
      h('li', null, 'Ouvrez cette page dans Safari.'),
      h('li', null, 'Touchez le bouton Partager.'),
      h('li', null, 'Choisissez « Sur l’écran d’accueil ».')),
    h('button', { type: 'button', class: 'act full', onclick: () => sheet.close() }, 'Fermer'));
  if (sheet.showModal) sheet.showModal();
  else sheet.setAttribute('open', '');
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

window.addEventListener('hashchange', route);
route();
