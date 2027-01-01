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
    'The admissions portal has an enquiry form and Apply Now. For help, the university lists info@sru.edu.in and 833 100 4040. Open the admissions page to speak with a counsellor. This demo cannot submit a form, check an application or transfer a call.'],
  ['btech', 'B.Tech programmes', engineering,
    'The 2027 B.Tech page lists Computer Science and Engineering (CSE), Electronics and Communication Engineering (ECE), Electrical and Electronics Engineering (EEE), Mechanical and Civil Engineering. CSE focuses on software and computing, ECE on circuits and communication. Both CSE and ECE list AI and Machine Learning (AIML). AI is not unique to CSE.'],
  ['computing','CSE courses and clubs','https://sru.edu.in/programs/cse-btech-computer-science/',
    'SRU CSE includes programming, data structures, algorithms, operating systems, databases and networks. Students practise through labs, projects and internships. SRU lists a Coding Club with workshops, challenges, hackathons and projects. No signup dates are confirmed.'],
  ['special', 'Specialisations', admission,
    'CSE choices include AI and ML, Data Science, Cyber Security, Robotics and Automation, and Quantum AI. ECE includes AI and ML, VLSI, and Robotics and Automation. EEE includes Electric Vehicle and Renewable Energy Sources. Mechanical includes Smart Manufacturing. For a branch comparison, ask about interests if useful.'],
  ['other', 'Other programmes', admission,
    'Other options listed include BBA, BCA, B.Com, B.Sc. Computer Science, B.Sc. Mathematics and AI, B.Sc. (Hons.) Agriculture, B.Tech. Food Technology and design programmes. This is a partial list.'],
  ['tuition', 'Fee schedule', fees,
    'Tuition changes by year. Registration, exam, academic, transport and hostel charges are separate. Check the semester schedule for your intake.'],
  ['epass','Telangana ePASS','https://telanganaepass.cgg.gov.in/WhoareEligible.do',
    'The Telangana ePASS portal describes eligibility for post-matric scholarships and tuition reimbursement. Check eligibility by course, category and admission route. Never promise reimbursement.'],
  ['loans','PM Vidyalaxmi','https://pmvidyalaxmi.co.in/',
    'Use the PM Vidyalaxmi portal to explore education loans and apply. A loan must be repaid. Bank approval and eligibility are required. Never promise funding. For difficulty paying fees acknowledge the worry, discuss merit scholarships and concessions with Admissions, and suggest checking ePASS if relevant. Do not promise instalments, part-time work, aid or a waiver.'],
  ['aid', 'Scholarships', fees,
    'Scholarship tables vary by programme. For B.Tech CSE and ECE the university lists board results, JEE Main percentile and EAPCET rank among the inputs. The scholarship calculator takes the programme, exam or board and score range. Do not predict an award.'],
  ['rooms', 'Hostel options', fees,
    'Hostels are optional for boys and girls. Apply at Admissions. Room allocation depends on availability and order of application. Non-AC rooms have three or four occupants. AC rooms have two, three or four. Hostel annual rates are distinct from registration, refundable caution deposit and electricity deposit. Electricity is metered. Four daily meals in the hostel mess are included. The canteen is separate.'],
  ['roomfees', 'Hostel charges', fees,
    'Confirm current semester payments, deposits and availability with Admissions.'],
  ['bus', 'University buses', fees,
    'The transport fee list names Warangal, Kazipet, Hanamkonda, Huzurabad, Jammikunta and Karimnagar. Bus charges depend on distance and apply only to riders. No stop timings are verified here.'],
  ['sports', 'Campus life', life,
    'SRU lists facilities for badminton, basketball, cricket, tennis and football, as well as a gym, dining and campus housing. Use source dates when quoting opening hours. No live menu is available.'],
  ['clubs', 'Clubs', life,
    'Campus club examples include Google Developers Club, Startup and Innovation Club and Ashwavega. There are technical, sports, service, cultural and arts activities. No exact meeting schedules are verified here.'],
  ['startup', 'Entrepreneurship', admission,
    'SRiX is a technology business incubator that supports students exploring ideas and building new ventures.'],
  ['rank', 'Ranking context', engineering,
    'SRU reports seventh among state private universities in India for THE 2027. This is an Indian private-university comparison, never seventh worldwide. Do not quote a global position from that comparison.'],
  ['placement', 'Placement reports', admission,
    'SRU provides placement assistance. Use dated placement records with their exact scope. Preserve the distinction between the package year, graduation batch, programme and a university-wide statistic. Never guarantee a job.']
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
