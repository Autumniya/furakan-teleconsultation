// The page is written in French. English replaces it on demand.
const en = {
  title: "Furakan, find a doctor and follow your treatment",
  skip: "Skip to content",
  nav_patients: "Patients",
  nav_doctors: "Doctors",
  nav_org: "Organisations",
  nav_questions: "Help",
  nav_contact: "Contact",
  h1: "Find a doctor. Manage your treatment.",
  sub: "Prepare for tests and keep track of your medicines and appointments in one app.",
  get: "Get it on Google Play",
  hero_doctors: "I’m a doctor",
  get_note: "Free for patients. iPhone version not yet available.",
  aud_pat: "Patients",
  aud_pat_d: "Doctors, tests and treatment",
  aud_doc: "Furakan Dr",
  aud_doc_d: "Shift cover, opinions and announcements",
  aud_org: "Organisations",
  aud_org_d: "Clinics, laboratories and NGOs",
  pat_h: "For patients",
  pat_lead: "Free, no account or mandatory name required. Doctors in the directory have provided proof of medical council registration.",
  p1: "Find a doctor",
  p1d: "Search by city, country or specialty. Call or message depending on available contact details.",
  p2: "Prepare for a test",
  p2d: "Find preparation instructions and facilities that perform the test.",
  p3: "Manage my treatment",
  p3d: "Enter or photograph your prescription. Get dose and low-stock reminders.",
  p4: "My appointments",
  p4d: "Set reminders for the day before and the day of your appointment.",
  p5: "Describe my symptoms",
  p5d: "Prepare a summary for your doctor and identify the specialty to consult. No diagnosis.",
  p6: "Emergencies",
  p6d: "Emergency numbers in Mali and Côte d’Ivoire, emergency contacts, nearby hospitals and pharmacies.",
  doc_h: "Furakan Dr",
  doc_lead: "Manage shift cover and connect with colleagues in a dedicated app.",
  d1: "Shift cover",
  d1d: "Set your available days and find cover in your city. Contact details are exchanged after agreement.",
  d2: "Second opinions",
  d2d: "Ask colleagues about an anonymised clinical case.",
  d3: "Conferences and training",
  d3d: "Publish an event and create a poster to share.",
  d4: "Public profile",
  d4d: "Share your profile with patients and choose which contact details appear.",
  doc_after: "Furakan Dr is not yet on Google Play. Include your specialty and city when requesting access.",
  doc_cta: "Try Furakan Dr",
  org_h: "Clinics, laboratories and NGOs",
  org: "List your tests for free and publish job offers or screening campaigns. Your authorisation is verified before publication.",
  org_cta: "Contact Furakan",
  faq_h: "Frequently asked questions",
  q1: "How are doctors verified?",
  a1: "Doctors submit their medical council registration number and proof. Our team reviews the document before activating the account. This check does not assess the quality of care.",
  q2: "What does the app cost?",
  a2: "Nothing for patients. Doctors pay a yearly subscription to appear in the directory, at the same price for everyone, and organisations pay for some announcements. Doctors are listed in alphabetical order.",
  q3: "In which countries can I use it?",
  a3: "Reminders, tests and the assistant work everywhere. The directory is meant for French-speaking West Africa and opens country by country, as doctors join.",
  q4: "What happens to my health information?",
  a4: "Your medicines, reminders and emergency card stay on your phone. Messages to a doctor, a prescription photo and what you write to the assistant go through our server. The <a href=\"privacy.html\">privacy policy</a> says how long each one is kept.",
  q5: "How can I report a doctor or announcement?",
  a5: "Write to <a href=\"mailto:support.furakan@donniya.in\">support.furakan@donniya.in</a> with the name shown in the app. We can suspend an account while we check.",
  con_h: "Contact",
  con: "A question, a problem or a partnership?",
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
  document.title = english ? en.title : frTitle;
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
    if (!ok) return;
    shots.append(img);
  }
})();
