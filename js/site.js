// The page is written in French. English replaces it on demand.
const en = {
  title: "Furakan, find a doctor and follow your treatment",
  skip: "Skip to content",
  nav_patients: "Patients",
  nav_doctors: "Doctors",
  nav_org: "Organisations",
  nav_questions: "Help",
  nav_contact: "Contact",
  h1: "Find a doctor and keep track of your treatment",
  sub: "Furakan also helps you prepare for medical tests and reminds you of your appointments.",
  get: "Get it on Google Play",
  hero_doctors: "I’m a doctor",
  get_note: "Free for patients. Android only for now.",
  aud_pat: "Patients",
  aud_pat_d: "Doctors, tests and treatment",
  aud_doc: "Furakan Dr",
  aud_doc_d: "Shift cover, opinions, jobs, conferences",
  aud_org: "Organisations",
  aud_org_d: "Care facilities, NGOs, associations, companies",
  pat_h: "For patients",
  pat_lead: "No account needed. We check the medical council registration of doctors in the directory.",
  p1: "Find a doctor",
  p1d: "Search by city, country or specialty. You can call or message doctors who offer these options.",
  p2: "Prepare for a test",
  p2d: "Do you need to fast? Where can you get the test done? Find preparation instructions and facilities.",
  p3: "Medicine reminders",
  p3d: "Enter your prescription or take a photo. Furakan reminds you when to take your medicine and when to renew it.",
  p4: "Appointments",
  p4d: "Save an appointment and choose when to be reminded the day before and on the day itself.",
  p5: "Symptoms",
  p5d: "Describe how you feel. The assistant suggests which type of specialist to see and prepares a summary for your doctor.",
  p6: "Emergencies",
  p6d: "Emergency numbers, emergency contacts, nearby hospitals and pharmacies.",
  doc_h: "Furakan Dr",
  doc_lead: "A space for doctors, by doctors.",
  d1: "Shift cover",
  d1d: "Need someone to cover a shift? Send a request to available doctors in your city. Phone numbers are shared when both doctors agree.",
  d2: "Second opinions",
  d2d: "Discuss a case with colleagues without revealing the patient’s identity.",
  d3: "Conferences and training",
  d3d: "Announce a conference or training session. Furakan creates a poster you can share.",
  d4: "Public profile",
  d4d: "Your patients can find you easily. You choose whether to display your phone number.",
  doc_cta: "Try Furakan Dr",
  doc_more: "All about Furakan Dr",
  org_h: "Organisations",
  org: "Clinic, laboratory, NGO, association, learned society, university or company: post a job opening, a training or a campaign. Care facilities list the tests they offer for free. Your announcements reach verified doctors. We check every organisation before publication.",
  org_cta: "Contact Furakan",
  faq_h: "Frequently asked questions",
  q1: "How are doctors verified?",
  a1: "We check their identity with the medical council of their home country, along with a supporting document. We check the document before activating their account.",
  q2: "What does the app cost?",
  a2: "The app is free for patients. Doctors pay an annual fee to appear in the directory. They all pay the same price and are listed alphabetically. Organisations pay for some announcements.",
  q3: "In which countries can I use it?",
  a3: "The directory is opening gradually. The app is present in every French-speaking West African country.",
  q4: "What happens to my health information?",
  a4: "Your health information (medicines, reminders, emergency card) stays on your phone and is not kept on our servers. The other data we need and how it is used are listed in the <a href=\"privacy.html\">privacy policy</a>.",
  q5: "How can I report a doctor or announcement?",
  a5: "Write to <a href=\"mailto:support.furakan@donniya.in\">support.furakan@donniya.in</a> with the name shown in the app. In case of abuse, the account can be suspended.",
  m_nav_use: "Day to day",
  m_nav_trust: "Why",
  m_eyebrow: "Furakan Dr",
  m_h1: "A space for doctors, by doctors",
  m_sub: "Shift cover, opinions between colleagues, job offers, conferences and training: Furakan Dr brings them together in one app, among doctors.",
  m_cta2: "I already have an account",
  m_note: "Free for doctors.",
  m_in1: "Shift cover",
  m_in1d: "Between colleagues in the same city",
  m_in2: "Opinions between colleagues",
  m_in2d: "In writing, without the patient’s identity",
  m_in3: "Job offers",
  m_in3d: "Clinics, NGOs, health projects",
  m_in4: "Conferences and training",
  m_in4d: "Everything coming up, in one place",
  m_use_h: "What you will do there",
  m_c1: "Find cover without spending your evening on it",
  m_c1b: "You give the day and the place. The request reaches colleagues in your city who are free, even those whose number you don’t have. As soon as one accepts, you call each other.",
  m_c2: "See posts before they are filled",
  m_c2b: "Offers from clinics, NGOs and health projects come straight to you. No need to know someone who knows someone.",
  m_c3: "Ask for an opinion",
  m_c3b: "Unsure about a case? Describe it naturally. Colleagues in the specialty answer when they are free, including those who practise far from here.",
  m_c4: "Never miss a conference or a CME session",
  m_c4b: "Conferences, CME sessions and training are gathered in one place. And if you are the organiser, the poster is ready in two minutes, with its QR code.",
  m_profile: "<strong>And your patients?</strong> They find you in the Furakan app and can write to you without having your number.",
  m_trust_h: "Why Furakan Dr",
  m_trust: "In the region, people practising without a degree are found every year in practices and clinics. A doctors’ network is only worth something if you know who is in it.",
  m_t1: "Made by a doctor",
  m_t1d: "Every screen comes from something lived, not from a desk.",
  m_t2: "Among ourselves",
  m_t2d: "Only doctors get in: medical council registration is checked when the account opens. You can simply talk shop.",
  m_t3: "Free for you",
  m_t3d: "Looking for cover, asking for an opinion, announcing an event: none of it costs anything. And your data is not sold.",
  m_countries_h: "For doctors across the region",
  m_countries: "And for those from these countries who practise elsewhere: they can register and give opinions.",
  m_founding: "<strong>Founding doctors.</strong> Become a verified doctor and appear in the patient directory free of charge for six months. Limited offer.",
  m_home: "Home",
  con_h: "Contact",
  con: "Email us if you have a question about the app or would like to work with us.",
  f_terms: "Terms of use",
  f_priv: "Privacy",
  f_del: "Delete my data",
  f_note: "Furakan does not replace a consultation or emergency services.",
};

const parts = [...document.querySelectorAll('[data-t]')];
const fr = Object.fromEntries(parts.map((el) => [el.dataset.t, el.innerHTML]));
const frTitle = document.title;

function show(lang) {
  const english = lang === 'en';
  parts.forEach((el) => { el.innerHTML = (english && en[el.dataset.t]) || fr[el.dataset.t]; });
  document.title = english ? (document.body.dataset.titleEn || en.title) : frTitle;
  document.documentElement.lang = lang;
  document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  try { localStorage.setItem('furakan_lang', lang); } catch (e) { /* private window */ }
}
document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => show(b.dataset.lang)));
let saved = 'fr';
try { saved = localStorage.getItem('furakan_lang') === 'en' ? 'en' : 'fr'; } catch (e) { /* private window */ }
show(saved);

// Screenshots: put 1.jpg to 6.jpg in assets/captures and they appear, in order.
const shots = document.querySelector('.shots');
(async () => {
  for (let i = 1; i <= 6; i++) {
    const img = new Image();
    img.alt = 'Écran de l’application Furakan';
    img.src = `assets/captures/${i}.jpg`;
    const ok = await new Promise((done) => { img.onload = () => done(true); img.onerror = () => done(false); });
    if (!ok || !shots) return;
    shots.append(img);
  }
})();

// Sections come in as the reader reaches them, and on a phone the main
// action follows once the top of the page is out of view.
if (document.body.classList.contains('home') && 'IntersectionObserver' in window) {
  const groups = ['.features > div', '.cases article', '.checks > div', '.rows > div', '.faq details', '.chips li'];
  const single = ['section h2', 'section .lead', '.doctor-cta', '.org-cta', '.aside', '.founding', '.countries-h', '.contact-link', '#acces .hero-actions'];
  const items = [];
  groups.forEach((g) => document.querySelectorAll(g).forEach((el) => {
    el.style.setProperty('--i', [...el.parentElement.children].indexOf(el) % 6);
    items.push(el);
  }));
  single.forEach((s) => document.querySelectorAll(s).forEach((el) => items.push(el)));
  document.documentElement.classList.add('js');
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('seen');
    seen.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => { el.classList.add('reveal'); seen.observe(el); });

  const bar = document.querySelector('.bar');
  if (bar) {
    const state = { hero: true, end: false };
    const set = () => bar.classList.toggle('on', !state.hero && !state.end);
    const watch = (el, key) => el && new IntersectionObserver(([e]) => { state[key] = e.isIntersecting; set(); }).observe(el);
    watch(document.querySelector('.hero'), 'hero');
    watch(document.querySelector('#acces') || document.querySelector('.foot'), 'end');
  }
}
