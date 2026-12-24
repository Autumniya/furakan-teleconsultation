// The page is written in French. English replaces it on demand.
const en = {
  title: 'Furakan, find a doctor and follow your treatment',
  nav_patients: 'Patients', nav_doctors: 'Doctors', nav_questions: 'Questions', nav_contact: 'Contact',
  h1: 'Find a doctor, prepare for a test, keep up with your medicines',
  sub: 'Furakan is a free mobile app. The doctors listed in it have sent us proof that they are registered with their medical council.',
  get: 'Get it on Google Play', get_note: 'There is no iPhone version yet.',
  pat_h: 'For patients', pat_lead: 'You do not need an account and we do not ask for your name.',
  p1: 'Doctors', p1d: 'Search by country, city or specialty. Depending on the doctor, you can call or write from the app.',
  p2: 'Tests', p2d: 'Fasting blood sugar, lipids, ultrasound: each page explains how to prepare, then lists places that do the test.',
  p3: 'Medicines', p3d: 'Type in your prescription or take a photo of it. The phone rings when a dose is due, and the app tells you when the box is almost empty.',
  p4: 'Appointments', p4d: 'You get a reminder the day before and another before you leave, at times you choose.',
  p5: 'Symptoms', p5d: 'The assistant asks a few questions, writes a summary to show the doctor and tells you which specialty to see. It does not make a diagnosis.',
  p6: 'Emergencies', p6d: 'Emergency numbers for Mali and Côte d’Ivoire, the relatives to call, and the nearest hospitals and pharmacies.',
  doc_h: 'For doctors',
  doc_lead: 'When a doctor needs someone to cover a shift, they call friends, then post in a WhatsApp group and wait. With Furakan Dr, the request goes to doctors in the same city who said they are free that day.',
  d1: 'Replacements', d1d: 'You mark your free days. Phone numbers are exchanged once both doctors agree.',
  d2: 'Clinical cases', d2d: 'You present a case without the patient’s identity and colleagues give their opinion.',
  d3: 'Events', d3d: 'You announce a conference or a training course. The app makes the poster to share.',
  d4: 'Directory', d4d: 'Your patients find your page even after you change practice. You decide whether your number is shown.',
  doc_after: 'Furakan Dr is a separate app, not yet on Google Play. To try it, <a href="mailto:support.furakan@donniya.in?subject=Furakan%20Dr">write to us</a> with your specialty and your city.',
  org_h: 'Clinics, laboratories and NGOs',
  org: 'You have your own space in Furakan Dr. You list the tests you carry out, at no cost, and you can publish a job offer or a screening campaign. We check your authorisation before anything appears.',
  faq_h: 'Common questions',
  q1: 'How do you check doctors?', a1: 'They send their council registration number and a document that proves it. Someone on the team looks at it, and the account stays closed until then. This check does not judge the quality of care.',
  q2: 'What does the app cost?', a2: 'Nothing for patients. Doctors pay a yearly subscription to appear in the directory, at the same price for everyone, and organisations pay for some announcements. Doctors are listed in alphabetical order.',
  q3: 'In which countries can I use it?', a3: 'Reminders, tests and the assistant work everywhere. The directory is meant for French-speaking West Africa and opens country by country, as doctors join.',
  q4: 'What happens to my health information?', a4: 'Your medicines, reminders and emergency card stay on your phone. Messages to a doctor, a prescription photo and what you write to the assistant go through our server. The <a href="privacy.html">privacy policy</a> says how long each one is kept.',
  q5: 'I doubt a doctor or an announcement', a5: 'Write to <a href="mailto:support.furakan@donniya.in">support.furakan@donniya.in</a> with the name shown in the app. We can suspend an account while we check.',
  con_h: 'Contact', con: 'For a question, a problem in the app or a partnership:',
  f_terms: 'Terms of use', f_priv: 'Privacy', f_del: 'Delete my data',
  f_note: 'Furakan does not replace a consultation or emergency services.',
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
