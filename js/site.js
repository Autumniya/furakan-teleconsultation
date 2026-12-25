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
  aud_doc_d: "Shift cover, opinions and announcements",
  aud_org: "Organisations",
  aud_org_d: "Care facilities, NGOs, associations, companies",
  pat_h: "For patients",
  pat_lead: "No account needed. We check the medical council registration of doctors in the directory.",
  p1: "Find a doctor",
  p1d: "Search by city, country or specialty. You can call or message doctors who offer these options.",
  p2: "Prepare for a test",
  p2d: "Do you need to fast? Where can you get the test done? Find preparation instructions and facilities.",
  p3: "Medicine reminders",
  p3d: "Enter your prescription or take a photo. Furakan reminds you when to take your medicine and when you’re running low.",
  p4: "Appointments",
  p4d: "Save an appointment and choose when to be reminded the day before and on the day itself.",
  p5: "Symptoms",
  p5d: "Describe how you feel. The assistant suggests which type of specialist to see and prepares a summary for your doctor. It does not diagnose you.",
  p6: "Emergencies",
  p6d: "Emergency numbers in Mali and Côte d’Ivoire, emergency contacts, nearby hospitals and pharmacies.",
  doc_h: "Furakan Dr",
  doc_lead: "A separate app for doctors.",
  d1: "Shift cover",
  d1d: "Need someone to cover a shift? Send a request to available doctors in your city. Phone numbers are shared when both doctors agree.",
  d2: "Second opinions",
  d2d: "Discuss a case with colleagues without revealing the patient’s identity.",
  d3: "Conferences and training",
  d3d: "Announce a conference or training session. Furakan creates a poster you can share.",
  d4: "Public profile",
  d4d: "Patients can find your profile even if you move to another practice. You choose whether to display your phone number.",
  doc_after: "Furakan Dr is not on Google Play yet. To try it, email us with your specialty and city.",
  doc_cta: "Try Furakan Dr",
  org_h: "Organisations",
  org: "Clinic, laboratory, NGO, association, learned society, university or company: post a job opening, a training or a campaign. Care facilities list the tests they offer for free. We check every organisation before publication.",
  org_cta: "Contact Furakan",
  faq_h: "Frequently asked questions",
  q1: "How are doctors verified?",
  a1: "We ask doctors for their medical council registration number and supporting document. We check it before activating their account. This check does not guarantee the quality of care.",
  q2: "What does the app cost?",
  a2: "The app is free for patients. Doctors pay an annual fee to appear in the directory. They all pay the same price and are listed alphabetically. Organisations pay for some announcements.",
  q3: "In which countries can I use it?",
  a3: "Reminders, test guides and the assistant can be used anywhere. The directory is gradually opening in French-speaking West African countries as doctors register.",
  q4: "What happens to my health information?",
  a4: "Your medicines, reminders and emergency card stay on your phone. Messages to a doctor, a prescription photo and what you write to the assistant go through our server. The <a href=\"privacy.html\">privacy policy</a> says how long each one is kept.",
  q5: "How can I report a doctor or announcement?",
  a5: "Write to <a href=\"mailto:support.furakan@donniya.in\">support.furakan@donniya.in</a> with the name shown in the app. We can suspend an account while we check.",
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
