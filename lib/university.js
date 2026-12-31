// Paraphrased from SR University's public pages. Reviewed 31 December 2026.
// Keep scope and dates when refreshing the snapshot. Never import student records.
const fees = 'https://sru.edu.in/fee-scholarship/';
const admission = 'https://admission.sru.edu.in/';
const engineering = admission + 'btech/';
const visit = 'https://sru.edu.in/visit-us/';
const life = 'https://sru.edu.in/campus-life/';

export const sources = [
  ['visit', 'Getting to SRU', visit,
    'SR University is in Ananthasagar, Hasanparthy Mandal, near Warangal in Telangana, India, PIN 506371. From Warangal railway station or Kazipet Junction take local transport or a taxi. You can also arrive by road from Hanamkonda. Hyderabad airport connects onward via road or rail.'],
  ['apply', 'Admissions', admission,
    'The admissions portal has an enquiry form and Apply Now. For help, the university lists info@sru.edu.in. Open the admissions page to speak with a counsellor. This demo cannot submit a form, check an application or transfer a call.'],
  ['btech', 'B.Tech programmes', engineering,
    'The 2027 B.Tech page lists Computer Science and Engineering (CSE), Electronics and Communication Engineering (ECE), Electrical and Electronics Engineering (EEE), Mechanical and Civil Engineering. CSE focuses on software and computing, ECE on circuits and communication. Both CSE and ECE list AI and Machine Learning (AIML). AI is not unique to CSE.'],
  ['special', 'Specialisations', admission,
    'CSE choices include AI and ML, Data Science, Cyber Security, Robotics and Automation, and Quantum AI. ECE includes AI and ML, VLSI, and Robotics and Automation. EEE includes Electric Vehicle and Renewable Energy Sources. Mechanical includes Smart Manufacturing. For a branch comparison, ask about interests if useful.'],
  ['other', 'Other programmes', admission,
    'Other options listed include BBA, BCA, B.Com, B.Sc. Computer Science, B.Sc. Mathematics and AI, B.Sc. (Hons.) Agriculture, B.Tech. Food Technology and design programmes. This is a partial list.'],
  ['tuition', 'Fee schedule', fees,
    'The published standard first-year B.Tech CSE tuition is ₹1,70,000 per semester (₹3,40,000 for the first year); ECE is ₹1,35,000 per semester (₹2,70,000 for the first year). These are base tuition only, before scholarships or extra charges. For CSE and ECE a chosen specialisation adds ₹30,000 per year from year two. The standard tuition changes by year. Registration, exam, academic, transport and hostel charges are separate. Confirm the applicable intake on the official schedule before relying on any quote. Never calculate a personal fee or a full-degree total.'],
  ['aid', 'Scholarships', fees,
    'Scholarship tables vary by programme. For B.Tech CSE and ECE the university lists board results, JEE Main percentile and EAPCET rank among the inputs. The scholarship calculator takes the programme, exam or board and score range. Do not predict an award.'],
  ['rooms', 'Hostel options', fees,
    'Hostels are optional for boys and girls. Apply at Admissions. Room allocation depends on availability and order of application. Non-AC rooms have three or four occupants. AC rooms have two, three or four. Hostel annual rates are distinct from registration, refundable caution deposit and electricity deposit. Electricity is metered. Campus dining is available; meal-plan inclusions are unconfirmed.'],
  ['roomfees', 'Hostel charges', fees,
    'Published annual hostel rates before deposits or registration: four sharing non-AC ₹1,20,000; three sharing non-AC ₹1,30,000; four sharing AC ₹1,35,000; three sharing AC ₹1,45,000; two sharing AC ₹1,60,000. Confirm current rates and availability with Admissions.'],
  ['bus', 'University buses', fees,
    'The transport fee list names Warangal, Kazipet, Hanamkonda, Huzurabad, Jammikunta and Karimnagar. Bus charges depend on distance and apply only to riders. No stop timings are verified here.'],
  ['sports', 'Campus life', life,
    'SRU lists facilities for badminton, basketball, cricket, tennis and football, as well as a gym, dining and campus housing. No opening hours or current menu are verified here.'],
  ['clubs', 'Clubs', life,
    'Campus club examples include Google Developers Club, Startup and Innovation Club and Ashwavega. There are technical, sports, service, cultural and arts activities. No exact meeting schedules are verified here.'],
  ['startup', 'Entrepreneurship', admission,
    'SRiX is a technology business incubator that supports students exploring ideas and building new ventures.'],
  ['rank', 'Ranking context', engineering,
    'SRU reports seventh among private universities in India for THE 2027. This is an Indian private-university comparison, never seventh worldwide. Do not quote a global position from that comparison.'],
  ['placement', 'Placement reports', admission,
    'SRU reports the highest 2025 placement package as ₹51 lakh per annum at Microsoft. This is a historical maximum, not an average, a branch-specific outcome, or a guarantee. No current average, median or student placement rate is verified here.']
];

// Keep price tables out of free-form answers. Only verified lookups quote amounts.
export const knowledge = sources.filter(([id]) => !['tuition','roomfees'].includes(id)).map(([id, , , fact]) => '[' + id + '] ' + fact).join('\n');

export function references(ids, titles = {}) {
  const out = [];
  for (const id of ids) {
    const s = sources.find(entry => entry[0] === id);
    if (s && !out.some(link => link.href === s[2])) out.push({ title: titles[id] || s[1], href: s[2] });
  }
  return out.slice(0, 3);
}
